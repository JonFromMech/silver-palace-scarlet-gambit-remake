import { TABLE_NAMES, buildConfigFromTables } from '../engine/config.mjs';
import { SortMode } from '../engine/constants.mjs';
import { GameController, BlindStatus, RunStatus } from '../engine/game_controller.mjs';
import { LCGRandom } from '../engine/rng.mjs';
import { renderDeckModal, renderGameScreen, renderHandsModal, renderStartScreen } from './render.mjs';

async function loadBrowserConfig() {
  const raw = {};
  await Promise.all(
    TABLE_NAMES.map(async (name) => {
      const res = await fetch(`/data/tables/${name}.json`);
      raw[name] = await res.json();
    })
  );
  return buildConfigFromTables(raw);
}

async function main() {
  const root = document.getElementById('app');
  const handsDlg = document.getElementById('hands-dialog');
  const deckDlg = document.getElementById('deck-dialog');
  const config = await loadBrowserConfig();

  const uiState = {
    playerID: 1,
    levelID: 101,
    seed: Math.floor(Date.now() % 1000000),
    firstPlayRound: false,
    selectedIndices: [],
    lastPlayScore: 0,
    lastPlaySteps: [],
    lastReward: null,
    message: '',
  };
  let controller = null;

  const paint = () => {
    root.innerHTML = controller ? renderGameScreen(controller, uiState) : renderStartScreen(config, uiState);
  };

  root.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const idx = Number(btn.dataset.idx);
    const id = Number(btn.dataset.id);
    uiState.message = '';

    if (action === 'pick-player') {
      uiState.playerID = id;
      const firstLv = config.Tables.P_BalatroPVELevelTable.find((l) => l.CharacterID === id);
      if (firstLv) uiState.levelID = firstLv.ID;
      paint();
      return;
    }
    if (action === 'pick-level') { uiState.levelID = id; paint(); return; }
    if (action === 'start-run') {
      const seedEl = document.getElementById('sg-seed-input');
      const firstEl = document.getElementById('sg-first-shop');
      if (seedEl) uiState.seed = Number(seedEl.value) || 42;
      if (firstEl) uiState.firstPlayRound = firstEl.checked;
      controller = new GameController(new LCGRandom(uiState.seed), config, uiState.playerID, uiState.levelID, 1);
      uiState.selectedIndices = [];
      uiState.lastPlaySteps = [];
      uiState.lastReward = null;
      controller.StartRun(uiState.firstPlayRound);
      paint();
      return;
    }
    if (!controller) return;

    if (action === 'quit-run') { controller = null; paint(); return; }
    if (action === 'toggle-card') {
      const pos = uiState.selectedIndices.indexOf(idx);
      if (pos >= 0) uiState.selectedIndices.splice(pos, 1);
      else if (uiState.selectedIndices.length < 5) uiState.selectedIndices.push(idx);
      paint();
      return;
    }
    if (action === 'clear-sel') { uiState.selectedIndices = []; paint(); return; }
    if (action === 'sort-rank') { controller.SortHandCards(SortMode.NumberPriority); uiState.selectedIndices = []; paint(); return; }
    if (action === 'sort-suit') { controller.SortHandCards(SortMode.SuitPriority); uiState.selectedIndices = []; paint(); return; }
    if (action === 'play-hand') {
      const res = controller.PlayHand(uiState.selectedIndices);
      uiState.selectedIndices = [];
      if (res.success) {
        uiState.lastPlayScore = res.score;
        uiState.lastPlaySteps = res.calcuSteps ?? [];
        if (res.resultType === 'Win') {
          uiState.lastReward = controller.EndRoundAndEnterShop(true);
        } else if (res.resultType === 'Lose') {
          uiState.lastReward = controller.EndRoundAndEnterShop(false);
        }
      }
      paint();
      return;
    }
    if (action === 'discard-hand') {
      if (controller.DiscardCards(uiState.selectedIndices)) uiState.selectedIndices = [];
      paint();
      return;
    }
    if (action === 'buy-shop') { controller.BuyShopItem(idx); paint(); return; }
    if (action === 'reroll-shop') { controller.RefreshShopManual(); paint(); return; }
    if (action === 'next-round') { uiState.lastReward = null; uiState.lastPlaySteps = []; controller.LeaveShop(); paint(); return; }
    if (action === 'continue-endless') { controller.ContinueEndless(); paint(); return; }
    if (action === 'sell-joker') { controller.SellJoker(idx); paint(); return; }
    if (action === 'sell-cons') { controller.SellConsumable(idx); paint(); return; }
    if (action === 'use-cons') {
      const [ok] = controller.UseConsumable(idx, uiState.selectedIndices);
      if (ok) uiState.selectedIndices = [];
      else uiState.message = 'Cannot use consumable with current selection';
      paint();
      return;
    }
    if (action === 'joker-left' || action === 'joker-right') {
      const ids = controller.GameManager.JokerSlots.map((j) => j.JokerID);
      const swap = action === 'joker-left' ? idx - 1 : idx + 1;
      if (swap >= 0 && swap < ids.length) {
        [ids[idx], ids[swap]] = [ids[swap], ids[idx]];
        controller.ReorderJokers(ids);
      }
      paint();
      return;
    }
    if (action === 'open-hands' && handsDlg) {
      document.getElementById('hands-tbody').innerHTML = renderHandsModal(config, controller.GameManager);
      handsDlg.showModal();
    }
    if (action === 'open-deck' && deckDlg) {
      document.getElementById('deck-body').textContent = renderDeckModal(controller.GameManager);
      deckDlg.showModal();
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (!controller || controller.BlindState !== BlindStatus.PLAYING || controller.GameState !== RunStatus.PLAYING) return;
    if (ev.key >= '1' && ev.key <= '9') {
      const idx = Number(ev.key) - 1;
      if (idx < controller.GameManager.HandCards.length) {
        const pos = uiState.selectedIndices.indexOf(idx);
        if (pos >= 0) uiState.selectedIndices.splice(pos, 1);
        else if (uiState.selectedIndices.length < 5) uiState.selectedIndices.push(idx);
        paint();
      }
    }
  });

  paint();
}

main();
