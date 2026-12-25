/* Chat polling stays at 40 seconds. Only eligible, focused readers run this lightweight tracker. */
(function () {
    'use strict';
    var config = document.getElementById('push-config');
    var eligible = !!config && config.dataset.mentionTracking === '1';
    // Policy can activate Firebase after a document initially loaded outside the rollout.
    // The authenticated policy config carries the same account-bound CSRF token.
    config = config || document.getElementById('notification-policy-config');
    var view = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var n = Math.floor(Math.random()*16); return (c === 'x' ? n : (n&3)|8).toString(16); });
    var timer = null, lastSent = 0, current = null, pendingTarget = null, foreground = true, stopped = false, busy = false, sequence = 0, targetAttempt = null, lastLoaded = null, highlight = null, highlightNode = null, highlightTimer = null;
    function visible() {
        return !stopped && foreground && !document.hidden && (window.farmPushNative ? foreground : document.hasFocus())
            && typeof isChatVisible === 'function' && isChatVisible();
    }
    function trackingVisible() { return visible() && current && current.room === selectedRoom(); }
    function nativeView(key) { if (window.farmPush && window.farmPush.mentionView) window.farmPush.mentionView(key); }
    function selectedRoom() {
        var field = document.getElementById('chatroom_mobile');
        return field ? field.value : '';
    }
    function post(action, state, csrf) {
        csrf = csrf || (config && config.dataset.csrf);
        if (!csrf) return Promise.reject(new Error('Notifications are unavailable.'));
        return fetch('worker.php?go='+action, {method:'POST', credentials:'same-origin', body:new URLSearchParams({
            csrf_token:csrf, chat_state:JSON.stringify(state)
        })}).then(function (response) { return response.json().then(function (result) {
                if (result.status !== 'success') { var error = new Error(result.message || 'Chat notification request failed.'); error.httpStatus=response.status; throw error; }
                return result;
            });
        });
    }
    function cancelTimer() { if (timer !== null) clearTimeout(timer); timer = null; }
    function payload(active) { return {view_id:view, sequence:++sequence, room:current.room, active:active, read_token:current.readToken}; }
    function schedule() {
        cancelTimer();
        if (eligible && trackingVisible()) timer = setTimeout(tick, Math.max(0,10000-(Date.now()-lastSent)));
    }
    function tick() {
        timer = null;
        if (!eligible || !trackingVisible()) return;
        if (busy) { timer = setTimeout(tick,1000); return; }
        busy = true; lastSent = Date.now(); nativeView(current.key);
        post('push_chat_track',payload(true)).then(function (result) { setEligibility(result.mention_tracking); }, function () {
            // Recheck eligibility through the next normal chat response after a request failure.
            setEligibility(false);
        }).then(function () { busy = false; schedule(); });
    }
    function setEligibility(value) { eligible = value === true; if (!eligible) { cancelTimer(); nativeView(''); } else schedule(); }
    function leave() {
        cancelTimer(); nativeView('');
        if (!eligible || !current) return;
        lastSent = 0;
        post('push_chat_track',payload(false)).catch(function () {});
    }
    function clearHighlightNode() {
        if (highlightTimer !== null) clearTimeout(highlightTimer);
        highlightTimer = null;
        if (highlightNode) highlightNode.node.style.outline = highlightNode.original;
        highlightNode = null;
    }
    function showHighlight(container, room) {
        if (pendingTarget && pendingTarget.room === room) {
            var id = String(pendingTarget.chat_id);
            var target = /^[1-9][0-9]*$/.test(id) ? container.querySelector('[data-chat-id="'+id+'"]') : null;
            clearHighlightNode();
            highlight = target ? {room:room, id:id, until:Date.now()+8000} : null;
            // During the slide-in, scrollIntoView can also pan the WebView horizontally.
            var panel = target && container.closest('#mobilechatpanel, #desktopchatpanel');
            if (panel) {
                var rect = target.getBoundingClientRect();
                var top = panel.getBoundingClientRect().top + panel.clientTop;
                panel.scrollTop += rect.top - top + (rect.height - panel.clientHeight) / 2;
            }
            pendingTarget = null;
        }
        if (!highlight || highlight.room !== room) return;
        if (Date.now() >= highlight.until) { clearHighlightNode(); highlight = null; return; }
        var node = container.querySelector('[data-chat-id="'+highlight.id+'"]');
        if (!node || (highlightNode && highlightNode.node === node)) return;
        clearHighlightNode();
        highlightNode = {node:node, original:node.style.outline};
        node.style.outline = '3px solid teal';
        highlightTimer = setTimeout(function () { clearHighlightNode(); highlight = null; },highlight.until-Date.now());
    }
    function refresh() {
        if (!visible()) leave();
        else if (lastLoaded && lastLoaded.container.isConnected !== false && lastLoaded.room === selectedRoom())
            window.farmMentions.loaded(lastLoaded.container,lastLoaded.room,true);
        else schedule();
    }
    function openTarget(action, target, attemptId, csrf) {
        if (targetAttempt && targetAttempt.id === attemptId && Date.now()-targetAttempt.time < 30000) return Promise.resolve(false);
        targetAttempt = {id:attemptId,time:Date.now()};
        return post(action,target,csrf).then(function (resolved) {
            clearHighlightNode(); highlight = null; lastLoaded = null;
            pendingTarget = resolved;
            if (window.jQuery) window.jQuery('.chatroom').val(resolved.room);
            if (typeof isChatVisible === 'function' && !isChatVisible()) myApp.openPanel('right');
            if (typeof getChatD === 'function') getChatD();
            return true;
        }).catch(function (error) { if (window.myApp) myApp.alert(error.message, 'Chat mention'); return error.httpStatus >= 400 && error.httpStatus < 500; });
    }
    window.farmMentions = {
        setEligibility:setEligibility,
        setForeground:function (value) { foreground = value; refresh(); },
        stop:function () { leave(); stopped = true; eligible = false; cancelTimer(); clearHighlightNode(); highlight = null; pendingTarget = null; lastLoaded = null; },
        pollData:function (room) {
            if (current && current.room !== room) { leave(); current = null; lastLoaded = null; clearHighlightNode(); }
            if (!eligible || !current || current.room !== room || !visible() || busy || Date.now()-lastSent < 10000) return {};
            lastSent = Date.now(); cancelTimer(); schedule();
            return {csrf_token:config.dataset.csrf, mention_presence:JSON.stringify(payload(true))};
        },
        loaded:function (container, room, success) {
            // Never acknowledge failed loads, hidden copies, or responses from a previous room.
            if (!success || room !== selectedRoom() || !container || container.isConnected === false) return;
            lastLoaded = {container:container,room:room};
            if (!visible()) return;
            var marker = container.querySelector('.chat-mention-state');
            if (!marker || marker.dataset.room !== room) { setEligibility(false); return; }
            current = {room:room, key:marker.dataset.roomKey, readToken:marker.dataset.readToken};
            if (window.farmPushToasts) window.farmPushToasts.contextChanged();
            setEligibility(marker.dataset.eligible === '1');
            if (eligible) nativeView(current.key);
            showHighlight(container,room);
        },
        isReading:function (key) { return !!trackingVisible() && current.key === key; },
        openTarget:function (target) {
            return openTarget('push_chat_resolve',target,'push:'+target.event_id);
        }
    };
    document.addEventListener('click',function (event) {
        var button = event.target.closest && event.target.closest('.push-alert-open-mention');
        if (button) openTarget('push_alert_mention_open',{id:button.dataset.alertId},'history:'+button.dataset.alertId,button.dataset.csrf);
    });
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('focus',refresh);
    window.addEventListener('blur',leave);
    window.addEventListener('pagehide',leave);
    // Panel events do not need a polling timer for noneligible accounts.
    if (window.jQuery) window.jQuery(document).on('opened closed', '#mobilechatpanel', refresh);
})();
