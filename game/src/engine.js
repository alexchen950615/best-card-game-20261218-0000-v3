// Lanternfall engine: run state, battle rules, enemy keeper AI and intent omen.
// Rendering lives in render.js; this file only mutates state and returns event notes.
import { CARDS, CARD_BY_ID, STARTER_DECK, RELICS, CAMPAIGN } from './cards.js';

let uid = 1;
export const shuffle = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
export const sample = (arr, n) => shuffle(arr).slice(0, n);

export function newRun(difficulty = 'standard') {
  return {
    difficulty,
    deck: [...STARTER_DECK],
    relics: [],
    gold: 60,
    nodeIdx: 0,
    keeperHp: 30,
    keeperMaxHp: 30,
    lanternsLit: 0,
    stats: { damage: 0, felled: 0, turns: 0, wins: 0, cardsPlayed: 0 },
    started: true,
  };
}

export function makeInstance(cardId, bonusHp = 0) {
  const base = CARD_BY_ID[cardId];
  return {
    uid: uid++, cardId, name: base.name, faction: base.faction, kind: base.kind,
    cost: base.cost, atk: base.atk, hp: base.hp + bonusHp, maxHp: base.hp + bonusHp,
    rarity: base.rarity, kw: [...base.kw], fx: base.fx, text: base.text, icon: base.icon,
    ready: false, shield: base.kw.includes('shield'), frozen: false, upgraded: false,
  };
}

const DIFF = {
  story:     { hpMul: 0.8,  atkBonus: 0, label: 'Story' },
  standard:  { hpMul: 1.0,  atkBonus: 0, label: 'Standard' },
  nightmare: { hpMul: 1.25, atkBonus: 1, label: 'Nightmare' },
};

export function startBattle(run, foe, nodeType = 'battle') {
  const diff = DIFF[run.difficulty] || DIFF.standard;
  const has = id => run.relics.includes(id);
  const battle = {
    foe, nodeType, over: false, winner: null, turn: 1, phase: 'player',
    log: [], events: [],
    player: {
      name: 'You — Keeper of the Ninth Lantern', face: '🕯',
      hp: run.keeperHp, maxHp: run.keeperMaxHp,
      lanterns: 3 + (has('brass-key') ? 1 : 0), maxLanterns: 3 + (has('brass-key') ? 1 : 0),
      hand: [], deck: shuffle(run.deck), lanes: [null, null, null], graveyard: [],
      shield: has('keeper-cloak'), firstCardDiscount: has('whale-song'), drainDrew: false,
    },
    enemy: {
      name: foe.name, title: foe.title, face: foe.face,
      hp: Math.round(foe.hp * diff.hpMul), maxHp: Math.round(foe.hp * diff.hpMul),
      lanterns: 3, maxLanterns: 3,
      hand: [], deck: shuffle(foe.deck), lanes: [null, null, null], graveyard: [],
      shield: false, atkBonus: diff.atkBonus,
    },
  };
  battle.runRef = run;
  drawCards(battle, 'player', 5 + (has('tide-chart') ? 1 : 0));
  drawCards(battle, 'enemy', 5);
  log(battle, `${foe.name} bars the harbour. ${foe.title}.`);
  log(battle, 'Your move — deploy guardians, then strike.');
  return battle;
}

export function log(battle, text) {
  battle.log.push(text);
  if (battle.log.length > 30) battle.log.shift();
}

export function drawCards(battle, side, n) {
  const s = battle[side];
  for (let i = 0; i < n; i++) {
    if (s.hand.length >= 8) { log(battle, `${side === 'player' ? 'Your' : 'Rival'} hand is full.`); return; }
    if (!s.deck.length) s.deck = shuffle(side === 'player' ? s.graveyard.concat(s.hand.map(h => h.cardId)) : s.graveyard);
    if (!s.deck.length) return;
    const bonus = side === 'player' && battle.runRef?.relics.includes('root-charm') ? 1 : 0;
    s.hand.push(makeInstance(s.deck.pop(), bonus));
  }
}

export function effectiveCost(battle, side, inst) {
  let cost = inst.cost;
  if (side === 'player' && battle.player.firstCardDiscount) cost = Math.max(0, cost - 1);
  return cost;
}

function parseFx(fx) {
  if (!fx) return [];
  return fx.split(';').map(part => {
    const [name, arg] = part.split(':');
    return { name, arg: arg || '' };
  });
}

