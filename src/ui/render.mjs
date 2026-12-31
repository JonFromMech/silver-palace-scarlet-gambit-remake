import { EBalatroShopItemType } from '../../data/enums.mjs';
import { SortMode } from '../engine/constants.mjs';
import { recognizeHand } from '../engine/hand_recognizer.mjs';
import { RunStatus, BlindStatus } from '../engine/game_controller.mjs';
import {
  BUFF_META, EDITION_META, HAND_NAMES, PLANET_DISPLAY_BY_TYPE,
  PLAYER_DECK_NAMES, PLAYER_DESCS, PLAYER_NAMES, RANK_NAMES,
  SPECTRAL_NAMES, STAGE_LOUNGE_NAMES, SUIT_DISPLAY, SUIT_SYMBOLS,
  describeJoker, describeJokerRule, describePlanet, describeTarot, getJokerDisplayName,
} from './names.mjs';

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function renderStartScreen(config, uiState) {
  const players = config.Tables.P_BalatroPlayerTable;
  const levels = config.Tables.P_BalatroPVELevelTable.filter((l) => l.CharacterID === uiState.playerID);

  return `
    <div class="sg-shell">
      <header class="sg-header">
        <h1>Silver Palace — Scarlet Gambit (Engine 1:1)</h1>
        <span class="sg-sub">SubModule_Balatro Exact Reconstruction · Official Scarlet Gambit Names</span>
      </header>
      <section class="sg-panel">
        <h2>1. Select Character / Deck</h2>
        <div class="sg-grid-3">
          ${players.map((p) => `
            <button class="sg-choice ${p.ID === uiState.playerID ? 'active' : ''}" data-action="pick-player" data-id="${p.ID}">
              <div class="sg-choice-title">${esc(PLAYER_DECK_NAMES[p.ID] ?? PLAYER_NAMES[p.Effect] ?? `Char ${p.ID}`)} <span class="sg-enum">${esc(PLAYER_NAMES[p.Effect] ?? '')}</span></div>
              <div class="sg-choice-desc">${esc(PLAYER_DESCS[p.ID] ?? '')}</div>
            </button>
          `).join('')}
        </div>
      </section>
      <section class="sg-panel">
        <h2>2. Select Lounge / Difficulty Stage</h2>
        <div class="sg-grid-4">
          ${levels.map((l) => {
            const lounge = STAGE_LOUNGE_NAMES[l.ID] ?? '';
            const eff = (l.EffectID ?? []).includes(4) ? ' · BlueNotes (-1 Discard)' : '';
            const hell = l.HellStartRoundIndex ? ` · Nightmare R${l.HellStartRoundIndex}+` : '';
            return `
              <button class="sg-choice ${l.ID === uiState.levelID ? 'active' : ''}" data-action="pick-level" data-id="${l.ID}">
                <div class="sg-choice-title">Stage ${l.ID}${lounge ? ` — ${esc(lounge)}` : ''}</div>
                <div class="sg-choice-desc">Best Pt ${l.BestPoint}${esc(eff)}${esc(hell)}</div>
              </button>
            `;
          }).join('')}
        </div>
      </section>
      <section class="sg-panel sg-row">
        <label>Seed: <input id="sg-seed-input" type="number" value="${esc(uiState.seed)}" /></label>
        <label><input id="sg-first-shop" type="checkbox" ${uiState.firstPlayRound ? 'checked' : ''} /> Stage 101 Tutorial Decks & FirstShop</label>
        <button class="sg-btn sg-btn-primary" data-action="start-run">Start Run</button>
      </section>
    </div>
  `;
}

