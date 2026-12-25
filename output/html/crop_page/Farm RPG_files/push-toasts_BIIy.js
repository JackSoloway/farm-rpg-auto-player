/* Native handles own the tap payload. Web code receives display text, never tap authority. */
(function () {
    'use strict';
    var foreground = true, nativeActive = true, owner = '', pending = {}, active = {}, seen = {}, handlers = null;
    function text(value) { return Array.from(String(value || '')).slice(0, 320).join(''); }
    function escape(value) { return text(value).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
    function page() {
        var view = window.mainView || (typeof mainView !== 'undefined' ? mainView : {});
        var node = view.activePage && view.activePage.container;
        var url;
        try { url = new URL(view.activePage && view.activePage.url || view.url || '/', location.origin + '/'); }
        catch (ignored) { url = new URL('/',location.origin); }
        if (!node && document.querySelector) node = document.querySelector('.view-main .page-on-center');
        return {url:url, node:node};
    }
    function relevant(entry) {
        var current = page(), path = current.url.pathname.split('/').pop();
        if (entry.category === 'crop_ready' && path === 'xfarm.php') {
            var target;
            try { target = new URL(entry.destination, location.origin + '/'); } catch (ignored) { return false; }
            var id = current.node && current.node.getAttribute && current.node.getAttribute('data-farm-id') || current.url.searchParams.get('id');
            var farms = entry.farm_ids && entry.farm_ids.length ? entry.farm_ids : [target.searchParams.get('id')];
            return !!id && farms.length === 1 && String(farms[0]) === id;
        }
        if (entry.category === 'activity_ready') {
            if (entry.kind === 'mailbox_items') return path === 'postoffice.php';
            if (entry.kind === 'mailbox') return path === 'messages.php'
                || path === 'message.php' && current.url.searchParams.get('id') === entry.source_id;
            return ['kitchen','stir','taste','season'].indexOf(entry.kind) >= 0 && ['kitchen.php','oven.php'].indexOf(path) >= 0;
        }
        return entry.category === 'chat_mention' && window.farmMentions
            && window.farmMentions.isReading && window.farmMentions.isReading(entry.room_key);
    }
    function close(group) {
        var item = active[group]; delete active[group];
        if (item && item.node && window.myApp) myApp.closeNotification(item.node);
        if (pending[group]) clearTimeout(pending[group].timer);
        delete pending[group];
    }
    function clear() { Object.keys(pending).concat(Object.keys(active)).forEach(close); }
    function valid(entry) {
        return entry && typeof entry.key === 'string' && /^[a-fA-F0-9-]{36}$/.test(entry.key)
            && typeof entry.group === 'string' && entry.group.length < 160
            && String(entry.user_id) === owner && Number(entry.expires_at) * 1000 > Date.now();
    }
    function show(entry) {
        if (!foreground || document.hidden || !valid(entry) || relevant(entry) || !window.myApp || typeof alertUser !== 'function') return;
        close(entry.group);
        var item = {entry:entry, node:null, tapped:false}; active[entry.group] = item;
        var mention = entry.category === 'chat_mention';
        var body = escape(entry.body);
        var message = (mention ? body.trim() : body).replace(/\n/g,'<br>');
        if (mention) {
            // This keyboard-accessible action uses the toast's existing click handler.
            message += (message ? ' ' : '') + '<button type="button" class="push-toast-open-chat">Go to it</button>';
        }
        item.node = alertUser(message, {title:text(entry.title),
            additionalClass:mention ? 'push-toast-mention' : '',
            hold:7000, closeOnClick:true,
            onClose:function () { if (active[entry.group] === item) delete active[entry.group]; },
            onClick:function () {
                if (active[entry.group] !== item || item.tapped || !foreground || document.hidden || !valid(entry) || !handlers) return;
                item.tapped = true;
                handlers.tap(entry.key);
            }});
    }
    window.farmPushToasts = {
        update:function (state, callbacks) {
            handlers = callbacks;
            if (owner !== String(state.user_id || '')) { clear(); seen = {}; owner = String(state.user_id || ''); }
            if (!nativeActive || state.foreground === false || !state.enabled) { foreground = false; clear(); return; }
            foreground = true;
            var keys = state.foreground_keys || [];
            Object.keys(active).forEach(function (group) { if (keys.indexOf(active[group].entry.key) < 0 || relevant(active[group].entry)) close(group); });
            Object.keys(pending).forEach(function (group) { if (keys.indexOf(pending[group].entry.key) < 0) close(group); });
            (state.foreground_notifications || []).forEach(function (entry) {
                if (!valid(entry) || seen[entry.key]) return;
                seen[entry.key] = Date.now(); callbacks.shown(entry.key);
                if (relevant(entry) || document.hidden) return;
                if (pending[entry.group]) clearTimeout(pending[entry.group].timer);
                pending[entry.group] = {entry:entry, timer:setTimeout(function () { delete pending[entry.group]; show(entry); },300)};
            });
            Object.keys(seen).forEach(function (key) { if (Date.now() - seen[key] > 120000) delete seen[key]; });
        },
        setForeground:function (value) { nativeActive = foreground = value === true; if (!foreground) clear(); },
        contextChanged:function () { Object.keys(active).forEach(function (group) { if (relevant(active[group].entry)) close(group); }); },
        clear:clear
    };
    document.addEventListener('visibilitychange',function () { if (document.hidden) clear(); });
})();
