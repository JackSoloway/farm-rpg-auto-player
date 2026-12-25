/* A Barren Wasteland: deterministic adventure rules, independent of the UI. */
(function (root, factory) {
    'use strict';
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./abw-data.js'));
    else root.ABWGame = factory(root.ABWData);
}(typeof window !== 'undefined' ? window : this, function (data) {
    'use strict';
    var locations = {};
    data.locations.forEach(function (place) { locations[place.x + ',' + place.y] = place; });
    var ambient = ['Your surroundings remain the same.', 'You do not see anything interesting.', 'There is not much to see here.', 'You see some vultures flying above you.', 'This area is barren and fairly forgettable.', 'You have a strange feeling that someone is following you.', 'You see some movement out of the corner of your eye.  You turn and look, but there is nothing.'];
    function copy(value) { return JSON.parse(JSON.stringify(value)); }
    function integer(value) { return Number.isSafeInteger(value); }
    function fresh() {
        return {x: 0, y: 0, items: [], scenes: [], enteredtemple: false, visited: ['0,0'], status: 'playing', steps: 0, log: [locations['0,0'].text]};
    }
    function snapshot(value) {
        if (!value || !integer(value.x) || !integer(value.y) || Math.abs(value.x) > 1000 || Math.abs(value.y) > 1000) return null;
        return {
            x: value.x, y: value.y,
            items: Array.isArray(value.items) ? value.items.filter(function (item, i, all) { return Object.prototype.hasOwnProperty.call(data.items, item) && all.indexOf(item) === i; }) : [],
            scenes: Array.isArray(value.scenes) ? value.scenes.filter(function (id, i, all) { return typeof id === 'string' && (Object.prototype.hasOwnProperty.call(locations, id) || id === 'sphere:troll') && all.indexOf(id) === i; }) : inferScenes(value),
            enteredtemple: value.enteredtemple === true,
            visited: Array.isArray(value.visited) ? value.visited.filter(function (pos) { return typeof pos === 'string' && /^-?\d{1,4},-?\d{1,4}$/.test(pos); }).slice(-5000) : [],
            status: ['playing', 'dead', 'ended'].indexOf(value.status) >= 0 ? value.status : 'playing',
            steps: integer(value.steps) && value.steps >= 0 ? value.steps : 0,
            log: Array.isArray(value.log) ? value.log.filter(function (line) { return typeof line === 'string' && line.length <= 10000; }).slice(-80) : []
        };
    }
    // Older saves tracked inventory instead of one-time scenes. Infer only demonstrated progress.
    function inferScenes(value) {
        var held = new Set(Array.isArray(value.items) ? value.items : []), scenes = [];
        if (value.enteredtemple) { scenes.push('-1,-7'); held.add('small ruby'); }
        if (Array.isArray(value.endings) && value.status === 'ended') {
            if (value.endings.indexOf('home') >= 0) held.add('handwritten note');
            if (value.endings.indexOf('prison') >= 0) held.add('royal seal');
        }
        var changed = true;
        while (changed) {
            changed = false;
            data.locations.forEach(function (place) {
                var key = place.x + ',' + place.y;
                if (!place.gives || place.gives === place.takes || !held.has(place.gives) || scenes.indexOf(key) >= 0) return;
                scenes.push(key); changed = true;
                if (place.takes) held.add(place.takes);
            });
        }
        return scenes;
    }
    function create(saved) {
        var state = snapshot(saved) || fresh();
        state.deaths = saved && integer(saved.deaths) && saved.deaths >= 0 ? saved.deaths : 0;
        state.endings = saved && Array.isArray(saved.endings) ? ['prison', 'home', 'mountain'].filter(function (id) { return saved.endings.indexOf(id) >= 0; }) : [];
        state.checkpoint = saved && snapshot(saved.checkpoint);
        if (state.checkpoint && state.checkpoint.status !== 'playing') state.checkpoint = null;
        if (!state.log.length) state.log.push(locations[state.x + ',' + state.y] ? locations[state.x + ',' + state.y].text : 'Your surroundings remain the same.');
        return state;
    }
    function record(state, text) { state.log.push(text); state.log = state.log.slice(-80); }
    function visit(state) {
        var key = state.x + ',' + state.y;
        if (state.visited.indexOf(key) < 0) state.visited.push(key);
        state.visited = state.visited.slice(-5000);
    }
    function enter(state, roll) {
        var key = state.x + ',' + state.y;
        visit(state);
        var place = locations[key];
        if (state.y === -6 && state.x !== 1 && (!place || !place.kill)) place = {text: locations['0,-6'].text, kill: 1};
        if (!place) {
            if (state.y === -5) {record(state, locations['2,-5'].text); return;}
            record(state, Math.abs(state.x) >= 12 || Math.abs(state.y) >= 12 ? 'you appear to be lost.' : ambient[Math.min(6, Math.max(0, Math.floor((roll || 0) * 7)))]);
            return;
        }
        var seen = state.scenes.indexOf(key) >= 0;
        var text = seen && place.revisit ? place.revisit : place.text;
        var traded = !seen && !!place.takes && state.items.indexOf(place.takes) >= 0;
        if (traded) {
            text += ' ' + place.takestext;
            if (place.takesaction) state.enteredtemple = true;
            if (place.gives !== place.takes) state.items.splice(state.items.indexOf(place.takes), 1);
        }
        var pickedUp = !seen && place.gives && !place.takes;
        if (place.gives && (pickedUp || traded) && state.items.indexOf(place.gives) < 0) state.items.push(place.gives);
        if (pickedUp || traded) state.scenes.push(key);
        var activated = place.checkaction && state.enteredtemple;
        if (activated) text += ' ' + place.checktext;
        if (traded && place.setx !== undefined) {
            state.x = place.setx; state.y = place.sety;
            visit(state);
        }
        var sphere = state.items.indexOf('metallic sphere');
        if (key === '1,7' && (sphere >= 0 || state.scenes.indexOf('sphere:troll') >= 0)) {
            if (sphere >= 0) {
                state.items.splice(sphere, 1);
                if (state.scenes.indexOf('sphere:troll') < 0) state.scenes.push('sphere:troll');
                text = 'You walk up on a large troll devouring an ox. You roll the heavy metallic sphere away from the path. The troll lumbers after it, giving you time to slip past.';
            } else text = 'The troll is still occupied with the metallic sphere. You slip past along the mountain path.';
        } else if (place.kill) {
            text += ' <b>You are dead.</b>';
            state.status = 'dead'; state.deaths++;
        } else if (place.end && (traded || activated)) {
            state.status = 'ended';
            var ending = place.x === 4 ? 'prison' : place.x === -6 ? 'home' : 'mountain';
            if (state.endings.indexOf(ending) < 0) state.endings.push(ending);
        }
        record(state, text);
    }
    function isHazard(x, y) {return (y === -6 && x !== 1) || !!(locations[x + ',' + y] && locations[x + ',' + y].kill);}
    function move(state, direction, roll) {
        var delta = {north: [0, 1], south: [0, -1], east: [1, 0], west: [-1, 0]}[direction];
        if (state.status !== 'playing' || !Array.isArray(delta)) return false;
        // Keep corrupt or excessively distant saves from growing without bounds.
        if (Math.abs(state.x + delta[0]) > 1000 || Math.abs(state.y + delta[1]) > 1000) return false;
        state.x += delta[0]; state.y += delta[1]; state.steps++;
        enter(state, roll);
        return true;
    }
    function saveCheckpoint(state) {
        if (state.status !== 'playing') return false;
        state.checkpoint = snapshot(state);
        return true;
    }
    function restore(state) {
        if (!state.checkpoint) return false;
        var checkpoint = copy(state.checkpoint);
        Object.keys(checkpoint).forEach(function (name) { state[name] = checkpoint[name]; });
        return true;
    }
    function restart(state) {
        var next = fresh();
        Object.keys(next).forEach(function (name) { state[name] = next[name]; });
        state.checkpoint = null;
    }
    return {create: create, move: move, saveCheckpoint: saveCheckpoint, restore: restore, restart: restart, isHazard: isHazard, locations: locations, items: data.items};
}));
