// Lanternfall main: screen flow, battle input, rival turn animation, rewards and shops.
import { CARDS, CARD_BY_ID, CAMPAIGN, RELICS, QUICK_FOE } from './cards.js';
import {
  newRun, startBattle, playGuardian, castRite, attack, beginTurn, enemyStep,
  riteNeedsTarget, riteTargetSide, draftChoices, relicChoices, makeInstance,
  legalAttackTargets, log, pick, sample,
} from './engine.js';
import {
  cardHTML, heroZoneHTML, intentHTML, lanesHTML, handHTML, battleLogHTML,
  mapHTML, mapSideHTML, runStatsHTML, endHTML, esc,
} from './render.js';
import { sfx, setMuted, isMuted, unlockAudio } from './audio.js';

const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const sleep = ms => new Promise(r => setTimeout(r, ms));

let run = loadRun() || newRun('standard');
let battle = null;
let selection = null;
let busy = false;
let quickDuel = false;
let pendingReward = null;

function saveRun() {
  try { localStorage.setItem('lanternfall-run', JSON.stringify(run)); } catch { /* offline file play */ }
}
function loadRun() {
  try {
    const raw = localStorage.getItem('lanternfall-run');
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function show(screen) {
  $$('.screen').forEach(el => el.classList.add('hidden'));
  $('#screen-' + screen).classList.remove('hidden');
  $('#runStats').innerHTML = runStatsHTML(run);
  window.scrollTo({ top: 0 });
  if (screen === 'map') renderMap();
  if (screen === 'collection') renderCodex(currentFilter);
  if (screen === 'deck') renderDeck();
}

let toastTimer = null;
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

function modal(html) {
  $('#modalCard').innerHTML = html;
  $('#modal').classList.remove('hidden');
}
function closeModal() { $('#modal').classList.add('hidden'); }

// ---------- cover ----------
function renderCoverFan() {
  const showcase = ['ember-phoenix', 'tide-leviathan', 'void-angel', 'verd-worldtree', 'void-admiral-echo'];
  const poses = [
    'left:-6px;top:96px;transform:rotate(-13deg)', 'left:96px;top:34px;transform:rotate(-6deg)',
    'left:202px;top:8px;transform:rotate(0deg);z-index:3', 'left:308px;top:34px;transform:rotate(6deg)',
    'left:410px;top:96px;transform:rotate(13deg)',
  ];
  $('#coverFan').innerHTML = showcase.map((id, i) =>
    cardHTML(CARD_BY_ID[id], { attrs: `style="${poses[i]}"` })).join('');
}

function startVoyage() {
  const diff = $('.diffBtn.selected')?.dataset.diff || 'standard';
  run = newRun(diff);
  saveRun();
  sfx.play();
  toast('The voyage begins. Relight all ten lanterns.');
  show('map');
}

function enterNode(idx) {
  const node = CAMPAIGN[idx];
  if (!node || idx !== run.nodeIdx) return;
  quickDuel = false;
  if (node.type === 'shrine') return shrineModal(node);
  if (node.type === 'harbour') return harbourModal(node);
  beginBattle({ name: node.foe, title: node.title, face: node.face, hp: node.hp, deck: node.deck }, node.type);
}

function beginBattle(foe, nodeType) {
  battle = startBattle(run, foe, nodeType);
  selection = null;
  busy = false;
  show('battle');
  renderBattle();
  sfx.turn();
}

function shrineModal(node) {
  modal(`<h3>✚ ${esc(node.name)}</h3>
    <p>${esc(node.title)}. Kind rain falls through the broken roof. Choose one blessing:</p>
    <div class="modalBtns">
      <button class="bigBtn primary" data-shrine="heal">Heal 14 health</button>
      <button class="bigBtn" data-shrine="maxhp">+5 maximum health</button>
      <button class="bigBtn" data-shrine="draft">Draft a card</button>
    </div>`);
}

function harbourModal(node) {
  const cards = sample(CARDS.filter(c => c.rarity !== 'common'), 3);
  const relic = relicChoices(run, 1)[0];
  modal(`<h3>◉ ${esc(node.name)}</h3>
    <p>${esc(node.title)}. You hold ◉ <b>${run.gold}</b> gold. The harbourmaster lays out tonight's wares:</p>
    <div class="modalBtns">
      ${cards.map(c => `<button class="bigBtn" data-shop-card="${c.id}" ${run.gold < 60 ? 'disabled' : ''}>${esc(c.name)} · 60g</button>`).join('')}
      ${relic ? `<button class="bigBtn" data-shop-relic="${relic.id}" ${run.gold < 90 ? 'disabled' : ''}>${relic.icon} ${esc(relic.name)} · 90g</button>` : ''}
      <button class="bigBtn" data-shop-heal="1" ${run.gold < 40 ? 'disabled' : ''}>Mend hull &amp; heart (+12) · 40g</button>
      <button class="bigBtn primary" data-shop-leave="1">Sail on ⏵</button>
    </div>`);
}

function completeNode() {
  run.nodeIdx = Math.min(CAMPAIGN.length, run.nodeIdx + 1);
  run.lanternsLit = run.nodeIdx;
  saveRun();
}

// ---------- battle rendering & effects ----------
function renderBattle() {
  if (!battle) return;
  $('#enemyZone').innerHTML = heroZoneHTML(battle, 'enemy', run);
  $('#playerZone').innerHTML = heroZoneHTML(battle, 'player', run);
  $('#intentBar').innerHTML = intentHTML(battle);
  $('#enemyLanes').innerHTML = lanesHTML(battle, 'enemy', selection);
  $('#playerLanes').innerHTML = lanesHTML(battle, 'player', selection);
  $('#handRow').innerHTML = handHTML(battle, selection);
  $('#battleLog').innerHTML = battleLogHTML(battle);
  $('#runStats').innerHTML = runStatsHTML(run);
  const banner = $('#turnBanner');
  if (battle.over) banner.textContent = battle.winner === 'player' ? '🏆 Victory!' : '🌑 Defeat';
  else if (battle.phase === 'enemy') banner.textContent = `⚔ ${battle.foe.name} acts…`;
  else if (selection?.type === 'hand') banner.textContent = `Deploy ${selection.card.name} → pick a lane`;
  else if (selection?.type === 'rite') banner.textContent = `Cast ${selection.card.name} → pick a target`;
  else if (selection?.type === 'attacker') banner.textContent = `${battle.player.lanes[selection.lane].name} → pick a target`;
  else banner.textContent = `✦ Turn ${battle.turn} — your move`;
  $('#endTurnBtn').disabled = busy || battle.over || battle.phase !== 'player';
}

function floatNotes(notes = []) {
  for (const note of notes) {
    let el = null;
    if (note.hero) el = note.side === 'player' ? $('#playerZone') : $('#enemyZone');
    else if (note.lane !== undefined) el = document.querySelector(`[data-lane="${note.side}:${note.lane}"]`);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    const floater = document.createElement('div');
    floater.className = 'floater';
    floater.style.left = (rect.left + rect.width / 2 - 24) + 'px';
    floater.style.top = (rect.top + 18) + 'px';
    if (note.kind === 'damage') { floater.textContent = '-' + note.amount; floater.style.color = '#ff8b96'; sfx.hurt(); }
    else if (note.kind === 'heal') { floater.textContent = '+' + note.amount; floater.style.color = '#5ee08a'; sfx.heal(); }
    else if (note.kind === 'shield') { floater.textContent = '🛡'; sfx.shield(); }
    else if (note.kind === 'freeze') { floater.textContent = '❄'; sfx.spell(); }
    else if (note.kind === 'death') { floater.textContent = '✦'; floater.style.color = '#ffb545'; sfx.death(); }
    else continue;
    document.body.appendChild(floater);
    setTimeout(() => floater.remove(), 1100);
    if (note.kind === 'damage' && note.hero) {
      el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
    }
  }
}

function afterPlayerAction(notes) {
  selection = null;
  renderBattle();
  floatNotes(notes);
  if (battle.over) setTimeout(finishBattle, 900);
}

function selectHand(idx) {
  if (!battle || busy || battle.over || battle.phase !== 'player') return;
  const card = battle.player.hand[idx];
  if (!card) return;
  unlockAudio();
  const cost = card.cost - (battle.player.firstCardDiscount ? 1 : 0);
  if (Math.max(0, cost) > battle.player.lanterns) {
    sfx.error();
    toast(`Not enough lanterns — ${card.name} costs ${card.cost}.`);
    return;
  }
  if (selection?.idx === idx && (selection.type === 'hand' || selection.type === 'rite')) {
    if (card.kind === 'rite' && !riteNeedsTarget(card)) {
      const res = castRite(battle, run, 'player', idx, null);
      sfx.spell();
      return afterPlayerAction(res?.notes);
    }
    selection = null;
    return renderBattle();
  }
  sfx.click();
  if (card.kind === 'guardian') selection = { type: 'hand', idx, card };
  else if (riteNeedsTarget(card)) selection = { type: 'rite', idx, card, targetSide: riteTargetSide(card) };
  else {
    selection = { type: 'rite', idx, card, targetSide: 'none' };
    toast(`${card.name}: click it again to cast.`);
  }
  renderBattle();
}

function clickLane(side, lane) {
  if (!battle || busy || battle.over || battle.phase !== 'player') return;
  unlockAudio();
  if (selection?.type === 'hand' && side === 'player' && !battle.player.lanes[lane]) {
    const res = playGuardian(battle, run, 'player', selection.idx, lane);
    if (res) { sfx.play(); return afterPlayerAction(res.notes); }
  }
  if (selection?.type === 'rite') {
    const ok = selection.targetSide === 'ally' ? side === 'player' && battle.player.lanes[lane]
      : selection.targetSide === 'enemyGuardian' ? side === 'enemy' && battle.enemy.lanes[lane]
      : !!battle[side].lanes[lane];
    if (ok) {
      const res = castRite(battle, run, 'player', selection.idx, { side, lane });
      sfx.spell();
      return afterPlayerAction(res?.notes);
    }
    sfx.error();
    return toast('That rite needs a different target.');
  }
  if (selection?.type === 'attacker' && side === 'enemy') {
    const legal = legalAttackTargets(battle, 'player');
    if (!legal.lanes.includes(lane)) {
      sfx.error();
      return toast(legal.hero ? 'Pick an enemy guardian or their keeper.' : 'A Guard guardian bars the way — break it first.');
    }
    const from = selection.lane;
    const res = attack(battle, run, 'player', from, { lane });
    sfx.attack();
    return afterPlayerAction(res?.notes);
  }
  if (side === 'player') {
    const g = battle.player.lanes[lane];
    if (g && g.ready) {
      selection = selection?.type === 'attacker' && selection.lane === lane ? null : { type: 'attacker', lane };
      sfx.click();
      renderBattle();
    } else if (g) {
      toast(g.frozen ? `${g.name} is frozen this turn.` : `${g.name} wakes next turn (Swift strikes at once).`);
    }
  }
}

function clickEnemyHero() {
  if (!battle || busy || battle.over || battle.phase !== 'player') return;
  if (selection?.type === 'attacker') {
    const legal = legalAttackTargets(battle, 'player');
    if (!legal.hero) { sfx.error(); return toast('A Guard guardian bars the way — break it first.'); }
    const res = attack(battle, run, 'player', selection.lane, { hero: true });
    sfx.attack();
    return afterPlayerAction(res?.notes);
  }
  if (selection?.type === 'rite' && selection.targetSide === 'any') {
    const res = castRite(battle, run, 'player', selection.idx, { side: 'enemy', hero: true });
    sfx.spell();
    return afterPlayerAction(res?.notes);
  }
}

async function endTurn() {
  if (!battle || busy || battle.over || battle.phase !== 'player') return;
  unlockAudio();
  busy = true;
  selection = null;
  battle.phase = 'enemy';
  beginTurn(battle, run, 'enemy');
  log(battle, `${battle.foe.name} takes the turn.`);
  renderBattle();
  sfx.turn();
  await sleep(650);
  let guard = 0;
  while (!battle.over && guard++ < 24) {
    const step = enemyStep(battle, run);
    if (step.done) break;
    renderBattle();
    floatNotes(step.notes);
    if (step.action === 'attack') sfx.attack();
    else if (step.action === 'rite') sfx.spell();
    else sfx.play();
    await sleep(720);
  }
  if (!battle.over) {
    battle.turn++;
    battle.phase = 'player';
    beginTurn(battle, run, 'player');
    log(battle, `Turn ${battle.turn}. Your lanterns refill to ${battle.player.maxLanterns}.`);
    sfx.draw();
  }
  busy = false;
  renderBattle();
  if (battle.over) setTimeout(finishBattle, 700);
}

function finishBattle() {
  const won = battle.winner === 'player';
  run.keeperHp = Math.max(0, battle.player.hp);
  if (won) {
    run.stats.wins++;
    const goldGain = (battle.nodeType === 'elite' ? 70 : battle.nodeType === 'boss' ? 120 : 45)
      + (run.relics.includes('salt-coin') ? 20 : 0);
    run.gold += goldGain;
    if (run.relics.includes('glass-bell')) run.keeperHp = Math.min(run.keeperMaxHp, run.keeperHp + 6);
    sfx.win(); sfx.coin();
    if (quickDuel) return showEnd(true, false);
    const wasBoss = battle.nodeType === 'boss';
    let relicNote = '';
    if (battle.nodeType === 'elite') {
      const relic = relicChoices(run, 1)[0];
      if (relic) { run.relics.push(relic.id); applyRelic(relic.id); relicNote = ` Relic claimed: ${relic.icon} ${relic.name} — ${relic.text}`; }
    }
    completeNode();
    if (wasBoss) return showEnd(true, true);
    pendingReward = { goldGain, relicNote, nodeType: battle.nodeType };
    return showReward();
  }
  sfx.lose();
  if (!quickDuel) { run.keeperHp = run.keeperMaxHp; run.nodeIdx = 0; run.lanternsLit = 0; }
  saveRun();
  showEnd(false, false);
}

function applyRelic(id) {
  if (id === 'ember-heart') { run.keeperMaxHp += 6; run.keeperHp += 6; }
}

function showReward() {
  const choices = draftChoices(run, pendingReward?.nodeType || 'battle');
  $('#rewardTitle').textContent = '🏆 Victory — Spoils of the Tide';
  $('#rewardText').innerHTML =
    `+◉ ${pendingReward?.goldGain || 0} gold.${esc(pendingReward?.relicNote || '')} Choose one card for your deck (now ${run.deck.length} cards):`;
  $('#rewardCards').innerHTML = choices.map(c =>
    cardHTML(c, { attrs: `data-reward="${c.id}"` })).join('');
  show('reward');
}

function showEnd(won, campaignWon) {
  $('#endPanel').innerHTML = endHTML({ won, campaignWon, run, foeName: battle?.foe.name || 'The rival' });
  saveRun();
  show('end');
}

// ---------- map / codex / deck ----------
function renderMap() {
  $('#mapBoard').innerHTML = mapHTML(run);
  $('#mapSide').innerHTML = mapSideHTML(run);
}

let currentFilter = 'all';
function renderCodex(filter) {
  currentFilter = filter;
  $$('#codexFilters button').forEach(b => b.classList.toggle('selected', b.dataset.filter === filter));
  const cards = CARDS.filter(c => filter === 'all' || c.faction === filter || c.rarity === filter);
  $('#codexGrid').innerHTML = cards.map(c => cardHTML(c)).join('');
}

function renderDeck() {
  const counts = {};
  for (const id of run.deck) counts[id] = (counts[id] || 0) + 1;
  const sorted = Object.entries(counts).sort((a, b) =>
    CARD_BY_ID[a[0]].cost - CARD_BY_ID[b[0]].cost || CARD_BY_ID[a[0]].name.localeCompare(CARD_BY_ID[b[0]].name));
  const curve = [0, 1, 2, 3, 4, 5, 6, 7].map(cost =>
    `${cost === 7 ? '7+' : cost}:${run.deck.filter(id => (cost === 7 ? CARD_BY_ID[id].cost >= 7 : CARD_BY_ID[id].cost === cost)).length}`).join(' · ');
  $('#deckSummary').textContent = `${run.deck.length} cards · cost curve ${curve} · relics: ${run.relics.length}`;
  $('#deckGrid').innerHTML = sorted.map(([id, count]) => cardHTML(CARD_BY_ID[id], { count })).join('');
}

// ---------- ambient embers ----------
function startEmbers() {
  const canvas = $('#emberCanvas');
  const ctx = canvas.getContext('2d');
  let w, h;
  const resize = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; };
  resize();
  addEventListener('resize', resize);
  const motes = Array.from({ length: 70 }, () => ({
    x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2.2,
    vy: 0.0004 + Math.random() * 0.0011, vx: (Math.random() - 0.5) * 0.0004,
    hue: Math.random() < 0.75 ? '255,181,69' : '120,220,245', phase: Math.random() * 6.28,
  }));
  (function frame(t) {
    ctx.clearRect(0, 0, w, h);
    for (const m of motes) {
      m.y -= m.vy; m.x += m.vx + Math.sin(t / 1600 + m.phase) * 0.0002;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      const alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t / 700 + m.phase));
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, 6.29);
      ctx.fillStyle = `rgba(${m.hue},${alpha})`;
      ctx.shadowColor = `rgba(${m.hue},0.9)`;
      ctx.shadowBlur = 9;
      ctx.fill();
    }
    requestAnimationFrame(frame);
  })(0);
}