function renderCard(card, idx, selectedSet) {
  const isSel = selectedSet.has(idx);
  const isStone = Boolean(card.IsStoneCard?.());
  const isWild = Boolean(card.SuitDismissed?.());
  const rank = isStone ? 'CHAOS' : (RANK_NAMES[card.Number] ?? '?');
  const suit = isStone ? '◆' : (isWild ? '★' : (SUIT_SYMBOLS[card.Suit] ?? '?'));
  const red = !isStone && (card.Suit === 2 || card.Suit === 3);

  const bMeta = card.BuffType ? BUFF_META[card.BuffType] : null;
  const eMeta = card.Edition > 1 ? EDITION_META[card.Edition] : null;
  const cardLabel = isStone ? 'Chaos Card' : `${SUIT_DISPLAY[card.Suit] ?? ''} ${SUIT_SYMBOLS[card.Suit] ?? ''}${RANK_NAMES[card.Number] ?? ''}`;
  const tips = [`${cardLabel} (+${card.GetCardChipValue?.() ?? 0} base chips)`];
  if (bMeta) tips.push(bMeta.tip);
  if (eMeta) tips.push(eMeta.tip);

  return `
    <button class="sg-card ${isSel ? 'selected' : ''} ${red ? 'red' : ''} ${bMeta ? bMeta.cls : ''} ${eMeta ? eMeta.cls : ''}" data-action="toggle-card" data-idx="${idx}" title="${esc(tips.join(' | '))}">
      <span class="sg-card-idx">${idx + 1}</span>
      <span class="sg-card-rank">${esc(rank)}</span>
      <span class="sg-card-suit">${esc(suit)}</span>
      ${bMeta ? `<span class="sg-badge ${bMeta.cls}">${esc(bMeta.icon)} ${esc(bMeta.short)}</span>` : ''}
      ${eMeta ? `<span class="sg-badge ${eMeta.cls}">${esc(eMeta.short)}</span>` : ''}
    </button>
  `;
}

