import assert from 'node:assert/strict';
import test from 'node:test';
import { getDefaultConfig } from '../src/engine/data.mjs';
import { LCGRandom } from '../src/engine/rng.mjs';
import { GameController, BlindStatus } from '../src/engine/game_controller.mjs';

test('ShopRefreshCost, RefreshTimes, and ShopRefreshCount reset to 4/0/0 on each new shop', () => {
  const cfg = getDefaultConfig();
  const ctrl = new GameController(new LCGRandom(12345), cfg, 1, 108, 1);
  ctrl.StartRun(false);

  ctrl.TotalScore = ctrl.GameManager.TargetScore;
  ctrl.EndRoundAndEnterShop(true);
  assert.equal(ctrl.BlindState, BlindStatus.SHOP);
  assert.equal(ctrl.ShopManager.RefreshCost, 4);
  assert.equal(ctrl.ShopManager.RefreshTimes, 0);
  assert.equal(ctrl.GameManager.ShopRefreshCount, 0);

  ctrl.GameManager.AddJoker(58, 1); // RefreshStronger2
  const r2 = ctrl.GameManager.JokerSlots[0];
  ctrl.GameManager.CurrentMoney = 50;

  assert.equal(ctrl.RefreshShopManual(), true);
  assert.equal(ctrl.GameManager.CurrentMoney, 46);
  assert.equal(ctrl.RefreshShopManual(), true);
  assert.equal(ctrl.GameManager.CurrentMoney, 41);
  assert.equal(ctrl.RefreshShopManual(), true);
  assert.equal(ctrl.GameManager.CurrentMoney, 35);
  assert.equal(ctrl.ShopManager.RefreshCost, 7);
  assert.equal(ctrl.ShopManager.RefreshTimes, 3);
  assert.equal(ctrl.GameManager.ShopRefreshCount, 3);

  ctrl.LeaveShop();
  ctrl.TotalScore = ctrl.GameManager.TargetScore;
  ctrl.EndRoundAndEnterShop(true);

  assert.equal(r2.SavedRefreshCount, 3);
  assert.equal(r2.RefreshCountAfterBuy, 0);
  assert.equal(ctrl.ShopManager.RefreshCost, 4);
  assert.equal(ctrl.ShopManager.RefreshTimes, 0);
  assert.equal(ctrl.GameManager.ShopRefreshCount, 0);

  ctrl.GameManager.CurrentMoney = 50;
  assert.equal(ctrl.RefreshShopManual(), true);
  assert.equal(ctrl.GameManager.CurrentMoney, 46);
  assert.equal(ctrl.RefreshShopManual(), true);
  assert.equal(ctrl.GameManager.CurrentMoney, 41);
  assert.equal(ctrl.RefreshShopManual(), true);
  assert.equal(ctrl.GameManager.CurrentMoney, 35);
  assert.equal(ctrl.ShopManager.RefreshCost, 7);
});