// ---------- staged screenshots (?shot=cover|battle|map|victory) ----------
function stageShot(name) {
  if (name === 'map') {
    run = newRun('standard');
    run.nodeIdx = 4; run.lanternsLit = 4; run.gold = 145; run.keeperHp = 26;
    run.relics = ['brass-key', 'ember-heart', 'storm-lens'];
    run.deck.push('ember-fox', 'tide-turtle', 'void-widow', 'verd-stag');
    run.stats = { damage: 88, felled: 14, turns: 21, wins: 4, cardsPlayed: 31 };
    show('map');
  } else if (name === 'battle') {
    run = newRun('standard');
    run.nodeIdx = 3; run.lanternsLit = 3; run.gold = 96; run.keeperHp = 24;
    run.relics = ['brass-key', 'storm-lens'];
    battle = startBattle(run, { name: 'Sister Vex', title: 'Ember Court Duelist', face: '♨', hp: 34,
      deck: CAMPAIGN[3].deck }, 'elite');
    battle.turn = 5;
    battle.player.hp = 24; battle.enemy.hp = 21;
    battle.player.lanterns = 6; battle.player.maxLanterns = 7;
    battle.enemy.lanterns = 2; battle.enemy.maxLanterns = 6;
    const place = (side, lane, id, ready, hp) => {
      const inst = makeInstance(id);
      inst.ready = ready;
      if (hp) { inst.hp = hp; }
      battle[side].lanes[lane] = inst;
    };
    place('player', 0, 'tide-turtle', true);
    place('player', 1, 'ember-drake', true, 3);
    place('player', 2, 'verd-stag', true);
    place('enemy', 0, 'void-widow', false);
    place('enemy', 1, 'verd-golem', false, 6);
    place('enemy', 2, 'ember-fox', false);
    battle.player.hand = ['ember-phoenix', 'tide-ward', 'void-hunger', 'verd-witch', 'ember-rain', 'tide-whale']
      .map(id => makeInstance(id));
    battle.enemy.hand = ['ember-smith', 'ember-bargain', 'ember-coal'].map(id => makeInstance(id));
    battle.log = ['Cinder Drake strikes Sister Vex for 5.', 'Rootbound Golem takes 3 (6 health left).',
      'Turn 5 — your lanterns refill to 7. The omen glows above.'];
    show('battle');
    renderBattle();
  } else if (name === 'victory') {
    run = newRun('standard');
    run.nodeIdx = 10; run.lanternsLit = 10; run.gold = 268; run.keeperHp = 17;
    run.relics = ['brass-key', 'ember-heart', 'storm-lens', 'glass-bell', 'void-pearl'];
    run.stats = { damage: 312, felled: 47, turns: 58, wins: 8, cardsPlayed: 96 };
    battle = { foe: { name: 'The Hollow Admiral' } };
    showEnd(true, true);
  } else {
    show('cover');
  }
}

