// Lanternfall rendering: cards, battle table, campaign map, codex and end screens.
// Pure string builders — main.js owns state and input.
import { FACTIONS, CAMPAIGN, RELICS } from './cards.js';
import { cardArtSVG, harbourSkylineSVG } from './art.js';
import { enemyIntent, legalAttackTargets, effectiveCost, scoreOf } from './engine.js';

export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const RARITY_GEM = { common: '◆', rare: '◆◆', epic: '◆◆◆', legendary: '★' };

export function cardHTML(card, opts = {}) {
  const kw = (card.kw || []).map(k => `<span>${k.toUpperCase()}</span>`).join('');
  const stats = card.kind === 'guardian'
    ? `<span class="statBadge atk">⚔ ${card.atk}</span><span class="statBadge hp ${card.maxHp && card.hp < card.maxHp ? 'hurt' : ''}">♥ ${card.hp}</span>`
    : `<span class="spellTag">✦ RITE</span><span class="spellTag">${FACTIONS[card.faction].glyph}</span>`;
  return `<div class="card f-${card.faction} r-${card.rarity} ${opts.cls || ''}" ${opts.attrs || ''} title="${esc(card.name)}">
    ${opts.count > 1 ? `<span class="countBadge">×${opts.count}</span>` : ''}
    ${opts.shield ? '<span class="shieldBadge">🛡 SHIELD</span>' : ''}
    ${opts.sleeping ? '<span class="zzz">💤</span>' : ''}
    <div class="cardTop">
      <span class="costOrb">${opts.cost ?? card.cost}</span>
      <div><div class="cardName">${esc(card.name)}</div>
      <div class="cardKind">${FACTIONS[card.faction].glyph} ${FACTIONS[card.faction].label} · ${card.kind}</div></div>
      <span class="rarityGem">${RARITY_GEM[card.rarity]}</span>
    </div>
    <div class="cardArt">${cardArtSVG(card)}</div>
    ${kw ? `<div class="keywordRow">${kw}</div>` : ''}
    <div class="cardText">${card.text}</div>
    <div class="cardStats">${stats}</div>
    ${opts.keyHint ? `<span class="handKey">key ${opts.keyHint}</span>` : ''}
  </div>`;
}

function lanternPips(s) {
  let out = '';
  for (let i = 0; i < s.maxLanterns; i++)
    out += `<span class="${i < s.lanterns ? 'lit' : 'dark'}">✦</span>`;
  return `<span class="lanterns" title="Lanterns (energy)">${out}</span> <b>${s.lanterns}/${s.maxLanterns}</b>`;
}

export function heroZoneHTML(battle, side, run) {
  const s = battle[side];
  const pct = Math.max(0, Math.min(100, (s.hp / s.maxHp) * 100));
  const relics = side === 'player' && run.relics.length
    ? `<span class="metaPill" title="${esc(run.relics.map(id => RELICS.find(r => r.id === id)?.name).join(', '))}">✦ ${run.relics.length} relics</span>` : '';
  return `
    <div class="heroPortrait">${s.face}</div>
    <div class="heroInfo">
      <div class="heroName">${esc(s.name)} ${s.shield ? '🛡' : ''}</div>
      <div class="heroTitle">${esc(s.title || (side === 'player' ? 'Relight the ninth lantern' : ''))}</div>
      <div class="hpBar"><div class="hpFill" style="width:${pct}%"></div></div>
      <div class="hpText">♥ ${Math.max(0, s.hp)} / ${s.maxHp} health</div>
    </div>
    <div class="heroMeta">
      <span class="metaPill">${lanternPips(s)}</span>
      <span class="metaPill">🂠 Hand <b>${s.hand.length}</b></span>
      <span class="metaPill">Deck <b>${s.deck.length}</b></span>
      ${side === 'player' ? `<span class="metaPill">◉ Gold <b>${run.gold}</b></span>${relics}` : `<span class="metaPill">Turn <b>${battle.turn}</b></span>`}
    </div>`;
}

