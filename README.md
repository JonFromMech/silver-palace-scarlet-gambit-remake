# Silver Palace - Scarlet Gambit Local Remake

Local Node.js implementation of Silver Palace's in-game Scarlet Gambit (Balatro-style) minigame, including its 6 character decks, shop tables, Informants (Jokers), Wax Seals (Tarots), Lager Shandys (Planets), and optional synthetic endless scaling used for RL training.

## Related Repositories
- Silver Palace PPO Model & Rust Sim: https://github.com/JonFromMech/silver-palace-scarlet-gambit-RL
- Standalone In-Game Advisor Engine: https://github.com/JonFromMech/scarlet-gambit-advisor
- Tooltip.GG Remake (earlier track): https://github.com/JonFromMech/scarlet-gambit-Tooltip-remake
- Tooltip.GG PPO Model: https://github.com/JonFromMech/scarlet-gambit-tooltip-ppo-model-

## Quick Start
Requires Node.js (ES modules).

~~~bash
npm start
~~~
Open the local URL printed by `serve.mjs` in your browser.

## Tests
~~~bash
npm test
~~~
Runs `tests/`: `bit1_data_and_enums`, `bit2_hand_recognizer`, `bit3_scoring_and_jokers`, `bit4_consumables_and_shop`, `bit5_ui_smoke`, `bit6_shop_reset`.

## Layout
- `src/` - Game engine, hand recognizer, scoring, consumables, shop, and UI modules
- `data/` - JSON configuration tables (`data/tables/*.json`)
- `tests/` - Automated Node.js unit and smoke tests
- `index.html`, `serve.mjs`, `package.json` - Local browser shell and static server

Note: Extracted configuration JSON tables under `data/tables/` are included so the remake and simulator run out of the box.