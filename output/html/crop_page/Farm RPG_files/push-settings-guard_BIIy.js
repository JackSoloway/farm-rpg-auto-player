/* Framework7 1.x has separate router, swipe, and browser-history back paths. */
(function () {
    'use strict';
    window.farmPushSettingsGuard = function (options) {
        var view = options.view, app = options.app;
        view.params = view.params || {};
        var previousRoute = view.params.preroute, previousSwipe = view.params.swipeBackPage;
        var pending = null, restoringHistory = null, touch = null, bypass = false;
        function dirty() { return options.active() && options.dirty(); }
        function changed() { view.params.swipeBackPage = dirty() ? false : previousSwipe; }
        function proceed() {
            var action = pending; pending = null;
            changed();
            if (!action) return;
            bypass = true;
            try { action(); } finally { bypass = false; }
        }
        function saveAndLeave() {
            Promise.resolve(options.save()).then(function (saved) {
                if (saved && !dirty()) proceed();
                else pending = null;
            }, function () { pending = null; });
        }
        function request(action) {
            if (!dirty()) { action(); return; }
            if (pending) return;
            pending = action;
            var saving = options.saving();
            if (saving) {
                Promise.resolve(saving).then(function (saved) {
                    if (saved && !dirty()) proceed();
                    else pending = null;
                }, function () { pending = null; });
                return;
            }
            app.modal({title:'Unsaved notification settings',
                text:'Save your notification settings before leaving?', verticalButtons:true,
                buttons:[
                    {text:'Save and Leave', bold:true, onClick:saveAndLeave},
                    {text:'Discard Changes', onClick:function () { options.discard(); proceed(); }},
                    {text:'Stay Here', onClick:function () { pending = null; }}
                ]});
        }
        view.params.preroute = function (target, route) {
            if (previousRoute && previousRoute.call(this, target, route) === false) return false;
            if (bypass || route.preloadOnly || route.reloadPrevious || !dirty()) return;
            var destination = Object.assign({}, route);
            request(function () {
                if (destination.isBack) view.router.back(destination);
                else view.router.load(destination);
            });
            return false;
        };
        if (window.addEventListener) {
            window.addEventListener('beforeunload', function (event) {
                if (!dirty()) return;
                event.preventDefault(); event.returnValue = '';
            });
            // WebView.goBack() and browser Back already moved history by this point.
            // Restore that entry before asking; Stay must preserve both URL and page.
            window.addEventListener('popstate', function (event) {
                if (restoringHistory) {
                    event.stopImmediatePropagation();
                    var resume = restoringHistory; restoringHistory = null;
                    request(resume);
                    return;
                }
                if (!dirty() || bypass || !window.history || !window.history.go) return;
                event.stopImmediatePropagation();
                var history = view.history || [], state = event.state || {};
                var index = history.lastIndexOf(state.url);
                var delta = index >= 0 ? index - (history.length - 1) : (state.url ? 1 : -1);
                if (!delta) return;
                restoringHistory = function () { window.history.go(delta); };
                window.history.go(-delta);
            }, true);
        }
        if (document.addEventListener) {
            // Disable Framework7's immediate swipe transition while dirty; offer
            // the same choice when the player performs its usual left-edge swipe.
            document.addEventListener('touchstart', function (event) {
                var first = event.touches && event.touches[0];
                touch = dirty() && previousSwipe && first && first.clientX <= 30
                    ? {x:first.clientX, y:first.clientY} : null;
            }, {passive:true});
            document.addEventListener('touchend', function (event) {
                var first = event.changedTouches && event.changedTouches[0], start = touch;
                touch = null;
                if (!start || !first || !dirty()) return;
                var dx = first.clientX - start.x, dy = Math.abs(first.clientY - start.y);
                if (dx > 50 && dx > dy * 1.5) request(function () { view.router.back(); });
            }, {passive:true});
            document.addEventListener('touchcancel', function () { touch = null; }, {passive:true});
        }
        return {changed:changed, request:request};
    };
})();