export function intentHTML(battle) {
  if (battle.over) return '<b>OMEN</b> The duel is decided.';
  const intent = enemyIntent(battle);
  const plays = intent.plays.length
    ? intent.plays.map(p => `<span class="intentChip">🂠 ${esc(p)}</span>`).join('')
    : '<span class="intentChip">plays nothing</span>';
  const strikes = intent.strikes.length
    ? intent.strikes.map(p => `<span class="intentChip">⚔ ${esc(p)}</span>`).join('')
    : '<span class="intentChip">no strikes ready</span>';
  return `<b>⚠ RIVAL INTENT · ${intent.budget} lanterns</b> ${plays} ${strikes}`;
}

const LANE_NAMES = ['West Lane', 'Harbour Lane', 'East Lane'];

export function lanesHTML(battle, side, selection) {
  const s = battle[side];
  return s.lanes.map((g, lane) => {
    let cls = '', inner;
    if (!g) {
      const targetable = side === 'player' && selection?.type === 'hand' && selection.card.kind === 'guardian';
      cls = targetable ? 'targetable' : '';
      inner = `<div class="laneEmpty">${targetable ? '✦ Deploy here ✦' : '· empty lane ·'}</div>`;
    } else {
      const classes = ['boardCard'];
      if (side === 'player' && g.ready && battle.phase === 'player') classes.push('ready');
      if (side === 'player' && !g.ready) classes.push('sleeping');
      if (selection?.type === 'attacker' && side === 'player' && selection.lane === lane) classes.push('selected');
      if (selection && side === 'enemy') {
        const legal = selection.type === 'attacker' ? legalAttackTargets(battle, 'player') : null;
        if (legal?.lanes.includes(lane)) classes.push('targetable');
        if (selection.type === 'rite' && selection.targetSide !== 'ally') classes.push('targetable');
      }
      if (selection?.type === 'rite' && selection.targetSide === 'ally' && side === 'player') classes.push('targetable');
      inner = cardHTML(g, {
        cls: classes.join(' '), shield: g.shield, sleeping: side === 'player' && !g.ready && !g.frozen,
        attrs: `data-board="${side}:${lane}"`,
      });
    }
    return `<div class="lane ${cls}" data-lane="${side}:${lane}"><span class="laneLabel">${LANE_NAMES[lane]}</span>${inner}</div>`;
  }).join('');
}

export function handHTML(battle, selection) {
  return battle.player.hand.map((card, i) => {
    const cost = effectiveCost(battle, 'player', card);
    const affordable = cost <= battle.player.lanterns && battle.phase === 'player' && !battle.over;
    const cls = ['handCard', affordable ? 'playable' : 'unaffordable',
      selection?.type === 'hand' || selection?.type === 'rite' ? (selection.idx === i ? 'selected' : '') : ''].join(' ');
    return cardHTML(card, { cls, cost, keyHint: i + 1, attrs: `data-hand="${i}"` });
  }).join('') || '<div class="laneEmpty">Your hand is empty — end the turn to draw.</div>';
}

export function battleLogHTML(battle) {
  return battle.log.slice(-3).map(line => `<div>${esc(line)}</div>`).join('');
}

export function mapHTML(run) {
  const nodes = CAMPAIGN.map((node, i) => {
    const state = i < run.nodeIdx ? 'done' : i === run.nodeIdx ? 'current' : 'locked';
    return `<div class="mapNode ${state} ${node.type === 'boss' ? 'boss' : ''}" style="left:${node.x}%;top:${node.y}%">
      <button class="nodeBtn" data-node="${i}" ${state !== 'current' ? 'disabled' : ''} title="${esc(node.name)}">${i < run.nodeIdx ? '✦' : node.icon}</button>
      <small><b>${esc(node.name)}</b><br>${node.foe ? esc(node.foe) + ' · ♥' + node.hp : esc(node.title)}</small>
    </div>`;
  }).join('');
  const path = CAMPAIGN.map((n, i) => `${i === 0 ? 'M' : 'L'} ${n.x * 10} ${n.y * 5.6}`).join(' ');
  return `${harbourSkylineSVG()}
    <svg viewBox="0 0 1000 560" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%">
      <path d="${path}" fill="none" stroke="#ffb545" stroke-width="3" stroke-dasharray="10 9" opacity="0.65"/>
    </svg>${nodes}`;
}

