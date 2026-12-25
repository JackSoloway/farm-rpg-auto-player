(function () {
    'use strict';

    const engine = window.BuddySkiEngine;
    const config = engine.config;
    const catchDuration = 650;
    const rewardDistance = 10000;
    const trickChance = 0.25;
    const touchDragThreshold = 3;
    const touchFramePacing = {window: 50, lateGap: 25, frame: 1000 / 60, recovery: 65};
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    // Each sprite is positioned by its bottom center, independent of its hitbox.
    const sprites = {
        buddy: {src: '/img/items/buddy.png', size: 28, color: '#815437'},
        bumble: {src: '/img/animals/pet29/bumble.png', size: 54, color: '#537c9a'},
        pine: {src: '/img/items/frozenpine.png', size: 57, color: '#247365'},
        christmasTree: {src: '/img/items/cr_t_06_b.png', size: 57, color: '#247365'},
        snowman: {src: '/img/emblems/FarmSnowman96.png', size: 40, color: '#bbe2ee'},
        apple: {src: '/img/items/8297.png', size: 26, color: '#c93f4a'},
        snowball: {src: '/img/items/cr_t_07.png', size: 25, color: '#76b9df'},
        rock: {src: '/img/emblems/StonePlain96.png', size: 31, color: '#6c879e'},
        log: {src: '/img/items/6143.PNG', size: 34, color: '#85634b'},
        glacierstone: {src: '/img/items/icestone.png', size: 31, color: '#5f95c0'},
        lantern: {src: '/img/items/lantern.png', size: 22, color: '#bb884a'},
        candyCane: {src: '/img/items/cr_t_05.png', size: 21, color: '#bc525c'},
        snowballBag: {src: '/img/items/bagofsnowballs.png', size: 21, color: '#8fafc0'},
        minecart: {src: '/img/items/cidsminecart.png', size: 43, color: '#805d54'},
        drift: {size: 38, color: '#b3d7e8'},
        ramp: {size: 38, color: '#477a95'}
    };
    const steeringKeys = new Set(['ArrowLeft', 'ArrowRight', 'a', 'd']);
    const statFields = ['bestScore', 'bestDistance', 'runs'];
    const number = new Intl.NumberFormat();
    const showTiming = document.currentScript?.hasAttribute('data-ski-timing');
    let active;

    function emptyStats() {
        return {version: 2, bestScore: 0, bestDistance: 0, runs: 0, apples: 0};
    }

    function mergeStats(saved, changes) {
        return {
            version: 2,
            bestScore: Math.max(saved.bestScore, changes.bestScore),
            bestDistance: Math.max(saved.bestDistance, changes.bestDistance),
            runs: saved.runs + changes.runs,
            apples: (saved.apples ?? 0) + changes.apples
        };
    }

    function createStore(userId, notice) {
        const key = 'buddy-ski-away:' + userId;
        const store = window.MiniGameSave.open(key, value => {
            if (!value || !statFields.every(field => Number.isSafeInteger(value[field]) && value[field] >= 0)) return false;
            return value.version === 1 ||
                (value.version === 2 && Number.isSafeInteger(value.apples) && value.apples >= 0);
        });
        let saved = emptyStats();
        let pending = emptyStats();

        function accept(result) {
            if (result.changed) saved = result.value || emptyStats();
            notice.textContent = result.blocked ?
                'The local ski save could not be read. New records are kept for this visit.' :
                'Local saving is unavailable. New records are kept for this visit.';
            notice.hidden = !result.blocked && !result.unavailable;
        }

        function refresh() {
            accept(store.refresh());
        }

        function flush() {
            refresh();
            if (!pending.runs) return;
            // The shared helper reports changes before writing, so rebase our totals once.
            for (let attempt = 0; attempt < 2; attempt++) {
                const merged = mergeStats(saved, pending);
                const result = store.save(merged);
                accept(result);
                if (result.changed) continue;
                if (!result.blocked && !result.unavailable) {
                    saved = merged;
                    pending = emptyStats();
                }
                break;
            }
        }

        refresh();
        return {
            key,
            refresh: flush,
            stats: () => mergeStats(saved, pending),
            record(run) {
                const totals = engine.totals(run);
                pending = mergeStats(pending, {bestScore: totals.score, bestDistance: totals.distance, runs: 1, apples: run.apples});
                flush();
            }
        };
    }

    function createRenderer(canvas, context, redraw) {
        const images = {};
        const particles = [];
        let width = 0;
        let height = 0;
        let scale = 1;
        let inputScale = 1;
        let offset = 0;
        let anchor = 0;
        let snowPattern;
        let trick = null;
        const snowRow = 39;
        const snowTileHeight = snowRow * 12;
        const touchScreen = window.matchMedia('(pointer: coarse)');

        for (const [type, sprite] of Object.entries(sprites)) {
            if (!sprite.src) continue;
            const image = new Image();
            image.onload = redraw;
            image.src = sprite.src;
            images[type] = image;
        }

        function resize() {
            const box = canvas.getBoundingClientRect();
            if (!box.width || !box.height) return false;
            const maxDpr = touchScreen.matches ? 1.5 : 2;
            const pixelBudget = touchScreen.matches ? Math.sqrt(600000 / (box.width * box.height)) : Infinity;
            const dpr = Math.min(window.devicePixelRatio || 1, maxDpr, pixelBudget);
            const pixelsWide = Math.max(1, Math.round(box.width * dpr));
            const pixelsHigh = Math.max(1, Math.round(box.height * dpr));
            scale = Math.min(pixelsWide / config.width, pixelsHigh / 270);
            inputScale = scale * box.width / pixelsWide;
            if (width && canvas.width === pixelsWide && canvas.height === pixelsHigh) return false;
            if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
            if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
            width = pixelsWide / scale;
            height = pixelsHigh / scale;
            offset = (width - config.width) / 2;
            anchor = Math.round(Math.min(height * 0.29, 116));
            context.setTransform(scale, 0, 0, scale, 0, 0);
            context.imageSmoothingEnabled = false;
            snowPattern = makeSnowPattern();
            return true;
        }

        function rect(color, x, y, w, h) {
            context.fillStyle = color;
            context.fillRect(Math.round(x), Math.round(y), w, h);
        }

        function shadow(x, y, radius) {
            rect('#c5dfec', x - radius, y - 3, radius * 2, 6);
            rect('#c5dfec', x - radius + 3, y - 5, radius * 2 - 6, 10);
        }

        function drawSprite(type, x, y) {
            const sprite = sprites[type];
            const size = sprite.size;
            const image = images[type];
            if (image && image.complete && image.naturalWidth) {
                context.drawImage(image, Math.round(x - size / 2), Math.round(y - size + 4), size, size);
                return;
            }
            if (type === 'ramp') {
                rect('#a1c1d3', x - 18, y - 11, 36, 14);
                rect('#477a95', x - 18, y - 1, 36, 4);
                rect('#effaff', x - 15, y - 12, 30, 7);
                rect('#edb652', x - 12, y - 9, 24, 2);
            } else if (type === 'pine' || type === 'christmasTree') {
                rect('#80624e', x - 3, y - 13, 6, 16);
                for (let layer = 0; layer < 3; layer++) {
                    const w = 10 + layer * 8;
                    const top = y - 43 + layer * 10;
                    rect(sprite.color, x - w / 2, top, w, 14);
                    rect('#edf8fd', x - w / 2 + 2, top, w - 4, 3);
                }
            } else if (type === 'apple') {
                rect(sprite.color, x - 7, y - 12, 14, 11);
                rect('#e96b65', x - 4, y - 13, 8, 4);
                rect('#41774a', x, y - 16, 5, 4);
            } else {
                const half = Math.round(size * 0.39);
                const tall = type === 'buddy' || type === 'bumble' || type === 'snowman';
                const top = y - (tall ? half * 2 : half);
                rect(sprite.color, x - half, top + 4, half * 2, y - top - 2);
                rect(type === 'buddy' ? '#c39156' : '#daedf5', x - half + 4, top, half * 2 - 8, 5);
                if (tall) {
                    rect('#274154', x - 6, top + 9, 3, 3);
                    rect('#274154', x + 3, top + 9, 3, 3);
                }
            }
        }

        function makeSnowPattern() {
            // Paint the texture once at logical resolution, then scroll it as a single fill.
            const tile = document.createElement('canvas');
            tile.width = Math.ceil(width);
            tile.height = snowTileHeight;
            const texture = tile.getContext('2d', {alpha: false});
            if (!texture) return null;
            texture.fillStyle = '#eaf5fa';
            texture.fillRect(0, 0, tile.width, tile.height);
            texture.fillStyle = '#f5fbfe';
            texture.fillRect(Math.round(offset + 6), 0, config.width - 12, tile.height);
            for (let x = -1; x <= 7; x++) {
                const baseX = offset + x * 57;
                for (let row = 0; row * snowRow < tile.height; row++) {
                    const shift = ((row * 17 + x * 31) % 29 + 29) % 29;
                    const y = (snowTileHeight + row * snowRow + (x % 3) * 9) % snowTileHeight;
                    const markX = Math.round(baseX + shift);
                    texture.fillStyle = x < 0 || x > 5 ? '#d5eaf4' : '#e3f1f7';
                    texture.fillRect(markX, y, 10 + shift % 8, 2);
                    texture.fillStyle = '#fff';
                    texture.fillRect(markX + 3, y + 3, 5, 2);
                }
            }
            return context.createPattern(tile, 'repeat-y');
        }

        function drawSlope(distance) {
            const scroll = (anchor - distance) % snowTileHeight;
            context.fillStyle = snowPattern || '#f5fbfe';
            context.translate(0, scroll);
            context.fillRect(0, -scroll, Math.ceil(width), Math.ceil(height));
            context.translate(0, -scroll);
        }

        function drawBumbleTracks(chase) {
            const depth = Math.min(anchor - 12, Math.max(38, anchor - chase.gap + 16));
            const steps = Math.max(1, Math.floor(depth / 10));
            const progress = 1 - chase.warning / config.bumble.warningDuration;
            const visible = Math.min(steps, 1 + Math.floor(progress * steps));
            for (let i = 0; i < visible; i++) {
                const foot = i % 2 ? -4 : 4;
                const x = offset + chase.x + foot + chase.approachSide * (steps - 1 - i) * 4;
                const y = i * 10 + 4;
                rect('#7293a9', x - 3, y, 6, 5);
                rect('#7293a9', x - 2, y + 5, 4, 3);
            }
        }

        function drawBuddy(run, x) {
            const altitude = engine.height(run);
            const y = anchor - altitude;
            const tilt = run.vx / config.steeringSpeed;
            const progress = trick ? 1 - run.jump / config.jumpDuration : 0;
            const pose = trick ? Math.sin(progress * Math.PI) ** 2 : 0;
            const spread = trick === 'spread' ? pose : 0;
            const twist = trick === 'twist' ? Math.sin(progress * 2 * Math.PI) * pose * 0.85 : 0;
            shadow(x, anchor + 3, 15);
            if (run.boost > 0 || run.glide > 0) {
                const trailColor = run.boost > 0 ? '#dd9a37' : '#84b9d0';
                for (let i = 0; i < 4; i++) {
                    const side = i % 2 ? 1 : -1;
                    const trailY = (run.distance + i * 9) % 28;
                    rect(trailColor, x + side * (17 + i * 3), y - trailY, 2, 3 + i);
                }
            }
            if (altitude < 1 && run.distance > 20) {
                rect('#ccdfed', x - 9 - tilt * 9, anchor - 15, 2, 17);
                rect('#ccdfed', x + 7 - tilt * 9, anchor - 15, 2, 17);
            }
            context.save();
            context.translate(Math.round(x), Math.round(y));
            context.rotate(tilt * 0.22 + twist + (run.recovery > config.recoveryDuration ? 0.4 : 0));
            if (spread > 0) {
                for (const side of [-1, 1]) {
                    context.save();
                    context.translate(side * (10 + spread * 3), 0);
                    context.rotate(-side * spread * 0.6);
                    rect('#496a81', -2, -6, 4, 16);
                    rect('#ce7460', -2, 8, 4, 4);
                    context.restore();
                }
            } else {
                rect('#496a81', -12, -6, 4, 16);
                rect('#496a81', 8, -6, 4, 16);
                rect('#ce7460', -12, 8, 4, 4);
                rect('#ce7460', 8, 8, 4, 4);
            }
            rect('#344e60', -9, -5, 6, 8);
            rect('#344e60', 3, -5, 6, 8);
            rect('#2b6667', -11, -15, 22, 13);
            if (spread > 0) {
                for (const side of [-1, 1]) {
                    context.save();
                    context.translate(side * 11, -12);
                    context.rotate(-side * spread * 1.15);
                    rect('#477f77', -2, 0, 4, 11);
                    context.restore();
                }
            } else {
                rect('#477f77', -14, -13, 4, 10);
                rect('#477f77', 10, -13, 4, 10);
            }
            drawSprite('buddy', 0, -15);
            rect('#b7445b', -10, -15, 20, 3);
            rect('#b7445b', 6, -12, 4, 6);
            context.restore();
        }

        function drawObject(object, y) {
            const x = offset + object.x;
            if (object.type === 'lanternGate' || object.type === 'levelGate') {
                const left = x - config.lanternBonus.halfWidth;
                const right = x + config.lanternBonus.halfWidth;
                const color = object.type === 'levelGate' ? '#77a9bd' :
                    object.used ? (object.passed ? '#83bcad' : '#bdd2df') : '#e9bd6c';
                for (let mark = left + 7; mark < right - 5; mark += 9) rect(color, mark, y, 5, 2);
                shadow(left, y, 7);
                shadow(right, y, 7);
                drawSprite('lantern', left, y);
                drawSprite('lantern', right, y);
                return;
            }
            const pickup = object.type === 'apple' || object.type === 'snowball';
            if (object.used && pickup) return;
            const scenery = object.type === 'scenery';
            shadow(x, y, pickup || scenery ? 7 : 13);
            drawSprite(object.art || object.type, x, y);
        }

        function drawCatch(run, progress) {
            const x = offset + run.x;
            const side = run.bumble.x < run.x ? -1 : 1;
            const lunge = Math.min(1, progress / 0.24);
            const bumbleStartX = offset + run.bumble.x;
            const bumbleX = bumbleStartX + (x + side * 25 - bumbleStartX) * lunge;
            const bumbleY = anchor - run.bumble.gap * (1 - lunge) - Math.sin(lunge * Math.PI) * 12;
            const buried = progress >= 0.24;
            if (!buried) drawBuddy(run, x);
            shadow(bumbleX, bumbleY, 18);
            drawSprite('bumble', bumbleX, bumbleY);
            if (!buried) return;

            shadow(x, anchor + 8, 22);
            rect('#a8cedf', x - 21, anchor + 1, 42, 8);
            rect('#d3ebf3', x - 17, anchor - 6, 34, 12);
            rect('#fff', x - 10, anchor - 10, 20, 8);
            for (const direction of [-1, 1]) {
                context.save();
                context.translate(x + direction * 5, anchor + 1);
                context.rotate(direction * 0.35);
                rect('#805265', -2, -16, 4, 16);
                rect('#e39676', -2, -16, 4, 5);
                context.restore();
            }
            const burst = (progress - 0.24) / 0.76;
            if (burst >= 0.94) return;
            for (let i = 0; i < 14; i++) {
                const spread = i - 6.5;
                const dx = spread * (2 + burst * 7);
                const lift = Math.sin(burst * Math.PI) * (14 + i % 4 * 7);
                const size = burst < 0.45 ? 5 - i % 3 : 3 - i % 2;
                rect(i % 2 ? '#b3d7e8' : '#fff', x + dx, anchor + 3 - lift, size, size);
            }
        }

        function consumeEvents(run) {
            for (const event of run.events) {
                if (event.type === 'escape') continue;
                const landing = event.type === 'land';
                const snowballHit = event.type === 'snowballHit';
                const color = event.type === 'apple' || event.type === 'lanternGate' ?
                    '#cf8b24' : snowballHit ? '#e7f8ff' : '#96c3d9';
                for (let i = 0; i < 8 && particles.length < 64; i++) {
                    const spread = i - 3.5;
                    particles.push({
                        x: event.x + (landing ? spread * 2 : 0),
                        y: event.y + (landing ? 5 : 0),
                        color: landing ? (i % 2 ? '#afcfdf' : '#fff') : color,
                        vx: spread * (landing ? 20 : 16),
                        vy: landing ? -8 - i % 3 * 10 : -20 - i % 3 * 19,
                        start: run.elapsed + (snowballHit ? 0.14 : 0),
                        life: landing ? 0.29 : 0.4,
                        size: landing ? 5 - i % 3 : 3
                    });
                }
            }
            run.events.length = 0;
        }

        function draw(run, distance = run.distance, skierX = run.x, catchProgress = null) {
            if (!width) return;
            if (!run.jump || catchProgress !== null || reducedMotion.matches) trick = null;
            else if (run.events.some(event => event.type === 'jump')) {
                // Cosmetic randomness stays separate from course generation and physics.
                const roll = Math.random();
                trick = roll < trickChance / 2 ? 'spread' : roll < trickChance ? 'twist' : null;
            }
            drawSlope(distance);
            const chase = run.bumble;
            if (catchProgress === null && chase && chase.warning > 0) drawBumbleTracks(chase);
            let buddyDrawn = false;
            for (const object of run.objects) {
                const y = anchor + object.y - distance;
                if (y < -12) continue;
                if (y > height + 57) break;
                if (catchProgress === null && !buddyDrawn && y >= anchor) {
                    drawBuddy(run, offset + skierX);
                    buddyDrawn = true;
                }
                drawObject(object, y);
            }
            if (catchProgress === null && !buddyDrawn) drawBuddy(run, offset + skierX);
            if (catchProgress !== null) drawCatch(run, catchProgress);
            else if (chase && chase.warning === 0) {
                const x = offset + chase.x;
                const y = anchor - chase.gap;
                if (y > -8) {
                    shadow(x, y, 18);
                    drawSprite('bumble', x, y);
                }
                const flight = (config.snowball.stumbleDuration - chase.stumble) / 0.14;
                if (flight >= 0 && flight < 1) {
                    const ballX = offset + skierX + (chase.x - skierX) * flight;
                    const ballY = anchor - chase.gap * flight - Math.sin(flight * Math.PI) * 12;
                    rect('#6da8c8', ballX - 4, ballY - 4, 8, 8);
                    rect('#f2fcff', ballX - 3, ballY - 3, 6, 5);
                }
            }

            consumeEvents(run);
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                const age = run.elapsed - p.start;
                if (age < 0) continue;
                if (age > p.life) {
                    particles.splice(i, 1);
                    continue;
                }
                const size = age < p.life / 2 ? p.size : p.size - 1;
                rect(p.color, offset + p.x + p.vx * age, anchor + p.y - distance + p.vy * age, size, size);
            }
        }

        return {
            resize, draw,
            scaleForInput: () => inputScale,
            reset() {
                particles.length = 0;
                trick = null;
            },
            stop: () => { Object.values(images).forEach(image => { image.onload = null; }); }
        };
    }

    function createTimingReadout(message) {
        const readout = document.createElement('p');
        readout.hidden = true;
        message.after(readout);
        const frames = [];
        const touches = [];
        let frameIndex = 0;
        let touchIndex = 0;
        let previousStart;

        return {
            begin() {
                readout.hidden = true;
                frames.length = 0;
                touches.length = 0;
                frameIndex = 0;
                touchIndex = 0;
                previousStart = undefined;
            },
            markTouch(time) {
                touches[touchIndex++ % 128] = time;
            },
            frame(start, eased) {
                const gap = previousStart === undefined ? 0 : start - previousStart;
                frames[frameIndex++ % 1200] = {start, gap, work: performance.now() - start, eased};
                previousStart = start;
            },
            report() {
                const gaps = frames.map(frame => frame.gap).filter(gap => gap > 0).sort((a, b) => a - b);
                if (!gaps.length) return;
                const usualGap = gaps[Math.floor(gaps.length / 2)];
                const recent = Math.min(...frames.map(frame => frame.start - frame.gap));
                const marks = touches.filter(time => time >= recent);
                const near = {gap: 0, work: 0, frames: 0, slow: 0};
                const away = {gap: 0, work: 0, frames: 0, slow: 0};
                for (const {start, gap, work} of frames) {
                    if (!gap) continue;
                    const sample = marks.some(time => time >= start - Math.max(gap, 50) &&
                        time <= start + work) ? near : away;
                    sample.frames++;
                    if (gap > usualGap * 1.5) sample.slow++;
                    sample.gap = Math.max(sample.gap, gap);
                    sample.work = Math.max(sample.work, work);
                }
                const ms = value => value ? value.toFixed(1) : '—';
                readout.textContent = `Ski timing · ${marks.length} touch events · Usual frame gap ${ms(usualGap)} ms · ` +
                    `Late frames ${near.slow}/${near.frames} near touch / ${away.slow}/${away.frames} away · Longest gap ` +
                    `${ms(near.gap)} ms near touch / ${ms(away.gap)} ms away · Game work ` +
                    `${ms(near.work)} / ${ms(away.work)} ms · Eased ${frames.filter(frame => frame.eased).length}`;
                readout.hidden = false;
            }
        };
    }

    function mount(root) {
        const ui = name => root.querySelector('[data-ski="' + name + '"]');
        const canvas = ui('canvas');
        if (!canvas) return null;
        const context = canvas.getContext('2d', {alpha: false});
        if (!context) {
            ui('message').textContent = 'This browser could not start the ski slope.';
            ui('message').hidden = false;
            ui('action').disabled = true;
            return null;
        }

        const stage = ui('stage');
        const overlay = ui('overlay');
        const action = ui('action');
        const pauseButton = ui('pause');
        const message = ui('message');
        const runSummary = ui('run-summary');
        const levelReached = ui('level-reached');
        const newBestNotice = ui('new-best');
        const timing = showTiming ? createTimingReadout(message) : null;
        const reward = ui('reward');
        const title = ui('title');
        const controls = ui('controls');
        const chaseNotice = ui('chase');
        const levelNotice = ui('level');
        const boostNotice = ui('boost');
        const distance = ui('distance');
        const best = ui('best');
        const apples = ui('apples');
        const save = createStore(root.dataset.skiUser, ui('storage'));
        const keys = new Set();
        const listeners = [];
        let run = engine.create();
        let phase = 'ready';
        let recorded = false;
        let disposed = false;
        let visible = true;
        let animation = null;
        let lastTime = null;
        let accumulated = 0;
        let previousDistance = run.distance;
        let previousX = run.x;
        let lastDrawDistance = run.distance;
        let slopeLag = 0;
        let lastTouch = -Infinity;
        let pointer = null;
        let escapeNoticeUntil = 0;
        let nextHudUpdate = 0;
        let catchStart = 0;
        let catchProgress = null;
        let newBest = false;
        const renderer = createRenderer(canvas, context, () => {
            if (!disposed && animation === null) drawCurrent();
        });

        function drawCurrent() {
            renderer.draw(run, phase === 'running' ? lastDrawDistance - slopeLag : run.distance, run.x, catchProgress);
        }

        function listen(target, event, handler, options) {
            target.addEventListener(event, handler, options);
            listeners.push(() => target.removeEventListener(event, handler, options));
        }

        function setText(element, text) {
            if (element.textContent !== text) element.textContent = text;
        }

        function renderHud() {
            const totals = engine.totals(run);
            const bestDistance = Math.max(save.stats().bestDistance, totals.distance);
            setText(distance, number.format(totals.distance) + ' m');
            setText(best, number.format(bestDistance) + ' m');
            setText(apples, number.format(run.apples));
            levelNotice.hidden = phase !== 'running' || run.elapsed >= run.levelNoticeUntil;
            if (!levelNotice.hidden) setText(levelNotice, 'Level ' + number.format(run.level));
            let warning = '';
            if (phase === 'running' && run.bumble) {
                if (run.bumble.warning > 0) warning = 'Bumble is coming!';
                else if (run.bumble.stumble > 0) warning = 'Snowball hit Bumble!';
                else if (run.bumble.snowballReady) warning = 'Snowball ready';
                else warning = 'Bumble is chasing you!';
            } else if (phase === 'running' && run.elapsed < escapeNoticeUntil) {
                warning = 'You lost Bumble!';
            }
            chaseNotice.hidden = !warning;
            setText(chaseNotice, warning);
            let boostText = '';
            const section = run.lanternSection;
            if (phase === 'running') {
                if (run.boost > 0 && run.elapsed < run.lanternBonusUntil) boostText = 'Lantern bonus!';
                else if (section && run.distance >= section.start && section.crossed < config.lanternBonus.gates) {
                    boostText = 'Slalom · ' + section.passed + '/' + config.lanternBonus.gates;
                } else if (run.boost > 0) boostText = 'Apple speed boost';
            }
            boostNotice.hidden = !boostText;
            setText(boostNotice, boostText);
        }

        function renderOverlay(text = '', showReward = false) {
            const running = phase === 'running';
            overlay.hidden = running;
            pauseButton.disabled = !running;
            stage.classList.toggle('ski-running', running);
            controls.hidden = phase !== 'ready';
            title.hidden = phase === 'ready';
            message.hidden = !text;
            newBestNotice.hidden = phase !== 'over' || !newBest;
            reward.hidden = !showReward;
            setText(runSummary, text);
            if (phase === 'ready') {
                setText(action, 'Start skiing');
            } else if (phase === 'paused') {
                setText(title, 'Run paused');
                setText(action, 'Resume skiing');
            } else if (phase === 'over') {
                setText(title, 'Bumble caught you!');
                setText(levelReached, 'Level ' + number.format(run.level) + ' reached');
                setText(action, 'Ski again');
            }
            renderHud();
        }

        function clearInput() {
            keys.clear();
            releasePointer();
        }

        function releasePointer() {
            if (!pointer) return;
            const {id, touch} = pointer;
            pointer = null;
            if (!touch && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
        }

        function stopFrame() {
            if (animation !== null) window.cancelAnimationFrame(animation);
            animation = null;
            lastTime = null;
            accumulated = 0;
            clearInput();
            document.dispatchEvent(new CustomEvent('buddySkiPlaying', {detail: false}));
        }

        function pause(focusButton = false) {
            if (phase === 'caught') {
                finishCatch(false);
                return;
            }
            if (phase !== 'running') return;
            phase = 'paused';
            stopFrame();
            renderOverlay();
            timing?.report();
            if (focusButton) action.focus({preventScroll: true});
        }

        function recordRun() {
            if (recorded || run.elapsed === 0) return;
            recorded = true;
            save.record(run);
        }

        function finishCatch(focusButton = true) {
            phase = 'over';
            stopFrame();
            catchProgress = 1;
            drawCurrent();
            const totals = engine.totals(run);
            const hits = number.format(run.obstacleHits) + (run.obstacleHits === 1 ? ' obstacle hit' : ' obstacle hits');
            const summary = number.format(totals.distance) + ' m · ' + number.format(run.apples) +
                (run.apples === 1 ? ' apple' : ' apples') + ' · ' + hits;
            renderOverlay(summary, totals.distance >= rewardDistance);
            timing?.report();
            if (focusButton && isPlayable()) action.focus({preventScroll: true});
        }

        function animateCatch(now) {
            animation = null;
            if (phase !== 'caught') return;
            if (!isPlayable()) {
                finishCatch(false);
                return;
            }
            catchProgress = Math.min(1, (now - catchStart) / catchDuration);
            if (catchProgress >= 1) {
                finishCatch();
                return;
            }
            drawCurrent();
            animation = window.requestAnimationFrame(animateCatch);
        }

        function beginCatch(now) {
            phase = 'caught';
            catchStart = now;
            catchProgress = 0;
            newBest = engine.totals(run).distance > save.stats().bestDistance;
            recordRun();
            clearInput();
            pauseButton.disabled = true;
            renderHud();
            if (reducedMotion.matches) {
                finishCatch();
                return;
            }
            drawCurrent();
            animation = window.requestAnimationFrame(animateCatch);
        }

        function isPlayable() {
            return !disposed && visible && !document.hidden && root.isConnected;
        }

        function tick(now) {
            animation = null;
            if (phase !== 'running') return;
            if (!isPlayable()) {
                pause();
                return;
            }
            const frameStart = timing ? performance.now() : 0;
            const frameGap = lastTime === null ? 0 : now - lastTime;
            accumulated += Math.min(frameGap / 1000, config.maxFrameTime);
            lastTime = now;
            const input = {
                direction: Number(keys.has('ArrowRight') || keys.has('d')) - Number(keys.has('ArrowLeft') || keys.has('a')),
                target: pointer ? pointer.target : null
            };
            while (accumulated >= config.step && !run.ended) {
                previousDistance = run.distance;
                previousX = run.x;
                engine.advance(run, input, config.step);
                accumulated -= config.step;
            }
            if (run.events.some(event => event.type === 'escape')) escapeNoticeUntil = run.elapsed + 2;
            if (run.ended) {
                beginCatch(now);
                return;
            }
            const blend = accumulated / config.step;
            const drawDistance = previousDistance + (run.distance - previousDistance) * blend;
            const pacing = touchFramePacing;
            const ease = frameGap >= pacing.lateGap && now - lastTouch <= Math.max(pacing.window, frameGap);
            if (slopeLag > 0) slopeLag *= Math.exp(-frameGap / pacing.recovery);
            if (ease) {
                // Defer at most one frame of terrain travel and blend it back over subsequent draws.
                const deferred = Math.min(frameGap - pacing.frame, pacing.frame) / frameGap;
                slopeLag = Math.max(slopeLag, (drawDistance - lastDrawDistance) * deferred);
            }
            if (slopeLag < 0.05) slopeLag = 0;
            lastDrawDistance = drawDistance;
            renderer.draw(run, drawDistance - slopeLag, previousX + (run.x - previousX) * blend);
            if (now >= nextHudUpdate) {
                renderHud();
                nextHudUpdate = now + 80;
            }
            timing?.frame(frameStart, ease);
            animation = window.requestAnimationFrame(tick);
        }

        function start() {
            if (!isPlayable() || phase === 'running' || phase === 'caught' ||
                document.querySelector('.panel.active, .modal-in, .photo-browser-in')) return;
            save.refresh();
            if (phase !== 'paused') {
                run = engine.create();
                recorded = false;
                catchProgress = null;
                escapeNoticeUntil = 0;
                renderer.reset();
            }
            previousDistance = run.distance;
            previousX = run.x;
            lastDrawDistance = run.distance;
            slopeLag = 0;
            lastTouch = -Infinity;
            phase = 'running';
            timing?.begin();
            renderOverlay();
            drawCurrent();
            canvas.focus({preventScroll: true});
            document.dispatchEvent(new CustomEvent('buddySkiPlaying', {detail: true}));
            animation = window.requestAnimationFrame(tick);
        }

        function resize() {
            if (renderer.resize()) {
                releasePointer();
                drawCurrent();
            }
        }

        function keydown(event) {
            if (phase !== 'running' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
            if (event.target.matches('input, textarea, select, [contenteditable="true"]')) return;
            if (event.key === 'Escape') {
                event.preventDefault();
                pause(true);
                return;
            }
            const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
            if (!steeringKeys.has(key)) return;
            event.preventDefault();
            keys.add(key);
        }

        function keyup(event) {
            keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
        }

        function pointerdown(event) {
            if (phase !== 'running' || pointer || event.pointerType === 'touch' || event.button !== 0 || !event.isPrimary) return;
            pointer = {id: event.pointerId, touch: false, start: event.clientX, x: null, target: null};
            canvas.setPointerCapture(event.pointerId);
        }

        function steerTo(clientX) {
            const scale = renderer.scaleForInput();
            if (!scale) return;
            if (pointer.x === null) {
                const delta = clientX - pointer.start;
                if (Math.abs(delta) < touchDragThreshold) return;
                // Start a new drag from Buddy's current position, after any release momentum.
                pointer.start += Math.sign(delta) * touchDragThreshold;
                pointer.x = run.x;
            }
            const movement = (clientX - pointer.start) * config.dragSensitivity / scale;
            const target = pointer.x + movement;
            pointer.target = Math.max(config.edge, Math.min(config.width - config.edge, target));
        }

        listen(action, 'click', start);
        listen(pauseButton, 'click', () => pause(true));
        listen(root, 'contextmenu', event => event.preventDefault());
        listen(canvas, 'pointerdown', pointerdown);
        listen(canvas, 'pointermove', event => {
            if (pointer && !pointer.touch && event.pointerId === pointer.id) steerTo(event.clientX);
        });
        for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            listen(canvas, event, input => {
                if (pointer && !pointer.touch && input.pointerId === pointer.id) releasePointer();
            });
        }
        function markTouch() {
            if (phase !== 'running') return;
            lastTouch = performance.now();
            timing?.markTouch(lastTouch);
        }

        function changedSteeringTouch(event) {
            if (!pointer?.touch) return;
            for (let i = 0; i < event.changedTouches.length; i++) {
                const touch = event.changedTouches[i];
                if (touch.identifier === pointer.id) return touch;
            }
        }

        listen(canvas, 'touchstart', event => {
            if (phase !== 'running') return;
            // Cancel the browser's long-press gesture on the active slope.
            markTouch();
            if (event.cancelable) event.preventDefault();
            const touch = event.changedTouches[0];
            if (!pointer && touch) pointer = {id: touch.identifier, touch: true, start: touch.clientX, x: null, target: null};
        }, {passive: false});
        listen(canvas, 'touchmove', event => {
            if (phase !== 'running') return;
            // Framework7 uses native touch events for edge swipe-back.
            event.f7PreventSwipeBack = true;
            const touch = changedSteeringTouch(event);
            if (touch) steerTo(touch.clientX);
        }, {passive: true});
        for (const event of ['touchend', 'touchcancel']) {
            listen(canvas, event, input => {
                markTouch();
                if (changedSteeringTouch(input)) releasePointer();
            }, {passive: true});
        }
        listen(document, 'keydown', keydown);
        listen(document, 'keyup', keyup);
        listen(document, 'visibilitychange', () => { if (document.hidden) pause(); });
        for (const event of ['panel:open', 'modal:open', 'popup:open', 'actions:open', 'popover:open', 'picker:open', 'loginscreen:open']) {
            listen(document, event, () => pause());
        }
        listen(window, 'blur', () => pause());
        listen(window, 'pagehide', event => {
            pause();
            if (!event.persisted) recordRun();
        });
        listen(window, 'storage', event => {
            if (event.key === save.key || event.key === null) {
                save.refresh();
                renderHud();
            }
        });
        listen(window, 'resize', resize);

        const sizing = window.ResizeObserver ? new ResizeObserver(resize) : null;
        if (sizing) sizing.observe(stage);
        const viewport = window.IntersectionObserver ? new IntersectionObserver(entries => {
            visible = entries[0].isIntersecting;
            if (!visible) pause();
        }) : null;
        if (viewport) viewport.observe(stage);
        resize();
        renderOverlay();

        return {
            root,
            stop() {
                if (disposed) return;
                disposed = true;
                stopFrame();
                recordRun();
                if (sizing) sizing.disconnect();
                if (viewport) viewport.disconnect();
                renderer.stop();
                listeners.forEach(remove => remove());
                stage.classList.remove('ski-running');
            }
        };
    }

    function stop() {
        if (!active) return;
        active.stop();
        active = null;
    }

    function enter(page) {
        if (page.name !== 'buddy-ski-away' || !page.container.closest('.view-main')) return;
        if (active && active.root === page.container) return;
        stop();
        active = mount(page.container);
    }

    document.addEventListener('pageInit', event => {
        const page = event.detail.page;
        if (page.from !== 'left') enter(page);
    });
    document.addEventListener('pageBeforeAnimation', event => {
        const page = event.detail.page;
        if (!page.container.closest('.view-main')) return;
        if (page.name === 'buddy-ski-away') enter(page);
        else stop();
    });
    for (const event of ['pageBack', 'pageBeforeRemove']) {
        document.addEventListener(event, e => {
            if (active && active.root === e.detail.page.container) stop();
        });
    }
}());