function renderJokers(gm) {
  return `
    <section class="sg-panel">
      <div class="sg-panel-head">
        <strong>Informants / Jokers (${gm.JokerSlots.length} / ${gm.MaxJokerSlots})</strong>
      </div>
      <div class="sg-jokers">
        ${gm.JokerSlots.length === 0 ? '<span class="sg-muted">No Informants</span>' : gm.JokerSlots.map((j, i) => {
          const info = describeJoker(j);
          const eMeta = j.Edition > 1 ? EDITION_META[j.Edition] : null;
          const tip = `${info.name} [${info.enumName}] — ${info.rule}${eMeta ? ' | ' + eMeta.tip : ''}${j.IsEternal ? ' | Eternal: cannot be sold' : ''}`;
          return `
            <div class="sg-joker ${eMeta ? eMeta.cls : ''} ${j.IsEternal ? 'eternal' : ''}" title="${esc(tip)}">
              <div class="sg-joker-title">
                ${esc(info.name)}
                <span class="sg-enum">${esc(info.enumName)}</span>
                ${eMeta ? `<span class="sg-badge ${eMeta.cls}">${esc(eMeta.short)}</span>` : ''}
                ${j.IsEternal ? '<span class="sg-badge eternal">Eternal</span>' : ''}
              </div>
              <div class="sg-joker-desc">${esc(info.rule)}</div>
              ${info.live ? `<div class="sg-joker-live">${esc(info.live)}</div>` : ''}
              <div class="sg-joker-actions">
                <button class="sg-mini" data-action="joker-left" data-idx="${i}" ${i === 0 ? 'disabled' : ''}>◀</button>
                <button class="sg-mini" data-action="joker-right" data-idx="${i}" ${i === gm.JokerSlots.length - 1 ? 'disabled' : ''}>▶</button>
                <button class="sg-mini danger" data-action="sell-joker" data-idx="${i}" ${j.IsEternal ? 'disabled' : ''}>Sell +$${j.GetSalePrice()}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function renderConsumables(gm, controller, selectedIndices) {
  return `
    <section class="sg-panel">
      <div class="sg-panel-head"><strong>Wax Seals / Consumables (${gm.ConsumableSlots.length} / ${gm.MaxConsumableSlots})</strong></div>
      <div class="sg-row">
        ${gm.ConsumableSlots.length === 0 ? '<span class="sg-muted">Empty</span>' : gm.ConsumableSlots.map((item, i) => {
          const c = controller.ConsumableFactory.CreateConsumable(item.Type, item.Data);
          const minC = c?.MinumSelectedCardIndices() ?? 0;
          const maxC = c?.MaximumSelectedCardIndices() ?? 0;
          const inPlaying = controller.BlindState === BlindStatus.PLAYING;
          const canUse = minC === 0 || (inPlaying && selectedIndices.length >= minC && selectedIndices.length <= maxC);
          let desc = { name: `Spectral#${item.Data?.SpectralType}`, enumName: '', effect: '' };
          if (item.Type === EBalatroShopItemType.Tarot) desc = describeTarot(item.Data);
          else if (item.Type === EBalatroShopItemType.Planet) desc = describePlanet(item.Data);
          else if (item.Type === EBalatroShopItemType.Spectral) desc = { name: SPECTRAL_NAMES[item.Data?.SpectralType] ?? 'Spectral', enumName: 'Spectral', effect: 'Spectral effect' };
          return `
            <div class="sg-cons" title="${esc(`${desc.name} [${desc.enumName}] — ${desc.effect}`)}">
              <strong>${esc(desc.name)} <span class="sg-enum">${esc(desc.enumName)}</span></strong>
              <span class="sg-joker-desc">${esc(desc.effect)}</span>
              <div class="sg-row">
                <button class="sg-mini" data-action="use-cons" data-idx="${i}" ${canUse ? '' : 'disabled'}>Use</button>
                <button class="sg-mini danger" data-action="sell-cons" data-idx="${i}">Sell +$${item.Data?.Sale ?? 0}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

export function renderGameScreen(controller, uiState) {
  const gm = controller.GameManager;
  const lastRound = controller.GetLastRound();
  const lounge = STAGE_LOUNGE_NAMES[controller.LevelId] ?? '';
  const deckName = PLAYER_DECK_NAMES[gm.PlayerID] ?? '';
  const isOver = controller.GameState === RunStatus.WIN || controller.GameState === RunStatus.LOSE || controller.GameState === RunStatus.HELL_GATEWAY;
  const inShop = !isOver && controller.BlindState === BlindStatus.SHOP;
  const selectedSet = new Set(uiState.selectedIndices);
  const selectedCards = uiState.selectedIndices.map((i) => gm.HandCards[i]).filter(Boolean);

  let previewHtml = 'Select 1–5 cards';
  if (selectedCards.length > 0) {
    const rec = recognizeHand(controller.Config, selectedCards, gm.JokerSlots);
    if (rec.handType != null) {
      const cfg = controller.Config.ById.HandsByType.get(rec.handType);
      const lv = gm.HandLevels[rec.handType] ?? 1;
      const ch = cfg.Score + cfg.GrowthScore * (lv - 1);
      const mu = cfg.Rate + cfg.GrowthRate * (lv - 1);
      previewHtml = `<strong>${esc(HAND_NAMES[rec.handType])} Lv.${lv}</strong> (${ch} Chips × ${mu} Integrity)`;
    }
  }

  return `
    <div class="sg-shell">
      <header class="sg-topbar">
        <div><strong>Stage ${controller.LevelId}${lounge ? ` (${esc(lounge)})` : ''}</strong> · ${esc(deckName || PLAYER_NAMES[gm.PlayerEffect?.Config?.Effect] || '')} · ${inShop ? `Next: <strong>Round ${gm.CurrentRound}</strong>/${lastRound}` : `Round <strong>${gm.CurrentRound}</strong>/${lastRound}`}</div>
        <div>${inShop ? `Next Goal: <strong>${gm.TargetScore.toLocaleString()}</strong> (Prev ${controller.TotalScore.toLocaleString()})` : `Score: <strong>${controller.TotalScore.toLocaleString()}</strong> / ${gm.TargetScore.toLocaleString()}`}</div>
        <div>Plays: <strong>${gm.HandsRemaining}</strong> · Discards: <strong>${gm.DiscardsRemaining}</strong> · Info: <strong class="gold">$${gm.CurrentMoney}</strong></div>
        <div class="sg-row">
          <button class="sg-mini" data-action="open-hands">Hands</button>
          <button class="sg-mini" data-action="open-deck">Deck (${gm.GetAllDeckCardsCount()})</button>
          <button class="sg-mini danger" data-action="quit-run">New Run</button>
        </div>
      </header>

      ${renderJokers(gm)}
      ${renderConsumables(gm, controller, uiState.selectedIndices)}

      ${isOver ? `
        <section class="sg-panel sg-center">
          <h2>${controller.GameState === RunStatus.HELL_GATEWAY ? 'Stage Cleared — Nightmare / Endless Gateway' : controller.GameState === RunStatus.WIN ? 'Victory!' : 'Defeat'}</h2>
          <p>Round ${gm.CurrentRound} · Best Hand: ${gm.MaxHandScore.toLocaleString()} · Insider Info: $${gm.CurrentMoney}</p>
          <div class="sg-row sg-center">
            ${(controller.GameState === RunStatus.HELL_GATEWAY || controller.GameState === RunStatus.WIN) ? '<button class="sg-btn sg-btn-primary" data-action="continue-endless">Continue Endless</button>' : ''}
            <button class="sg-btn" data-action="quit-run">Back to Menu</button>
          </div>
        </section>
      ` : inShop ? `
        <section class="sg-panel">
          <div class="sg-panel-head">
            <strong>Shop (ID ${controller.ShopManager.CurrentShopID})</strong>
            <div class="sg-row">
              <button class="sg-btn" data-action="reroll-shop" ${gm.CurrentMoney >= controller.ShopManager.RefreshCost ? '' : 'disabled'}>Reroll ($${controller.ShopManager.RefreshCost})</button>
              <button class="sg-btn sg-btn-primary" data-action="next-round">Next Round (Goal ${gm.TargetScore.toLocaleString()})</button>
            </div>
          </div>
          ${uiState.lastReward ? `<div class="sg-reward">Blind Reward: +$${uiState.lastReward.goldDelta} Insider Info (Interest $${uiState.lastReward.moneyProfit}, LeftPlays $${uiState.lastReward.handsRemaining}, Deck $${uiState.lastReward.playerEffectBonus})</div>` : ''}
          <div class="sg-grid-4">
            ${controller.ShopManager.ShopItems.map((item, i) => {
              let title = '';
              let enumSub = '';
              let desc = '';
              let extraCls = '';
              let badges = '';
              if (item.Type === EBalatroShopItemType.Joker) {
                const jRow = controller.Config.ById.Jokers.get(item.Data.JokerID);
                title = getJokerDisplayName(item.Data.JokerID, item.Data.JokerType);
                enumSub = jRow ? `${JOKER_NAMES_SAFE(item.Data.JokerType)}` : '';
                desc = describeJokerRule(item.Data.JokerType, jRow?.Param, jRow?.Param1);
                const eMeta = item.Data.Edition > 1 ? EDITION_META[item.Data.Edition] : null;
                if (eMeta) {
                  extraCls += ` ${eMeta.cls}`;
                  badges += `<span class="sg-badge ${eMeta.cls}">${esc(eMeta.short)}</span> `;
                }
                if (item.Data.IsEternal) {
                  extraCls += ' eternal';
                  badges += '<span class="sg-badge eternal">Eternal</span>';
                }
              } else if (item.Type === EBalatroShopItemType.Planet) {
                const pd = describePlanet(item.Data);
                title = pd.name; enumSub = pd.enumName; desc = pd.effect;
                badges = '<span class="sg-badge planet">Lager</span>';
              } else if (item.Type === EBalatroShopItemType.Tarot) {
                const td = describeTarot(item.Data);
                title = td.name; enumSub = td.enumName; desc = td.effect;
                badges = '<span class="sg-badge tarot">Wax Seal</span>';
              }
              const price = item.Data.Price ?? 0;
              return `
                <div class="sg-offer${extraCls}" title="${esc(`${title}${enumSub ? ' [' + enumSub + ']' : ''} — ${desc}`)}">
                  <div class="sg-offer-title">${esc(title)} ${enumSub ? `<span class="sg-enum">${esc(enumSub)}</span>` : ''} ${badges}</div>
                  <div class="sg-joker-desc">${esc(desc)}</div>
                  <button class="sg-btn" data-action="buy-shop" data-idx="${i}" ${gm.CurrentMoney >= price ? '' : 'disabled'}>Buy $${price}</button>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      ` : `
        <section class="sg-panel">
          <div class="sg-panel-head">
            <div>${previewHtml}</div>
            <div class="sg-row">
              <button class="sg-mini" data-action="sort-rank" ${gm._sortMode === SortMode.NumberPriority ? 'disabled' : ''}>Sort Rank</button>
              <button class="sg-mini" data-action="sort-suit" ${gm._sortMode === SortMode.SuitPriority ? 'disabled' : ''}>Sort Suit</button>
            </div>
          </div>
          <div class="sg-hand">
            ${gm.HandCards.map((c, i) => renderCard(c, i, selectedSet)).join('')}
          </div>
          <div class="sg-row sg-center">
            <button class="sg-btn sg-btn-primary" data-action="play-hand" ${selectedCards.length >= 1 && selectedCards.length <= 5 && gm.HandsRemaining > 0 ? '' : 'disabled'}>Play Hand (${selectedCards.length})</button>
            <button class="sg-btn" data-action="discard-hand" ${selectedCards.length >= 1 && selectedCards.length <= 5 && gm.DiscardsRemaining > 0 ? '' : 'disabled'}>Discard (${selectedCards.length})</button>
            <button class="sg-mini" data-action="clear-sel" ${selectedCards.length > 0 ? '' : 'disabled'}>Clear</button>
          </div>
          ${uiState.lastPlaySteps.length > 0 ? `
            <details class="sg-steps">
              <summary>Last Hand Score: +${uiState.lastPlayScore.toLocaleString()} (${uiState.lastPlaySteps.length} steps)</summary>
              <ul>${uiState.lastPlaySteps.map((s) => `<li>[${esc(s.Phase)}] ${esc(s.Label)}</li>`).join('')}</ul>
            </details>
          ` : ''}
        </section>
      `}
      ${uiState.message ? `<div class="sg-toast">${esc(uiState.message)}</div>` : ''}
    </div>
  `;
}

import { JOKER_NAMES } from './names.mjs';
function JOKER_NAMES_SAFE(t) { return JOKER_NAMES[t] ?? String(t); }

export function renderHandsModal(config, gm) {
  const planetByHand = {};
  for (const p of config.Tables.P_BalatroPlanetsTable ?? []) {
    for (const ht of p.TargetHandType ?? []) planetByHand[ht] = PLANET_DISPLAY_BY_TYPE[p.Type] ?? '';
  }
  return config.Tables.C_BalatroHandsTable.map((r) => {
    const lv = gm.HandLevels[r.Type] ?? 1;
    const ch = r.Score + r.GrowthScore * (lv - 1);
    const mu = r.Rate + r.GrowthRate * (lv - 1);
    return `<tr><td>${esc(HAND_NAMES[r.Type])}</td><td>Lv.${lv}</td><td>${ch} × ${mu}</td><td>+${r.GrowthScore}c / +${r.GrowthRate}I</td><td>${esc(planetByHand[r.Type] ?? '')}</td></tr>`;
  }).join('');
}

export function renderDeckModal(gm) {
  const counts = new Map();
  for (const c of gm.DeckCards) {
    const k = c.IsStoneCard?.() ? 'Chaos' : `${SUIT_SYMBOLS[c.Suit] ?? '?'}${RANK_NAMES[c.Number] ?? '?'}`;
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return `Remaining in Draw Pile (${gm.DeckCards.length}): ` + [...counts.entries()].map(([k, v]) => v > 1 ? `${k}×${v}` : k).join(' ');
}