export function mapSideHTML(run) {
  const node = CAMPAIGN[run.nodeIdx];
  const relics = run.relics.length
    ? run.relics.map(id => { const r = RELICS.find(x => x.id === id); return `<span class="relicChip" title="${esc(r.text)}">${r.icon} ${esc(r.name)}</span>`; }).join('')
    : '<p>No relics yet — elites and harbours hold them.</p>';
  return `<h3>Keeper of the Ninth Lantern</h3>
    <p>♥ <b>${run.keeperHp} / ${run.keeperMaxHp}</b> health · ◉ <b>${run.gold}</b> gold<br>
    🂠 Deck of <b>${run.deck.length}</b> cards · ✦ <b>${run.lanternsLit}</b> lanterns relit<br>
    Score <b>${scoreOf(run)}</b> · ${run.difficulty} voyage</p>
    <h3>Relics</h3><div class="relicRow">${relics}</div>
    ${node ? `<h3>Next: ${esc(node.name)}</h3><p>${node.foe ? `Face <b>${esc(node.foe)}</b>, ${esc(node.title)} (♥ ${node.hp}).` : esc(node.title) + '.'}</p>
    <button class="bigBtn primary sideBtn" data-enter-node="${run.nodeIdx}">${node.type === 'shrine' ? '✚ Rest at the shrine' : node.type === 'harbour' ? '◉ Enter the harbour' : '⚔ Begin the duel'}</button>`
    : '<p>The voyage is complete.</p>'}
    <button class="bigBtn sideBtn" data-nav="deck">View deck (${run.deck.length})</button>
    <button class="bigBtn sideBtn" data-nav="collection">Card codex</button>`;
}

export function runStatsHTML(run) {
  if (!run?.started) return '';
  return `<span>♥ <b>${run.keeperHp}/${run.keeperMaxHp}</b></span>
    <span>◉ <b>${run.gold}</b> gold</span>
    <span>✦ Lantern <b>${Math.min(run.nodeIdx + 1, 10)}/10</b></span>
    <span>Score <b>${scoreOf(run)}</b></span>`;
}

export function endHTML({ won, campaignWon, run, foeName }) {
  const s = run.stats;
  const title = campaignWon ? 'THE NINTH LANTERN BURNS' : won ? 'VICTORY' : 'THE LANTERNS GO DARK';
  const icon = campaignWon ? '🏮' : won ? '🏆' : '🌑';
  const text = campaignWon
    ? 'The Hollow Admiral bows into the tide, the sky-whales sing again, and every harbour lantern answers the ninth. The voyage is complete, Keeper.'
    : won
      ? `${foeName} yields the pier. Another lantern catches light, and the harbour breathes again.`
      : `${foeName} takes the harbour. But a keeper who has seen the ninth tide always finds their way back to the pier.`;
  return `<div class="endIcon">${icon}</div><h2>${title}</h2><p>${text}</p>
    <div class="endStats">
      <div><b>${scoreOf(run)}</b><small>score</small></div>
      <div><b>${s.wins}</b><small>duels won</small></div>
      <div><b>${s.damage}</b><small>damage dealt</small></div>
      <div><b>${s.felled}</b><small>guardians felled</small></div>
      <div><b>${run.lanternsLit}/10</b><small>lanterns relit</small></div>
      <div><b>${run.gold}</b><small>gold held</small></div>
    </div>
    <div class="coverButtons" style="justify-content:center">
      ${won && !campaignWon ? '<button class="bigBtn primary" data-end="map">Continue the Voyage ⏵</button>' : ''}
      <button class="bigBtn ${campaignWon || !won ? 'primary' : ''}" data-end="new">↻ New Voyage</button>
      <button class="bigBtn" data-end="cover">Title Screen</button>
    </div>`;
}
