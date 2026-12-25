/* Corn RPG: a separate, browser-local corn operation. No Farm RPG items are changed. */
(function (root, factory) {
    'use strict';
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.CornRPG = factory();
}(typeof window !== 'undefined' ? window : this, function () {
    'use strict';
    var HOUR = 3600000, OFFLINE_HOURS = 12, MAX = 1000000000000;
    var chapters = ['Jill Needs Corn', 'A Concerning Amount of Corn', 'The Corn Situation', 'Corn RPG', 'Next Season', 'Corn for the Whole Town'];
    
    var requests = [
        {name: 'A Little Corn', corn: 12, meal: 0, reward: 20,
            text: "Let's start with twelve corn. Seeds are free, so get planting!",
            done: "Not bad! Use this to buy another plot."},
    
        {name: 'Actually, A Little More Corn', corn: 75, meal: 0, reward: 50,
            text: "Alright, now I need seventy-five corn. I'll let you use Harvest All once we're done.",
            done: "There we go! You can use Harvest All now."},
    
        {name: 'Outstanding in Your Field', corn: 300, meal: 0, reward: 100,
            text: "Next up, three hundred corn. Hope you like planting!",
            done: "I've got a replanter and harvester ready in Upgrades. Build the replanter and it'll take care of planting for you!"},
    
        {name: 'The Kernel Committee', corn: 800, meal: 0, reward: 250,
            text: "Apparently there's a Kernel Committee now. They want eight hundred corn. Don't ask me why.",
            done: "Well, they're happy. For now."},
    
        {name: 'Corn Exchange', corn: 2200, meal: 0, reward: 500,
            text: "Lorn found us a buyer! We just need twenty-two hundred corn.",
            done: "Lorn's got everything loaded up. That was a lot of corn."},
    
        {name: 'A Zoning Issue', corn: 5000, meal: 0, reward: 1000,
            text: "The town is asking questions about all this corn. Just get me five thousand and I'll deal with them.",
            done: "Well, now they want cornmeal. Good thing I've got plans for a mill! Check Upgrades."},
    
        {name: 'A Cornier Tomorrow', corn: 7000, meal: 200, reward: 2000,
            text: "We need seven thousand corn and two hundred cornmeal. Make sure you save enough corn for the order!",
            done: "Our first cornmeal delivery! I'm sure there'll be more."},
    
        {name: 'Premium Corn', corn: 14000, meal: 500, reward: 3000,
            text: "Borgen wants fourteen thousand corn and five hundred cornmeal. He's calling it premium corn. Whatever that means.",
            done: "He wanted a discount. Absolutely not."},
    
        {name: 'The Corn Situation', corn: 26000, meal: 1000, reward: 6000,
            text: "Star Meerif needs twenty-six thousand corn and a thousand cornmeal. Something about a big town project.",
            done: "They're building a monument. To corn. Of course they are."},
    
        {name: 'A Perfectly Reasonable Monument', corn: 40000, meal: 1400, reward: 10000,
            text: "The builders need forty thousand corn and fourteen hundred cornmeal. This monument better be worth it.",
            done: "Foundation's done! I don't even want to know how big this thing is going to be."},
    
        {name: 'The Corn Council', corn: 65000, meal: 2400, reward: 20000,
            text: "Now there's a Corn Council? They want sixty-five thousand corn and twenty-four hundred cornmeal.",
            done: "They've approved the top of the monument. Just one more delivery!"},
    
        {name: 'It Was Corn RPG All Along', corn: 110000, meal: 3500, reward: 0,
            text: "This is it! One hundred ten thousand corn and thirty-five hundred cornmeal to finish the monument. There's a Town Hall item code in it for you!",
            done: "We did it! Your Town Hall item code is Grow More Corn. I've already got orders for next season, if you're interested."},
    
        {name: "Back to the Field", corn: 60000, meal: 1000, reward: 10000,
            text: "Well, the silos are empty again. Six more orders to fill! Let's start with sixty thousand corn and a thousand cornmeal.",
            done: "That's one down. Only five more!"},
    
        {name: "Rows Beyond the Horizon", corn: 80000, meal: 1500, reward: 15000,
            text: "Lorn needs eighty thousand corn and fifteen hundred cornmeal. I told him to bring two wagons this time.",
            done: "He brought one wagon. ONE. I give up."},
    
        {name: "A Proper Corn Operation", corn: 100000, meal: 2000, reward: 20000,
            text: "The town needs one hundred thousand corn and two thousand cornmeal for their reserves. Better get busy!",
            done: "That's taken care of! I've unlocked the rest of the field, irrigation, and mill upgrades for you."},
    
        {name: "The Town Order", corn: 130000, meal: 2500, reward: 25000,
            text: "Another town order! One hundred thirty thousand corn and twenty-five hundred cornmeal. These people eat a lot of corn.",
            done: "Already done? Good, because they've sent another order."},
    
        {name: "No Small Deliveries", corn: 160000, meal: 3500, reward: 30000,
            text: "One hundred sixty thousand corn and thirty-five hundred cornmeal. Borgen offered to help count everything. For a fee, naturally.",
            done: "All counted and delivered! Just one more order this season."},
    
        {name: "The Next Season Is Corn", corn: 200000, meal: 4500, reward: 0,
            text: "Last big order! Two hundred thousand corn and forty-five hundred cornmeal. After this, we can just handle bulk orders as they come in.",
            done: "That's a wrap! Well, sort of. I'll have more bulk orders here whenever you're ready."}
    ];
    
    var bakeryChapters = [
        'A Test Batch',
        'Bring Another Pan',
        'Cornbread for the Whole Town'
    ];
    
    var bakeryRequests = [
        {name:'A Test Batch',bread:100,corn:0,meal:0,reward:10000,
            text:"Jill sent you? Great! You'll need an oven first. Let's start with a hundred pieces of cornbread.",
            done:"Not bad! Careful, they're still hot."},
    
        {name:'Save Some for Breakfast',bread:300,corn:0,meal:100,reward:15000,
            text:"I need three hundred pieces for breakfast and a hundred cornmeal. Keep the cornmeal separate, please.",
            done:"Perfect timing! Lorn's outside waiting for his order."},
    
        {name:'Lorn Brought a Basket',bread:700,corn:10000,meal:0,reward:20000,
            text:"Lorn needs seven hundred pieces, and Jill wants ten thousand corn sent along too. That's going to be a full wagon.",
            done:"Lorn forgot his basket. Again. Anyway, I've unlocked more kitchen upgrades for you!"},
    
        {name:'Bring Another Pan',bread:1200,corn:0,meal:300,reward:25000,
            text:"Another order! Twelve hundred pieces and three hundred cornmeal. Better get those ovens going.",
            done:"Jill actually brought the pans back clean. That's a first!"},
    
        {name:'Borgen Wants Samples',bread:2000,corn:0,meal:0,reward:30000,
            text:"Borgen wants two thousand pieces of cornbread. He keeps calling them samples. I'm charging him anyway.",
            done:"He asked for a free sample when he picked up the order. Can you believe that?"},
    
        {name:'Leave Room on the Table',bread:3000,corn:20000,meal:500,reward:40000,
            text:"Big town supper coming up! We need three thousand pieces, twenty thousand corn, and five hundred cornmeal.",
            done:"That's done! You can buy the largest baking pans now. You'll need them!"},
    
        {name:'The Early Collection',bread:4000,corn:0,meal:1000,reward:50000,
            text:"Lorn's coming early. We need four thousand pieces and a thousand cornmeal ready for him.",
            done:"All packed! Now I've got a mountain of pans to wash."},
    
        {name:'Everyone Wants a Corner',bread:6000,corn:30000,meal:0,reward:60000,
            text:"Six thousand pieces and thirty thousand corn. And apparently everyone wants a corner piece. Good luck with that.",
            done:"Well, nobody complained. I'll take it!"},
    
        {name:'Cornbread for the Whole Town',bread:9000,corn:0,meal:1500,reward:0,
            text:"Last big order! Nine thousand pieces and fifteen hundred cornmeal. After this, we're back to regular bakery orders.",
            done:"That's everything! Thanks for helping out. I'll have more orders here whenever you feel like baking."}
    ];
    
    var fairChapters = ['Getting the Grounds Ready','The First Stalls','Feeding the Visitors','The Corn Competition','A Full Fairground','One Last Load'];
    
    // Each delivery offers a field-heavy and kitchen-heavy route. No extra currency.
    var fairNames = [
        [
            'Setting Up Shop',
            'Sacks by the Gate',
            'The Breakfast Stall',
            'Room for the Mill',
            "Jill's Supply List",
            'Here Come the Visitors'
        ],
        [
            "Lorn's Stall",
            'More Trays, Please',
            "Borgen's Price Board",
            'The Lunch Rush',
            'Running Out of Room',
            'Open for Business'
        ],
        [
            'The First Wagon Arrives',
            'Lunch for the Workers',
            'Delivery to the Inn',
            'Mariya Needs More Pans',
            'Dinner Time',
            'Nobody Leaves Hungry'
        ],
        [
            'The Corn Competition',
            "The Judges' Table",
            'Borgen Wants a Ribbon',
            'Just One More Taste',
            'Corn from Every Field',
            'And the Winner Is...'
        ],
        [
            'Even More Stalls',
            "Lorn's Back Again",
            'The Lunch Line',
            "Jill's Spare Sacks",
            "Rosalie's Fireworks",
            'Corn Everywhere'
        ],
        [
            'One Last Breakfast',
            'The Final Market Day',
            'Stocking the Town Store',
            'Trays for the Road',
            'Time to Clean Up',
            'Until Next Time'
        ]
    ];
    
    var fairLines = [
        [
            "Jill's getting the fairground ready. There's a lot to do, so pick a delivery and we'll get started.",
            "That's one delivery done! Jill says to leave everything by the gate."
        ],
        [
            "The stalls are going up! Lorn could use a hand getting everything stocked.",
            "Lorn's got it from here. There's plenty more to deliver!"
        ],
        [
            "Mariya's got a lot of hungry visitors to feed. Bring corn for the stores or cornbread for the tables.",
            "Mariya says thanks! She's already getting the next batch ready."
        ],
        [
            "It's time for the corn competition! The judges need supplies, and Borgen's already asking about the prizes.",
            "Jill's got everything she needs. Borgen still wants a ribbon."
        ],
        [
            "The fairground is packed! Jill needs corn for Rosalie's fireworks, and Mariya's running low on food.",
            "Another delivery done! Lorn's already headed back for more."
        ],
        [
            "The fair's almost over! Just a few more deliveries before everyone packs up.",
            "Jill checks off the delivery. Thanks for helping us get everything packed up!"
        ]
    ];
    var fairCount=36;
    function fairUnlocked(s){return s.quest>=requests.length&&s.bakeryQuest>=bakeryRequests.length;}
    function fairOffers(s){
        if(!fairUnlocked(s)||s.fairQuest>=fairCount)return [];
        var stage=Math.floor(s.fairQuest/6),step=s.fairQuest%6;
        var budget=1550000+stage*275000+step*30000;
        // Vary the mix rather than repeating one recipe with a larger number.
        var fieldShare=[.9,.65,.8,.55,.75,.6][step],breadShare=[.8,.65,.9,.7,.85,.75][step];
        return [
            {name:'Field delivery',corn:Math.round(budget*fieldShare/1000)*1000,meal:Math.round(budget*(1-fieldShare)/1000)*100,bread:0},
            {name:'Kitchen delivery',corn:Math.round(budget*(1-breadShare)/1000)*1000,meal:0,bread:Math.round(budget*breadShare/10000)*100}
        ];
    }
    function fairRequest(s){var offers=fairOffers(s);return offers[s.fairChoice]||null;}
    var hoardChapters=['By the Entrance','The Side Chambers','The Back of the Cave'];
    var hoardRequests=[
        {name:'A Different Kind of Treasure',corn:2000000,meal:0,bread:0,text:"I've set aside a few chambers for a corn hoard. Could you bring two million corn? Stack it by the entrance, away from the main passage.",done:"Great. Keep a path open. I still need to get in."},
        {name:'The Guest Ledger',corn:2500000,meal:0,bread:0,text:"Two and a half million corn this time. Sign the guest ledger before you go. Deliveries count as visits.",done:"That's your name in the guest ledger again. Lorn signed for the wagon too."},
        {name:'A Dragon\'s Hoard',corn:3000000,meal:0,bread:0,text:"Dragons have hoards. I still have the costume. Bring three million corn for mine.",done:"Now that's a hoard. The treasure chests can stay in the next room."},
        {name:'Keep the Carousel Clear',corn:4000000,meal:0,bread:0,text:"Four million corn for this corner. Keep the path to the carousel clear. Charles Horsington III might want another ride.",done:"The carousel can still turn. Jill has another Hoard Seed Corn upgrade ready."},
        {name:'The Left Chamber',corn:5000000,meal:0,bread:0,text:"There's a whole room on the left we haven't used. Let's start with five million corn.",done:"I had a chair in here somewhere."},
        {name:'Bring More Sacks',corn:6000000,meal:0,bread:0,text:"I need six million corn for the next pile. Jill wants the empty sacks back, so we'll tip them out here.",done:"Sacks are folded by the entrance. Don't tell Jill I kept one."},
        {name:'Borgen Has Questions',corn:7000000,meal:0,bread:0,text:"Borgen asked what all this corn is worth. I told him it isn't for sale. Bring seven million more.",done:"He came back with a bigger offer. Still no."},
        {name:'The Right Chamber',corn:8000000,meal:0,bread:0,text:"Eight million corn for the room on the right. Keep it away from the water channel. That's what keeps the carousel turning.",done:"Both corn chambers are full. Jill can supply the last Hoard Seed Corn upgrade now."},
        {name:'Mind the Passage',corn:9000000,meal:0,bread:0,text:"There's another corn room at the back. Bring nine million corn. Leave the main passage clear for visitors.",done:"Lorn brought a friend to help unload. That's two names for the guest ledger."},
        {name:'Corn to the Ceiling',corn:10000000,meal:0,bread:0,text:"Ten million corn next. Use the back wall of this room. There's still room above the pile.",done:"That's as high as we can stack it. Let's try the next corner."},
        {name:'One Last Empty Corner',corn:12000000,meal:0,bread:0,text:"I found an empty corner behind the big pile. Twelve million corn should take care of it.",done:"That leaves the space by the corn room's door. We can fill most of that."},
        {name:"Buddy's Corn Hoard",corn:15000000,meal:0,bread:0,text:"Fifteen million corn. Last delivery for the hoard, I promise. Leave room to shut the corn room's door.",done:"It shuts! That's the last corn room filled. Thanks for helping me."}
    ];
    function hoardUnlocked(s){return s.quest>=requests.length&&s.bakeryQuest>=bakeryRequests.length&&s.fairQuest>=fairCount;}
    function hoardRequest(s){return hoardUnlocked(s)?hoardRequests[s.hoardQuest]||null:null;}
    function deliverHoard(s,now){
        var order=hoardRequest(s);if(!canDeliver(s,'hoard',order))return false;
        s.corn-=order.corn;s.hoardCorn=Math.min(MAX,s.hoardCorn+order.corn);s.hoardQuest++;
        if(s.hoardQuest===hoardRequests.length&&!s.hoardCompletedAt){s.hoardCompletedAt=now;if(s.productionFocus==='hoard')s.productionFocus='balanced';}
        return order;
    }
    function focusTrack(s){
        if(s.quest<requests.length)return 'town';
        if(s.productionFocus==='all')return 'all';
        if(s.productionFocus==='hoard'&&hoardRequest(s))return 'hoard';
        if(s.productionFocus==='town'||s.productionFocus==='kitchen')return s.productionFocus;
        if(s.productionFocus==='fair'&&fairUnlocked(s)&&s.fairQuest<fairCount)return 'fair';
        if(s.orders<5)return 'town';
        if(s.bakeryQuest<bakeryRequests.length)return 'kitchen';
        if(s.fairQuest<fairCount)return 'fair';
        if(hoardRequest(s))return 'hoard';
        return s.balancedTurn?'kitchen':'town';
    }
    function productionTarget(s){
        var track=focusTrack(s),order;
        if(track==='all'){
            order={corn:0,meal:0,bread:0};
            [request(s),bakeryRequest(s),fairRequest(s),hoardRequest(s)].forEach(function(current){if(current){order.corn+=current.corn;order.meal+=current.meal;order.bread+=current.bread||0;}});
        }else order=track==='hoard'?hoardRequest(s):track==='fair'?fairRequest(s):track==='kitchen'?bakeryRequest(s):request(s);
        return {track:track,order:order||{corn:0,meal:0,bread:0}};
    }
    function canDeliver(s,track,order){
        if(!order||s.corn<order.corn||s.meal<order.meal||s.bread<(order.bread||0))return false;
        var target=productionTarget(s);
        if(target.track===track||target.track==='all')return true;
        return s.corn-order.corn>=target.order.corn&&s.meal-order.meal>=target.order.meal&&s.bread-(order.bread||0)>=(target.order.bread||0);
    }
    function deliverFair(s,now){
        var order=fairRequest(s);if(!canDeliver(s,'fair',order))return false;
        s.corn-=order.corn;s.meal-=order.meal;s.bread-=order.bread;s.fairQuest++;s.fairChoice=-1;
        if(s.fairQuest===fairCount){if(!s.fairCompletedAt)s.fairCompletedAt=now;if(s.productionFocus==='fair')s.productionFocus='balanced';}
        return order;
    }
    function crewMultiplier(s,focus){return s.crewFocus===focus?1+(s.upgrades.faircrew||0)*.1:1;}
    function chooseCrew(s,focus,now){
        if(!s.upgrades.faircrew||['field','mill','oven'].indexOf(focus)<0||s.crewFocus===focus||now<s.crewAt+300000)return false;
        s.crewFocus=focus;s.crewAt=now;return true;
    }
    function packingBonus(s){return Math.max(1,Math.floor(s.plots.length*yieldPerPlot(s)*30000/duration(s)));}
    function helpPack(s,now){
        if(!fairUnlocked(s)||s.fairQuest>=fairCount||now<s.helpAt+300000)return 0;
        var bonus=packingBonus(s);s.corn=Math.min(MAX,s.corn+bonus);s.helpAt=now;return bonus;
    }
    var upgrades = {
        plots: {name: 'Corn Again', description: 'Add another plot.', costs: [30,100,300,700,1400,3000,6000,11000,20000,32000,50000,55000,60000,65000,70000,75000,80000], limits: [2,5,8,11,14,17]},
        fertilizer: {name: 'Field-Tested Fertilizer', description: "Add 3 corn per plot, starting with the next planting.", costs: [50,160,500,1200,3000,8000,20000,45000,50000,60000,70000,80000], limits: [2,4,6,8,10,12]},
        water: {name: "Jill's Watering Can", description: 'Shorten growth time by up to 10% per level.', costs: [80,300,1000,3000,8000,22000], limits: [1,3,4,6,6,6]},
        planter: {name: 'Jill, Chief Replanter', description: 'Jill\'s replanting machine plants empty plots and replants after each harvest.', costs: [1500], limits: [0,1,1,1,1,1]},
        harvester: {name: 'The Corn Harvester', description: 'Jill\'s harvester collects ripe plots automatically, even while away.', costs: [1500], limits: [0,1,1,1,1,1]},
        mill: {name: 'Corn Mill', description: 'Build and improve the mill: up to 40 cornmeal per batch before work crew bonuses.', costs: [1500,5000,14000,32000,50000,75000], meals: [0,60,180,600,500,1000], limits: [0,0,3,4,5,6]},
        irrigation: {name: "Jill's Irrigation System", description: 'Reduce growth time by another 10% per level, down to a 3-second minimum.', costs: [30000,45000,65000,90000], limits: [0,0,0,0,2,4]},
        milldrive: {name: 'Mill Drive', description: "Jill improves the mill's drive mechanism, reducing batch time from 5 seconds to 1 second. The corn cost per batch stays the same.", costs: [10000,20000,35000,50000], limits: [0,0,0,0,0,4], orders: [0,1,3,5]},
        millqueue: {name: 'Mill Storage', description: "Hold up to 100,000 cornmeal in the queue. Corn is spent when you queue it. This upgrade does not speed up the mill.", costs: [25000,50000,100000], limits: [0,0,0,0,0,3], orders: [0,3,10]},
        oven: {name: "Mariya's Oven", description: 'Bake 5 cornbread every 10 seconds. Each piece uses 10 cornmeal.', costs:[10000], limits:[0,0,0,0,0,1], bakery:[0]},
        pans: {name:'Larger Baking Pans', description:'Bake up to 20 cornbread per batch before work crew bonuses. Each piece uses 10 cornmeal.', costs:[15000,35000,70000], limits:[0,0,0,0,0,3], bakery:[0,3,6]},
        ovenheat: {name:'Better Oven', description:'Shorten baking batches from 10 seconds down to 5 seconds.', costs:[20000,45000,80000], limits:[0,0,0,0,0,3], bakery:[0,4,7]},
        shelves: {name:'Kitchen Shelves', description:'Expand the baking queue from 250 to 20,000 cornbread.', costs:[10000,25000,50000], limits:[0,0,0,0,0,3], bakery:[0,5,8]},
        baker: {name: "Mariya's Baking Helper", description:"Automatically queue cornbread for your production priority, keeping cornmeal aside for deliveries and unlocked upgrades.", costs:[25000], limits:[0,0,0,0,0,1], bakery:[0]},
        faircrew: {name:'Fair Work Crew', description:'Give one job a 10% boost per level: field yield, mill output, or cornbread per tray. Assign the crew in the Fair or Buddy’s Corn Hoard.', costs:[75000,150000,300000], limits:[0,0,0,0,0,3], fair:[6,18,30]},
        hoardseeds: {name:'Hoard Seed Corn',description:'Add 6 corn per plot per level, starting with the next planting. Field crew bonuses apply too.',costs:[250000,750000,1500000],limits:[0,0,0,0,0,3],hoard:[0,4,8]},
        seeds: {name: 'Improved Seed Corn', description: "Add 6 corn per plot, starting with the next planting.", costs: [15000,30000,50000,75000], limits: [0,0,0,0,0,4], orders: [0,1,3,5]}
    };
    var originalRequests = 12, maxPlots = 18;
    function request(s) {
        if(s.quest < requests.length)return requests[s.quest];
        var mix=[[220000,6000],[180000,10000],[240000,4000]][s.orders%3];
        return {name: 'Town Supply Order '+(s.orders+1), corn: mix[0], meal: mix[1], reward: 20000, text: 'The town has another order. The quantities are on the delivery list.', done: 'That\'s on its way. There\'s another order when you\'re ready.', bulk: true};
    }
    function bakeryUnlocked(s) { return s.quest>=requests.length; }
    function bakeryRequest(s) {
        if(!bakeryUnlocked(s))return null;
        var bread=[10000,8000,12000][s.bakeryOrders%3],meal=[1000,3000,0][s.bakeryOrders%3];
        return bakeryRequests[s.bakeryQuest] || {name:'Bakery Order '+(s.bakeryOrders+1),bread:bread,corn:0,meal:meal,reward:30000,text:"The regular customers have sent their list. I'll get the trays ready.",done:"All collected. I'll put the next order here.",bulk:true};
    }
    function bakeDuration(s) { return [10000,9000,7000,5000][s.upgrades.ovenheat||0]; }
    function bakeBatch(s) { return s.upgrades.oven?Math.floor([5,10,15,20][s.upgrades.pans||0]*crewMultiplier(s,'oven')):0; }
    function bakeCapacity(s) { return [250,1000,5000,20000][s.upgrades.shelves||0]; }
    function mealReserve(s) {
        var reserve=productionTarget(s).order.meal;
        Object.keys(upgrades).forEach(function(id){var cost=price(s,id);if(cost&&!cost.locked)reserve+=cost.meal;});
        return reserve;
    }
    function queueBread(s,amount,now) {
        if(!bakeryUnlocked(s)||!s.upgrades.oven||!Number.isSafeInteger(amount)||amount<=0||s.bakeQueue+amount>bakeCapacity(s)||s.meal<amount*10)return false;
        s.meal-=amount*10;s.bakeQueue+=amount;
        if(!s.bakeAt)startBake(s,now);
        return true;
    }
    function startBake(s,now) { s.bakeBatchMs=bakeDuration(s);s.bakeBatchSize=Math.min(bakeBatch(s),s.bakeQueue);s.bakeAt=now+s.bakeBatchMs; }
    function autoBake(s,now) {
        var target=productionTarget(s),order=target.order;
        if(!s.autoBake||!s.upgrades.baker||!s.upgrades.oven||!(order.bread>0))return;
        var count=Math.min(bakeCapacity(s)-s.bakeQueue,Math.max(0,order.bread-s.bread-s.bakeQueue),Math.max(0,Math.floor((s.meal-mealReserve(s))/10)));
        if(count)queueBread(s,count,now);
    }
    function deliverBakery(s,now) {
        var order=bakeryRequest(s);
        if(!canDeliver(s,'kitchen',order))return false;
        s.bread-=order.bread;s.corn-=order.corn;s.meal-=order.meal;s.corn=Math.min(MAX,s.corn+order.reward);
        if(order.bulk)s.balancedTurn=0;
        if(order.bulk)s.bakeryOrders=Math.min(MAX,s.bakeryOrders+1);
        else {s.bakeryQuest++;if(s.bakeryQuest===bakeryRequests.length&&!s.bakeryCompletedAt)s.bakeryCompletedAt=now;}
        return order;
    }
    function copy(value) { return JSON.parse(JSON.stringify(value)); }
    function number(value, fallback, max) { return Number.isSafeInteger(value) && value >= 0 && value <= (max === undefined ? MAX : max) ? value : fallback; }
    function newSeed() {
        if (typeof crypto !== 'undefined' && crypto.getRandomValues) return crypto.getRandomValues(new Uint32Array(1))[0];
        return (Math.floor(Math.random() * 4294967296) ^ Date.now()) >>> 0;
    }
    function create(now, saved) {
        now = number(now, 0, Number.MAX_SAFE_INTEGER);
        // Version 8 adds Buddy’s Corn Hoard without resetting existing fields or queues.
        var supported=saved && (saved.version===1 || saved.version===2 || saved.version===3 || saved.version===4 || saved.version===5 || saved.version===6 || saved.version===7 || saved.version===8);
        var seed = supported ? 1234567 : newSeed();
        saved = supported ? saved : {};
        var state = {version: 8, corn: number(saved.corn,0), meal: number(saved.meal,0), total: number(saved.total,0), harvests: number(saved.harvests,0), rare: number(saved.rare,0), quest: number(saved.quest,0,requests.length), upgrades: {}, plots: [], queue: 0, millAt: number(saved.millAt,0,Number.MAX_SAFE_INTEGER), autoMill: saved.autoMill === true, updatedAt: number(saved.updatedAt,now,Number.MAX_SAFE_INTEGER), startedAt: number(saved.startedAt,now,Number.MAX_SAFE_INTEGER), completedAt: number(saved.completedAt,0,Number.MAX_SAFE_INTEGER), expansionCompletedAt: number(saved.expansionCompletedAt,0,Number.MAX_SAFE_INTEGER), orders: number(saved.orders,0), seed: number(saved.seed,seed,4294967295), dialogue: number(saved.dialogue,0,1000000)};
        Object.keys(upgrades).forEach(function (id) { state.upgrades[id] = number(saved.upgrades && saved.upgrades[id],0,upgrades[id].costs.length); });
        ['bread','baked','bakeryOrders','bakeryDialogue','buddyDialogue'].forEach(function(key){state[key]=number(saved[key],0);});
        state.bakeryQuest=number(saved.bakeryQuest,0,bakeryRequests.length);
        state.bakeryCompletedAt=number(saved.bakeryCompletedAt,0,Number.MAX_SAFE_INTEGER);
        state.crewFocus=['field','mill','oven'].indexOf(saved.crewFocus)>=0?saved.crewFocus:'field';
        state.bakeQueue=number(saved.bakeQueue,0,bakeCapacity(state));
        state.bakeAt=number(saved.bakeAt,0,Number.MAX_SAFE_INTEGER);
        state.bakeBatchMs=[5000,7000,9000,10000].indexOf(saved.bakeBatchMs)>=0?saved.bakeBatchMs:bakeDuration(state);
        // Preserve paid tray sizes, including crew bonuses, after a reload or reassignment.
        state.bakeBatchSize=number(saved.bakeBatchSize,Math.min(bakeBatch(state),state.bakeQueue),26);
        state.autoBake=saved.autoBake===true;
        if(!state.upgrades.oven){state.bakeQueue=0;state.bakeAt=0;state.autoBake=false;}
        if(!state.bakeQueue)state.bakeAt=0;
        else if(!state.bakeAt||!state.bakeBatchSize)startBake(state,now);
        state.fairQuest=number(saved.fairQuest,0,fairCount);state.fairChoice=number(saved.fairChoice,-1,1);
        state.fairCompletedAt=number(saved.fairCompletedAt,0,Number.MAX_SAFE_INTEGER);
        state.hoardQuest=number(saved.hoardQuest,0,hoardRequests.length);state.hoardCorn=number(saved.hoardCorn,0);
        state.hoardCompletedAt=number(saved.hoardCompletedAt,0,Number.MAX_SAFE_INTEGER);
        state.helpAt=number(saved.helpAt,0,Number.MAX_SAFE_INTEGER);state.crewAt=number(saved.crewAt,0,Number.MAX_SAFE_INTEGER);
        state.productionFocus=['balanced','town','kitchen','fair','hoard','all'].indexOf(saved.productionFocus)>=0?saved.productionFocus:'balanced';
        if(state.productionFocus==='fair'&&state.fairQuest>=fairCount)state.productionFocus='balanced';
        state.balancedTurn=number(saved.balancedTurn,0,1);
        state.view=['field','upgrades','mill','kitchen','fair','hoard'].indexOf(saved.view)>=0?saved.view:'field';
        state.scrollTop=number(saved.scrollTop,0,1000000);state.showAllUpgrades=saved.showAllUpgrades===true;
        state.queue=number(saved.queue,0,queueCapacity(state));
        state.trophyKeys = Array.isArray(saved.trophyKeys)?Array.from(new Set(saved.trophyKeys.filter(function (key) {return typeof key==='string'&&/^(total|quest|orders|baked|bakeryQuest|bakeryOrders|fairQuest|hoardQuest):[0-9]{1,12}$/.test(key);}))).slice(0,32):null;
        state.latestTrophy = typeof saved.latestTrophy==='string'&&/^(total|quest|orders|baked|bakeryQuest|bakeryOrders|fairQuest|hoardQuest):[0-9]{1,12}$/.test(saved.latestTrophy)?saved.latestTrophy:'';
        var count = 1 + state.upgrades.plots;
        for (var i=0;i<count;i++) {
            var plot = saved.plots && saved.plots[i];
            state.plots.push(plot && number(plot.at,0,Number.MAX_SAFE_INTEGER) && number(plot.yield,0,1000) ? {at: plot.at, yield: plot.yield, started: number(plot.started,Math.max(0,plot.at-duration(state)),Number.MAX_SAFE_INTEGER)} : {at: 0, yield: 0, started: 0});
        }
        state.millBatchMs = [1000,2000,3000,4000,5000].indexOf(saved.millBatchMs)>=0?saved.millBatchMs:5000;
        if (!state.upgrades.mill) { state.queue=0; state.millAt=0; state.autoMill=false; }
        if (!state.queue) state.millAt=0;
        if (!state.completedAt && state.quest >= originalRequests) state.completedAt = now;
        if (!state.expansionCompletedAt && state.quest === requests.length) state.expansionCompletedAt = now;
        return state;
    }
    function chapter(s) { return Math.min(chapters.length-1, Math.floor(s.quest / 3)); }
    function duration(s) { var irrigation=s.upgrades.irrigation||0; return Math.max(irrigation?3000:4000,Math.round(8000 * Math.pow(.9,s.upgrades.water+irrigation))); }
    function yieldPerPlot(s) { return Math.floor((3 + s.upgrades.fertilizer * 3 + (s.upgrades.seeds||0)*6+(s.upgrades.hoardseeds||0)*6)*crewMultiplier(s,'field')); }
    function batch(s) { return Math.floor([0,2,5,10,20,30,40][s.upgrades.mill]*crewMultiplier(s,'mill')); }
    function queueCapacity(s) { return [10000,25000,50000,100000][s.upgrades.millqueue||0]; }
    function millDuration(s) { return [5000,4000,3000,2000,1000][s.upgrades.milldrive||0]; }
    function millRemaining(s,now) {
        if(!s.queue||!batch(s))return 0;
        return Math.max(0,s.millAt-now)+Math.max(0,Math.ceil(s.queue/batch(s))-1)*millDuration(s);
    }
    function bakeRemaining(s,now) {
        if(!s.bakeQueue||!bakeBatch(s))return 0;
        return Math.max(0,s.bakeAt-now)+Math.ceil(Math.max(0,s.bakeQueue-s.bakeBatchSize)/bakeBatch(s))*bakeDuration(s);
    }
    function random(s) { s.seed = (Math.imul(1664525,s.seed)+1013904223) >>> 0; return s.seed / 4294967296; }
    function plant(s,index,now) {
        var plot=s.plots[index];
        if (!plot || plot.at) return false;
        plot.started=now; plot.at=now+duration(s); plot.yield=yieldPerPlot(s); return true;
    }
    function plantAll(s,now) { var count=0; s.plots.forEach(function (_,i) { if(plant(s,i,now)) count++; }); return count; }
    function harvest(s,index,now) {
        var plot=s.plots[index];
        if(!plot || !plot.at || plot.at>now) return null;
        var roll=random(s), kind=roll<.01?'golden':roll<.04?'giant':'normal';
        var amount=plot.yield*(kind==='golden'?10:kind==='giant'?3:1);
        s.corn=Math.min(MAX,s.corn+amount); s.total=Math.min(MAX,s.total+amount); s.harvests=Math.min(MAX,s.harvests+1);
        if(kind!=='normal') s.rare=Math.min(MAX,s.rare+1);
        plot.at=0; plot.yield=0; plot.started=0;
        if(s.upgrades.planter) plant(s,index,now);
        return {amount:amount,kind:kind};
    }
    function harvestAll(s,now) {
        var result={amount:0,count:0,kind:'normal'};
        s.plots.forEach(function (_,i) { var hit=harvest(s,i,now); if(hit) {result.amount+=hit.amount;result.count++;if(hit.kind==='golden'||(hit.kind==='giant'&&result.kind==='normal'))result.kind=hit.kind;} });
        return result;
    }
    function queueMeal(s,amount,now) {
        if(!s.upgrades.mill || !Number.isSafeInteger(amount) || amount<=0 || s.queue+amount>queueCapacity(s) || s.corn<amount*10) return false;
        s.corn-=amount*10; s.queue+=amount;
        if(!s.millAt) {s.millBatchMs=millDuration(s);s.millAt=now+s.millBatchMs;}
        return true;
    }
    function millPlan(s) {
        var order=productionTarget(s).order,baking=s.autoBake&&s.upgrades.baker&&s.upgrades.oven;
        var needed=Math.max(0,(baking?mealReserve(s)+Math.max(0,(order.bread||0)-s.bread-s.bakeQueue)*10:order.meal)-s.meal-s.queue);
        var available=Math.max(0,Math.floor((s.corn-order.corn)/10));
        return {needed:needed,available:available,amount:Math.min(needed,available,queueCapacity(s)-s.queue)};
    }
    function autoQueue(s,now) {
        if(!s.autoMill||s.upgrades.mill<1)return;
        var plan=millPlan(s);
        if(plan.amount)queueMeal(s,plan.amount,now);
    }
    function advance(s,now) {
        now=Math.max(s.updatedAt,number(now,s.updatedAt,Number.MAX_SAFE_INTEGER));
        var elapsed=now-s.updatedAt, end=s.updatedAt+Math.min(elapsed,OFFLINE_HOURS*HOUR), cursor=s.updatedAt;
        var before=s.total, meals=s.meal, bread=s.baked, kind='normal';
        autoBake(s,cursor);autoQueue(s,cursor);
        // Resolve actual due events, so delayed timers and offline production use the same rules.
        while(true) {
            var next=Math.min(s.queue?s.millAt:Infinity,s.bakeQueue?s.bakeAt:Infinity), fieldAt=Infinity;
            if(s.upgrades.harvester) {
                // Full automation gathers the entire crop before replanting together.
                // Existing crops keep their yield and finish time until that harvest.
                var latest=0;
                s.plots.forEach(function(plot){if(plot.at){latest=Math.max(latest,plot.at);fieldAt=Math.min(fieldAt,plot.at);}});
                if(s.upgrades.planter&&latest)fieldAt=latest;
                next=Math.min(next,fieldAt);
            }
            if(next>end || next===Infinity) break;
            cursor=Math.max(cursor,next);
            if(s.upgrades.harvester&&fieldAt<=cursor) {var hit=harvestAll(s,cursor);if(hit.kind==='golden'||(hit.kind==='giant'&&kind==='normal'))kind=hit.kind;}
            if(s.queue && s.millAt<=cursor) {
                var made=Math.min(batch(s),s.queue);
                s.meal=Math.min(MAX,s.meal+made);s.queue-=made;
                if(s.queue){s.millBatchMs=millDuration(s);s.millAt=cursor+s.millBatchMs;}else s.millAt=0;
            }
            if(s.bakeQueue&&s.bakeAt<=cursor){
                var baked=Math.min(s.bakeBatchSize,s.bakeQueue);
                s.bread=Math.min(MAX,s.bread+baked);s.baked=Math.min(MAX,s.baked+baked);s.bakeQueue-=baked;
                if(s.bakeQueue)startBake(s,cursor);else s.bakeAt=0;
            }
            autoBake(s,cursor);autoQueue(s,cursor);
        }
        var gap=now-end;
        if(gap) {s.plots.forEach(function (p) {if(p.at){p.at+=gap;p.started+=gap;}});if(s.millAt)s.millAt+=gap;if(s.bakeAt)s.bakeAt+=gap;}
        s.updatedAt=now;
        return {corn:s.total-before,meal:s.meal-meals,bread:s.baked-bread,kind:kind,capped:elapsed>OFFLINE_HOURS*HOUR};
    }
    function price(s,id) {
        if(!Object.prototype.hasOwnProperty.call(upgrades,id)) return null;
        var config=upgrades[id], level=s.upgrades[id];
        if(level>=config.costs.length) return null;
        var seasonRequired=!!(config.orders||config.bakery||config.fair||config.hoard)&&s.quest<requests.length;
        var ordersRequired=config.orders?config.orders[level]:null;
        var bakeryRequired=config.bakery?config.bakery[level]:null,ovenRequired=!!config.bakery&&id!=='oven'&&!s.upgrades.oven;
        var fairRequired=config.fair?config.fair[level]:null;
        var hoardRequired=config.hoard?config.hoard[level]:null;
        return {hoardRequired:hoardRequired,fairRequired:fairRequired,bakeryRequired:bakeryRequired,ovenRequired:ovenRequired,corn:config.costs[level],meal:config.meals?config.meals[level]:0,locked:(hoardRequired!==null&&(!hoardUnlocked(s)||s.hoardQuest<hoardRequired))||(fairRequired!==null&&(!fairUnlocked(s)||s.fairQuest<fairRequired))||level>=config.limits[chapter(s)]||seasonRequired||ovenRequired||(bakeryRequired!==null&&s.bakeryQuest<bakeryRequired)||(ordersRequired!==null&&s.orders<ordersRequired),chapterRequired:config.limits.findIndex(function (limit) { return level < limit; })+1,seasonRequired:seasonRequired,ordersRequired:ordersRequired};
    }
    function buy(s,id,now) {
        var cost=price(s,id);
        if(!cost || cost.locked || s.corn<cost.corn || s.meal<cost.meal) return false;
        s.corn-=cost.corn;s.meal-=cost.meal;s.upgrades[id]++;
        if(id==='plots') {s.plots.push({at:0,yield:0,started:0});if(s.upgrades.planter)plant(s,s.plots.length-1,now);}
        if(id==='planter') plantAll(s,now);
        if(id==='baker')s.autoBake=true;
        return true;
    }
    function deliver(s,now) {
        var order=request(s);
        if(!canDeliver(s,'town',order))return false;
        s.corn-=order.corn;s.meal-=order.meal;s.corn=Math.min(MAX,s.corn+order.reward);
        if(order.bulk)s.balancedTurn=1;
        if(order.bulk)s.orders=Math.min(MAX,s.orders+1);
        else {
            s.quest++;
            if(s.quest===originalRequests && !s.completedAt)s.completedAt=now;
            if(s.quest===requests.length && !s.expansionCompletedAt)s.expansionCompletedAt=now;
        }
        return order;
    }
    function readBackup(value,user,now){
        if(typeof value!=='string'||value.length>524288)throw new Error('Backup is too large.');
        var backup=JSON.parse(value),saved=backup&&backup.state;
        if(backup.game!=='CornRPG'||String(backup.user)!==String(user)||!saved||!Number.isInteger(saved.version)||saved.version<1||saved.version>8||!saved.upgrades||!Array.isArray(saved.plots))throw new Error('Choose a Corn RPG backup for this account.');
        if(typeof saved.upgrades!=='object'||Array.isArray(saved.upgrades)||saved.plots.length<1||saved.plots.length>maxPlots)throw new Error('Invalid field data.');
        var restored=create(now,saved);
        ['corn','meal','total','quest'].forEach(function(key){if(!Number.isSafeInteger(saved[key])||saved[key]<0||restored[key]!==saved[key])throw new Error('Invalid resource data.');});
        ['queue','millAt','bread','baked','bakeQueue','bakeAt','bakeryQuest','fairQuest','hoardQuest','hoardCorn','hoardCompletedAt','orders'].forEach(function(key){if(saved[key]!==undefined&&restored[key]!==saved[key])throw new Error('Invalid saved progress.');});
        Object.keys(upgrades).forEach(function(id){if(saved.upgrades[id]!==undefined&&saved.upgrades[id]!==restored.upgrades[id])throw new Error('Invalid upgrade data.');});
        if(saved.plots.length!==restored.plots.length)throw new Error('Invalid plot count.');
        saved.plots.forEach(function(plot,i){if(!plot||typeof plot!=='object')throw new Error('Invalid plot data.');['at','yield','started'].forEach(function(key){if(plot[key]!==undefined&&plot[key]!==restored.plots[i][key])throw new Error('Invalid crop data.');});});
        restored.scrollTop=0;return restored;
    }
    return {millPlan:millPlan,hoardChapters:hoardChapters,hoardRequests:hoardRequests,hoardUnlocked:hoardUnlocked,hoardRequest:hoardRequest,deliverHoard:deliverHoard,offlineHours:OFFLINE_HOURS,fairCount:fairCount,fairChapters:fairChapters,fairNames:fairNames,fairLines:fairLines,fairUnlocked:fairUnlocked,fairOffers:fairOffers,fairRequest:fairRequest,productionTarget:productionTarget,canDeliver:canDeliver,deliverFair:deliverFair,chooseCrew:chooseCrew,packingBonus:packingBonus,helpPack:helpPack,readBackup:readBackup,millRemaining:millRemaining,bakeRemaining:bakeRemaining,bakeryChapters:bakeryChapters,bakeryRequests:bakeryRequests,bakeryUnlocked:bakeryUnlocked,bakeryRequest:bakeryRequest,bakeDuration:bakeDuration,bakeBatch:bakeBatch,bakeCapacity:bakeCapacity,mealReserve:mealReserve,queueBread:queueBread,deliverBakery:deliverBakery,originalRequests:originalRequests,maxPlots:maxPlots,request:request,create:create,chapter:chapter,chapters:chapters,requests:requests,upgrades:upgrades,duration:duration,yieldPerPlot:yieldPerPlot,batch:batch,millDuration:millDuration,plant:plant,plantAll:plantAll,harvest:harvest,harvestAll:harvestAll,queueCapacity:queueCapacity,queueMeal:queueMeal,advance:advance,price:price,buy:buy,deliver:deliver,copy:copy};
}));
