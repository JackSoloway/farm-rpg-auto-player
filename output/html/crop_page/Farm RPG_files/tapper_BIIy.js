(function () {
    'use strict';
    var active = null;
    var thresholds = [0, 200, 500, 900, 1400, 2000, 2700, 3500, 4400, 5400, 6500, 7700, 9000, 11000, 13000, 16000, 20000, 25000, 35000, 50000, 55000, 65000, 75000, 85000, 100000, 125000, 150000, 175000, 200000, 250000, 300000, 400000, 500000, 750000, 1000000, 1500000, 2000000, 2500000, 3000000, 3500000, 4000000, 4500000, 5000000, 6000000, 7000000, 8000000, 9000000, 10000000, 25000000, 50000000];
    var words = ['Tap Me', 'Tippy Tap', 'Tap E Yoka', 'Please Tap', 'Tap Dance', 'Tap Machine', 'Tap-a-doodle-doo', 'Gently please', 'Very professional', 'Boop Department', 'Certified Button', 'You rang?', 'Tap potato here', 'Small button. Big dreams.', 'Corn RPG', 'Tap for corn', 'Buddy believes in you', 'Certified Corn Button'];
    var messages = ['Your Ninja skills have increased. Your potato is proud.', 'Your tapping skills have increased. Your socks remain unchanged.', 'Your tapping has been reviewed. Rating: tap.', 'The button has filed a noise complaint.', 'A nearby hamster nods approvingly.', 'What is a tap anyways?', 'Your taps are very important. Probably.', 'The Council of Buttons thanks you.', 'You have been promoted to Assistant Button Pokeologist.', 'Somewhere, a potato believes in you.', 'Please keep all elbows inside the adventure.', 'The button would wave, but it has no arms.', 'Buddy says you are doing great. The corn agrees.', 'Welcome to Corn RPG. The plot is mostly kernels.', 'Buddy brought corn for the snack break. He remembered extra butter.'];
    var lateMessages = ['I have a very important secret. I forgot it.', 'The Void says hello. It also says bring snacks.', 'Behind every great tap is a slightly confused finger.', 'Do you know who I am? Neither do I. Keep tapping.', 'The hamsters have requested a larger break room.', 'Corn RPG has entered its buttered era.', 'Buddy has planted corn in the Void. We are calling this agricultural research.'];
    var milestones = [
        [10, 'Probably Has Fingers'], [100, 'Apprentice Button Botherer'],
        [500, 'The Potato Is Proud'], [1000, 'Certified Tapologist'],
        [2500, 'Honorary Hamster'], [5000, 'Regional Manager of Boops'],
        [10000, 'The Button Knows Your Name'], [25000, 'A Very Important Finger'],
        [50000, 'The Council Has Ordered You a Tiny Trophy']
    ];
    var voidDialogue = [
        "I have waited a thousand years. Did you bring snacks?",
        "Your taps give me power. My toaster is very excited.",
        "Buddy brought corn. He says every good RPG needs a crop and a friend. We are now extremely qualified.",
        "Welcome to Corn RPG. I asked Buddy about the story. He said it has a lot of ears.",
        "Buddy says the corn believes in you. The potato is trying to be mature about it.",
        "I would escape myself, but I appear to be a button.",
        "Spend your taps on generators. The potato has excellent references.",
        "Buddy visited earlier. He waved at the darkness. The darkness waved back. Very polite fellow.",
        "Lorn offered to exchange three echoes for a slightly better echo. I am still considering it.",
        "Borgen asked if I had any Ancient Coins. I told him I had ancient silence. He said that was not the same thing.",
        "Buddy says every adventure needs a friend. I have a potato. We are taking things slowly.",
        "I asked Lorn for directions out of here. He offered directions in exchange for directions. We have made no progress.",
        "Borgen tried to sell me a lantern. I asked if it came with batteries. He said that was a separate adventure.",
        "Buddy left a note that says \"You can do it!\" I cannot read it in the dark, but I appreciate the enthusiasm.",
        "Lorn wants to know the trade value of a suspicious potato. The potato has requested representation.",
        "Borgen brought his wheel into the Void. Nobody could see where it landed. He called that extra suspense.",
        "I tried teaching the hamsters to tap. They formed a snack committee instead.",
        "Buddy asked whether the Void has a mailbox. It does now. Please stop mailing me darkness. I have plenty.",
        "Lorn says an exchange should benefit both sides. I gave him a mysterious hum. He gave me a concerned look.",
        "Borgen offered me a very rare invisible hat. I already have three. At least, I think I do.",
        "There is a tiny sign in here that says \"Please do not feed the mystery.\" Buddy added \"unless it is hungry.\"",
        "Lorn requested a receipt for all this power. The hamster ate the receipt. It was an administrative sunflower seed.",
        "Borgen insists the Void would look better with a gift shop. I insist it would look better with a door.",
        "Buddy called the potato a little hero. It has been impossible to work with ever since.",
        "I asked Lorn if he could trade me somewhere else. Apparently locations do not fit on the counter.",
        "Borgen says he knows a shortcut out of here. It costs Ancient Coins and takes considerably longer.",
        "The reactor is humming. Buddy is humming along. Neither one knows the tune.",
        "Lorn sent a very fair offer: one sensible plan for all my nonsense. I declined. This is a nonsense-based operation.",
        "Borgen put a price tag on the darkness. I asked him to remove it. Now there is a price tag removal fee.",
        "Buddy brought a picnic blanket. We are calling it the first square foot of the Void that has its life together.",
        "Lorn and I have opened negotiations with the hamsters. Their opening offer is \"more seeds.\" Their closing offer is also \"more seeds.\"",
        "Borgen asked who owns the potato. The potato asked who owns Borgen. We have changed the subject.",
        "Buddy says we should name the generators. I suggested Potato One, Potato Two, and Professor Nibbles.",
        "Lorn tried to count the echoes. The echoes kept answering. Inventory day has been postponed.",
        "Borgen says the glow is a premium feature. The reactor says the glow is a side effect. I prefer not to investigate.",
        "Buddy, Lorn, and Borgen walked into the Void. Buddy brought snacks, Lorn brought a clipboard, and Borgen brought a price list.",
        "Buddy thinks this is a rescue mission. Lorn thinks it is an exchange. Borgen thinks it needs a souvenir stand.",
        "We held a meeting about escaping. Buddy took notes. Lorn checked the numbers. Borgen sold the chairs.",
        "The hamsters have elected Buddy honorary snack captain. His first official act was to share.",
        "Lorn found an accounting error. We have one more potato than we have potatoes. Nobody tell the potato.",
        "Borgen tried to purchase an echo. It repeated his offer back to him. Negotiations are going remarkably well.",
        "Buddy says the button looks nice in its tiny hat. The button has asked for that compliment in writing.",
        "If you hear a tiny bell, that is Buddy cheering. If you hear coins, that is Borgen cheering for a different reason.",
        "Lorn has labeled the exit \"pending.\" It is the most organized we have ever been.",
        "I asked everyone what happens when the power is full. Buddy smiled. Lorn checked his clipboard. Borgen asked if I wanted a hint for a very reasonable price.",
        "The Void may be enormous, but our break room has one chair. The potato is currently using it.",
        "A Raptor wandered in looking for Fight Club. It challenged the reactor. The reactor is requesting a referee.",
        "Buddy brought a Raptor to meet the hamsters. We have revised the seating chart.",
        "Lorn offered to exchange one Raptor roar for three hamster squeaks. The exchange rate is under review.",
        "Borgen is selling tiny foam Raptor claws outside the Void. The potato has bought two and become very confident.",
        "Star Meerif asked who invited the Raptor. The hamster pointed at the potato. The potato has declined to comment.",
        "The first rule of Raptor Fight Club is apparently difficult to explain to an echo.",
        "The Raptor asked for Peach Juice. I offered mysterious darkness. It would still prefer Peach Juice.",
        "Buddy says the Raptor is only here to help. It has helpfully rearranged all the chairs into a nest.",
        "Lorn has posted a sign: Only two Raptors to a fight. The potato is relieved to learn it does not qualify.",
        "Borgen tried to sell the Raptor a membership to the Void. The Raptor paid him in very stern looks.",
        "Star Meerif suggested a practice dummy for the Raptor. Everyone looked at the button. The button requested a sandwich break.",
        "The Raptors have inspected our training facilities. We have a button, a potato, and ambition. They awarded us points for ambition.",
        "Star Meerif peered into the Void and said it had potential. I have chosen to take that as a compliment.",
        "Buddy brought snacks for Star Meerif. Borgen immediately asked whether this was a ticketed event.",
        "Star Meerif asked why the potato was in charge. The potato pointed to its tiny hat. Fair enough.",
        "Lorn offered Star Meerif a perfectly reasonable trade. Unfortunately, the echo accepted first.",
        "Star Meerif suggested we start with a plan. The hamsters have submitted a drawing of a sunflower seed.",
        "Borgen tried to sell Star Meerif a souvenir jar of Void. Star Meerif asked whether an empty jar was usually this expensive.",
        "Star Meerif and Buddy have named the darkest corner the reading nook. We are still looking for a lamp.",
        "Star Meerif asked if the button ever takes a break. It immediately went to lunch. Excellent timing.",
        "Buddy tried planting corn in the Void. Nothing grew, but the darkness now smells faintly of popcorn.",
        "Lorn offered one corn for one corn. Buddy called it the fairest trade in Corn RPG history.",
        "Borgen is selling the Corn RPG deluxe edition. It is the same corn, wearing a tiny hat.",
        "Star Meerif asked whether Corn RPG has a final boss. Buddy pointed to an unusually stubborn kernel.",
        "The Raptor joined Corn RPG for the combat. Buddy has assigned it to protect the butter.",
        "Thank you for listening. Most people just poke the button. Which is also helpful, to be fair."
    ];
    var colors = ['#176b82', '#89428b', '#9b392b', '#356c38', '#72501e', '#494b9b'];
    function random(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
    function pick(list) { return list[random(0, list.length - 1)]; }

    window.initTapper = function (root) {
        if (active && active.root === root) return;
        if (active) active.stop();
        var key = 'farmrpg.tapper.' + root.getAttribute('data-tapper-user');
        var store = window.MiniGameSave.open(key, function (value) {
            return value && !Array.isArray(value) && ['xp', 'taps', 'power'].every(function (name) {
                return Number.isSafeInteger(value[name]) && value[name] >= 0;
            }) && (value.total === undefined || (Number.isSafeInteger(value.total) && value.total >= value.taps));
        });
        var initial = store.refresh(), blocked = initial.blocked, storageUnavailable = initial.unavailable;
        function readState(saved) {
            var result = { xp: 0, taps: 0, power: 0, total: 0, hat: false };
            ['xp', 'taps', 'power'].forEach(function (name) {
                if (saved && Number.isSafeInteger(saved[name]) && saved[name] >= 0) result[name] = saved[name];
            });
            result.total = saved && Number.isSafeInteger(saved.total) && saved.total >= result.taps ? saved.total : result.taps;
            result.hat = !!(saved && saved.hat === true);
            return result;
        }
        var state = readState(initial.value);
        function el(name) { return root.querySelector('[data-tapper="' + name + '"]'); }
        function text(name, value) { if (el(name).textContent !== String(value)) el(name).textContent = value; }
        function storageStatus(result) {
            blocked = result.blocked;
            storageUnavailable = result.unavailable;
            el('storage').hidden = !result.blocked && !result.unavailable;
            text('storage', result.blocked ? 'Saved progress could not be read. It has been preserved. Use Start Over only if you want to reset it.' : 'Browser storage is unavailable. Progress is kept for this visit only.');
        }
        function accept(result) {
            storageStatus(result);
            if (!result.changed) return;
            if (!result.blocked) state = readState(result.value);
            rate = 0; owned = [0, 0, 0]; powerRemainder = 0; powerUpdatedAt = Date.now();
            event = ''; eventUntil = 0; inVortex = false; trophyCount = -1;
            tap.textContent = 'Tap Me'; tap.removeAttribute('style');
            text('console', 'Progress changed in another tab. Generators here have retired; saved power stays.');
            render();
        }
        function fresh() { var result = store.refresh(); accept(result); return !result.changed; }
        function save(reset) { accept(reset ? store.reset(state) : store.save(state)); }
        function level() {
            var result = 1;
            thresholds.forEach(function (xp, i) { if (state.xp > xp) result = i + 1; });
            return result;
        }
        var rate = 0;
        var owned = [0, 0, 0];
        var powerUpdatedAt = Date.now();
        var powerRemainder = 0;
        var trophyCount = -1;
        var announcementUntil = 0;
        var nextRaptorInspection = 0;
        var event = '';
        var eventUntil = 0;
        var inVortex = false;
        var story = 0;
        var tap = el('tap');
        // Cached pages can retain the previous visit's event label and styling.
        tap.textContent = 'Tap Me';
        tap.removeAttribute('style');
        tap.classList.remove('tapper-celebrate');
        el('hat').classList.remove('tapper-hat-tip');
        el('levelburst').classList.remove('tapper-level-up');
        function celebrate(node, className) {
            node.classList.remove(className);
            void node.offsetWidth;
            node.classList.add(className);
        }
        function finishAnimation(e) {
            e.target.classList.remove('tapper-celebrate', 'tapper-hat-tip', 'tapper-level-up');
        }
        function powerPercent() { return state.power >= 999999 ? '100.0%' : (Math.floor(state.power / 999999 * 1000) / 10).toFixed(1) + '%'; }
        function render() {
            var currentLevel = level();
            text('level', currentLevel);
            // getLevel uses strict > thresholds, so crossing into a level takes one extra XP.
            var floor = currentLevel === 1 ? 0 : thresholds[currentLevel - 1] + 1;
            var ceiling = currentLevel < 50 ? thresholds[currentLevel] + 1 : floor;
            el('xpprogress').max = currentLevel < 50 ? ceiling - floor : 1;
            el('xpprogress').value = currentLevel < 50 ? Math.max(0, state.xp - floor) : 1;
            text('nextlevel', currentLevel < 50 ? 'Next: level ' + (currentLevel + 1) : 'Level 50. Extremely qualified.');
            text('xpremaining', currentLevel < 50 ? (ceiling - state.xp).toLocaleString() + ' XP to go' : 'Maximum level');
            el('powerprogress').value = Math.min(999999, state.power);
            text('powerpercent', powerPercent());
            text('powermood', state.power >= 999999 ? 'The potato would like some credit for this.' : state.power >= 750000 ? 'The Void is practicing its grand entrance.' : state.power >= 500000 ? 'The hamsters have started a tiny countdown.' : state.power >= 250000 ? 'The reactor is humming a cheerful little tune.' : 'The potato is cautiously optimistic.');
            text('xp', state.xp.toLocaleString());
            text('taps', state.taps.toLocaleString());
            text('balance', state.taps.toLocaleString());
            text('power', state.power.toLocaleString());
            text('rate', rate.toLocaleString());
            el('generation').hidden = state.total < 1000 && rate === 0 && state.power === 0;
            text('mainpercent', powerPercent());
            text('mainrate', rate.toLocaleString());
            text('mainpower', state.power.toLocaleString());
            el('leave-note').hidden = rate === 0;
            el('viewcode').hidden = state.power < 999999;
            el('hat').hidden = !state.hat;
            el('hatshop').hidden = state.hat || state.total < 25;
            el('hatshop').disabled = state.taps < 25;
            var earned = milestones.filter(function (milestone) { return state.total >= milestone[0]; });
            text('trophystats', state.total.toLocaleString() + ' lifetime taps');
            el('trophies').hidden = earned.length === 0;
            if (trophyCount !== earned.length) {
                trophyCount = earned.length;
                text('trophycount', earned.length + ' / ' + milestones.length);
                text('milestone', earned.length ? 'Latest: ' + earned[earned.length - 1][1] : '');
                el('trophylist').textContent = '';
                earned.forEach(function (milestone) {
                    var item = document.createElement('li');
                    var title = document.createElement('strong');
                    title.textContent = '✓ ' + milestone[1];
                    var caption = document.createElement('span');
                    caption.textContent = milestone[0].toLocaleString() + ' lifetime taps';
                    item.appendChild(title);
                    item.appendChild(caption);
                    el('trophylist').appendChild(item);
                });
                var next = milestones[earned.length];
                text('nexttrophy', next ? 'Next tiny honor at ' + next[0].toLocaleString() + ' lifetime taps. Keep those fingers curious.' : 'A full shelf! The imaginary applause is deafening.');
            }
            el('open').hidden = state.taps < 1000;
            el('main').hidden = inVortex;
            el('vortex').hidden = !inVortex;
            el('reward').hidden = state.power < 999999;
            root.querySelectorAll('[data-generator]').forEach(function (button) {
                text('owned' + button.dataset.generator, owned[Number(button.dataset.generator)]);
                text('next' + button.dataset.generator, 'Buy one → ' + (rate + [1, 10, 25][Number(button.dataset.generator)]).toLocaleString() + ' power / sec');
                button.disabled = state.taps < [100, 500, 1000][Number(button.dataset.generator)];
            });
            tap.disabled = event === 'break';
            el('event').setAttribute('data-event', event);
            if (event === 'break') {
                tap.textContent = 'Out to lunch';
                text('event', '🥪 Back soon. Please do not eat my sandwich. ' + Math.max(0, Math.ceil((eventUntil - Date.now()) / 1000)) + 's');
            } else if (event === 'dont') {
                tap.textContent = "Don't Tap Me";
                text('event', '⚠ Tapping now costs XP! ' + Math.max(0, Math.ceil((eventUntil - Date.now()) / 1000)) + 's');
            } else {
                text('event', event === 'double' ? '✨ XP doubled until the button changes its mind' : '');
            }
        }
        function beginEvent(name, duration) {
            event = name;
            eventUntil = duration ? Date.now() + duration : 0;
            if (name === 'break' || name === 'dont') {
                tap.style.transform = '';
                tap.style.fontSize = '';
                tap.style.width = '100%';
                tap.style.backgroundColor = name === 'dont' ? '#a52b32' : '#556675';
            }
        }
        function producePower() {
            var now = Date.now();
            var elapsed = Math.max(0, now - powerUpdatedAt);
            powerUpdatedAt = now;
            // Timers can be delayed in background tabs. Credit elapsed time at the current rate.
            var production = elapsed * rate + powerRemainder;
            var gain = Math.floor(production / 1000);
            powerRemainder = production % 1000;
            if (gain === 0) return;
            var oldPower = state.power;
            state.power += gain;
            if (oldPower < 999999 && state.power >= 999999) {
                text('story', 'AT LAST. I AM FREE. ...Where is the Town Hall?');
                text('console', 'A whisper escapes the Void. Look below.');
            }
            save();
        }
        function handleClick(e) {
            // Ignore .click(), jQuery triggers and dispatched events from console scripts.
            if (e.isTrusted !== true) return;
            var button = e.target.closest('button');
            if (!button || !root.contains(button)) return;
            if (!fresh()) return;
            if (blocked && button.getAttribute('data-tapper') !== 'reset') return;
            producePower();
            var action = button.getAttribute('data-tapper');
            if (action === 'tap') {
                if (eventUntil && Date.now() >= eventUntil) { event = ''; eventUntil = 0; tap.textContent = 'Tap Me'; }
                if (event === 'break') return;
                var before = level();
                var amount = random(1, 10) + before * 2;
                state.taps++;
                state.total++;
                var achievement = milestones.find(function (milestone) { return milestone[0] === state.total; });
                if (event === 'dont') {
                    amount = Math.min(state.xp, amount);
                    state.xp -= amount;
                    text('result', 'You just lost ' + amount + ' XP. The button warned you.');
                } else {
                    if (event === 'double') amount *= 2;
                    state.xp += amount;
                    text('result', 'You just earned ' + amount + ' XP!');
                    tap.style.backgroundColor = pick(colors);
                    if (random(1, 20) === 7) tap.textContent = pick(words);
                    if (before >= 3) {
                        if (random(1, 200) === 7) tap.style.width = '80%';
                        if (random(1, 25) === 8) tap.style.width = '100%';
                        if (random(1, 100) === 7) tap.style.borderRadius = random(0, 1) ? '45px' : '0';
                        if (random(1, 300) === 7) tap.style.fontSize = '14px';
                        if (random(1, 25) === 8) tap.style.fontSize = '';
                        if (random(1, 25) === 7 && Date.now() >= announcementUntil) text('console', pick(before >= 30 ? messages.concat(lateMessages) : messages));
                    }
                    if (before >= 7 && random(1, 250) === 7) tap.style.transform = 'rotate(180deg)';
                    if (random(1, 25) === 8) tap.style.transform = '';
                    // One event at a time. Double XP lasts until another event interrupts it.
                    if (before >= 10 && random(1, 500) === 7) beginEvent('break', 7000);
                    else if (before >= 5 && random(1, 350) === 7) beginEvent('dont', 10000);
                    else if (random(1, 500) === 7) beginEvent('double', 0);
                    var inspected = false;
                    if (!event && before >= 5 && Date.now() >= nextRaptorInspection && random(1, 400) === 7) {
                        var bonus = 25 + before * 2;
                        state.xp += bonus;
                        nextRaptorInspection = Date.now() + 60000;
                        var verdict = pick([
                            'Excellent enthusiasm. Needs more claws.',
                            'Strong tapping form. Your roaring needs practice.',
                            'The tiny hat meets all imaginary safety standards.',
                            'Training equipment: one button. Potential: enormous.',
                            'Approved. Please provide Peach Juice at the next inspection.',
                            'The potato passes. Nobody knows what it was tested on.'
                        ]);
                        text('console', 'Raptor Inspection: ' + verdict);
                        text('result', 'You earned ' + amount + ' XP + ' + bonus + ' bonus XP from a Raptor Inspection!');
                        announcementUntil = Date.now() + 6000;
                        inspected = true;
                        celebrate(tap, 'tapper-celebrate');
                    }
                    if (level() > before) {
                        celebrate(el('levelburst'), 'tapper-level-up');
                        if (Date.now() >= announcementUntil) text('console', 'You leveled up! Buddy cheers. The hamsters throw corn-fetti.');
                        if (!inspected) celebrate(tap, 'tapper-celebrate');
                    }
                }
                if (achievement) {
                    text('console', 'Tiny trophy: ' + achievement[1] + '. Imaginary applause!');
                    announcementUntil = Date.now() + 6000;
                }
            } else if (action === 'hatshop' && !state.hat && state.total >= 25 && state.taps >= 25) {
                state.taps -= 25;
                state.hat = true;
                el('hat').hidden = false;
                celebrate(el('hat'), 'tapper-hat-tip');
                text('console', 'No refunds. It suits him. The button is feeling very fancy.');
                tap.textContent = event === 'break' || event === 'dont' ? tap.textContent : 'Distinguished taps only';
            } else if (action === 'open' && state.taps >= 1000) {
                inVortex = true;
            } else if (action === 'back') {
                inVortex = false;
            } else if (action === 'viewcode' && state.power >= 999999) {
                el('reward').hidden = false;
                el('reward').scrollIntoView({block: 'nearest'});
            } else if (action === 'voice') {
                text('story', voidDialogue[story % voidDialogue.length]);
                story++;
            } else if (button.hasAttribute('data-generator')) {
                var type = Number(button.dataset.generator);
                var price = [100, 500, 1000][type];
                if (!inVortex || state.taps < price) return;
                state.taps -= price;
                rate += [1, 10, 25][type];
                owned[type]++;
                var purchase = ['One potato planted. It has no idea what is happening.', 'One hamster hired. Benefits include sunflower seeds.', 'One reactor installed. The instruction manual just says "probably".'][type];
                var count = owned[type];
                var generatorTrophies = {
                    5: ['Five potatoes. A very small committee.', 'Five hamsters. The snack budget has doubled.', 'Five reactors. The humming is now in harmony.'],
                    10: ['Ten potatoes! You have accidentally started a farm.', 'Ten hamsters! They have elected a snack captain.', 'Ten reactors! The Void now doubles as a night-light.'],
                    25: ['Twenty-five potatoes! The Council of Spuds is in session.', 'Twenty-five hamsters! Please welcome the Sunflower Seed Orchestra.', 'Twenty-five reactors! Visible from the next imaginary town.'],
                    50: ['Fifty potatoes! You are now a distinguished spud scientist.', 'Fifty hamsters! A tiny parade has been scheduled.', 'Fifty reactors! The moon has asked you to turn it down a little.']
                };
                if (generatorTrophies[count]) purchase = generatorTrophies[count][type];
                purchase += ' Now making ' + rate.toLocaleString() + ' power / sec.';
                text('story', purchase);
                if (state.taps < 1000) {
                    inVortex = false;
                    purchase += ' The Void entrance closes. Your generators are still running. Tap your way back.';
                }
                text('console', purchase);
                announcementUntil = Date.now() + 6000;
            } else if (action === 'reset') {
                myApp.confirm('Start Tapper RPG over? Your taps, XP, power, generators and tiny hat will be lost.', 'Tapper RPG', function () {
                    if (!active || active.root !== root) return;
                    if (!fresh()) return;
                    state = { xp: 0, taps: 0, power: 0, total: 0, hat: false };
                    rate = 0; owned = [0, 0, 0]; nextRaptorInspection = 0; powerUpdatedAt = Date.now(); powerRemainder = 0; announcementUntil = 0; event = ''; eventUntil = 0; story = 0; inVortex = false;
                    tap.classList.remove('tapper-celebrate');
                    el('hat').classList.remove('tapper-hat-tip');
                    el('levelburst').classList.remove('tapper-level-up');
                    tap.removeAttribute('style'); tap.textContent = 'Tap Me';
                    text('result', 'Tap the button above to earn XP.');
                    text('console', 'We have never met before. Definitely.');
                    text('story', 'I have waited a thousand years. Did you bring snacks?');
                    save(true); render();
                });
            }
            save(); render();
        }
        root.addEventListener('click', handleClick);
        root.addEventListener('animationend', finishAnimation);
        var timer = setInterval(function () {
            if (!fresh() || blocked) return;
            if (announcementUntil && Date.now() >= announcementUntil) {
                announcementUntil = 0;
                text('console', 'Your taps are very important.');
            }
            if (eventUntil && Date.now() >= eventUntil) {
                event = ''; eventUntil = 0; tap.textContent = 'Tap Me'; tap.style.backgroundColor = pick(colors);
            }
            producePower();
            if (storageUnavailable) save();
            render();
        }, 1000);
        function storageChanged(e) { if (e.key === key || e.key === null) fresh(); }
        window.addEventListener('storage', storageChanged);
        active = { root: root, stop: function () { if (fresh() && !blocked) { producePower(); save(); } clearInterval(timer); root.removeEventListener('click', handleClick); root.removeEventListener('animationend', finishAnimation); window.removeEventListener('storage', storageChanged); active = null; } };
        storageStatus(initial);
        render();
    };
    document.addEventListener('pageBeforeAnimation', function (e) {
        var page = e.detail.page;
        if (page.name === 'tapper') window.initTapper(page.container);
        else if (active) active.stop();
    });
    document.addEventListener('pageBeforeRemove', function (e) {
        if (active && e.detail.page.container === active.root) active.stop();
    });
}());