export function riteNeedsTarget(inst) {
  return parseFx(inst.fx).some(f => ['burnAny', 'buffOne', 'freeze'].includes(f.name));
}
export function riteTargetSide(inst) {
  const fx = parseFx(inst.fx);
  if (fx.some(f => f.name === 'buffOne')) return 'ally';
  if (fx.some(f => f.name === 'freeze')) return 'enemyGuardian';
  return 'any';
}

// Apply an fx list for `side`; target = {side, lane} | {side, hero:true} | null.
// Returns notes for the log / floaters: [{kind, side, lane, amount, text}]
export function applyFx(battle, run, side, fx, target, sourceName) {
  const notes = [];
  const foeSide = side === 'player' ? 'enemy' : 'player';
  const riteBonus = side === 'player' && run?.relics.includes('storm-lens') ? 1 : 0;
  for (const { name, arg } of parseFx(fx)) {
    const n = parseInt(arg, 10) || 0;
    if (name === 'burnHero') notes.push(...damageHero(battle, run, foeSide, n, sourceName));
    else if (name === 'burnAny') {
      const dmg = n + riteBonus;
      if (target?.hero) notes.push(...damageHero(battle, run, target.side, dmg, sourceName));
      else if (target) notes.push(...damageGuardian(battle, run, target.side, target.lane, dmg, sourceName));
    }
    else if (name === 'burnAll') {
      for (let lane = 0; lane < 3; lane++)
        if (battle[foeSide].lanes[lane]) notes.push(...damageGuardian(battle, run, foeSide, lane, n + riteBonus, sourceName));
    }
    else if (name === 'heal') notes.push(...healHero(battle, side, n, sourceName));
    else if (name === 'draw') { drawCards(battle, side, n); log(battle, `${sourceName}: draw ${n}.`); }
    else if (name === 'gainLantern') { battle[side].lanterns += n; log(battle, `${sourceName}: +${n} lantern.`); }
    else if (name === 'selfBurn') notes.push(...damageHero(battle, run, side, n, sourceName));
    else if (name === 'buffAllies' || name === 'buffOne') {
      const [a, h] = arg.split('/').map(v => parseInt(v, 10) || 0);
      const targets = name === 'buffOne' && target
        ? [battle[target.side].lanes[target.lane]].filter(Boolean)
        : battle[side].lanes.filter(Boolean);
      for (const g of targets) { g.atk += a; g.hp += h; g.maxHp += h; }
      if (targets.length) log(battle, `${sourceName}: ${targets.map(g => g.name).join(', ')} grow stronger.`);
    }
    else if (name === 'shieldAlly' || name === 'shieldAll') {
      const allies = battle[side].lanes.filter(Boolean);
      const chosen = name === 'shieldAll' ? allies : [allies.sort((x, y) => y.atk - x.atk)[0]].filter(Boolean);
      for (const g of chosen) g.shield = true;
      if (name === 'shieldAll') drawCards(battle, side, 1);
      if (chosen.length) { log(battle, `${sourceName}: Shield for ${chosen.map(g => g.name).join(', ')}.`); notes.push({ kind: 'shield', side }); }
    }
    else if (name === 'freeze' && target) {
      const g = battle[target.side].lanes[target.lane];
      if (g) { g.frozen = true; log(battle, `${g.name} is frozen in still water.`); notes.push({ kind: 'freeze', side: target.side, lane: target.lane }); }
    }
    else if (name === 'echo') {
      const grave = battle[side].graveyard;
      if (grave.length && battle[side].hand.length < 8) {
        const back = grave.splice(Math.floor(Math.random() * grave.length), 1)[0];
        battle[side].hand.push(makeInstance(back));
        log(battle, `${sourceName}: ${CARD_BY_ID[back].name} echoes back to hand.`);
      }
    }
  }
  return notes;
}

export function damageHero(battle, run, side, amount, sourceName = '') {
  const s = battle[side];
  if (amount <= 0 || battle.over) return [];
  if (s.shield) {
    s.shield = false;
    log(battle, `${s.name}'s Shield absorbs the blow.`);
    return [{ kind: 'shield', side, amount: 0 }];
  }
  s.hp -= amount;
  if (side === 'enemy' && run) run.stats.damage += amount;
  log(battle, `${sourceName ? sourceName + ' hits ' : ''}${side === 'player' ? 'your keeper' : s.name} for ${amount}.`);
  checkEnd(battle);
  return [{ kind: 'damage', side, hero: true, amount }];
}