// ---------- wiring ----------
document.addEventListener('click', event => {
  const nav = event.target.closest('[data-nav]');
  if (nav) { unlockAudio(); sfx.click(); return show(nav.dataset.nav); }
  const diff = event.target.closest('.diffBtn');
  if (diff) {
    $$('.diffBtn').forEach(b => b.classList.toggle('selected', b === diff));
    return sfx.click();
  }
  const hand = event.target.closest('[data-hand]');
  if (hand) return selectHand(parseInt(hand.dataset.hand, 10));
  const board = event.target.closest('[data-board]');
  if (board) {
    const [side, lane] = board.dataset.board.split(':');
    return clickLane(side, parseInt(lane, 10));
  }
  const lane = event.target.closest('[data-lane]');
  if (lane) {
    const [side, laneIdx] = lane.dataset.lane.split(':');
    return clickLane(side, parseInt(laneIdx, 10));
  }
  if (event.target.closest('#enemyZone')) return clickEnemyHero();
  const nodeBtn = event.target.closest('[data-node],[data-enter-node]');
  if (nodeBtn) return enterNode(parseInt(nodeBtn.dataset.node ?? nodeBtn.dataset.enterNode, 10));
  const reward = event.target.closest('[data-reward]');
  if (reward) {
    run.deck.push(reward.dataset.reward);
    sfx.coin();
    toast(`${CARD_BY_ID[reward.dataset.reward].name} joins your deck (${run.deck.length} cards).`);
    saveRun();
    return show('map');
  }
  const endBtn = event.target.closest('[data-end]');
  if (endBtn) {
    if (endBtn.dataset.end === 'map') return show('map');
    if (endBtn.dataset.end === 'new') return startVoyage();
    return show('cover');
  }
  const shrine = event.target.closest('[data-shrine]');
  if (shrine) {
    closeModal();
    if (shrine.dataset.shrine === 'heal') { run.keeperHp = Math.min(run.keeperMaxHp, run.keeperHp + 14); sfx.heal(); }
    if (shrine.dataset.shrine === 'maxhp') { run.keeperMaxHp += 5; run.keeperHp += 5; sfx.heal(); }
    completeNode();
    if (shrine.dataset.shrine === 'draft') {
      pendingReward = { goldGain: 0, relicNote: '', nodeType: 'battle' };
      return showReward();
    }
    toast('The kind rain mends you. Onward.');
    return show('map');
  }
  const shopCard = event.target.closest('[data-shop-card]');
  if (shopCard && run.gold >= 60) {
    run.gold -= 60;
    run.deck.push(shopCard.dataset.shopCard);
    sfx.coin();
    toast(`${CARD_BY_ID[shopCard.dataset.shopCard].name} bought for 60 gold.`);
    return harbourModal(CAMPAIGN[run.nodeIdx]);
  }
  const shopRelic = event.target.closest('[data-shop-relic]');
  if (shopRelic && run.gold >= 90) {
    run.gold -= 90;
    run.relics.push(shopRelic.dataset.shopRelic);
    applyRelic(shopRelic.dataset.shopRelic);
    sfx.coin();
    toast('Relic claimed.');
    return harbourModal(CAMPAIGN[run.nodeIdx]);
  }
  if (event.target.closest('[data-shop-heal]') && run.gold >= 40) {
    run.gold -= 40;
    run.keeperHp = Math.min(run.keeperMaxHp, run.keeperHp + 12);
    sfx.heal();
    return harbourModal(CAMPAIGN[run.nodeIdx]);
  }
  if (event.target.closest('[data-shop-leave]')) {
    closeModal();
    completeNode();
    saveRun();
    return show('map');
  }
  const filter = event.target.closest('#codexFilters button');
  if (filter) return renderCodex(filter.dataset.filter);
});

