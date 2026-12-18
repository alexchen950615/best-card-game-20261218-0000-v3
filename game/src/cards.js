// Lanternfall card pool: 48 original guardians and rites across four harbour factions.
// fx codes are interpreted by engine.js: burnHero:n, burnAny:n, burnAll:n, heal:n,
// draw:n, buffAllies:a/h, gainLantern:n, shieldAlly, freeze (enemy skips attack),
// echo (return a fallen ally to hand), grow:a/h each turn start.
const C = (id, name, faction, kind, cost, atk, hp, rarity, kw, fx, text, icon) =>
  ({ id, name, faction, kind, cost, atk, hp, rarity, kw, fx, text, icon });

export const FACTIONS = {
  ember:   { label: 'Ember Court',  glyph: '♨', hue: ['#ff9a4d', '#7a2408'] },
  tide:    { label: 'Tidebound',    glyph: '≈', hue: ['#5fd8f2', '#0b3d5c'] },
  verdant: { label: 'Verdant Pact', glyph: '❦', hue: ['#8fe89b', '#14532a'] },
  void:    { label: 'Void Choir',   glyph: '☾', hue: ['#cfa8ff', '#33145e'] },
};

export const CARDS = [
  // ---- Ember Court: burn, pierce, bargains ----
  C('ember-spark','Cinder Sprite','ember','guardian',1,2,1,'common',['swift'],'','<b>Swift.</b> A spark that learned to giggle.','flame'),
  C('ember-lamp','Lampwick Duelist','ember','guardian',2,3,2,'common',[],'burnHero:1','<b>Arrival:</b> deal 1 to the rival keeper.','sword'),
  C('ember-ash','Ashen Hound','ember','guardian',2,2,3,'common',['thorns'],'','<b>Thorns 1.</b> It fetches what the fire leaves.','hound'),
  C('ember-coal','Coalheart Brute','ember','guardian',3,4,3,'common',[],'','Slow, warm, and impossible to argue with.','fist'),
  C('ember-fox','Kiln Fox','ember','guardian',3,3,3,'rare',['pierce'],'','<b>Pierce.</b> Nine tails, all of them lit.','fox'),
  C('ember-smith','Harbour Smith','ember','guardian',4,3,5,'rare',[],'buffAllies:1/0','<b>Arrival:</b> your other guardians gain +1 attack.','hammer'),
  C('ember-drake','Cinder Drake','ember','guardian',5,5,4,'rare',['swift'],'','<b>Swift.</b> The harbour bell rings itself when it lands.','drake'),
  C('ember-phoenix','Ninth Lantern Phoenix','ember','guardian',7,7,6,'legendary',['swift','pierce'],'burnAll:2','<b>Swift, Pierce. Arrival:</b> deal 2 to all enemy guardians.','phoenix'),
  C('ember-spark-rite','Spark Rite','ember','rite',1,0,0,'common',[],'burnAny:2','Deal 2 damage to any guardian or keeper.','bolt'),
  C('ember-rain','Ember Rain','ember','rite',3,0,0,'rare',[],'burnAll:2','Deal 2 damage to all enemy guardians.','rain'),
  C('ember-bargain','Reckless Bargain','ember','rite',2,0,0,'rare',[],'draw:2;selfBurn:2','Draw 2 cards. Take 2 damage. The Court insists.','scroll'),
  C('ember-sun','Borrowed Sun','ember','rite',6,0,0,'epic',[],'burnAny:6;draw:1','Deal 6 damage to anything. Draw a card.','sun'),

  // ---- Tidebound: shields, draw, control ----
  C('tide-crab','Lantern Crab','tide','guardian',1,1,3,'common',['guard'],'','<b>Guard.</b> Carries a light it refuses to explain.','crab'),
  C('tide-singer','Reef Singer','tide','guardian',2,2,3,'common',[],'draw:1','<b>Arrival:</b> draw a card.','wave'),
  C('tide-warden','Breakwater Warden','tide','guardian',3,2,6,'common',['guard'],'','<b>Guard.</b> The wave breaks. She does not.','shield'),
  C('tide-eel','Glass Eel','tide','guardian',3,4,2,'rare',['swift'],'','<b>Swift.</b> Seen only by the ripples it leaves.','eel'),
  C('tide-turtle','Chart Turtle','tide','guardian',4,2,7,'rare',['guard','shield'],'','<b>Guard, Shield.</b> Every route home is carved on its shell.','turtle'),
  C('tide-captain','Captain of Low Water','tide','guardian',5,4,5,'rare',[],'shieldAlly','<b>Arrival:</b> give another ally a Shield.','anchor'),
  C('tide-whale','Sky-Whale Calf','tide','guardian',6,5,8,'epic',['guard'],'heal:4','<b>Guard. Arrival:</b> heal your keeper for 4.','whale'),
  C('tide-leviathan','Mother of the Ninth Tide','tide','guardian',8,7,10,'legendary',['guard','shield'],'draw:2','<b>Guard, Shield. Arrival:</b> draw 2 cards.','leviathan'),
  C('tide-surge','Surge','tide','rite',1,0,0,'common',[],'gainLantern:1;draw:1','Gain a lantern this turn. Draw a card.','surge'),
  C('tide-ice','Stillwater Seal','tide','rite',2,0,0,'common',[],'freeze','Freeze an enemy guardian: it cannot attack next turn.','snow'),
  C('tide-ward','Harbour Ward','tide','rite',3,0,0,'rare',[],'shieldAll','Give all your guardians Shield. Draw a card.','ward'),
  C('tide-maelstrom','Maelstrom Ledger','tide','rite',5,0,0,'epic',[],'burnAll:3;draw:1','Deal 3 to all enemy guardians. Draw a card.','vortex'),

  // ---- Verdant Pact: growth and healing ----
  C('verd-sprout','Pavement Sprout','verdant','guardian',1,1,2,'common',[],'grow:1/1','<b>Growth:</b> +1/+1 at the start of your turn.','sprout'),
  C('verd-moth','Pollen Moth','verdant','guardian',2,2,2,'common',['swift'],'heal:2','<b>Swift. Arrival:</b> heal your keeper for 2.','moth'),
  C('verd-boar','Bramble Boar','verdant','guardian',3,3,4,'common',['thorns'],'','<b>Thorns 1.</b> The hedge learned to charge.','boar'),
  C('verd-keeper','Orchard Keeper','verdant','guardian',3,2,4,'rare',[],'buffAllies:0/2','<b>Arrival:</b> your other guardians gain +2 health.','tree'),
  C('verd-stag','Mossback Stag','verdant','guardian',4,4,5,'rare',[],'grow:0/2','<b>Growth:</b> +0/+2 at the start of your turn.','stag'),
  C('verd-witch','Hedge Witch of Pier Nine','verdant','guardian',4,3,4,'rare',[],'heal:3;draw:1','<b>Arrival:</b> heal 3 and draw a card.','witch'),
  C('verd-golem','Rootbound Golem','verdant','guardian',6,5,9,'epic',['guard'],'','<b>Guard.</b> Planted by a keeper who never came back.','golem'),
  C('verd-worldtree','The First Lantern Tree','verdant','guardian',8,6,12,'legendary',['guard','thorns'],'buffAllies:1/1','<b>Guard, Thorns. Arrival:</b> allies gain +1/+1.','worldtree'),
  C('verd-rain','Kind Rain','verdant','rite',1,0,0,'common',[],'heal:4','Heal your keeper for 4.','rain'),
  C('verd-bloom','Sudden Bloom','verdant','rite',2,0,0,'rare',[],'buffOne:2/2','Give a guardian +2/+2.','bloom'),
  C('verd-seeds','Pocketful of Seeds','verdant','rite',3,0,0,'rare',[],'draw:2;heal:2','Draw 2 cards and heal 2.','seeds'),
  C('verd-spring','Second Spring','verdant','rite',5,0,0,'epic',[],'heal:8;buffAllies:1/1','Heal 8. Your guardians gain +1/+1.','spring'),

  // ---- Void Choir: drain and echoes ----
  C('void-acolyte','Choir Acolyte','void','guardian',1,2,1,'common',['drain'],'','<b>Drain.</b> Sings one note, perfectly, forever.','moon'),
  C('void-bell','Drowned Bell','void','guardian',2,1,4,'common',['guard'],'','<b>Guard.</b> It tolls for ships that have not sunk yet.','bell'),
  C('void-mirror','Mirror Revenant','void','guardian',3,3,3,'rare',[],'echo','<b>Arrival:</b> return a fallen ally to your hand.','mirror'),
  C('void-widow','Widow of the Undertow','void','guardian',4,4,3,'rare',['drain'],'','<b>Drain.</b> She collects what the tide owes.','widow'),
  C('void-conductor','Hollow Conductor','void','guardian',5,4,5,'epic',[],'buffAllies:1/1','<b>Arrival:</b> your other guardians gain +1/+1.','baton'),
  C('void-serpent','Eclipse Serpent','void','guardian',6,6,5,'epic',['swift','drain'],'','<b>Swift, Drain.</b> It swallows the light first.','serpent'),
  C('void-angel','Angel of the Sunken Choir','void','guardian',7,6,7,'legendary',['drain','shield'],'burnHero:3','<b>Drain, Shield. Arrival:</b> deal 3 to the rival keeper.','angel'),
  C('void-admiral-echo','Echo of the Hollow Admiral','void','guardian',9,9,9,'legendary',['guard','drain'],'burnAll:3','<b>Guard, Drain. Arrival:</b> deal 3 to all enemy guardians.','admiral'),
  C('void-whisper','Whisper Below','void','rite',1,0,0,'common',[],'burnAny:1;draw:1','Deal 1 damage to anything. Draw a card.','whisper'),
  C('void-hunger','Choir Hunger','void','rite',3,0,0,'rare',[],'burnAny:3;heal:3','Deal 3 damage to anything. Heal 3.','hunger'),
  C('void-requiem','Requiem in Salt','void','rite',4,0,0,'epic',[],'burnAll:2;heal:4','Deal 2 to all enemy guardians. Heal 4.','requiem'),
  C('void-eclipse','Total Eclipse','void','rite',7,0,0,'epic',[],'burnAll:5','Deal 5 damage to all enemy guardians. The harbour holds its breath.','eclipse'),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));