export function healHero(battle, side, amount, sourceName = '') {
  const s = battle[side];
  const healed = Math.min(amount, s.maxHp - s.hp);
  s.hp += healed;
  if (healed > 0) log(battle, `${sourceName}: heal ${healed}.`);
  return healed > 0 ? [{ kind: 'heal', side, hero: true, amount: healed }] : [];
}

export function damageGuardian(battle, run, side, lane, amount, sourceName = '') {
  const g = battle[side].lanes[lane];
  if (!g || amount <= 0) return [];
  if (g.shield) {
    g.shield = false;
    log(battle, `${g.name}'s Shield shatters, unharmed.`);
    return [{ kind: 'shield', side, lane, amount: 0 }];
  }
  g.hp -= amount;
  const notes = [{ kind: 'damage', side, lane, amount }];
  if (g.hp <= 0) {
    battle[side].lanes[lane] = null;
    battle[side].graveyard.push(g.cardId);
    if (side === 'enemy' && run) run.stats.felled++;
    log(battle, `${g.name} is felled${sourceName ? ' by ' + sourceName : ''}.`);
    notes.push({ kind: 'death', side, lane, name: g.name });
  } else {
    log(battle, `${g.name} takes ${amount} (${g.hp} health left).`);
  }
  return notes;
}

export function checkEnd(battle) {
  if (battle.enemy.hp <= 0) { battle.over = true; battle.winner = 'player'; }
  else if (battle.player.hp <= 0) { battle.over = true; battle.winner = 'enemy'; }
  return battle.over;
}

export function playGuardian(battle, run, side, handIdx, lane) {
  const s = battle[side];
  const inst = s.hand[handIdx];
  if (!inst || inst.kind !== 'guardian' || s.lanes[lane]) return null;
  const cost = effectiveCost(battle, side, inst);
  if (cost > s.lanterns) return null;
  s.lanterns -= cost;
  if (side === 'player') { s.firstCardDiscount = false; run.stats.cardsPlayed++; }
  s.hand.splice(handIdx, 1);
  inst.ready = inst.kw.includes('swift');
  if (side === 'enemy') inst.atk += s.atkBonus || 0;
  s.lanes[lane] = inst;
  log(battle, `${side === 'player' ? 'You deploy' : s.name + ' deploys'} ${inst.name} (${inst.atk}/${inst.hp}) in lane ${lane + 1}.`);
  const notes = applyFx(battle, run, side, inst.fx, null, inst.name);
  return { inst, notes };
}

export function castRite(battle, run, side, handIdx, target) {
  const s = battle[side];
  const inst = s.hand[handIdx];
  if (!inst || inst.kind !== 'rite') return null;
  const cost = effectiveCost(battle, side, inst);
  if (cost > s.lanterns) return null;
  s.lanterns -= cost;
  if (side === 'player') { s.firstCardDiscount = false; run.stats.cardsPlayed++; }
  s.hand.splice(handIdx, 1);
  s.graveyard.push(inst.cardId);
  log(battle, `${side === 'player' ? 'You cast' : s.name + ' casts'} ${inst.name}.`);
  const notes = applyFx(battle, run, side, inst.fx, target, inst.name);
  return { inst, notes };
}

export function legalAttackTargets(battle, side) {
  const foeSide = side === 'player' ? 'enemy' : 'player';
  const guards = [];
  battle[foeSide].lanes.forEach((g, lane) => { if (g && g.kw.includes('guard')) guards.push(lane); });
  if (guards.length) return { lanes: guards, hero: false };
  const lanes = [];
  battle[foeSide].lanes.forEach((g, lane) => { if (g) lanes.push(lane); });
  return { lanes, hero: true };
}

