import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDefaultConfig } from '../src/engine/data.mjs';
import { LCGRandom } from '../src/engine/rng.mjs';
import { GameController, RunStatus } from '../src/engine/game_controller.mjs';
import { createStaticServer } from '../serve.mjs';
import { renderGameScreen, renderHandsModal, renderStartScreen } from '../src/ui/render.mjs';
import {
  BUFF_META, EDITION_META, JOKER_DISPLAY_BY_ID, PLANET_DISPLAY_BY_TYPE,
  STAGE_LOUNGE_NAMES, TAROT_DISPLAY_BY_TYPE,
  describeJokerRule, describeTarot, describePlanet,
} from '../src/ui/names.mjs';
import { EBalatroJokerEdition, EBalatroPorkerBuff } from '../data/enums.mjs';

const cfg = getDefaultConfig();

test('Bit 5: UI renderers cover Start, Playing, Shop, Endless/Over, and Hands modal with official names', () => {
  const startHtml = renderStartScreen(cfg, { playerID: 1, levelID: 101, seed: 42, firstPlayRound: false });
  assert.ok(startHtml.includes('Rosy'));
  assert.ok(startHtml.includes('Lone Thorn'));
  assert.ok(startHtml.includes("Outsiders&#39; Hall") || startHtml.includes("Outsiders' Hall"));
  assert.ok(startHtml.includes('Stage 108'));
  assert.ok(startHtml.includes('Scarlet Depths'));

  const gc = new GameController(new LCGRandom(42), cfg, 1, 101, 1);
  gc.StartRun(false);
  const playHtml = renderGameScreen(gc, { selectedIndices: [0, 1], lastPlayScore: 0, lastPlaySteps: [], lastReward: null, message: '' });
  assert.ok(playHtml.includes('Play Hand (2)'));

  gc.TotalScore = gc.GameManager.TargetScore;
  const reward = gc.EndRoundAndEnterShop(true);
  const shopHtml = renderGameScreen(gc, { selectedIndices: [], lastPlayScore: 120, lastPlaySteps: [], lastReward: reward, message: '' });
  assert.ok(shopHtml.includes('Shop (ID'));

  gc.GameState = RunStatus.HELL_GATEWAY;
  const overHtml = renderGameScreen(gc, { selectedIndices: [], lastPlayScore: 0, lastPlaySteps: [], lastReward: null, message: '' });
  assert.ok(overHtml.includes('Continue Endless'));

  const modalHtml = renderHandsModal(cfg, gc.GameManager);
  assert.ok(modalHtml.includes('StraightFlush'));
  assert.ok(modalHtml.includes('Ambrosia Lager'));
});

test('Bit 5: createStaticServer serves index.html, tables JSON, and browser ESM modules', async () => {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const server = createStaticServer(rootDir);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    const base = `http://127.0.0.1:${port}`;
    const rHtml = await fetch(`${base}/`);
    assert.equal(rHtml.status, 200);
    assert.ok((await rHtml.text()).includes('src/ui/app.mjs'));

    const rJson = await fetch(`${base}/data/tables/P_BalatroJokersTable.json`);
    assert.equal(rJson.status, 200);
    assert.equal((await rJson.json()).length, 72);

    const rMod = await fetch(`${base}/src/engine/game_controller.mjs`);
    assert.equal(rMod.status, 200);
    assert.ok((await rMod.text()).includes('export class GameController'));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Bit 5: All 72 Informants, 18 Wax Seals, 9 Lager Shandys, 8 Insignias, 4 Effects & 23 Stages have official UI names & rules', () => {
  assert.equal(JOKER_DISPLAY_BY_ID[26], 'Odd Supremacy');
  assert.equal(JOKER_DISPLAY_BY_ID[27], 'Even Supremacy');
  assert.equal(JOKER_DISPLAY_BY_ID[7], 'Mirror Crown');
  for (const row of cfg.Tables.P_BalatroJokersTable) {
    assert.ok(JOKER_DISPLAY_BY_ID[row.ID], `Missing display name for Joker ID=${row.ID}`);
    const desc = describeJokerRule(row.Type, row.Param, row.Param1);
    assert.ok(desc && !desc.startsWith('Params:'), `Missing rule desc for Joker ID=${row.ID} Type=${row.Type}`);
  }
  for (const row of cfg.Tables.P_BalatroTarotsTable) {
    assert.ok(TAROT_DISPLAY_BY_TYPE[row.Type], `Missing Wax Seal name for Type=${row.Type}`);
    const td = describeTarot({ TarotType: row.Type, Cfg: row });
    assert.ok(td.name && td.effect);
  }
  for (const row of cfg.Tables.P_BalatroPlanetsTable) {
    assert.ok(PLANET_DISPLAY_BY_TYPE[row.Type], `Missing Lager Shandy name for Type=${row.Type}`);
    const pd = describePlanet(row);
    assert.ok(pd.name && pd.effect);
  }
  for (const row of cfg.Tables.P_BalatroPVELevelTable) {
    assert.ok(STAGE_LOUNGE_NAMES[row.ID], `Missing lounge name for Stage ${row.ID}`);
  }
  const buffClasses = new Set();
  for (const b of Object.values(EBalatroPorkerBuff)) {
    assert.ok(BUFF_META[b]?.cls && BUFF_META[b]?.tip);
    buffClasses.add(BUFF_META[b].cls);
  }
  assert.equal(buffClasses.size, 8);
  const edClasses = new Set();
  for (const e of [EBalatroJokerEdition.Foil, EBalatroJokerEdition.Holographic, EBalatroJokerEdition.Polychrome, EBalatroJokerEdition.Negative]) {
    assert.ok(EDITION_META[e]?.cls && EDITION_META[e]?.tip);
    edClasses.add(EDITION_META[e].cls);
  }
  assert.equal(edClasses.size, 4);
});