export const STARTER_DECK = [
  'ember-spark','ember-spark','ember-lamp','ember-coal','ember-spark-rite',
  'tide-crab','tide-crab','tide-singer','tide-warden','tide-surge',
  'verd-sprout','verd-moth','verd-boar','verd-rain',
  'void-acolyte','void-bell','void-whisper',
  'ember-ash','tide-eel','verd-keeper',
];

export const RELICS = [
  { id:'brass-key',   icon:'🗝', name:'Brass Harbour Key',   text:'Start each duel with +1 lantern.' },
  { id:'tide-chart',  icon:'🧭', name:'Tide Chart',          text:'Draw an extra card on your first turn.' },
  { id:'ember-heart', icon:'♥',  name:'Ember Heart',         text:'Your keeper has +6 maximum health.' },
  { id:'glass-bell',  icon:'🔔', name:'Glass Bell',          text:'Heal 6 after every victory.' },
  { id:'salt-coin',   icon:'◉',  name:'Salt Coin',           text:'Gain +20 gold after every victory.' },
  { id:'thorn-crown', icon:'♛',  name:'Thorn Crown',         text:'Your keeper has Thorns 1.' },
  { id:'storm-lens',  icon:'◎',  name:'Storm Lens',          text:'Your rites deal +1 damage.' },
  { id:'whale-song',  icon:'♪',  name:'Bottled Whale Song',  text:'Your first card each duel costs 1 less.' },
  { id:'root-charm',  icon:'❦',  name:'Root Charm',          text:'Your guardians arrive with +0/+1.' },
  { id:'void-pearl',  icon:'●',  name:'Void Pearl',          text:'Drain also draws a card, once per turn.' },
  { id:'keeper-cloak',icon:'✦',  name:"Keeper's Cloak",      text:'Start each duel with a Shield on your keeper.' },
  { id:'ninth-wick',  icon:'♨',  name:'The Ninth Wick',      text:'At 10 lanterns, draw an extra card each turn.' },
];