export function attack(battle, run, side, fromLane, target) {
  const foeSide = side === 'player' ? 'enemy' : 'player';
  const attacker = battle[side].lanes[fromLane];
  if (!attacker || !attacker.ready || attacker.frozen || battle.over) return null;
  attacker.ready = false;
  const notes = [];
  let dealt = 0;
  if (target.hero) {
    log(battle, `${attacker.name} strikes ${foeSide === 'player' ? 'your keeper' : battle[foeSide].name} for ${attacker.atk}.`);
    notes.push(...damageHero(battle, run, foeSide, attacker.atk, attacker.name));
    dealt = attacker.atk;
    if (foeSide === 'player' && run?.relics.includes('thorn-crown'))
      notes.push(...damageGuardian(battle, run, side, fromLane, 1, 'Thorn Crown'));
  } else {
    const defender = battle[foeSide].lanes[target.lane];
    if (!defender) return null;
    const excess = Math.max(0, attacker.atk - defender.hp);
    log(battle, `${attacker.name} attacks ${defender.name}.`);
    notes.push(...damageGuardian(battle, run, foeSide, target.lane, attacker.atk, attacker.name));
    dealt = attacker.atk;
    if (attacker.kw.includes('pierce') && excess > 0 && !battle.over)
      notes.push(...damageHero(battle, run, foeSide, excess, attacker.name + ' (Pierce)'));
    // Defender strikes back, plus thorns.
    if (battle[side].lanes[fromLane]) {
      notes.push(...damageGuardian(battle, run, side, fromLane, defender.atk, defender.name));
    }
    if (defender.kw.includes('thorns') && battle[side].lanes[fromLane])
      notes.push(...damageGuardian(battle, run, side, fromLane, 1, defender.name + ' thorns'));
  }
  if (attacker.kw.includes('drain') && dealt > 0 && !battle.over) {
    notes.push(...healHero(battle, side, dealt, attacker.name + ' drains'));
    if (side === 'player' && run?.relics.includes('void-pearl') && !battle.player.drainDrew) {
      battle.player.drainDrew = true;
      battle.runRef = run;
  drawCards(battle, 'player', 1);
    }
  }
  checkEnd(battle);
  return { attacker, notes };
}

export function beginTurn(battle, run, side) {
  const s = battle[side];
  s.maxLanterns = Math.min(10, s.maxLanterns + (battle.turn > 1 ? 1 : 0));
  if (side === 'player' && battle.turn === 1) s.maxLanterns = Math.max(s.maxLanterns, 3);
  s.lanterns = s.maxLanterns;
  s.lanes.forEach(g => { if (g) { g.ready = !g.frozen; if (g.frozen) g.frozen = false; } });
  if (side === 'player') {
    battle.player.drainDrew = false;
    for (const g of s.lanes) {
      if (g && g.fx.includes('grow:')) {
        const [, arg] = g.fx.split('grow:');
        const [a, h] = arg.split('/').map(v => parseInt(v, 10) || 0);
        g.atk += a; g.hp += h; g.maxHp += h;
        log(battle, `${g.name} grows to ${g.atk}/${g.hp}.`);
      }
    }
    if (battle.turn > 1) drawCards(battle, 'player', 1 + (s.maxLanterns >= 10 && run.relics.includes('ninth-wick') ? 1 : 0));
    run.stats.turns++;
  } else if (battle.turn > 1 || true) {
    drawCards(battle, 'enemy', battle.turn === 1 ? 0 : 1);
  }
}

// The omen: what the rival intends next turn, computed from its hand and board.
export function enemyIntent(battle) {
  const e = battle.enemy;
  const budget = Math.min(10, e.maxLanterns + 1);
  let left = budget;
  const plays = [];
  const sorted = [...e.hand].sort((a, b) => b.cost - a.cost);
  let freeLanes = e.lanes.filter(l => !l).length;
  for (const card of sorted) {
    if (card.cost <= left && (card.kind === 'rite' || freeLanes > 0)) {
      plays.push(card.name);
      left -= card.cost;
      if (card.kind === 'guardian') freeLanes--;
    }
  }
  const strikes = [];
  const legal = legalAttackTargets(battle, 'enemy');
  e.lanes.forEach((g, lane) => {
    if (!g) return;
    if (g.frozen) strikes.push(`${g.name} is frozen`);
    else if (!legal.hero && legal.lanes.length)
      strikes.push(`${g.name} → ${battle.player.lanes[legal.lanes[0]].name}`);
    else strikes.push(`${g.name} → your keeper (${g.atk})`);
  });
  return { plays, strikes, budget };
}

