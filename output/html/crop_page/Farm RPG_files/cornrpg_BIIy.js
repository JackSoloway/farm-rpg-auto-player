(function () {
    'use strict';
    var active = null, pausedRoot = null;
    var dialogue = [
      "12 corn? Sure, we can do that.",
      "Shut the gate! The chickens got out last time.",
      "I've got a new machine in mind. Just need the parts.",
      "We're out of sacks. How does this keep happening?",
      "Lorn asked if we grow anything besides corn. Very funny.",
      "Make sure Borgen actually pays us this time.",
      "The hamsters got into the cornmeal again.",
      "You missed a spot.",
      "Well, at least the weather's nice.",
      "Star Meerif wants another corn count. You do it.",
      "Keep that Raptor away from the field.",
      "Who put a hat on the corn?",
      "I've got a Caves & Crawyrms game to prepare tonight.",
      "Lorn was supposed to bring two wagons. TWO.",
      "Those pigeons are back.",
      "I think the pigeons are doing this on purpose.",
      "If I hear one more song about corn...",
      "Too much corn? That's not a thing.",
      "Borgen offered to buy the field. I told him no.",
      "ROOMBA keeps asking me about corn oil.",
      "Leave some room for ROOMBA to get through.",
      "Yep. More corn.",
      "I'm going to automate all of this eventually.",
      "Look at the size of that thing!",
      "Good, that's done. Back to my workshop.",
      "Who keeps putting sacks in front of the door?",
      "Did you check the sprinklers?",
      "Corn RPG. That's what Lorn calls it, anyway.",
      "Borgen wants to open a shop by the Corn Monument. Figures.",
      "Remember when we only needed 12 corn? Those were the days."
    ];
    
    var bakeryDialogue = [
        "Careful, those are hot!",
        "Hot trays go on the rack, please.",
        "Borgen wants my recipe. Ha!",
        "Save that corner piece for Lorn.",
        "The hamsters can have the crumbs.",
        "Buddy offered to help. I told him I've got it.",
        "Jill brought more cornmeal? I'm still using the last batch!",
        "Tea's ready if you want some."
    ];
    
    var buddyDialogue = [
        "Welcome back! There's always room for you here.",
        "Has anyone seen my lantern?",
        "Mariya brought cornbread! Want some?",
        "Lorn's been counting wagons. Sounds boring.",
        "Borgen wants to buy the cave. I told him no!",
        "I know my dragon costume is around here somewhere.",
        "I wonder if Charles Horsington III likes corn?",
        "Just leave those empty sacks by the door."
    ];
    
    var honors = [[100,'A Few Good Kernels'],[1000,'Corn Enthusiast'],[10000,'The Kernel Committee'],[100000,'A Zoning Issue'],[500000,'The Horizon Is Corn'],[1000000,'One in a Million Ears'],[15,'A Proper Corn Operation','quest'],[18,'Town Breadbasket','quest'],[10,'Standing Order','orders'],[25,'The Corn Route','orders'],[50,'Wagonloads of Corn','orders'],[100,'Still Growing Corn','orders'],[1000,'Bring Another Pan','baked'],[10000,'No Crumbs Left','baked'],[9,'Everybody Gets a Piece','bakeryQuest'],[10,'The Regulars','bakeryOrders'],[6,'Open the Gates','fairQuest'],[18,'A Fair Full of Corn','fairQuest'],[36,'See You at the Next Fair','fairQuest'],[4,'A Corner Full of Corn','hoardQuest'],[8,'Both Chambers Full','hoardQuest'],[12,"Buddy's Corn Hoard",'hoardQuest']];
    
    window.initCornRPG = function (root, options) {
        if(document.hidden){pausedRoot=root;return;}
        pausedRoot=null;
        if(active && active.root===root) return;
        if(active) active.stop();
        var returning=!(options&&options.resume)&&(!!root._cornRedemptionSeen||!!(options&&options.refreshRedemption)),session;
        root._cornRedemptionSeen=true;
        var game=window.CornRPG, key='farmrpg.cornrpg.'+root.getAttribute('data-corn-user');
        var codeRedeemed=root._cornCodeRedeemed===true||root.getAttribute('data-corn-redeemed')==='1';
        var cornImage=root.getAttribute('data-corn-image'), raw=null, blocked=false, storageFailed=false, writeFailed=false, view='field';
        var state, plotNodes=[], shopNodes={}, trophyNodes=[], cleanupTimers=new Set(), lastSave=0, overflowCount=-1, monumentCount=-1, holdAwayNotice=false;
        function el(name) { return root.querySelector('[data-corn="'+name+'"]'); }
        function text(name,value) { var node=el(name); if(node.textContent!==String(value))node.textContent=value; }
        function format(value) { return value.toLocaleString(); }
        function formatTotal(value) {
            if(value<=99000000)return format(value);
            var units=['M','B','T'],unit=value>=1000000000000?2:value>=1000000000?1:0;
            var amount=Math.round(value/Math.pow(1000,unit+2)*100)/100;
            if(amount>=1000&&unit<2){amount/=1000;unit++;}
            return amount.toLocaleString(undefined,{maximumFractionDigits:2})+units[unit];
        }
        function durationLabel(ms) {var seconds=Math.ceil(ms/1000),minutes=Math.ceil(seconds/60);return seconds>=3600?Math.floor(minutes/60)+'h '+minutes%60+'m':seconds>=60?Math.floor(seconds/60)+'m '+seconds%60+'s':seconds+'s';}
        function notice(message) { text('notice',message); }
        function redemptionStatus(redeemed) {
            root._cornCodeRedeemed=redeemed;
            text('expansioncode',redeemed?'Your Grow More Corn item code has already been redeemed.':'Your original Grow More Corn item code remains available.');
            el('coderedeemed').hidden=!redeemed;el('codeavailable').hidden=redeemed;el('codeerror').hidden=true;
        }
        function refreshRedemption() {
            if(!returning||!state.completedAt||codeRedeemed)return;
            function failed(){if(active===session)el('codeerror').hidden=false;}
            if(typeof window.fetch!=='function'){failed();return;}
            window.fetch('cornrpg.php?code_status=1',{credentials:'same-origin',cache:'no-store'})
                .then(function(response){if(!response.ok)throw new Error('Redemption check failed');return response.json();})
                .then(function(result){
                    if(active!==session)return;
                    if(String(result.user_id)!==root.getAttribute('data-corn-user')||typeof result.redeemed!=='boolean')throw new Error('Invalid redemption status');
                    redemptionStatus(result.redeemed);
                }).catch(failed);
        }
        function honorKey(honor){return (honor[2]||'total')+':'+honor[0];}
        function decode(value) {
            if(value===null)return null;
            var parsed=JSON.parse(value);
            if(!parsed || (parsed.version!==1&&parsed.version!==2&&parsed.version!==3&&parsed.version!==4&&parsed.version!==5&&parsed.version!==6&&parsed.version!==7&&parsed.version!==8))throw new Error('Unsupported corn save');
            return parsed;
        }
        try { raw=localStorage.getItem(key); state=game.create(Date.now(),decode(raw)); }
        catch(e) { state=game.create(Date.now()); if(raw!==null)blocked=true;else storageFailed=true; }
        view=state.view;
        function storageMessage() {
            el('storage').hidden=!storageFailed&&!blocked;
            text('storage',blocked?'Saved corn progress could not be read. It has not been overwritten. Use Start Over only if you want to start a new game.':'Browser storage is unavailable. Progress is kept for this visit only.');
        }
        function receive(value) {
            raw=value;
            try {state=game.create(Date.now(),decode(value));blocked=false;notice('Progress updated from another tab.');}
            catch(e) {blocked=true;notice('This save could not be read. Your stored progress has been preserved.');}
            storageMessage();
        }
        function fresh() {
            try {var latest=localStorage.getItem(key);storageFailed=writeFailed;if(latest!==raw){receive(latest);render();return false;}}
            catch(e){storageFailed=true;}
            return true;
        }
        function save() {
            if(blocked)return;
            try {
                var latest=localStorage.getItem(key);
                // A background tab must not overwrite a newer journey, including on navigation away.
                if(latest!==raw){receive(latest);return;}
                var serialized=JSON.stringify(state);localStorage.setItem(key,serialized);raw=serialized;storageFailed=false;writeFailed=false;lastSave=Date.now();
            } catch(e){storageFailed=true;writeFailed=true;}
            storageMessage();
        }
        function image(src,className) {var node=document.createElement('img');node.src=src;node.alt='';node.draggable=false;if(className)node.className=className;return node;}
        function build() {
            el('plots').textContent='';
            for(var i=0;i<game.maxPlots;i++){
                var button=document.createElement('button');button.type='button';button.className='corn-plot';button.setAttribute('data-corn-plot',i);
                var art=image(cornImage),label=document.createElement('span'),hint=document.createElement('span'),bar=document.createElement('span');
                label.className='corn-plot-label';hint.className='corn-plot-hint';bar.className='corn-plot-progress';
                button.appendChild(art);button.appendChild(label);button.appendChild(hint);button.appendChild(bar);el('plots').appendChild(button);plotNodes.push({button:button,art:art,label:label,hint:hint,bar:bar});
            }
            el('shop').textContent='';
            Object.keys(game.upgrades).forEach(function(id){
                var row=document.createElement('div');row.className='tapper-generator';row.appendChild(image(game.upgrades[id].fair?cornImage:(id==='oven'||id==='ovenheat')?'/img/cornrpg-oven.png?1':id==='pans'?'/img/cornrpg-baking-pans.png':game.upgrades[id].bakery?'/img/cornrpg-cornbread.png':id==='water'?'/img/cornrpg-watering-can.png':id==='irrigation'?'/img/cornrpg-irrigation.png':id==='milldrive'?'/img/cornrpg-mill-drive.png?1':(id==='mill'||id==='millqueue')?'/img/cornrpg-mill.png?1':(id==='seeds'||id==='hoardseeds')?'/img/items/seeds_corn.png':id==='harvester'?'/img/cornrpg-harvester.png':id==='planter'?'/img/cornrpg-replanter.png':id==='fertilizer'?'/img/cornrpg-fertilizer.png':cornImage,'corn-shop-icon'));
                var info=document.createElement('div');info.className='tapper-generator-info';
                var title=document.createElement('strong');title.textContent=game.upgrades[id].name;info.appendChild(title);
                var description=document.createElement('span');description.textContent=game.upgrades[id].description;info.appendChild(description);
                var status=document.createElement('span');info.appendChild(status);
                var preview=document.createElement('span');preview.className='corn-upgrade-preview';info.appendChild(preview);row.appendChild(info);
                var button=document.createElement('button');button.type='button';button.className='button';button.setAttribute('data-corn-buy',id);row.appendChild(button);el('shop').appendChild(row);shopNodes[id]={row:row,status:status,preview:preview,button:button};
            });
            el('trophies').textContent='';
            honors.forEach(function(honor){var li=document.createElement('li'),name=document.createElement('strong'),caption=document.createElement('span');name.textContent=honor[1];caption.textContent=honor[2]==='hoardQuest'?'Complete '+honor[0]+' deliveries to Buddy':honor[2]==='fairQuest'?'Complete '+honor[0]+' Corn Fair deliveries':honor[2]==='baked'?format(honor[0])+' cornbread baked':honor[2]==='bakeryQuest'?'Complete all 9 bakery deliveries':honor[2]==='bakeryOrders'?'Complete '+honor[0]+' regular bakery orders':honor[2]==='quest'?(honor[0]===15?'Complete 3 next-season deliveries':'Complete all 6 next-season deliveries'):honor[2]==='orders'?'Complete '+honor[0]+' bulk orders':format(honor[0])+' lifetime corn';li.appendChild(name);li.appendChild(caption);el('trophies').appendChild(li);trophyNodes.push({li:li,name:name});});
        }
        function pulse(node) {node.classList.remove('tapper-celebrate');void node.offsetWidth;node.classList.add('tapper-celebrate');}
        function burst(kind,big,complete) {
            if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
            var layer=complete==='hoard'?el('hoard-effects'):complete==='fair'?el('fair-effects'):complete==='bakery'?el('bakery-effects'):complete==='expansion'?el('expansion-effects'):complete?el('reward-effects'):big?el('jill-effects'):el('effects');layer.textContent='';
            var count=complete?36:big?24:kind==='normal'?6:12;
            var particles=[];
            for(var i=0;i<count;i++){
                var art=image(complete==='bakery'?'/img/cornrpg-cornbread.png':cornImage,'corn-particle'+(kind==='giant'?' corn-giant':kind==='golden'?' corn-golden':''));
                art.style.setProperty('--corn-x',Math.round((Math.random()-.5)*300)+'px');art.style.setProperty('--corn-y',Math.round((Math.random()-.5)*250)+'px');art.style.setProperty('--corn-spin',Math.round(Math.random()*540-270)+'deg');layer.appendChild(art);particles.push(art);
            }
            var timer=setTimeout(function(){particles.forEach(function(node){node.remove();});cleanupTimers.delete(timer);},1400);cleanupTimers.add(timer);
        }
        function fillArt(name,count) {var node=el(name);node.textContent='';for(var i=0;i<count;i++)node.appendChild(image(cornImage));}
        function upgradePreview(id) {
            if(id==='faircrew')return 'Crew boost: '+state.upgrades.faircrew*10+'% → '+(state.upgrades.faircrew+1)*10+'%';
            if(id==='oven')return '5 cornbread per 10s · 250 queue capacity';
            if(id==='baker')return 'Fills the baking queue for the selected priority';
            if(id==='pans'||id==='ovenheat'||id==='shelves'){var baking={upgrades:Object.assign({},state.upgrades),crewFocus:state.crewFocus};baking.upgrades[id]++;return id==='pans'?'Cornbread per batch: '+game.bakeBatch(state)+' → '+game.bakeBatch(baking):id==='ovenheat'?'Baking time: '+game.bakeDuration(state)/1000+'s → '+game.bakeDuration(baking)/1000+'s':'Baking queue: '+format(game.bakeCapacity(state))+' → '+format(game.bakeCapacity(baking));}
            if(id==='plots')return 'Plots: '+state.plots.length+' → '+(state.plots.length+1);
            if(id==='fertilizer'||id==='seeds'||id==='hoardseeds'){var improved={upgrades:Object.assign({},state.upgrades),crewFocus:state.crewFocus};improved.upgrades[id]++;return 'Corn per plot: '+game.yieldPerPlot(state)+' → '+game.yieldPerPlot(improved);}
            if(id==='water'||id==='irrigation'){var next={upgrades:Object.assign({},state.upgrades)};next.upgrades[id]++;return 'Growth: '+(game.duration(state)/1000).toFixed(2)+'s → '+(game.duration(next)/1000).toFixed(2)+'s';}
            if(id==='mill'){var milling={upgrades:Object.assign({},state.upgrades),crewFocus:state.crewFocus};milling.upgrades.mill++;return 'Cornmeal per '+(game.millDuration(state)/1000)+'s: '+game.batch(state)+' → '+game.batch(milling);}
            if(id==='millqueue'){var larger={upgrades:Object.assign({},state.upgrades)};larger.upgrades.millqueue++;return 'Queue capacity: '+format(game.queueCapacity(state))+' → '+format(game.queueCapacity(larger))+' cornmeal';}
            if(id==='milldrive'){var faster={upgrades:Object.assign({},state.upgrades)};faster.upgrades.milldrive++;return 'Batch time: '+(game.millDuration(state)/1000)+'s → '+(game.millDuration(faster)/1000)+'s · '+game.batch(state)+' cornmeal per batch';}
            return id==='planter'?'Replants after every harvest':'Collects ripe corn automatically';
        }
        function render() {
            var now=state.updatedAt, chapter=game.chapter(state),request=game.request(state),complete=state.quest===game.requests.length,originalComplete=state.quest>=game.originalRequests;
            if(view==='mill'&&chapter<2)view='field';
            var hoard=game.hoardUnlocked(state);if(view==='hoard'&&!hoard)view='field';
            var fair=game.fairUnlocked(state);if(view==='fair'&&!fair)view='field';
            var kitchen=game.bakeryUnlocked(state);if(view==='kitchen'&&!kitchen)view='field';
            el('breadstat').hidden=!kitchen;el('stats').style.gridTemplateColumns='repeat('+(kitchen?4:3)+', minmax(0, 1fr))';
            ['corn','meal','total','bread'].forEach(function(name){text(name,formatTotal(state[name]));el(name).setAttribute('title',format(state[name]));el(name).setAttribute('aria-label',format(state[name]));});
            text('chapter',game.chapters[chapter]);text('chaptercount','Chapter '+(chapter+1)+' / '+game.chapters.length);el('chapterprogress').value=complete?3:state.quest%3;
            ['field','upgrades','mill','kitchen','fair','hoard'].forEach(function(name){el(name).hidden=view!==name;});
            root.querySelectorAll('[data-corn-view]').forEach(function(button){var name=button.getAttribute('data-corn-view');button.hidden=(name==='mill'&&chapter<2)||(name==='kitchen'&&!kitchen)||(name==='fair'&&!fair)||(name==='hoard'&&!hoard);button.setAttribute('aria-pressed',String(view===name));});
            var ready=0,empty=0;
            el('plots').style.gridTemplateColumns='repeat('+Math.min(3,state.plots.length)+', minmax(0, 1fr))';
            plotNodes.forEach(function(node,i){
                var plot=state.plots[i];node.button.hidden=!plot;if(!plot)return;
                var ripe=plot.at>0&&plot.at<=now;if(ripe)ready++;if(!plot.at)empty++;
                node.button.className='corn-plot'+(ripe?' corn-ripe':plot.at?' corn-growing':' corn-empty');node.button.disabled=blocked||!!(plot.at&&!ripe);
                var src=plot.at?cornImage:'/img/items/seeds_corn.png';if(node.art.getAttribute('src')!==src)node.art.src=src;
                var label=ripe?'Harvest corn':plot.at?Math.max(1,Math.ceil((plot.at-now)/1000))+'s':'Plant corn';
                if(node.label.textContent!==label)node.label.textContent=label;
                var hint=ripe?plot.yield+'+ corn':plot.at?'':'Tap to plant · Free';
                if(node.hint.textContent!==hint)node.hint.textContent=hint;
                node.hint.style.visibility=hint?'visible':'hidden';
                node.button.setAttribute('aria-label','Plot '+(i+1)+': '+label+(hint?' · '+hint:''));
                node.bar.style.width=(ripe?100:plot.at?Math.max(0,100-(plot.at-now)/Math.max(1,plot.at-plot.started)*100):0)+'%';
            });
            root.querySelector('[data-corn-action="plant"]').disabled=blocked||!empty;
            var harvestButton=root.querySelector('[data-corn-action="harvest"]');harvestButton.disabled=blocked||state.quest<2||!ready;harvestButton.textContent=state.quest<2?'Unlocks after request 2':('Harvest all'+(ready?' ('+ready+')':''));
            text('production',state.plots.length+' plot'+(state.plots.length===1?'':'s')+' · '+game.yieldPerPlot(state)+' corn each · '+(game.duration(state)/1000).toFixed(1)+'s growth'+(state.upgrades.harvester&&state.upgrades.planter?' · Fully automatic':state.upgrades.planter?' · Auto-replanting':''));
            el('automation').hidden=!state.upgrades.planter&&!state.upgrades.harvester;
            text('automation',state.upgrades.harvester&&state.upgrades.planter?'Keeps growing while away, up to 12 hours. '+(complete?'Season complete. Deliver bulk orders to Jill yourself.':'Deliver requests to Jill yourself.'):state.upgrades.planter?'Jill’s replanter handles empty plots. Harvest ripe corn yourself, or add the Corn Harvester.':'The harvester collects ripe corn. Add Jill\'s replanting upgrade to keep the field growing.');
            var availableUpgrades=0,visibleUpgrades=0;
            Object.keys(shopNodes).forEach(function(id){var node=shopNodes[id],cost=game.price(state,id),level=state.upgrades[id];node.row.hidden=(!!game.upgrades[id].bakery&&!kitchen)||(!!game.upgrades[id].fair&&!fair)||(!!game.upgrades[id].hoard&&!hoard)||(!state.showAllUpgrades&&(!cost||cost.locked));node.status.className=game.upgrades[id].costs.length===1&&level===1?'corn-upgrade-unlocked':'';node.status.textContent=game.upgrades[id].costs.length===1&&level===1?'✓ Unlocked':(id==='plots'?'Plots '+state.plots.length:'Level '+level)+' / '+(id==='plots'?game.maxPlots:game.upgrades[id].costs.length);node.button.hidden=game.upgrades[id].costs.length===1&&level===1;node.preview.textContent=cost?upgradePreview(id):'';node.preview.hidden=!cost||cost.ovenRequired;node.button.disabled=blocked||!cost||cost.locked||state.corn<cost.corn||state.meal<cost.meal;if(!node.button.disabled)availableUpgrades++;node.button.textContent=!cost?'Maxed':cost.locked?(cost.hoardRequired!==null?'Complete '+cost.hoardRequired+' deliveries to Buddy':cost.fairRequired!==null?'Complete '+cost.fairRequired+' fair deliveries':cost.seasonRequired?'Finish next season':cost.ovenRequired?'Build the oven':cost.bakeryRequired!==null?'Complete '+cost.bakeryRequired+' bakery deliveries':cost.ordersRequired!==null?'Complete '+cost.ordersRequired+' bulk order'+(cost.ordersRequired===1?'':'s'):'Unlocks in chapter '+cost.chapterRequired):format(cost.corn)+' corn'+(cost.meal?' + '+format(cost.meal)+' meal':'');node.button.setAttribute('aria-label',game.upgrades[id].name+': '+node.button.textContent);if(!node.row.hidden)visibleUpgrades++;});
            el('shopempty').hidden=visibleUpgrades>0;
            var filter=root.querySelector('[data-corn-action="shopfilter"]');filter.textContent=state.showAllUpgrades?'Hide completed and locked upgrades':'Show all upgrades';filter.setAttribute('aria-pressed',String(state.showAllUpgrades));
            text('upgradecount','('+availableUpgrades+')');el('upgradecount').hidden=availableUpgrades===0;
            var count=Math.min(16,Math.max(0,Math.floor(Math.log10(Math.max(1,state.total)))-1)*4);
            if(count!==overflowCount){overflowCount=count;fillArt('overflow',count);}
            el('monument').hidden=chapter<3;count=chapter<3?0:8+Math.min(3,state.quest-9)*8;
            if(count!==monumentCount){monumentCount=count;fillArt('monumentart',count);}
            text('monumentlabel',originalComplete?'Corn Monument complete!':['Corn Monument — foundation work is next.','Corn Monument — foundation complete. Two deliveries remain.','Corn Monument — one delivery remains.'][Math.min(2,Math.max(0,state.quest-9))]);
            text('requestcount',request.bulk?'Bulk order '+(state.orders+1):originalComplete?'Next season delivery '+(state.quest-game.originalRequests+1)+' / '+(game.requests.length-game.originalRequests):"Jill's request "+(state.quest+1)+' / '+game.originalRequests);text('requestname',request?request.name:"More corn for town");text('requesttext',request?request.text:game.requests[11].done);
            el('mealrequirement').hidden=!request||!request.meal;
            el('cornprogress').max=request?request.corn:1;el('cornprogress').value=request?Math.min(state.corn,request.corn):1;
            el('mealprogress').max=request?Math.max(1,request.meal):1;el('mealprogress').value=request?Math.min(state.meal,request.meal):1;
            text('cornneed',request?format(Math.min(state.corn,request.corn))+' / '+format(request.corn):'Complete');text('mealneed',request?format(Math.min(state.meal,request.meal))+' / '+format(request.meal):'Complete');
            text('requestreward',request.reward?'Jill returns '+format(request.reward)+' corn '+(request.bulk?'toward the next bulk order.':'toward the next stage.'):originalComplete?"Finish Jill's seasonal orders and earn the Town Breadbasket trophy.":"Finish this delivery to get the Grow More Corn Town Hall item code.");
            var deliver=root.querySelector('[data-corn-action="deliver"]');deliver.disabled=blocked||!game.canDeliver(state,'town',request);text('deliverlabel',request.bulk?'Deliver bulk order':'Deliver to Jill');el('reward').hidden=!originalComplete;el('expansionreward').hidden=!state.expansionCompletedAt;
            text('rewardnext',complete?'The monument and next season are complete. Mariya’s kitchen is open, and Jill’s bulk orders remain available.':'Your original twelve deliveries are complete. Jill has six next-season orders and new upgrades ready.');
            var batchMs=game.millDuration(state),runningMs=state.millBatchMs;
            text('millstatus',state.upgrades.mill?format(state.queue)+' / '+format(game.queueCapacity(state))+' cornmeal queued · '+game.batch(state)+' per '+(batchMs/1000)+'-second batch'+(state.queue&&runningMs!==batchMs?' · Current batch finishes on its original '+(runningMs/1000)+'s timer.':''):'Build the mill in Upgrades to start processing.');
            var plan=game.millPlan(state),helperStatus;
            if(!state.upgrades.mill)helperStatus='Build Corn Mill in Upgrades to use the helper.';
            else if(!state.autoMill)helperStatus=state.queue?'Mill helper is off. Queued cornmeal will still finish.':'Mill helper is off.';
            else if(!plan.needed)helperStatus=state.queue?'Current cornmeal needs are covered by stored and queued cornmeal.':'Current cornmeal needs are covered.';
            else if(state.queue>=game.queueCapacity(state))helperStatus='The mill queue is full. The helper will add more as space opens.';
            else if(!plan.available)helperStatus='Waiting for spare corn. Corn needed for your production priority is kept aside.';
            else helperStatus='Mill helper is supplying your production priority.';
            text('millhelperstatus',helperStatus);
            text('millremaining',state.queue?'Queued cornmeal finishes in about '+durationLabel(game.millRemaining(state,now))+'. New batches added by the helper extend this.':'No cornmeal queued.');
            el('millprogress').max=runningMs;
            el('millprogress').value=state.queue?Math.max(0,Math.min(runningMs,runningMs-(state.millAt-now))):0;
            text('milltiming',state.upgrades.mill?'The mill finishes one batch every '+(batchMs/1000)+' second'+(batchMs===1000?'':'s')+'. Mill Drive upgrades apply to the next batch.':'The mill starts with 5-second batches.');
            root.querySelectorAll('[data-corn-meal]').forEach(function(button){var amount=Number(button.getAttribute('data-corn-meal'));button.disabled=blocked||!state.upgrades.mill||state.corn<amount*10||state.queue+amount>game.queueCapacity(state);});
            var auto=root.querySelector('[data-corn-action="automill"]');auto.disabled=blocked||!state.upgrades.mill;auto.setAttribute('aria-pressed',String(state.autoMill));auto.textContent="Jill's mill helper: "+(state.autoMill?'On':'Off');var bakery=game.bakeryRequest(state);root.querySelector('[data-corn-action="millmax"]').disabled=blocked||!state.upgrades.mill||state.corn-game.productionTarget(state).order.corn<10||state.queue>=game.queueCapacity(state);
            renderKitchen(now,kitchen);renderFair(now,fair);renderHoard();renderNavigation(kitchen,fair,hoard,request);
            var earned=[],nextHonor=null,unlockedKeys=[];
            honors.forEach(function(honor,i){
                var unlocked=(honor[2]?state[honor[2]]:state.total)>=honor[0];
                if(unlocked){earned.push(honor);unlockedKeys.push(honorKey(honor));}else {var relevant=!honor[2]||(honor[2]==='quest'&&originalComplete)||(honor[2]==='orders'&&complete)||(honor[2]==='baked'&&!!state.upgrades.oven)||(honor[2]==='bakeryQuest'&&kitchen)||(honor[2]==='bakeryOrders'&&!!state.bakeryCompletedAt)||(honor[2]==='fairQuest'&&fair)||(honor[2]==='hoardQuest'&&hoard);var progress=(honor[2]?state[honor[2]]:state.total)/honor[0];if(relevant&&(!nextHonor||progress>nextHonor.progress))nextHonor={honor:honor,progress:progress};}
                trophyNodes[i].name.textContent='✓ '+honor[1];trophyNodes[i].li.hidden=!unlocked;
            });
            var newlyEarned=state.trophyKeys===null?unlockedKeys:unlockedKeys.filter(function(key){return state.trophyKeys.indexOf(key)<0;});
            if(newlyEarned.length)state.latestTrophy=newlyEarned[newlyEarned.length-1];
            state.trophyKeys=unlockedKeys;
            var latest=earned.find(function(honor){return honorKey(honor)===state.latestTrophy;});
            el('trophypanel').hidden=earned.length===0;
            text('trophycount',earned.length+' / '+honors.length);
            text('latesttrophy',latest?'Latest: '+latest[1]:'');
            nextHonor=nextHonor&&nextHonor.honor;
            text('nexttrophy',nextHonor?(nextHonor[2]==='hoardQuest'?'Next trophy after '+nextHonor[0]+' deliveries to Buddy ('+state.hoardQuest+' / '+nextHonor[0]+').':nextHonor[2]==='fairQuest'?'Next trophy after '+nextHonor[0]+' fair deliveries ('+state.fairQuest+' / '+nextHonor[0]+').':nextHonor[2]==='baked'?'Next trophy at '+format(nextHonor[0])+' cornbread baked.':nextHonor[2]==='bakeryQuest'?'Next trophy after all 9 bakery deliveries.':nextHonor[2]==='bakeryOrders'?'Next trophy after '+nextHonor[0]+' regular bakery orders.':nextHonor[2]==='quest'?'Next trophy after '+(nextHonor[0]-game.originalRequests)+' next-season deliveries.':nextHonor[2]==='orders'?'Next trophy after '+nextHonor[0]+' bulk orders ('+format(state.orders)+' / '+nextHonor[0]+').':'Next trophy at '+format(nextHonor[0])+' lifetime corn.'):'All '+honors.length+' trophies earned.');
            text('harveststats',format(state.harvests)+' plots harvested · '+format(state.rare)+' surprise harvests'+(state.orders?' · '+format(state.orders)+' bulk orders delivered':''));
            storageMessage();
        }
        function renderKitchen(now,unlocked) {
            var order=game.bakeryRequest(state), ms=state.bakeBatchMs;
            text('bakestatus',state.upgrades.oven?format(state.bakeQueue)+' / '+format(game.bakeCapacity(state))+' cornbread queued · '+game.bakeBatch(state)+' per '+game.bakeDuration(state)/1000+'-second batch'+(state.bakeQueue&&(ms!==game.bakeDuration(state)||state.bakeBatchSize!==game.bakeBatch(state))?' · Current tray: '+state.bakeBatchSize+' cornbread on its original '+ms/1000+'s timer.':''):'Build Mariya’s Oven in Upgrades to start baking.');
            text('bakeremaining',state.bakeQueue?'Queued cornbread finishes in about '+durationLabel(game.bakeRemaining(state,now))+'. New trays added by the helper extend this.':'No cornbread queued.');
            el('ovencard').setAttribute('data-baking',String(state.bakeQueue>0));
            el('bakeprogress').max=ms;el('bakeprogress').value=state.bakeQueue?Math.max(0,Math.min(ms,ms-(state.bakeAt-now))):0;
            root.querySelectorAll('[data-corn-bake]').forEach(function(button){var amount=Number(button.getAttribute('data-corn-bake'));button.disabled=blocked||!unlocked||!state.upgrades.oven||state.meal<amount*10||state.bakeQueue+amount>game.bakeCapacity(state);});
            var helper=root.querySelector('[data-corn-action="autobake"]');helper.disabled=blocked||!unlocked||!state.upgrades.baker;helper.setAttribute('aria-pressed',String(state.autoBake));helper.textContent="Mariya's baking helper: "+(state.autoBake?'On':'Off');
            root.querySelector('[data-corn-action="bakemax"]').disabled=blocked||!unlocked||!state.upgrades.oven||state.meal-game.mealReserve(state)<10||state.bakeQueue>=game.bakeCapacity(state);
            var guidance=!state.upgrades.baker?'Buy Mariya’s Baking Helper in Upgrades to queue cornbread automatically.':!state.autoBake?'Mariya’s helper is off. Queued trays will still finish.':order&&state.bread>=order.bread?(game.canDeliver(state,'kitchen',order)?'This delivery is ready for Mariya.':'Cornbread is ready. You may still need other ingredients, or supplies may be set aside for your production priority.'):!state.bakeQueue?'Waiting for spare cornmeal. '+format(game.mealReserve(state))+' cornmeal is kept for deliveries and unlocked upgrades. '+(state.autoMill?'Jill’s mill helper is on. It uses corn left after setting aside enough for your production priority.':'Turn on Jill’s mill helper or queue cornmeal in the Mill.'):'Mariya fills the baking queue for the selected production priority. Delivery and upgrade ingredients are kept aside.';
            var target=game.productionTarget(state);if(state.autoBake&&!state.bakeQueue&&target.track==='fair'&&!target.order.bread)guidance=game.fairRequest(state)?'This fair delivery needs no cornbread. The mill is supplying its cornmeal.':'Choose a fair delivery to start production.';if(state.autoBake&&target.track==='town'&&!state.bakeQueue)guidance='Baking is paused while Jill’s town order has priority. To focus on cornbread, choose Mariya’s kitchen under Production priority.';
            if(state.autoBake&&target.track==='fair'&&state.bakeQueue)guidance='Mariya is baking for the selected fair delivery. Trays already queued will finish even if you change priority.';
            if(state.autoBake&&target.track==='hoard'&&!state.bakeQueue)guidance='Buddy’s current delivery needs only corn. Baking will resume when you choose a priority that needs cornbread.';
            if(state.autoBake&&state.upgrades.baker&&target.track==='all')guidance=state.bakeQueue?'Mariya is baking for all current orders. Cornmeal needed for deliveries and unlocked upgrades is kept aside.':state.bread>=target.order.bread?'Cornbread for all current orders is ready.':'Waiting for spare cornmeal. '+format(game.mealReserve(state))+' cornmeal is kept aside for deliveries and unlocked upgrades.';
            text('bakeguidance',guidance);
            el('millbottleneck').hidden=!unlocked||!state.upgrades.oven||game.bakeBatch(state)*10/game.bakeDuration(state)<=game.batch(state)/game.millDuration(state);
            if(!el('millbottleneck').hidden){
                var advice;
                if(!state.upgrades.mill)advice='Build Corn Mill in Upgrades to make cornmeal.';
                else if(state.upgrades.mill<game.upgrades.mill.costs.length)advice='Upgrade Corn Mill to make more cornmeal per batch.';
                else if(state.upgrades.milldrive<game.upgrades.milldrive.costs.length){var drive=game.price(state,'milldrive');advice=drive.locked?'Complete '+drive.ordersRequired+' of Jill’s bulk orders to unlock the next Mill Drive upgrade.':'Buy the next Mill Drive upgrade to shorten milling time.';}
                else advice='Corn Mill and Mill Drive are fully upgraded. Assign the Fair Work Crew to the mill to increase its output, or let the oven wait for more cornmeal.';
                text('millbottleneck','The oven can use cornmeal faster than the mill makes it. '+advice);
            }
            if(!order)return;
            text('bakerycount',order.bulk?'Regular bakery order '+(state.bakeryOrders+1):'Mariya’s delivery '+(state.bakeryQuest+1)+' / '+game.bakeryRequests.length);
            text('bakeryname',order.name);text('bakerytext',order.text);
            text('bakerychapter',order.bulk?"Regular bakery deliveries":game.bakeryChapters[Math.min(2,Math.floor(state.bakeryQuest/3))]+' · Kitchen chapter '+(Math.floor(state.bakeryQuest/3)+1)+' / 3');
            [['bread','bread','bread'],['meal','bakerymeal','meal'],['corn','bakerycorn','corn']].forEach(function(row){var need=order[row[0]],prefix=row[1];text(prefix+'need',format(Math.min(state[row[2]],need))+' / '+format(need));el(prefix+'progress').max=Math.max(1,need);el(prefix+'progress').value=Math.min(state[row[2]],need);if(row[0]!=='bread')el(prefix+'requirement').hidden=!need;});
            text('bakeryreward',order.reward?'Mariya returns '+format(order.reward)+' corn toward the next order.':'Finish this delivery to earn the Everybody Gets a Piece Corn Cabinet trophy.');
            root.querySelector('[data-corn-action="deliverbakery"]').disabled=blocked||!game.canDeliver(state,'kitchen',order);
            el('bakeryending').hidden=!state.bakeryCompletedAt||view!=='kitchen';
        }
        function deliveryReason(track,order){
            if(blocked)return 'Saved progress could not be read. Your stored save has been preserved.';
            if(!order)return track==='fair'&&state.fairQuest<game.fairCount?'Choose a fair delivery first.':'';
            var missing=[['corn',order.corn-state.corn],['cornmeal',order.meal-state.meal],['cornbread',(order.bread||0)-state.bread]].filter(function(row){return row[1]>0;});
            if(missing.length)return 'Still needed: '+missing.map(function(row){return format(row[1])+' '+row[0];}).join(' · ')+'.';
            if(game.canDeliver(state,track,order))return '';
            var names={town:'Jill’s town orders',kitchen:'Mariya’s kitchen',fair:'Corn Fair',hoard:'Buddy’s Corn Hoard'},target=game.productionTarget(state);
            return 'Supplies are reserved for '+names[target.track]+'. Under Production priority, choose '+names[track]+' to deliver here, or collect enough supplies for both orders.';
        }
        function renderNavigation(kitchen,fair,hoard,request){
            el('jillcard').hidden=view==='kitchen'||view==='fair'||view==='hoard';
            el('prioritypanel').hidden=!kitchen;el('priority').value=state.productionFocus;el('priorityfair').disabled=!fair||state.fairQuest>=game.fairCount;el('priorityhoard').disabled=!hoard||!game.hoardRequest(state);
            var target=game.productionTarget(state),labels={town:'Jill’s town order',kitchen:'Mariya’s kitchen',fair:'Corn Fair',hoard:'Buddy’s Corn Hoard',all:'All current orders'};
            text('prioritysummary','Production: '+labels[target.track]);
            text('priorityhelp',target.track==='all'?'This mode keeps corn and cornmeal for every current delivery out of automatic processing. You can deliver any order when its ingredients are ready. Already queued batches will finish.':'Other deliveries use leftovers after the selected order is covered. Changing priority keeps everything already queued.');
            text('reservations',target.track==='fair'&&!game.fairRequest(state)?'Choose a delivery in the Fair to start production.':'Working on '+labels[target.track]+': '+format(target.order.corn)+' corn and '+format(game.mealReserve(state))+' cornmeal kept aside, plus cornmeal for '+format(Math.max(0,(target.order.bread||0)-state.bread-state.bakeQueue))+' more cornbread.'+(target.track==='all'&&fair&&state.fairQuest<game.fairCount&&!game.fairRequest(state)?' Choose a delivery in the Fair to include it.':''));
            [['field','town',request],['kitchen','kitchen',game.bakeryRequest(state)],['fair','fair',game.fairRequest(state)],['hoard','hoard',game.hoardRequest(state)]].forEach(function(row){var ready=!!row[2]&&game.canDeliver(state,row[1],row[2]);el(row[0]+'ready').hidden=!ready;var reason=deliveryReason(row[1],row[2]);text(row[1]+'deliveryreason',reason);el(row[1]+'deliveryreason').hidden=!reason;});
            if(view==='kitchen'){text('chapter','Mariya’s Kitchen');text('chaptercount',state.bakeryQuest+' / '+game.bakeryRequests.length+' deliveries');el('chapterprogress').max=game.bakeryRequests.length;el('chapterprogress').value=state.bakeryQuest;}
            else if(view==='fair'){text('chapter','Corn Fair');text('chaptercount',state.fairQuest+' / '+game.fairCount+' deliveries');el('chapterprogress').max=game.fairCount;el('chapterprogress').value=state.fairQuest;}
            else if(view==='hoard'){text('chapter',"Buddy's Corn Hoard");text('chaptercount',state.hoardQuest+' / '+game.hoardRequests.length+' deliveries');el('chapterprogress').max=game.hoardRequests.length;el('chapterprogress').value=state.hoardQuest;}
            else el('chapterprogress').max=3;
        }
        function renderIngredients(name,order,progress,fallback){
            var node=el(name),rows=order?[['corn',order.corn,state.corn,cornImage],['cornmeal',order.meal,state.meal,'/img/cornrpg-cornmeal.png'],['cornbread',order.bread,state.bread,'/img/cornrpg-cornbread.png']].filter(function(row){return row[1]>0;}):[];
            var labels=rows.map(function(row){return (progress?format(Math.min(row[1],row[2]))+' / ':'')+format(row[1])+' '+row[0];});
            var prefix=order&&!progress?order.name+': ':'',key=order?prefix+labels.join(' · '):fallback;
            if(node._cornIngredientsKey===key)return;
            node._cornIngredientsKey=key;node.textContent=order?prefix:fallback;
            rows.forEach(function(row,i){var item=document.createElement('span'),label=document.createElement('span');item.className='corn-ingredient';item.appendChild(image(row[3],'corn-inline'));label.textContent=' '+labels[i]+' ';item.appendChild(label);node.appendChild(item);});
        }
        function renderFair(now,unlocked){
            var order=game.fairRequest(state),stage=Math.min(5,Math.floor(state.fairQuest/6));
            el('fairending').hidden=!state.fairCompletedAt||view!=='fair';
            text('fairchapter',unlocked?game.fairChapters[stage]+' · '+state.fairQuest+' / '+game.fairCount+' deliveries':'Finish Mariya’s nine deliveries to open the Fair.');
            text('fairname',game.fairOffers(state).length?game.fairNames[stage][state.fairQuest%6]:'The fair is packed up.');text('fairtext',game.fairOffers(state).length?game.fairLines[stage][0]:'Buddy’s Corn Hoard is open. Your regular town and bakery orders are still available.');
            var offers=game.fairOffers(state);for(var i=0;i<2;i++)renderIngredients('fairoffer'+i,offers[i],false,'All fair deliveries complete');
            root.querySelectorAll('[data-corn-offer]').forEach(function(button){button.disabled=blocked||!offers.length;button.setAttribute('aria-pressed',String(Number(button.getAttribute('data-corn-offer'))===state.fairChoice));});
            renderIngredients('fairneeds',order,true,state.fairQuest<game.fairCount?'Choose a delivery to begin.':'Fair complete');el('fairprogress').value=order?Math.min(order.corn?state.corn/order.corn:1,order.meal?state.meal/order.meal:1,order.bread?state.bread/order.bread:1,1):state.fairQuest>=game.fairCount?1:0;
            root.querySelector('[data-corn-action="deliverfair"]').disabled=blocked||!game.canDeliver(state,'fair',order);
            el('crew').hidden=!state.upgrades.faircrew;var cooldown=Math.max(0,state.crewAt+300000-now);
            text('crewstatus',state.upgrades.faircrew*10+'% boost assigned to the '+state.crewFocus+'.'+(cooldown?' Reassign in '+durationLabel(cooldown)+'.':''));
            el('hoardcrew').hidden=!state.upgrades.faircrew;text('hoardcrewstatus',el('crewstatus').textContent);
            root.querySelectorAll('[data-corn-crew]').forEach(function(button){button.disabled=blocked||!state.upgrades.faircrew||cooldown>0;button.setAttribute('aria-pressed',String(button.getAttribute('data-corn-crew')===state.crewFocus));});
            var wait=Math.max(0,state.helpAt+300000-now);text('packinglabel',wait?'Packing available in '+durationLabel(wait):'Help pack a load: +'+format(game.packingBonus(state))+' corn');root.querySelector('[data-corn-action="helpfair"]').disabled=blocked||!unlocked||!order||wait>0;
        }
        function renderHoard(){
            var order=game.hoardRequest(state),count=game.hoardRequests.length;
            text('hoardcount',order?'Buddy’s delivery '+(state.hoardQuest+1)+' / '+count:'All '+count+' deliveries complete');
            text('hoardchapter',game.hoardChapters[Math.min(2,Math.floor(state.hoardQuest/4))]);
            text('hoardname',order?order.name:'The corn chambers are full.');text('hoardtext',order?order.text:game.hoardRequests[count-1].done);
            text('hoardcornneed',order?format(Math.min(state.corn,order.corn))+' / '+format(order.corn):'Complete');
            el('hoardprogress').max=order?order.corn:1;el('hoardprogress').value=order?Math.min(state.corn,order.corn):1;
            text('hoardreward',order?'Deliver corn to fill the hoard and earn Corn Cabinet trophies.':'All three Corn Hoard trophies earned.');
            text('hoardstored',format(state.hoardCorn)+' corn delivered to Buddy’s cave.');
            root.querySelector('[data-corn-action="deliverhoard"]').disabled=blocked||!game.canDeliver(state,'hoard',order);
            el('hoardending').hidden=!state.hoardCompletedAt||view!=='hoard';
        }
        function change(e){
            holdAwayNotice=false;
            if(e.target===el('priority')&&fresh()&&!blocked){game.advance(state,Date.now());state.productionFocus=e.target.value;notice('Production priority updated. Queued batches will still finish.');save();render();}
            if(!el('backupfile')||e.target!==el('backupfile')||!e.target.files||!e.target.files[0])return;
            var file=e.target.files[0];e.target.value='';if(file.size>524288){text('backupstatus','Choose a backup smaller than 512 KB.');return;}
            var reader=new FileReader();reader.onload=function(){if(active===session)offerRestore(reader.result);};reader.onerror=function(){if(active===session)text('backupstatus','The backup file could not be read.');};reader.readAsText(file);
        }
        function offerRestore(value){
            if(!el('backupfile'))return;
            try {var restored=game.readBackup(value,root.getAttribute('data-corn-user'),Date.now());
                myApp.confirm('Restore this backup? It contains '+format(restored.corn)+' corn, '+restored.quest+' Jill deliveries, '+restored.bakeryQuest+' Mariya deliveries, '+restored.fairQuest+' fair deliveries, and '+restored.hoardQuest+' Buddy deliveries. Current progress will be replaced.','Restore Corn RPG',function(){
                    if(active!==session||!fresh())return;state=restored;view=state.view;blocked=false;
                    text('fairchatter','Backup restored.');text('chatter',state.quest?game.requests[Math.min(state.quest,game.requests.length)-1].done:dialogue[0]);
                    text('buddychatter',state.hoardQuest?game.hoardRequests[state.hoardQuest-1].done:buddyDialogue[0]);
                    text('bakerychatter',state.bakeryQuest?game.bakeryRequests[Math.min(state.bakeryQuest,game.bakeryRequests.length)-1].done:bakeryDialogue[0]);
                    save();render();notice('Backup restored.');text('backupstatus','Backup restored.');
                });
            }catch(error){text('backupstatus','Could not restore this file. Choose a Corn RPG backup for this account.');}
        }
        function exportBackup(){
            if(!el('backupfile'))return;
            var value=JSON.stringify({game:'CornRPG',user:root.getAttribute('data-corn-user'),exportedAt:Date.now(),state:state});
            el('backuptext').value=value;
            try {var url=URL.createObjectURL(new Blob([value],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='corn-rpg-backup.json';document.body.appendChild(link);link.click();link.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);}catch(error){}
            text('backupstatus','Backup prepared. Save the JSON download, or copy the backup text below and keep it somewhere safe.');
        }
        function harvestMessage(hit) {if(!hit||!hit.amount)return;notice(hit.kind==='golden'?'Golden corn! '+format(hit.amount)+' corn harvested.':hit.kind==='giant'?'Giant corn! '+format(hit.amount)+' corn harvested.':'Harvested '+format(hit.amount)+' corn.');burst(hit.kind,false);}
        function click(e) {
            holdAwayNotice=false;
            var button=e.target.closest('button');if(!button||!root.contains(button)||button.disabled)return;
            if(!fresh())return;
            var action=button.getAttribute('data-corn-action');
            if((action==='export'||action==='import'||action==='restoretext')&&!el('backupfile'))return;
            if(blocked&&action!=='reset'&&action!=='import'&&action!=='restoretext')return;
            if(!blocked)game.advance(state,Date.now());
            var now=state.updatedAt, celebrateCompletion=false;
            if(button.hasAttribute('data-corn-view')){view=button.getAttribute('data-corn-view');state.view=view;state.scrollTop=0;}
            else if(button.hasAttribute('data-corn-offer')){state.fairChoice=Number(button.getAttribute('data-corn-offer'));notice('Fair delivery selected. Queued batches will still finish.');}
            else if(button.hasAttribute('data-corn-crew')){if(game.chooseCrew(state,button.getAttribute('data-corn-crew'),now))notice('Work crew reassigned.');}
            else if(action==='shopfilter')state.showAllUpgrades=!state.showAllUpgrades;
            else if(action==='export'){exportBackup();return;}
            else if(action==='import'){el('backupfile').click();return;}
            else if(action==='restoretext'){offerRestore(el('backuptext').value);return;}
            else if(action==='helpfair'){var bonus=game.helpPack(state,now);if(bonus)notice('Load packed. '+format(bonus)+' bonus corn.');}
            else if(action==='deliverhoard'){var order=game.deliverHoard(state,now);if(order){text('buddychatter',order.done);notice(state.hoardCompletedAt?"Buddy's Corn Hoard is full!":'Corn delivered to Buddy.');if(state.hoardCompletedAt)celebrateCompletion='hoard';else pulse(root.querySelector('[data-corn-action="deliverhoard"]'));}}
            else if(action==='talkbuddy'){text('buddychatter',buddyDialogue[state.buddyDialogue%buddyDialogue.length]);state.buddyDialogue=(state.buddyDialogue+1)%buddyDialogue.length;}
            else if(action==='deliverfair'){var stage=Math.min(5,Math.floor(state.fairQuest/6)),load=game.deliverFair(state,now);if(load){text('fairchatter',game.fairLines[stage][1]);notice('Fair delivery complete.');if(state.fairCompletedAt)celebrateCompletion='fair';}}
            else if(button.hasAttribute('data-corn-plot')){var index=Number(button.getAttribute('data-corn-plot'));var hit=game.harvest(state,index,now);if(hit)harvestMessage(hit);else if(game.plant(state,index,now))notice('Corn planted.');}
            else if(button.hasAttribute('data-corn-buy')){var id=button.getAttribute('data-corn-buy');if(game.buy(state,id,now)){notice(game.upgrades[id].name+' upgraded.');pulse(button);}}
            else if(button.hasAttribute('data-corn-bake')){var amount=Number(button.getAttribute('data-corn-bake'));if(game.queueBread(state,amount,now))notice(format(amount)+' cornbread queued.');}
            else if(action==='bakemax'){var amount=Math.min(game.bakeCapacity(state)-state.bakeQueue,Math.max(0,Math.floor((state.meal-game.mealReserve(state))/10)));notice(amount&&game.queueBread(state,amount,now)?format(amount)+' cornbread queued. Delivery and upgrade cornmeal kept aside.':"The baking queue is full, or the remaining cornmeal is set aside for deliveries and upgrades.");}
            else if(action==='autobake'&&state.upgrades.baker){state.autoBake=!state.autoBake;notice(state.autoBake?'Mariya will fill the baking queue for the selected priority.':'Baking helper off. Queued trays will still finish.');}
            else if(action==='deliverbakery'){var finished=!!state.bakeryCompletedAt,order=game.deliverBakery(state,now);if(order){text('bakerychatter',order.done);notice(order.bulk?'Bakery order delivered.':'Mariya’s delivery complete!');if(!finished&&state.bakeryCompletedAt)celebrateCompletion='bakery';else pulse(root.querySelector('[data-corn-action="deliverbakery"]'));}}
            else if(action==='talkmariya'){text('bakerychatter',bakeryDialogue[state.bakeryDialogue%bakeryDialogue.length]);state.bakeryDialogue=(state.bakeryDialogue+1)%bakeryDialogue.length;}
            else if(button.hasAttribute('data-corn-meal')){var amount=Number(button.getAttribute('data-corn-meal'));if(game.queueMeal(state,amount,now))notice(format(amount)+' cornmeal queued.');}
            else if(action==='plant'){var planted=game.plantAll(state,now);if(planted)notice(planted+' plots planted.');}
            else if(action==='harvest'&&state.quest>=2)harvestMessage(game.harvestAll(state,now));
            else if(action==='millmax'){var request=game.request(state);var bakery=game.bakeryRequest(state);var spare=Math.max(0,state.corn-game.productionTarget(state).order.corn);var count=Math.min(game.queueCapacity(state)-state.queue,Math.floor(spare/10));notice(count&&game.queueMeal(state,count,now)?format(count)+' cornmeal queued. Corn needed for your production priority is kept aside.':'No spare corn. The rest is needed for your production priority.');}
            else if(action==='automill'){state.autoMill=!state.autoMill;notice(state.autoMill?'Mill helper on. Delivery corn is kept aside. It also supplies baking when Mariya’s helper is on.':'Mill helper off. Queued batches will still finish.');}
            else if(action==='deliver'){
                var wasOriginal=!!state.completedAt,wasExpansion=!!state.expansionCompletedAt,request=game.deliver(state,now);
                if(request){
                    view='field';text('chatter',request.done);
                    celebrateCompletion=!wasOriginal&&state.completedAt?'original':!wasExpansion&&state.expansionCompletedAt?'expansion':false;
                    notice(celebrateCompletion==='original'?'Corn Monument complete! Your Town Hall code is below. Next season is now unlocked.':celebrateCompletion==='expansion'?'Next season complete! The town is supplied. Bulk orders are now available.':request.bulk?'Bulk order delivered. Jill has the next order ready.':'Delivery complete! '+(state.quest%3===0?'The next chapter is ready.':'Jill has another order ready.'));
                    pulse(root.querySelector('.corn-jill-heading img'));if(!celebrateCompletion)burst('golden',true);
                }
            }
            else if(action==='talk'){text('chatter',dialogue[state.dialogue%dialogue.length]);state.dialogue=(state.dialogue+1)%dialogue.length;}
            else if(action==='reset'){
                myApp.confirm('Start Corn RPG over? Your fields, kitchen, fair, hoard, resources, upgrades and endings will be lost. Your actual farm is unaffected.','Corn RPG',function(){if(!active||active.root!==root||!fresh())return;blocked=false;state=game.create(Date.now());view='field';text('chatter',dialogue[0]);notice('Starting over. Tap an empty plot to plant corn.');save();render();});
                return;
            }
            save();render();
            if(celebrateCompletion){
                var target=el(celebrateCompletion==='hoard'?'hoardending':celebrateCompletion==='fair'?'fairending':celebrateCompletion==='bakery'?'bakeryending':celebrateCompletion==='expansion'?'expansionreward':'reward');
                target.open=true;pulse(target);burst('golden',true,celebrateCompletion==='hoard'?'hoard':celebrateCompletion==='fair'?'fair':celebrateCompletion==='bakery'?'bakery':celebrateCompletion==='expansion'?'expansion':true);
                var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                target.scrollIntoView({behavior:reduced?'auto':'smooth',block:'nearest'});
            }
        }
        function finishAnimation(e){e.target.classList.remove('tapper-celebrate');}
        function storage(e){if(e.key===key||e.key===null){if(!fresh())return;}}
        build();
        text('chatter',state.orders?'There\'s another order when you\'re ready.':state.quest?game.requests[state.quest-1].done:dialogue[0]);
        if(state.total)notice("Welcome back.");
        text('buddychatter',state.hoardQuest?game.hoardRequests[state.hoardQuest-1].done:buddyDialogue[0]);
        text('bakerychatter',state.bakeryQuest?game.bakeryRequests[Math.min(state.bakeryQuest,game.bakeryRequests.length)-1].done:bakeryDialogue[0]);
        var away=blocked?null:game.advance(state,Date.now());
        holdAwayNotice=!!(away&&(away.corn||away.meal||away.bread));
        if(holdAwayNotice)notice(away.meal<0&&!away.bread?'While away: '+format(away.corn)+' corn harvested. Cornmeal has been queued for baking.'+(away.capped?' Offline production is capped at twelve hours.':''):away.bread?'While away: '+format(away.corn)+' corn harvested and '+format(away.bread)+' cornbread baked. Cornmeal was used for baking.'+(away.capped?' Offline production is capped at twelve hours.':''):'While away: '+format(away.corn)+' corn and '+format(away.meal)+' cornmeal.'+(away.capped?' Offline production is capped at twelve hours.':''));
        root.addEventListener('change',change);root.addEventListener('click',click);root.addEventListener('animationend',finishAnimation);window.addEventListener('storage',storage);
        var timer=setInterval(function(){if(!fresh()||blocked)return;var result=game.advance(state,Date.now());if(!document.hidden&&view==='field'&&result.corn){burst(result.kind,false);if(result.kind!=='normal'&&!holdAwayNotice)notice('Jill found '+(result.kind==='golden'?'golden':'giant')+' corn! '+format(result.corn)+' corn harvested.');}if(Date.now()-lastSave>=5000)save();render();},1000);
        active=session={root:root,stop:function(){state.view=view;state.scrollTop=Number(root.querySelector('.page-content').scrollTop)||0;if(!blocked&&fresh()){game.advance(state,Date.now());save();}clearInterval(timer);cleanupTimers.forEach(function(id){clearTimeout(id);});el('effects').textContent='';el('jill-effects').textContent='';el('reward-effects').textContent='';el('expansion-effects').textContent='';el('bakery-effects').textContent='';el('fair-effects').textContent='';el('hoard-effects').textContent='';root.removeEventListener('change',change);root.removeEventListener('click',click);root.removeEventListener('animationend',finishAnimation);window.removeEventListener('storage',storage);active=null;}};
        redemptionStatus(codeRedeemed);render();root.querySelector('.page-content').scrollTop=state.scrollTop;refreshRedemption();
    };
    document.addEventListener('visibilitychange',function(){if(document.hidden){if(active){pausedRoot=active.root;active.stop();}}else if(pausedRoot){var root=pausedRoot;pausedRoot=null;window.initCornRPG(root,{resume:true});}});
    document.addEventListener('pageBeforeAnimation',function(e){var page=e.detail.page;if(page.name!=='cornrpg')pausedRoot=null;if(page.name==='cornrpg')window.initCornRPG(page.container,{refreshRedemption:page.from==='left'});else if(active)active.stop();});
    document.addEventListener('pageBeforeRemove',function(e){if(pausedRoot===e.detail.page.container)pausedRoot=null;if(active&&active.root===e.detail.page.container)active.stop();});
}());