// The ten-lantern voyage. deck = card ids the rival may play; hp scales with difficulty.
export const CAMPAIGN = [
  { id:'n1', x:8,  y:82, type:'battle', icon:'⚔', name:'Pier of First Light', foe:'Mara the Lamplighter', title:'Keeper of Pier One', face:'🕯', hp:22,
    deck:['ember-spark','tide-crab','verd-sprout','ember-lamp','void-acolyte','tide-singer','ember-ash','verd-moth'] },
  { id:'n2', x:22, y:64, type:'battle', icon:'⚔', name:'Crabmarket Brawl', foe:'Old Benn', title:'Crabmarket Champion', face:'🦀', hp:26,
    deck:['tide-crab','tide-crab','verd-boar','ember-coal','tide-warden','void-bell','ember-spark-rite','verd-keeper'] },
  { id:'n3', x:36, y:78, type:'shrine', icon:'✚', name:'Shrine of Kind Rain', foe:'', title:'Rest, mend, or grow stronger', face:'✚', hp:0, deck:[] },
  { id:'n4', x:48, y:56, type:'elite', icon:'♛', name:'The Kiln Yard', foe:'Sister Vex', title:'Ember Court Duelist', face:'♨', hp:34,
    deck:['ember-lamp','ember-fox','ember-smith','ember-drake','ember-rain','ember-coal','ember-spark','ember-bargain'] },
  { id:'n5', x:60, y:72, type:'harbour', icon:'◉', name:'Salt Coin Harbour', foe:'', title:'Spend gold on cards and relics', face:'◉', hp:0, deck:[] },
  { id:'n6', x:68, y:44, type:'battle', icon:'⚔', name:'The Drowned Stair', foe:'Brother Anselm', title:'Voice of the Undertow', face:'☾', hp:36,
    deck:['void-acolyte','void-bell','void-mirror','void-widow','void-whisper','void-hunger','tide-warden','verd-boar'] },
  { id:'n7', x:79, y:60, type:'elite', icon:'♛', name:'Orchard of Teeth', foe:'Mother Bramble', title:'Verdant Pact Elder', face:'❦', hp:40,
    deck:['verd-sprout','verd-boar','verd-stag','verd-keeper','verd-witch','verd-golem','verd-bloom','verd-seeds'] },
  { id:'n8', x:86, y:36, type:'shrine', icon:'✚', name:'Last Shrine', foe:'', title:'The final calm before the ninth tide', face:'✚', hp:0, deck:[] },
  { id:'n9', x:88, y:58, type:'battle', icon:'⚔', name:'Gate of Low Water', foe:'Captain Sorrow', title:'Tidebound Gatekeeper', face:'≈', hp:42,
    deck:['tide-crab','tide-warden','tide-turtle','tide-captain','tide-whale','tide-ice','tide-ward','tide-eel'] },
  { id:'n10', x:93, y:16, type:'boss', icon:'☠', name:'The Ninth Tide', foe:'The Hollow Admiral', title:'Conductor of the Sunken Choir', face:'☠', hp:52,
    deck:['void-bell','void-widow','void-conductor','void-serpent','void-angel','void-requiem','ember-drake','tide-whale','verd-golem','void-eclipse'] },
];

export const QUICK_FOE = { name:'The Wandering Keeper', title:'A friendly duel by lantern light', face:'✦', hp:32,
  deck:['ember-fox','tide-turtle','verd-stag','void-widow','ember-smith','tide-captain','verd-witch','void-mirror','ember-rain','tide-ward'] };
