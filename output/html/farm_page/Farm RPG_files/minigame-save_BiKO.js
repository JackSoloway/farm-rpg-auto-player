/* Shared local-save protection for hidden mini-games. */
(function (root, factory) {
    'use strict';
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.MiniGameSave = factory();
}(typeof window !== 'undefined' ? window : this, function () {
    'use strict';
    function open(key, validate, storage) {
        storage = storage || {
            getItem: function (name) {return localStorage.getItem(name);},
            setItem: function (name, value) {localStorage.setItem(name, value);}
        };
        var baseline, blocked = false, writeFailed = false;
        function refresh() {
            var raw;
            try { raw = storage.getItem(key); }
            catch (e) { return {changed: false, blocked: blocked, unavailable: true, readFailed: true}; }
            if (raw === baseline) return {changed: false, blocked: blocked, unavailable: writeFailed};
            baseline = raw;
            try {
                var value = raw === null ? null : JSON.parse(raw);
                if (raw !== null && !validate(value)) throw new Error('Invalid mini-game save');
                blocked = false;
                return {changed: true, value: value, blocked: false, unavailable: writeFailed};
            } catch (e) {
                blocked = true;
                return {changed: true, value: null, blocked: true, unavailable: writeFailed};
            }
        }
        function write(value, reset) {
            var result = refresh();
            if (result.changed || result.readFailed || (blocked && !reset)) return result;
            try {
                var raw = JSON.stringify(value);
                if (raw !== baseline) storage.setItem(key, raw);
                baseline = raw; blocked = false; writeFailed = false;
                return {changed: false, blocked: false, unavailable: false};
            } catch (e) {
                writeFailed = true;
                return {changed: false, blocked: blocked, unavailable: true};
            }
        }
        return {refresh: refresh, save: function (value) {return write(value, false);}, reset: function (value) {return write(value, true);}};
    }
    return {open: open};
}));
