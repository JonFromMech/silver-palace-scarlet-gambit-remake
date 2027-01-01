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

---

## Attribution & Disclaimer

- **Silver Palace & Scarlet Gambit**: *Silver Palace*, *Scarlet Gambit*, and all associated characters, artwork, music, card designs, and in-game assets are the intellectual property and copyright of Silver Studios (and/or its respective publishers/licensors). This project is an independent, unofficial fan-made research study and is not affiliated with, endorsed by, or sponsored by Silver Studios.
- **Balatro**: *Balatro* is created by LocalThunk and published by Playstack. *Scarlet Gambit* is an in-game minigame inspired by Balatro mechanics.
- **Tooltip.GG**: Tooltip.GG is an independent fan resource website. This repository does not contain or redistribute any proprietary code, scripts, compiled binaries, page dumps, or data tables belonging to Tooltip.GG. All third-party Tooltip.GG files originally referenced during early exploratory research have been completely removed from this repository and its version history at the request of the site owner.
- **Non-Commercial / Educational Use**: This repository and all accompanying code, models, and data are provided strictly for educational, academic, and reinforcement learning research purposes under fair use. No commercial use or monetization is intended.
- **Warranty Disclaimer**: All software and models are provided "as is" without warranty of any kind, express or implied. Use of any accompanying game modifications or standalone tools is done at the user's own discretion and risk.