$('#startBtn').addEventListener('click', () => { unlockAudio(); startVoyage(); });
$('#continueBtn').addEventListener('click', () => { unlockAudio(); sfx.click(); show(run.nodeIdx >= 10 ? 'cover' : 'map'); });
$('#quickBtn').addEventListener('click', () => {
  unlockAudio();
  quickDuel = true;
  if (run.keeperHp <= 0) run.keeperHp = run.keeperMaxHp;
  beginBattle(QUICK_FOE, 'battle');
});
$('#endTurnBtn').addEventListener('click', endTurn);
$('#skipRewardBtn').addEventListener('click', () => {
  run.gold += 25;
  sfx.coin();
  saveRun();
  show('map');
});
$('#muteBtn').addEventListener('click', () => {
  const muted = setMuted(!isMuted());
  $('#muteBtn').textContent = muted ? '♪ Sound Off' : '♪ Sound On';
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') { selection = null; closeModal(); if (battle) renderBattle(); }
  else if (event.key >= '1' && event.key <= '8') selectHand(parseInt(event.key, 10) - 1);
  else if (event.key === 'e' || event.key === 'E' || event.key === ' ') { event.preventDefault(); endTurn(); }
  else if (event.key === 'm' || event.key === 'M') $('#muteBtn').click();
});

renderCoverFan();
startEmbers();
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
else show('cover');
