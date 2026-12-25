(function () {
    'use strict';
    var active = null;
    window.initABW = function (root) {
        if (active && active.root === root) return;
        if (active) active.stop();
        var key = 'farmrpg.abw.' + root.getAttribute('data-abw-user');
        var store = window.MiniGameSave.open(key, function (value) {
            return value && !Array.isArray(value) && Number.isSafeInteger(value.x) && Number.isSafeInteger(value.y)
                && Math.abs(value.x) <= 1000 && Math.abs(value.y) <= 1000
                && (value.items === undefined || Array.isArray(value.items));
        });
        var initial = store.refresh(), storageFailed = initial.unavailable, blocked = initial.blocked;
        var state = ABWGame.create(initial.value);
        var view = 'story';
        var renderedLog = null, renderedPocket = null, renderedMap = null, mapNeedsCenter = false;
        function el(name) { return root.querySelector('[data-abw="' + name + '"]'); }
        function accept(result) {
            storageFailed = result.unavailable; blocked = result.blocked;
            if (result.changed && !blocked) {
                state = ABWGame.create(result.value);
                notice('Progress updated in another tab. This adventure is now synchronized.');
            }
            el('storage').hidden = !storageFailed && !blocked;
            el('storage').textContent = blocked ? 'Saved progress could not be read. It has been preserved. Use Start Over only if you want to reset it.' : 'Browser storage is unavailable. Progress is kept for this visit only.';
            if (result.changed) render();
        }
        function fresh() {var result = store.refresh(); accept(result); return !result.changed;}
        function save(reset) {accept(reset ? store.reset(state) : store.save(state));}
        // Only these formatting tags from the original story are allowed, including in saved logs.
        function rich(text) {
            return text.replace(/<\/?font\b[^>]*>/gi, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
                .replace(/&lt;(\/?(?:b|i|u)|br\s*\/?)&gt;/gi, '<$1>');
        }
        function notice(text) { el('notice').textContent = text; el('announcer').textContent = ''; }
        function map() {
            var signature = JSON.stringify([state.x, state.y, state.visited]);
            if (signature === renderedMap) return;
            renderedMap = signature; mapNeedsCenter = true;
            var grid = el('mapgrid');
            grid.textContent = '';
            var minX = Math.min(-10, state.x), maxX = Math.max(10, state.x);
            var minY = Math.min(-8, state.y), maxY = Math.max(8, state.y);
            // Keep far-away wandering from creating an enormous grid.
            if (maxX - minX > 30) { minX = state.x - 10; maxX = state.x + 10; }
            if (maxY - minY > 24) { minY = state.y - 8; maxY = state.y + 8; }
            grid.style.gridTemplateColumns = 'repeat(' + (maxX - minX + 1) + ', 24px)';
            var visited = new Set(state.visited);
            for (var y = maxY; y >= minY; y--) {
                for (var x = minX; x <= maxX; x++) {
                    var cell = document.createElement('span');
                    var position = x + ',' + y;
                    var explored = visited.has(position);
                    var here = x === state.x && y === state.y;
                    var place = ABWGame.locations[position];
                    cell.className = 'abw-map-cell' + (explored ? ' abw-explored' : '') + (here ? ' abw-here' : '');
                    cell.textContent = explored && place && place.map ? place.map : here ? '•' : '';
                    cell.title = x + ', ' + y + (here ? ' — you are here' : explored ? ' — explored' : ' — unexplored');
                    if (here) cell.setAttribute('aria-current', 'location');
                    grid.appendChild(cell);
                }
            }
        }
        function render(animateDeath) {
            ['steps', 'deaths'].forEach(function (name) { el(name).textContent = state[name].toLocaleString(); });
            el('endings').textContent = state.endings.length + ' / 3';
            el('itemcount').textContent = '(' + state.items.length + ')';
            el('itemcount').hidden = state.items.length === 0;
            ['story', 'pocket', 'map'].forEach(function (name) { el(name).hidden = view !== name; });
            root.querySelectorAll('[data-abw-action]').forEach(function (button) {
                var action = button.getAttribute('data-abw-action');
                if (['story', 'pocket', 'map'].indexOf(action) >= 0) button.setAttribute('aria-pressed', String(view === action));
                if (action === 'save') button.disabled = blocked || state.status !== 'playing';
                if (action === 'restore') button.disabled = blocked || !state.checkpoint;
            });
            root.querySelectorAll('[data-abw-move]').forEach(function (button) { button.disabled = blocked || state.status !== 'playing'; });
            el('outcome').hidden = state.status === 'playing';
            el('outcometitle').textContent = state.status === 'dead' ? 'You are dead.' : 'The story is over.';
            var log = el('log');
            log.classList.toggle('abw-dead', state.status === 'dead');
            el('outcometitle').classList.toggle('abw-death-message', state.status === 'dead');
            if (state.status !== 'dead') {
                log.classList.remove('abw-death-transition');
                el('outcometitle').classList.remove('abw-death-animate');
            } else if (animateDeath) {
                log.classList.add('abw-death-transition');
                el('outcometitle').classList.add('abw-death-animate');
            }
            var logSignature = JSON.stringify(state.log);
            if (logSignature !== renderedLog) {
                renderedLog = logSignature;
                log.textContent = '';
                state.log.slice().reverse().forEach(function (text, index) {
                    var entry = document.createElement('p');
                    entry.className = 'abw-entry' + (index === 0 ? ' abw-latest' : '');
                    entry.innerHTML = rich(text);
                    if (index === 0 && state.status === 'dead') {
                        entry.innerHTML = entry.innerHTML.replace('<b>You are dead.</b>', '<b class="abw-death-message">You are dead.</b>');
                    }
                    log.appendChild(entry);
                });
                log.scrollTop = 0;
            }
            var items = el('items');
            var pocketSignature = JSON.stringify(state.items);
            if (pocketSignature !== renderedPocket) {
                renderedPocket = pocketSignature;
                var expanded = new Set(Array.from(items.querySelectorAll('details[open]')).map(function (detail) { return detail.querySelector('summary').textContent; }));
                items.textContent = '';
                if (!state.items.length) items.textContent = 'nothing';
                state.items.forEach(function (name) {
                    var detail = document.createElement('details');
                    var summary = document.createElement('summary');
                    summary.textContent = name;
                    var description = document.createElement('p');
                    description.textContent = ABWGame.items[name];
                    detail.appendChild(summary); detail.appendChild(description); items.appendChild(detail);
                    detail.open = expanded.has(name);
                });
            }
            if (view === 'map') map();
            el('storage').hidden = !storageFailed && !blocked;
        }
        function move(direction) {
            if (!fresh() || blocked) return;
            if (!ABWGame.move(state, direction, Math.random())) return;
            view = 'story';
            save(); render(state.status === 'dead');
            // Announce only the latest location, rather than rereading the entire story log.
            notice('');
            el('announcer').textContent = state.log[state.log.length - 1].replace(/<[^>]*>/g, '');
        }
        function confirm(message, callback) {
            myApp.confirm(message, 'a barren wasteland', function () {
                if (active && active.root === root) callback();
            });
        }
        function click(e) {
            var button = e.target.closest('button');
            if (!button || !root.contains(button) || button.disabled) return;
            if (!fresh()) return;
            if (blocked && button.getAttribute('data-abw-action') !== 'restart') return;
            var direction = button.getAttribute('data-abw-move');
            if (direction) { move(direction); return; }
            var action = button.getAttribute('data-abw-action');
            if (['story', 'pocket', 'map'].indexOf(action) >= 0) {
                view = action; render();
                if (view === 'map' && mapNeedsCenter) {
                    var here = el('mapgrid').querySelector('.abw-here');
                    // Scroll the map itself without moving the surrounding page.
                    if (here) { el('mapscroll').scrollLeft = here.offsetLeft - el('mapscroll').clientWidth / 2 + 12; el('mapscroll').scrollTop = here.offsetTop - el('mapscroll').clientHeight / 2 + 12; }
                    mapNeedsCenter = false;
                }
            } else if (action === 'save') {
                ABWGame.saveCheckpoint(state); save();
                notice(storageFailed ? 'Checkpoint kept for this visit only. Browser storage is unavailable.' : 'You make a note of your location. Checkpoint saved.');
                render();
            } else if (action === 'restore') {
                confirm('Return to your saved checkpoint? Progress since that checkpoint will be replaced.', function () {
                    if (!fresh() || blocked) return;
                    ABWGame.restore(state); view = 'story'; save(); render(); notice('You return to your saved checkpoint.');
                });
            } else if (action === 'restart') {
                confirm('Begin again? Your current journey and checkpoint will be cleared. Your death count and discovered endings stay.', function () {
                    if (!fresh()) return;
                    ABWGame.restart(state); view = 'story'; save(true); render(); notice('A new adventure begins.');
                });
            }
        }
        function keyboard(e) {
            if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || view !== 'story') return;
            // Do not steal arrows from forms, the sidebar, dialogs, or editable content.
            if (document.querySelector('.modal-in, .panel.active') || !root.classList.contains('page-on-center')) return;
            if (e.target.closest('input, textarea, select, [contenteditable="true"], summary')) return;
            var direction = {ArrowUp: 'north', ArrowDown: 'south', ArrowLeft: 'west', ArrowRight: 'east'}[e.key];
            if (direction && state.status === 'playing') { e.preventDefault(); move(direction); }
        }
        root.addEventListener('click', click);
        function finishAnimation(e) {
            if (e.target === el('log')) e.target.classList.remove('abw-death-transition');
            if (e.target === el('outcometitle')) e.target.classList.remove('abw-death-animate');
        }
        function storageChanged(e) {if (e.key === key || e.key === null) fresh();}
        root.addEventListener('animationend', finishAnimation);
        window.addEventListener('storage', storageChanged);
        document.addEventListener('keydown', keyboard);
        active = {root: root, stop: function () {
            if (fresh() && !blocked) save();
            el('log').classList.remove('abw-death-transition'); el('outcometitle').classList.remove('abw-death-animate');
            root.removeEventListener('click', click); root.removeEventListener('animationend', finishAnimation); document.removeEventListener('keydown', keyboard); window.removeEventListener('storage', storageChanged); active = null;
        }};
        initial.changed = false;
        accept(initial); render();
    };
    document.addEventListener('pageBeforeAnimation', function (e) {
        var page = e.detail.page;
        if (page.name === 'abw') window.initABW(page.container);
        else if (active) active.stop();
    });
    document.addEventListener('pageBeforeRemove', function (e) {
        if (active && active.root === e.detail.page.container) active.stop();
    });
}());
