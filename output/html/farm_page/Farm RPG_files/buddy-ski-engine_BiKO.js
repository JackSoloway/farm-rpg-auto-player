(function (root, factory) {
    'use strict';
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.BuddySkiEngine = factory();
}(typeof window !== 'undefined' ? window : this, function () {
    'use strict';

    // Positions are in slope units. Speeds and durations are per second.
    const config = {
        width: 360,
        edge: 16,
        skierRadius: 7,
        step: 1 / 120,
        maxFrameTime: 0.1,
        startSpeed: 125,
        maxSpeed: 300,
        acceleration: 10,
        steeringSpeed: 355,
        steeringResponse: 13,
        dragSensitivity: 1.2,
        difficultyDistance: 6000,
        metresPerUnit: 0.2,
        pointsPerMetre: 1,
        checkpoint: {metres: 1000, pairs: 6, pairSpacing: 64, approach: 140, exit: 90, noticeDuration: 2.2},
        lanes: [40, 96, 152, 208, 264, 320],
        rowSpacing: 82,
        hardestRowSpacing: 62,
        obstacleDensity: 0.165,
        hardestObstacleDensity: 0.315,
        christmasTreeRate: 0.08,
        rockVariants: {log: 0.30, glacierstone: 0.18},
        scenery: {markerInset: 11, minecartInset: 22, minecartChance: 0.18, candyCaneChance: 0.55, snowballBagChance: 0.4},
        stretches: [
            {type: 'open', rows: [8, 11], density: 0.68, maxHazards: 1, obstacles: ['rock', 'snowman', 'drift']},
            {type: 'grove', rows: [10, 14], density: 0.85, maxHazards: 2, obstacles: ['pine', 'pine', 'rock']},
            {type: 'ramps', rows: [11, 15], density: 0.65, maxHazards: 1, obstacles: ['drift', 'rock', 'snowman']}
        ],
        groveBendRows: 3,
        groveOverlapRows: 2,
        grovePath: {chance: 0.4, firstRow: 3, rows: 4, edgeOffset: 60},
        rampIntervalRows: 5,
        rampLandingRows: 4,
        pickupClearance: 28,
        apple: {
            firstDistance: [430, 520],
            nextDistance: [760, 1050],
            riskyChance: 0.65,
            riskyOffset: 39,
            treeGap: 31,
            duration: 3,
            speedMultiplier: 1.3
        },
        snowball: {offset: 38, throwGap: 36, throwWidth: 44, stumbleDuration: 1, stumbleSpeedRatio: 0.58},
        lanternBonus: {
            firstDistance: 1100,
            nextDistance: [3800, 5700],
            gates: 3,
            firstRow: 1,
            rowInterval: 2,
            offset: 36,
            halfWidth: 29,
            duration: 1.5
        },
        obstacleSpread: 13,
        rampObstacleSpacing: 0.64,
        firstRow: 150,
        generationAhead: 650,
        keepBehind: 210,
        jumpDuration: 0.68,
        jumpHeight: 46,
        glide: {duration: 0.9, speedBonus: 0.12},
        crashDuration: 0.72,
        crashSpeedFactor: 0.39,
        recoveryDuration: 0.48,
        bumble: {
            firstDistance: [2700, 3700],
            nextDistance: [3600, 5700],
            warningDuration: 1.6,
            startGap: 75,
            speedRatio: 0.85,
            lateSpeedRatio: 1.03,
            speedProgression: [3600, 8000],
            steeringSpeed: 170,
            steeringResponse: 6,
            escapeGap: 255,
            maxDuration: 10,
            catchRadius: 16,
            quietDistance: 1200
        },
        objects: {
            pine: {halfWidth: 12, halfDepth: 9, clearance: Infinity},
            rock: {halfWidth: 14, halfDepth: 10, clearance: 13},
            log: {halfWidth: 16, halfDepth: 9, clearance: 10},
            snowman: {halfWidth: 12, halfDepth: 9, clearance: 27},
            drift: {halfWidth: 17, halfDepth: 9, clearance: 9},
            ramp: {halfWidth: 16, halfDepth: 8},
            apple: {halfWidth: 12, halfDepth: 10},
            snowball: {halfWidth: 12, halfDepth: 10}
        }
    };
    const quietStretch = {type: 'quiet', density: 0, maxHazards: 0, obstacles: []};
    const levelSpacing = config.checkpoint.metres / config.metresPerUnit;

    function clamp(value, minimum, maximum) {
        return Math.max(minimum, Math.min(maximum, value));
    }

    function pickRange(random, range) {
        return range[0] + random() * (range[1] - range[0]);
    }

    function create(random = Math.random) {
        const run = {
            random, distance: 0, x: config.width / 2, vx: 0, pace: config.startSpeed,
            apples: 0, obstacleHits: 0, elapsed: 0, jump: 0, clearedObstacle: false,
            recovery: 0, boost: 0, glide: 0, ended: false, lanternBonusUntil: 0,
            objects: [], events: [], nextRow: config.firstRow, quietUntil: 0,
            safeLane: 2, overlapLane: 3, overlapRows: config.groveOverlapRows,
            stretchIndex: config.stretches.length - 1, stretchRow: 0, stretchLength: 0, bumble: null,
            lanternSection: null, nextLanternSection: config.lanternBonus.firstDistance,
            nextCheckpoint: levelSpacing, checkpointPair: 0, level: 1, levelNoticeUntil: config.checkpoint.noticeDuration,
            nextBumble: pickRange(random, config.bumble.firstDistance),
            nextApple: pickRange(random, config.apple.firstDistance)
        };
        generate(run);
        return run;
    }

    function nextStretch(run) {
        run.stretchIndex = (run.stretchIndex + 1) % config.stretches.length;
        const stretch = config.stretches[run.stretchIndex];
        run.stretchRow = 0;
        run.stretchLength = Math.floor(pickRange(run.random, stretch.rows));
        const side = run.random() < 0.5 ? -1 : 1;
        run.bendDirection = side;
        run.rampLane = run.safeLane + side;
        run.grovePath = stretch.type === 'grove' && run.random() < config.grovePath.chance;
        const stretchEnd = run.nextRow + run.stretchLength * config.rowSpacing;
        run.lanternStretch = stretch.type === 'open' && !run.bumble &&
            run.nextRow >= run.nextLanternSection && stretchEnd < run.nextBumble &&
            stretchEnd < run.nextCheckpoint - config.checkpoint.approach;
        if (run.lanternStretch) {
            run.lanternSection = {start: run.nextRow, crossed: 0, passed: 0};
            run.nextLanternSection = run.nextRow + pickRange(run.random, config.lanternBonus.nextDistance);
        }
    }

    function generate(run) {
        const horizon = run.distance + config.generationAhead;
        while (run.nextRow <= horizon) {
            const checkpoint = config.checkpoint;
            if (run.nextRow >= run.nextCheckpoint - checkpoint.approach) {
                const y = run.nextCheckpoint + run.checkpointPair * checkpoint.pairSpacing;
                if (y > horizon) break;
                run.objects.push({type: 'levelGate', x: config.lanes[run.safeLane], y});
                run.checkpointPair++;
                if (run.checkpointPair === checkpoint.pairs) {
                    run.nextCheckpoint += levelSpacing;
                    run.checkpointPair = 0;
                    run.nextRow = y + checkpoint.exit;
                } else {
                    run.nextRow = y + checkpoint.pairSpacing;
                }
                continue;
            }
            const quiet = run.nextRow < run.quietUntil;
            if (!quiet && run.stretchRow === run.stretchLength) nextStretch(run);
            const stretch = quiet ? quietStretch : config.stretches[run.stretchIndex];
            const grove = stretch.type === 'grove';
            const ramps = stretch.type === 'ramps';
            const lanternStretch = !quiet && run.lanternStretch;
            const path = config.grovePath;
            const pathRow = grove && run.grovePath &&
                run.stretchRow >= path.firstRow && run.stretchRow < path.firstRow + path.rows;
            const rowsLeft = run.stretchLength - run.stretchRow - 1;
            const difficulty = clamp(run.nextRow / config.difficultyDistance, 0, 1);
            const spacing = config.rowSpacing + (config.hardestRowSpacing - config.rowSpacing) * difficulty;
            const density = stretch.density * (config.obstacleDensity +
                (config.hardestObstacleDensity - config.obstacleDensity) * difficulty);
            if (grove && run.stretchRow % config.groveBendRows === 1 && rowsLeft >= config.groveOverlapRows) {
                // Keep both lanes open through the turn, including at boosted top speed.
                if (run.safeLane + run.bendDirection < 1 || run.safeLane + run.bendDirection > config.lanes.length - 2) {
                    run.bendDirection *= -1;
                }
                run.overlapLane = run.safeLane;
                run.overlapRows = config.groveOverlapRows;
                run.safeLane += run.bendDirection;
            }

            let snowballLane = -1;
            const openLane = lane => lane === run.safeLane || lane === snowballLane ||
                (run.overlapRows > 0 && lane === run.overlapLane) || (ramps && lane === run.rampLane);
            let christmasSide = 0;
            function add(type, x, y = run.nextRow, art) {
                if (type === 'rock') {
                    const roll = run.random();
                    if (roll < config.rockVariants.log) type = 'log';
                    else if (roll < config.rockVariants.log + config.rockVariants.glacierstone) art = 'glacierstone';
                }
                if (type === 'pine' && run.random() < config.christmasTreeRate) {
                    art = 'christmasTree';
                    christmasSide = x < config.width / 2 ? -1 : 1;
                }
                const object = {type, x, y, used: false};
                if (art) object.art = art;
                run.objects.push(object);
                return object;
            }
            function scenery(art, side, distance, inset = config.scenery.markerInset) {
                const x = side < 0 ? inset : config.width - inset;
                add('scenery', x, run.nextRow + distance, art);
            }
            const safeX = config.lanes[run.safeLane];
            const rampX = config.lanes[run.rampLane];
            const bonus = config.lanternBonus;
            const gateIndex = (run.stretchRow - bonus.firstRow) / bonus.rowInterval;
            const gateRow = lanternStretch && Number.isInteger(gateIndex) && gateIndex >= 0 && gateIndex < bonus.gates;
            const gateX = gateRow ? safeX + (gateIndex % 2 ? -1 : 1) * run.bendDirection * bonus.offset : safeX;
            if (gateRow) add('lanternGate', gateX).section = run.lanternSection;
            const hasRamp = ramps && run.stretchRow % config.rampIntervalRows === 1 && rowsLeft >= config.rampLandingRows;
            if (hasRamp) add('ramp', rampX);

            let treeLane = -1;
            // Wait until the grove's approach straightens before putting an apple beside a tree.
            const appleDue = run.nextRow >= run.nextApple && (!grove || !run.overlapRows || !rowsLeft);
            if (appleDue) {
                const risky = grove && !pathRow && !run.overlapRows && rowsLeft > 0 && run.random() < config.apple.riskyChance;
                const side = run.bendDirection;
                const appleX = risky ? safeX + side * config.apple.riskyOffset : gateX;
                add('apple', appleX);
                if (risky) {
                    treeLane = run.safeLane + side;
                    add('pine', appleX + side * config.apple.treeGap);
                }
                run.nextApple = run.nextRow + pickRange(run.random, config.apple.nextDistance);
            } else if (run.bumble?.snowball === null && !run.overlapRows && !hasRamp) {
                // Reserve one side pickup for each chase, clear of the hazards in its row.
                const side = ramps && run.safeLane + run.bendDirection === run.rampLane ?
                    -run.bendDirection : run.bendDirection;
                snowballLane = run.safeLane + side;
                run.bumble.snowball = add('snowball', safeX + side * config.snowball.offset);
            }
            if (pathRow) {
                const overlapX = run.overlapRows ? config.lanes[run.overlapLane] : safeX;
                add('pine', Math.min(safeX, overlapX) - path.edgeOffset);
                add('pine', Math.max(safeX, overlapX) + path.edgeOffset);
            } else if (grove && treeLane < 0 && run.stretchRow % 2 === 0) {
                const side = openLane(run.safeLane - run.bendDirection) ? run.bendDirection : -run.bendDirection;
                treeLane = run.safeLane + side;
                add('pine', config.lanes[treeLane]);
            }

            let hazards = pathRow || lanternStretch ? stretch.maxHazards : treeLane < 0 ? 0 : 1;
            const firstLane = quiet || pathRow || lanternStretch ? 0 : Math.floor(run.random() * config.lanes.length);
            for (let i = 0; i < config.lanes.length && hazards < stretch.maxHazards; i++) {
                const lane = (i + firstLane) % config.lanes.length;
                if (openLane(lane) || lane === treeLane) continue;
                if (run.random() >= density) continue;
                const type = stretch.obstacles[Math.floor(run.random() * stretch.obstacles.length)];
                const x = config.lanes[lane] + (run.random() * 2 - 1) * config.obstacleSpread;
                add(type, x);
                hazards++;
            }
            if (grove && run.stretchRow === 0) {
                scenery('lantern', run.bendDirection, 12);
                if (run.random() < config.scenery.snowballBagChance) scenery('snowballBag', run.bendDirection, 30);
            } else if (christmasSide && run.random() < config.scenery.candyCaneChance) {
                scenery('candyCane', christmasSide, 20);
            } else if (stretch.type === 'open' && run.stretchRow === 4 && run.random() < config.scenery.minecartChance) {
                scenery('minecart', run.bendDirection, 20, config.scenery.minecartInset);
            }
            // A separate ramp lane keeps the main route clear even if the player skips the jump.
            if (hasRamp) add('rock', rampX, run.nextRow + spacing * config.rampObstacleSpacing);
            run.nextRow += spacing;
            if (!quiet) run.stretchRow++;
            run.overlapRows = Math.max(0, run.overlapRows - 1);
        }
        let expired = 0;
        while (expired < run.objects.length && run.objects[expired].y < run.distance - config.keepBehind) expired++;
        if (expired) run.objects.splice(0, expired);
    }

    function height(run) {
        const progress = run.jump / config.jumpDuration;
        return 4 * config.jumpHeight * progress * (1 - progress);
    }

    function crossLanternGate(run, gate, distanceBefore, xBefore) {
        if (gate.y <= distanceBefore || gate.y > run.distance) return;
        const fraction = (gate.y - distanceBefore) / (run.distance - distanceBefore);
        const crossingX = xBefore + (run.x - xBefore) * fraction;
        const bonus = config.lanternBonus;
        const section = gate.section;
        gate.used = true;
        gate.passed = Math.abs(crossingX - gate.x) <= bonus.halfWidth - config.skierRadius;
        section.crossed++;
        if (!gate.passed) return;
        section.passed++;
        run.events.push({type: 'lanternGate', x: crossingX, y: gate.y});
        if (section.passed === bonus.gates) {
            run.boost += bonus.duration;
            run.lanternBonusUntil = run.elapsed + run.boost;
        }
    }

    function collide(run, previousDistance, previousX) {
        const altitude = height(run);
        for (const object of run.objects) {
            if (object.y > run.distance + 25) break;
            if (object.used || object.type === 'scenery' || object.type === 'levelGate') continue;
            if (object.type === 'lanternGate') {
                crossLanternGate(run, object, previousDistance, previousX);
                continue;
            }
            const shape = config.objects[object.type];
            if (Math.abs(object.y - run.distance) > shape.halfDepth + config.skierRadius ||
                Math.abs(object.x - run.x) > shape.halfWidth + config.skierRadius) continue;

            if (object.type === 'ramp') {
                if (run.jump || run.recovery > config.recoveryDuration) continue;
                run.jump = config.jumpDuration;
                run.clearedObstacle = false;
                run.events.push({type: 'jump', x: run.x, y: run.distance});
            } else if (object.type === 'apple') {
                if (altitude > config.pickupClearance || run.recovery > config.recoveryDuration) continue;
                run.apples++;
                run.boost = Math.max(run.boost, config.apple.duration);
                run.events.push({type: 'apple', x: object.x, y: object.y});
            } else if (object.type === 'snowball') {
                if (run.bumble?.snowball !== object || altitude > config.pickupClearance ||
                    run.recovery > config.recoveryDuration) continue;
                run.bumble.snowballReady = true;
                run.events.push({type: 'snowballPickup', x: object.x, y: object.y});
            } else {
                if (altitude >= shape.clearance) {
                    // Count crossing the obstacle itself, rather than an airborne near miss.
                    if (run.jump > 0 && previousDistance < object.y && run.distance >= object.y) {
                        run.clearedObstacle = true;
                    }
                    continue;
                }
                if (run.recovery) continue;
                run.obstacleHits++;
                run.recovery = config.crashDuration + config.recoveryDuration;
                run.jump = 0;
                run.clearedObstacle = false;
                run.boost = 0;
                run.glide = 0;
                run.events.push({type: 'crash', x: run.x, y: run.distance});
            }
            object.used = true;
        }
    }

    function updateBumble(run, speed, dt) {
        const rules = config.bumble;
        if (!run.bumble && run.distance >= run.nextBumble) {
            const checkpoint = config.checkpoint;
            const nearestLevel = Math.round(run.distance / levelSpacing) * levelSpacing;
            const checkpointEnd = nearestLevel + (checkpoint.pairs - 1) * checkpoint.pairSpacing + checkpoint.exit;
            if (nearestLevel > 0 && run.distance >= nearestLevel - checkpoint.approach && run.distance < checkpointEnd) return;
            const side = run.random() < 0.5 ? -1 : 1;
            run.bumble = {
                warning: rules.warningDuration, time: 0, gap: rules.startGap, vx: 0,
                snowball: null, snowballReady: false, stumble: 0,
                approachSide: side,
                x: clamp(run.x + side * 72, config.edge, config.width - config.edge)
            };
        }
        const chase = run.bumble;
        if (!chase) return;
        if (chase.warning > 0) {
            chase.warning = Math.max(0, chase.warning - dt);
            return;
        }
        chase.time += dt;
        const targetVx = clamp((run.x - chase.x) * rules.steeringResponse, -rules.steeringSpeed, rules.steeringSpeed);
        chase.vx += (targetVx - chase.vx) * Math.min(1, rules.steeringResponse * dt);
        chase.x = clamp(chase.x + chase.vx * dt, config.edge, config.width - config.edge);
        const [progressionStart, progressionEnd] = rules.speedProgression;
        const progress = clamp((run.distance - progressionStart) / (progressionEnd - progressionStart), 0, 1);
        const speedRatio = rules.speedRatio + (rules.lateSpeedRatio - rules.speedRatio) * progress;
        const snowball = config.snowball;
        const lateralGap = Math.abs(chase.x - run.x);
        const normalGap = chase.gap + (speed - run.pace * speedRatio) * dt;
        if (chase.snowballReady && Math.min(chase.gap, normalGap) <= snowball.throwGap && lateralGap <= snowball.throwWidth) {
            chase.snowballReady = false;
            chase.stumble = snowball.stumbleDuration;
            run.events.push({type: 'snowballHit', x: chase.x, y: run.distance - chase.gap});
        }
        const stumbling = chase.stumble > 0;
        const chaseSpeed = run.pace * speedRatio * (stumbling ? snowball.stumbleSpeedRatio : 1);
        chase.gap = Math.max(4, chase.gap + (speed - chaseSpeed) * dt);
        chase.stumble = Math.max(0, (chase.stumble ?? 0) - dt);
        if (!stumbling && chase.gap < rules.catchRadius && lateralGap < rules.catchRadius && height(run) < 20) {
            run.ended = true;
        } else if (chase.gap >= rules.escapeGap || chase.time >= rules.maxDuration) {
            if (chase.snowball) chase.snowball.used = true;
            run.bumble = null;
            // Leave terrain already drawn in front of Buddy in place.
            run.quietUntil = run.nextRow + rules.quietDistance;
            run.nextBumble = Math.max(run.quietUntil, run.distance + pickRange(run.random, rules.nextDistance));
            run.events.push({type: 'escape', x: run.x, y: run.distance});
        }
    }

    function advance(run, input, dt) {
        if (run.ended) return;
        run.elapsed += dt;
        const wasJumping = run.jump > 0;
        run.jump = Math.max(0, run.jump - dt);
        const landed = wasJumping && !run.jump;
        const clearedObstacle = landed && run.clearedObstacle;
        if (landed) run.clearedObstacle = false;
        run.recovery = Math.max(0, run.recovery - dt);
        const crashed = run.recovery > config.recoveryDuration;
        const limit = config.steeringSpeed * (crashed ? 0.48 : 1);
        const desired = input.target === null ? input.direction * limit :
            clamp((input.target - run.x) * config.steeringResponse, -limit, limit);
        const previousX = run.x;
        run.vx += (desired - run.vx) * Math.min(1, config.steeringResponse * dt);
        run.x = clamp(run.x + run.vx * dt, config.edge, config.width - config.edge);

        run.pace = Math.min(config.maxSpeed, run.pace + config.acceleration * dt);
        const boostMultiplier = run.boost > 0 ? config.apple.speedMultiplier : 1;
        const glideBonus = run.glide > 0 ? config.glide.speedBonus : 0;
        const speed = run.pace * (boostMultiplier + glideBonus) * (crashed ? config.crashSpeedFactor : 1);
        const previousDistance = run.distance;
        run.distance += speed * dt;
        const level = Math.floor(run.distance / levelSpacing) + 1;
        if (level > run.level) {
            run.level = level;
            run.levelNoticeUntil = run.elapsed + config.checkpoint.noticeDuration;
        }
        run.boost = Math.max(0, run.boost - dt);
        run.glide = Math.max(0, run.glide - dt);
        generate(run);
        collide(run, previousDistance, previousX);
        if (landed && run.recovery <= config.recoveryDuration) {
            if (clearedObstacle) run.glide = config.glide.duration;
            run.events.push({type: 'land', x: run.x, y: run.distance});
        }
        updateBumble(run, speed, dt);
    }

    function totals(run) {
        const distance = Math.floor(run.distance * config.metresPerUnit);
        return {distance, score: distance * config.pointsPerMetre};
    }

    return {config, create, advance, height, totals};
}));
