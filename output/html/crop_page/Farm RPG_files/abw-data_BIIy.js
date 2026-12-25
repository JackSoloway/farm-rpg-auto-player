/* Original A Barren Wasteland story by magicandwires.com.
 * Original story retained; direction correction and short revisit descriptions added. */
(function (root) {
    "use strict";
    var data = {
    "locations": [
        {
            "x": 0,
            "y": 0,
            "text": "You are in a barren wasteland.  You do not remember how you got here. Smoke billows off to the <i>east</i>.",
            "kill": 0
        },
        {
            "x": 1,
            "y": 0,
            "text": "You find a village that has been torched to the ground. There are bodies scattered everywhere.  Perhaps you were from this village.  You can't remember. There are tracks leading in from the <i>north</i> and out to the <i>south</i>.  A glimmer of something bright catches your eye to the <i>east</i>.",
            "kill": 0,
            "map": "V"
        },
        {
            "x": 1,
            "y": -2,
            "text": "You have encountered a huge group of bandits.  These are the same bandits that burned the village.  They spot you and drag you in before you can escape.  It does not take them long to carve you into bits.",
            "kill": 1,
            "map": "?"
        },
        {
            "x": 1,
            "y": 1,
            "text": "You come across two strangers, both with scorched clothing and a look of fear you can't get past.  They tell you of the horrors that took place in their village and ask you how you survived.  They tell you of a cave to the <i>north-west</i> where others have sought refuge. One of the strangers tells you more about the army that burned their village.  He says they marched in from the <i>north</i> speaking a tongue he had not heard before.",
            "kill": 0,
            "map": "?"
        },
        {
            "x": 0,
            "y": 2,
            "text": "You find a cave with around a dozen people inside.  Many of them have severe burns.  One of them gives you a set of clean robes and some food to eat.  A man acts as if he recognizes you.  He has a puzzled look on his face, but then gives you a <u>sealed envelope</u> and explains that you are to deliver it to a mill to the far <i>south</i>.",
            "kill": 0,
            "gives": "sealed envelope",
            "map": "C",
            "revisit": "You find the cave where the survivors have sought refuge. Many of them have severe burns."
        },
        {
            "x": 0,
            "y": -3,
            "text": "You come across a barely functioning mill.  A man stares at you strangely, as if you don't belong here.",
            "kill": 0,
            "gives": "family ring",
            "takes": "sealed envelope",
            "takestext": "You give the man the <u>sealed envelope</u> from your pocket.  He reads the letter and thanks you, as the letter warns of an approaching force.  He gives you his <u>family ring</u> and asks you to keep it safe.  He suggests that you head <i>west</i> to another town.",
            "map": "M"
        },
        {
            "x": -2,
            "y": -3,
            "text": "You find a bustling town.  There are kids in rags playing in the mud soaked streets.  You go unnoticed as everyone here appears to be hard at work to survive. There are main roads that lead back to the <i>east</i> from where you came, to the <i>north</i> and to the <i>west</i>.",
            "kill": 0,
            "map": "T"
        },
        {
            "x": -2,
            "y": -2,
            "text": "You find a hot spring.  There is a woman nearby washing clothes. The spring water is very hot to the touch, but is soothing at the same time.",
            "kill": 0,
            "takes": "family ring",
            "takestext": "You take the <u>family ring</u> out of your pocket and try it on your finger.  The woman notices the ring and approaches you.  She asks if you are a member of the family the ring represents.  You explain to her that you are not, but that you were given the ring.  Eventually, you find out that she is the sister of the man that gave you the ring.  You give the ring to her and she thanks you for keeping it safe.  She suggests that you continue <i>north</i> to an arena.",
            "map": "S"
        },
        {
            "x": -2,
            "y": -1,
            "text": "In the distance you see a massive arena.  You can hear the cheers of people as they watch the battles. There is a bridge ahead of you.  It looks very old and not maintained.  The terrain is very rough in this area. You notice a <u>silver coin</u> on the ground beside a rock and pick it up.",
            "kill": 0,
            "gives": "silver coin",
            "revisit": "In the distance you see a massive arena. You can hear the cheers of people as they watch the battles. There is a bridge ahead of you. It looks very old and not maintained. The terrain is very rough in this area."
        },
        {
            "x": -2,
            "y": 0,
            "text": "You come across a long wooden bridge over a tall ravine.  You begin to cross the bridge when you hear the sounds of boards breaking and rope tearing.  You fall to your death.",
            "kill": 1,
            "map": "B"
        },
        {
            "x": -2,
            "y": 1,
            "text": "You enter into a city surrounding a giant arena.  There are crowds of people all over. No one seems to notice you.  There are markets all around you and people trying to sell every manner of food, clothes, armor, weapons, etc. It costs a <u>silver coin</u> to enter the arena.",
            "kill": 0,
            "gives": "foreign letter",
            "takes": "silver coin",
            "takestext": "You spend your <u>silver coin</u> and go in.  A man notices you and returns with some guards. They then grab you against your will, but no matter how much you struggle you are carried away. Soon you find yourself in a holding cell.  A man calls you 'prince' and mumbles to another about the price he'll get for you.  A strange aroma fills your nostrils and you black out.  Many hours pass.  Your head hurts still from whatever it was that caused you to black out.  There are dead bandits and horses all around you.  There is a letter written in a foreign language in your pocket, but you cannot read it.  You see a large tower nearby that looks to have been abandoned for a long time. It is eerily quiet. There are tracks leading <i>east</i>.",
            "setx": -4,
            "sety": 4,
            "map": "A",
            "revisit": "You enter into the city surrounding the giant arena. There are crowds of people all over. You keep your distance from the arena entrance."
        },
        {
            "x": 0,
            "y": -2,
            "text": "There is a small creek here that runs <i>south</i>. The carcass of an animal has washed up on the bank.",
            "kill": 0
        },
        {
            "x": -3,
            "y": 4,
            "text": "A merchant with a horse and carriage is here.",
            "kill": 0,
            "takes": "foreign letter",
            "takestext": "He looks at you and grins. You decide to tell the merchant what happened to you and show him the <u>foreign letter</u> you are carrying.  He reads it and tells you the letter is to a king in the far <i>east</i> and that you are the prince of that kingdom that has gone missing.  He gives you back the letter.",
            "gives": "foreign letter",
            "map": "?"
        },
        {
            "x": -2,
            "y": 4,
            "text": "You hear sounds of what could be an group of bandits to the <i>east</i>. The grass is trampled in this area.  It would appear the bandits came through here recently.",
            "kill": 0
        },
        {
            "x": -1,
            "y": 4,
            "text": "You enter into the sights of a large group of bandits.  They surround you quickly and lock you in a cage.  You are tortured and eventually used as food for their dogs.",
            "kill": 1,
            "map": "?"
        },
        {
            "x": 0,
            "y": 4,
            "text": "You hear sounds from the <i>west</i> that sound like bandits. There is a dirt path leading <i>north</i>.",
            "kill": 0
        },
        {
            "x": 0,
            "y": 5,
            "text": "The dirt path you are on appears to go <i>east</i>. You see some strange markings on a nearby rock.",
            "kill": 0
        },
        {
            "x": 1,
            "y": 5,
            "text": "The dirt path you are on now leads to the <i>south-east</i> and branches to the <i>north</i>. Something moved off in the distance.",
            "kill": 0
        },
        {
            "x": 2,
            "y": 4,
            "text": "The dirt path you are on continues <i>east</i>.  You can see a waterfall in that direction. A bee buzzes by your head.",
            "kill": 0
        },
        {
            "x": 3,
            "y": 4,
            "text": "Before you is a beautiful waterfall.  The sounds you hear are calming.  You clean your hands and face in the water. There are rocks scattered all over.  You see a fox nearby.",
            "kill": 0,
            "takes": "foreign letter",
            "takestext": "You see a child with some guards near the waterfall.  He runs over to you and hugs you dearly, but you do not recognize him.  He tells you he is your brother, and that you have been lost for many days.  You show him the <u>foreign letter</u> and he takes it from you.  He tells you to go see your father, the king, and gives you a <u>guard pass</u>.  The castle is to the <i>south-east</i>.",
            "gives": "guard pass",
            "map": "W"
        },
        {
            "x": 4,
            "y": 3,
            "text": "A towering castle stands before you.  There are guards all over. Many people look your way.  It appears you cannot go far without eyes on you.",
            "kill": 0,
            "takes": "guard pass",
            "takestext": "They recognize you and bring you to the king.  The king is glad to see you and explains that you were kidnapped by an enemy army.  You still have no memory.  Three days pass before your memory starts to return.  The king tells you that he has captured the leader of the enemy force that took you and has locked him in the prison to the <i>south</i>.  He gives you a <u>royal seal</u> and asks you to go to the prison.",
            "gives": "royal seal",
            "map": "C"
        },
        {
            "x": 4,
            "y": 1,
            "text": "You find a prison.  It is a vile place filled with vile people. You can hear the prisoners as they scream for mercy.",
            "kill": 0,
            "takes": "royal seal",
            "takestext": "A guard sees you and you show him the <u>royal seal</u>.  He tells you the king has commanded that you be the person to execute the leader of the enemy.  The guard hands you a sword and they bring the prisoner out.  You are still struggling to remember everything, but with a slight hesitation you raise the sword and drop it on the neck of the man before you.  He is dead.  You feel nothing.  Suddenly two man grab you and lock you in a cell.  You learn after months go by that you were actually the prince of a different kingdom, tricked into murdering your own father.  <b><font color='white'>The story is over.</font></b>",
            "end": 1,
            "map": "P"
        },
        {
            "x": -4,
            "y": -3,
            "text": "You stumble on a large bear cave.  The bear quickly picks up your scent and drags you into the cave.  You make a nice meal before the long winter.",
            "kill": 1,
            "map": "?"
        },
        {
            "x": -1,
            "y": 0,
            "text": "The ground is rocky, but passable here.  You can see a bridge to your <i>west</i>. You hear animals nearby.",
            "kill": 0
        },
        {
            "x": -3,
            "y": 0,
            "text": "There is a well travelled dirt path.  There is a bridge to your <i>east</i>, but perhaps this path is safer.",
            "kill": 0
        },
        {
            "x": -4,
            "y": 3,
            "text": "A nearly burned out campfire is here.  It looks as though a few people may have camped here recently. This is a well travelled route.  There are people off in the distance to the <i>north-east.</i>",
            "kill": 0
        },
        {
            "x": -2,
            "y": 3,
            "text": "There is an old wooden crossroads sign.  To the <i>south</i> is an arena.  To the <i>east</i> is the kingdom of ... , you can't make it out. This is a well travelled route.  There are people off in the distance to the <i>north-east.</i>",
            "kill": 0
        },
        {
            "x": 2,
            "y": 3,
            "text": "There are some fallen trees here.  It is difficult to pass, but you manage to find a way. You hear bees buzzing nearby.",
            "kill": 0
        },
        {
            "x": 3,
            "y": 3,
            "text": "Thousands of bees are swarming around a fallen nest.  You are stung and then stung again.  It only takes moments before you fall to the ground from the hundreds of stings you are receiving.",
            "kill": 1,
            "map": "?"
        },
        {
            "x": 0,
            "y": 1,
            "text": "Your head hurts.  You hear sounds of what could be people to the <i>east</i>.",
            "kill": 0
        },
        {
            "x": 0,
            "y": -1,
            "text": "You hear the faint sound of running water.  A small rabbit runs off to your left and is suddenly picked up by an approaching hawk.",
            "kill": 0
        },
        {
            "x": 1,
            "y": -1,
            "text": "It sounds as if a large group of people are near you.  You hear a low drum beat.",
            "kill": 0
        },
        {
            "x": 1,
            "y": -3,
            "text": "You hear a low drum beat to the <i>north</i> of you.",
            "kill": 0
        },
        {
            "x": -3,
            "y": -3,
            "text": "A city is to your <i>east</i>.  There is a tree nearby with large claw marks in it.  You can smell the sap seeping from the marks. The path here continues <i>south</i>.",
            "kill": 0
        },
        {
            "x": -3,
            "y": -4,
            "text": "You come across a hermit living off the land.  He greats you with a smile and some food.  You notice a letter in his cottage with the words 'east of a prison is a well'.",
            "kill": 0,
            "takes": "handwritten note",
            "takestext": "You show the hermit the letter you found.  He tells you that you are the kidnapped prince, but that somehow you escaped the evil king's grasp.  He explains that your home is far <i>west</i> of an arena.",
            "gives": "handwritten note",
            "map": "?"
        },
        {
            "x": 5,
            "y": 1,
            "text": "There is a well here.  It as deep and black as your soul.  You stare down into the dark and hear the sound of water.  You find a loose stone and move it gently.  An <u>old key</u> falls out and you put it in your pocket.",
            "kill": 0,
            "gives": "old key",
            "map": "?",
            "revisit": "There is a well here. It is as deep and black as your soul. You stare down into the dark and hear the sound of water."
        },
        {
            "x": 3,
            "y": 1,
            "text": "You suddenly feel a sense of despair.  There are people in pain near you.",
            "kill": 0
        },
        {
            "x": 3,
            "y": -1,
            "text": "There is a locked door on the side of a hill here.  A very strange door indeed.",
            "kill": 0,
            "takes": "old key",
            "takestext": "Using the <u>old key</u> you found, you open the door.  Inside the small damp room there is a single desk with a <u>handwritten note</u>.  The note details plans of the eastern kingdom to kidnap the western kingdom's prince in order to lure the king of the west and ultimately kill him.  You feel as though you must tell someone of what you have discovered.",
            "gives": "handwritten note",
            "map": "?"
        },
        {
            "x": -6,
            "y": 1,
            "text": "You enter into a beautiful kingdom.  There are flowers and trees everywhere.",
            "takes": "handwritten note",
            "takestext": "A man sees you and quickly runs to you.  You have a hard time keeping up with all he says, but you discover you are a prince that has been missing for days.  You are brought to the king, your father.  He begins to cry the moment he sees you.  Your memory starts to clear.  You tell the king of the <u>handwritten note</u> you found and he quickly orders a group of soldiers to travel to the eastern kingdom.  A week passes and you are beginning to feel like yourself.  You come to learn that the soldiers attacked and wiped out the eastern kingdom.  You feel safe again.  <b><font color='white'>The story is over.</font></b>",
            "kill": 0,
            "end": 1,
            "map": "?"
        },
        {
            "x": -4,
            "y": 1,
            "text": "As you are walking you step onto leaves that were covering a deep hole.  The fall shatters one of your legs.  3 days pass.  No food.  No water. ",
            "kill": 1,
            "map": "?"
        },
        {
            "x": -1,
            "y": 1,
            "text": "For a split second a memory returns.  You have a vision of riding with your father on a hunting trip.",
            "kill": 0
        },
        {
            "x": -1,
            "y": -3,
            "text": "For a split second a memory returns.  You have a vision of being thrown from a horse.  You remember hitting your head.",
            "kill": 0
        },
        {
            "x": 1,
            "y": 2,
            "text": "There is a rocky path to the <i>west</i>.  To the far <i>north</i> You see what appears to be a huge mountain.",
            "kill": 0
        },
        {
            "x": -2,
            "y": 2,
            "text": "For a split second a memory returns.  After hitting your head you were found by a woman and taken into a small village to rest.",
            "kill": 0
        },
        {
            "x": 2,
            "y": -1,
            "text": "There are some words drawn in the sand here.  'the meeting place is nearby'",
            "kill": 0
        },
        {
            "x": 2,
            "y": 1,
            "text": "There is an old wooden crossroads sign.  To the <i>north-east</i> is the kingdom of ... , you can't make it out.  To the <i>east</i> is a prison.",
            "kill": 0
        },
        {
            "x": -3,
            "y": 2,
            "text": "For a split second a memory returns. Your home is at war with another kingdom.",
            "kill": 0
        },
        {
            "x": 0,
            "y": -4,
            "text": "You begin to cross some rugged terrain when out of the corner of your eye you notice a mountain lion. As you begin to attempt to retreat the lion quickly closes in on you and with a quick snap, your throat lands between its jaws.  You struggle for only a moment and make a nice meal for the lion and her cubs.",
            "kill": 1,
            "map": "?"
        },
        {
            "x": 2,
            "y": 0,
            "text": "There is a man here dressed oddly.  He is staring at you.  You approach him and at first he says nothing. A moment passes and then he begins to speak.  He tells you he is from a place far <i>south</i> of here and that he has come north looking for some medicine to help his dying son.",
            "kill": 0
        },
        {
            "x": 2,
            "y": -2,
            "text": "There is a small cave here.  Inside appear to be the bones of a small animal and some strange markings on the wall.  You rest here.",
            "kill": 0
        },
        {
            "x": 2,
            "y": -3,
            "text": "To the <i>south</i> you can see the entrance to a small village.",
            "kill": 0
        },
        {
            "x": 2,
            "y": -4,
            "text": "You come across a small village of people.  Many of them seem to remain outside of a small hut.  You approach the hut and woman tells you that the village elder's son is inside and very sick.  She explains that his father went off to find the root of a cadyll tree. This type of tree tends to grow near a waterfall.",
            "kill": 0,
            "takes": "cadyll root",
            "takestext": "You show the woman the <u>cadyll root</u> you found and she quickly takes it from you and enters the hut.  A moment later she comes out and thanks you and gives you a <u>small ruby</u> as a sign of gratitude. She suggests you continue <i>south</i>.",
            "gives": "small ruby",
            "map": "V"
        },
        {
            "x": 3,
            "y": 5,
            "text": "A very tall, white tree is growing here.  You have never seen a tree like this before.  Part of the root is sticking out of the ground.  You break off a piece and put it in your pocket.",
            "kill": 0,
            "gives": "cadyll root",
            "map": "?",
            "revisit": "A very tall, white tree is growing here. You have never seen a tree like this before. Part of the root is sticking out of the ground."
        },
        {
            "x": 2,
            "y": -5,
            "text": "Further <i>south</i> of you is a huge ravine. It appears impassable. To your <i>east</i> or <i>west</i>, there could be a bridge.",
            "kill": 0
        },
        {
            "x": 3,
            "y": -5,
            "text": "Further <i>south</i> of you is a huge ravine. It appears impassable. To your <i>east</i> or <i>west</i>, there could be a bridge.",
            "kill": 0
        },
        {
            "x": 4,
            "y": -5,
            "text": "Further <i>south</i> of you is a huge ravine. It appears impassable. To your <i>east</i> or <i>west</i>, there could be a bridge.",
            "kill": 0
        },
        {
            "x": 0,
            "y": -5,
            "text": "Further <i>south</i> of you is a huge ravine. It appears impassable. To your <i>east</i> or <i>west</i>, there could be a bridge.",
            "kill": 0
        },
        {
            "x": -1,
            "y": -5,
            "text": "Further <i>south</i> of you is a huge ravine. It appears impassable. To your <i>east</i> or <i>west</i>, there could be a bridge.",
            "kill": 0
        },
        {
            "x": -2,
            "y": -5,
            "text": "Further <i>south</i> of you is a huge ravine. It appears impassable. To your <i>east</i> or <i>west</i>, there could be a bridge.",
            "kill": 0
        },
        {
            "x": 1,
            "y": -6,
            "text": "There is a rope bridge here over a huge ravine.  You scurry across it, staring at your death below.  You make it across safely.",
            "kill": 0,
            "map": "B"
        },
        {
            "x": -2,
            "y": -6,
            "text": "You attempt to climb down into the ravine in order to pass it.  As you descend, your foot slips on a loose rock.  You fall a few hundred feet into the ravine, but the fall alone doesn't kill you.  As you lay staring into the sky, unable to move as most of your bones have broken, you notice a few large birds circling above you.  Your death is slow and painful, but the vultures do not seem to care.",
            "kill": 1,
            "map": "?"
        },
        {
            "x": -1,
            "y": -6,
            "text": "You attempt to climb down into the ravine in order to pass it.  As you descend, your foot slips on a loose rock.  You fall a few hundred feet into the ravine, but the fall alone doesn't kill you.  As you lay staring into the sky, unable to move as most of your bones have broken, you notice a few large birds circling above you.  Your death is slow and painful, but the vultures do not seem to care.",
            "kill": 1,
            "map": "?"
        },
        {
            "x": 0,
            "y": -6,
            "text": "You attempt to climb down into the ravine in order to pass it.  As you descend, your foot slips on a loose rock.  You fall a few hundred feet into the ravine, but the fall alone doesn't kill you.  As you lay staring into the sky, unable to move as most of your bones have broken, you notice a few large birds circling above you.  Your death is slow and painful, but the vultures do not seem to care.",
            "kill": 1,
            "map": "?"
        },
        {
            "x": 2,
            "y": -6,
            "text": "You attempt to climb down into the ravine in order to pass it.  As you descend, your foot slips on a loose rock.  You fall a few hundred feet into the ravine, but the fall alone doesn't kill you.  As you lay staring into the sky, unable to move as most of your bones have broken, you notice a few large birds circling above you.  Your death is slow and painful, but the vultures do not seem to care.",
            "kill": 1,
            "map": "?"
        },
        {
            "x": 3,
            "y": -6,
            "text": "You attempt to climb down into the ravine in order to pass it.  As you descend, your foot slips on a loose rock.  You fall a few hundred feet into the ravine, but the fall alone doesn't kill you.  As you lay staring into the sky, unable to move as most of your bones have broken, you notice a few large birds circling above you.  Your death is slow and painful, but the vultures do not seem to care.",
            "kill": 1,
            "map": "?"
        },
        {
            "x": 4,
            "y": -6,
            "text": "You attempt to climb down into the ravine in order to pass it.  As you descend, your foot slips on a loose rock.  You fall a few hundred feet into the ravine, but the fall alone doesn't kill you.  As you lay staring into the sky, unable to move as most of your bones have broken, you notice a few large birds circling above you.  Your death is slow and painful, but the vultures do not seem to care.",
            "kill": 1,
            "map": "?"
        },
        {
            "x": 1,
            "y": -5,
            "text": "To the <i>south</i> of you is a rope bridge over a huge ravine.  There is a sign here in a language you cannot read.",
            "kill": 0
        },
        {
            "x": 1,
            "y": -7,
            "text": "To the <i>north</i> of you is a rope bridge over a huge ravine.  There appears to be a path leading <i>west</i>.",
            "kill": 0
        },
        {
            "x": -1,
            "y": -7,
            "text": "Before you stands a large ancient temple.  There is a stone wheel with a small slot in the center of it.",
            "kill": 0,
            "takes": "small ruby",
            "takestext": "You remove the <u>small ruby</u> from your pocket and place it in the slot.  With a slow turn, the wheel moves and a beam of light begins to shine from the temple towards a large mountain to the <i>north</i>.  ",
            "takesaction": "enteredtemple",
            "map": "T"
        },
        {
            "x": 3,
            "y": 0,
            "text": "This area smells of skunk.  You see an out of place hill to the <i>south</i>.",
            "kill": 0
        },
        {
            "x": 1,
            "y": 3,
            "text": "There is an abandoned cottage here.  It seems no one has lived here in a long time.  Inside on the floor you see a <u>metallic sphere</u> and put it in your pocket. ",
            "kill": 0,
            "gives": "metallic sphere",
            "map": "?",
            "revisit": "There is an abandoned cottage here. It seems no one has lived here in a long time."
        },
        {
            "x": 1,
            "y": 4,
            "text": "From here you can see a structure on the edge of the mountain to the <i>north</i>.",
            "kill": 0
        },
        {
            "x": 1,
            "y": 6,
            "text": "You are very close to the <i>northern</i> mountain.  You hear a loud gnashing sound nearby.",
            "kill": 0
        },
        {
            "x": 1,
            "y": 7,
            "text": "You walk up on a large troll devouring an ox.  He quickly raises up and grabs you by your leg.  You are flailed back and forth against the rocks on the ground.  Apparently trolls do not like humans.  ",
            "kill": 1,
            "map": "?"
        },
        {
            "x": 0,
            "y": 6,
            "text": "There is a footprint in the mud here.  No human made this footprint.",
            "kill": 0
        },
        {
            "x": 2,
            "y": 6,
            "text": "There are three dead ox here.  They were eaten by some other creature.",
            "kill": 0
        },
        {
            "x": 2,
            "y": 7,
            "text": "A fire was burning here recently.  There is a hut that appears to have been recently built. You can see a large mountain to your <i>north-west</i>.",
            "kill": 0
        },
        {
            "x": 0,
            "y": 7,
            "text": "You are walking beneath very large trees.  Their roots make traversing the path you are on difficult.  You can see a large mountain to your <i>north-east</i>.",
            "kill": 0
        },
        {
            "x": 1,
            "y": 8,
            "text": "You are at the foot of a large mountain.  You begin to climb a rocky path and ascend the mountain.  Near the peak is a building with a large glass orb above it.  There is strange writing on the walls of the building.",
            "kill": 0,
            "checkaction": "enteredtemple",
            "checktext": "You can see the light beam from the temple hitting the glass orb.  You can feel yourself leaving this world.  You are transported elsewhere. <b><font color='white'>The story is over.</font></b>",
            "end": 1
        }
    ],
    "items": {
        "sealed envelope": "You inpsect the sealed envelope.  On the outside of a fold is an intact wax seal with an eagle imprinted in the wax.",
        "family ring": "You inpsect the family ring.  It is silver with an orange stone in the center, surrounded by diamonds.",
        "silver coin": "You inpsect the silver coin.  It is very worn with the profile of a man in the center.  The words 'pontifex maximus' are legible along the edge of the coin.",
        "foreign letter": "You inpsect the foreign letter.  The letter appears to have been written recently.  As hard as you try, you cannot make out the language.",
        "guard pass": "You inpsect the guard pass.  It states that the bearer of this pass may be permitted entry to the Kingdom of Garith.",
        "royal seal": "You inpsect the royal seal.  It is a small piece of parchment with a stamp in the center.  There is a lion battling a bear in the center of the seal. ",
        "old key": "You inpsect the old key.  It is small and cold in your hand. ",
        "handwritten note": "You inpsect the handwritten note.  The note details plans of the eastern kingdom to kidnap the western kingdom's prince in order to lure the king of the west and ultimately kill him. ",
        "small ruby": "You inpsect the small ruby.  It appears to have an unnatural glow and is cut in the shape of a circle. ",
        "cadyll root": "You inpsect the cadyll root.  It smells like a mint leaf and a clear gel can be felt along its surface.",
        "metallic sphere": "You inpsect the metallic sphere.  It is very heavy even though it is not very large.  It is a dark metal, but you aren't sure what kind.  There are etchings around the outside of the sphere."
    }
};
    if (typeof module === "object" && module.exports) module.exports = data;
    else root.ABWData = data;
}(typeof window !== "undefined" ? window : this));