// One enemy action at a time so the UI can animate the rival turn.
export function enemyStep(battle, run) {
  const e = battle.enemy;
  if (battle.over) return { done: true };
  // 1) Deploy the most expensive affordable guardian into a free lane.
  const freeLane = e.lanes.findIndex(l => !l);
  const guardians = e.hand.map((c, i) => ({ c, i })).filter(x => x.c.kind === 'guardian' && x.c.cost <= e.lanterns)
    .sort((a, b) => b.c.cost - a.c.cost);
  if (freeLane >= 0 && guardians.length) {
    const res = playGuardian(battle, run, 'enemy', guardians[0].i, freeLane);
    return { done: false, action: 'play', notes: res?.notes || [] };
  }
  // 2) Cast a useful rite.
  const rites = e.hand.map((c, i) => ({ c, i })).filter(x => x.c.kind === 'rite' && x.c.cost <= e.lanterns);
  for (const { c, i } of rites) {
    const fx = parseFx(c.fx);
    const playerGuardians = battle.player.lanes.filter(Boolean).length;
    let target = null, useful = false;
    if (fx.some(f => f.name === 'burnAll')) useful = playerGuardians >= 2;
    else if (fx.some(f => f.name === 'burnAny')) {
      const dmg = parseInt(fx.find(f => f.name === 'burnAny').arg, 10) || 0;
      const killable = battle.player.lanes.findIndex(g => g && g.hp <= dmg && !g.shield);
      if (battle.player.hp <= dmg) { target = { side: 'player', hero: true }; useful = true; }
      else if (killable >= 0) { target = { side: 'player', lane: killable }; useful = true; }
      else if (playerGuardians) {
        const best = battle.player.lanes.map((g, lane) => ({ g, lane })).filter(x => x.g)
          .sort((a, b) => b.g.atk - a.g.atk)[0];
        target = { side: 'player', lane: best.lane }; useful = true;
      }
    }
    else if (fx.some(f => f.name === 'heal')) useful = e.hp <= e.maxHp - 4;
    else if (fx.some(f => f.name === 'freeze')) {
      const best = battle.player.lanes.map((g, lane) => ({ g, lane })).filter(x => x.g && x.g.atk >= 4)
        .sort((a, b) => b.g.atk - a.g.atk)[0];
      if (best) { target = { side: 'player', lane: best.lane }; useful = true; }
    }
    else if (fx.some(f => f.name === 'buffOne')) {
      const best = e.lanes.map((g, lane) => ({ g, lane })).filter(x => x.g).sort((a, b) => b.g.atk - a.g.atk)[0];
      if (best) { target = { side: 'enemy', lane: best.lane }; useful = true; }
    }
    else useful = true; // draw / lantern / shield rites are always fine
    if (useful) {
      const res = castRite(battle, run, 'enemy', i, target);
      return { done: false, action: 'rite', notes: res?.notes || [] };
    }
  }
  // 3) Attack with each ready guardian: break Guard, take good trades, else go face.
  for (let lane = 0; lane < 3; lane++) {
    const g = e.lanes[lane];
    if (!g || !g.ready || g.frozen) continue;
    const legal = legalAttackTargets(battle, 'enemy');
    let target;
    if (!legal.hero) {
      const killable = legal.lanes.find(l => battle.player.lanes[l].hp <= g.atk && !battle.player.lanes[l].shield);
      target = { lane: killable ?? legal.lanes[0] };
    } else {
      const trade = legal.lanes.find(l => {
        const d = battle.player.lanes[l];
        return d.hp <= g.atk && d.atk >= 3 && (g.hp > d.atk || d.atk >= g.atk + 2);
      });
      target = trade !== undefined ? { lane: trade } : { hero: true };
      if (battle.player.hp <= g.atk) target = { hero: true };
    }
    const res = attack(battle, run, 'enemy', lane, target);
    return { done: false, action: 'attack', fromLane: lane, notes: res?.notes || [] };
  }
  return { done: true };
}

export function draftChoices(run, nodeType) {
  const pool = CARDS.filter(c => !['common'].includes(c.rarity) || Math.random() < 0.6);
  const weighted = [];
  for (const c of pool) {
    const w = c.rarity === 'legendary' ? (nodeType === 'elite' || nodeType === 'boss' ? 3 : 1)
      : c.rarity === 'epic' ? 3 : c.rarity === 'rare' ? 5 : 6;
    for (let i = 0; i < w; i++) weighted.push(c);
  }
  const chosen = [];
  while (chosen.length < 3) {
    const c = pick(weighted);
    if (!chosen.includes(c)) chosen.push(c);
  }
  return chosen;
}

export function relicChoices(run, n = 3) {
  return sample(RELICS.filter(r => !run.relics.includes(r.id)), n);
}

export function scoreOf(run) {
  const s = run.stats;
  return s.damage * 10 + s.felled * 25 + s.wins * 200 + run.lanternsLit * 150 + run.gold;
}

export { CAMPAIGN, RELICS, CARDS, CARD_BY_ID };
