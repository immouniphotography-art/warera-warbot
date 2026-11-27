# WARBOT · War Era dashboard

Arabic/English static dashboard for reading and organizing War Era information. The UI includes overview, an illustrative editable world tracker, battles, country, military unit, player, market, inventory, production, local missions, diplomacy notes, rankings, events, news, and settings.

## Run / publish

Open `index.html` in a modern browser. There is no build step. To host with GitHub Pages, configure the repository to deploy the `main` branch from `/ (root)` in **Settings → Pages**.

## Data and limitations

- Known read-only tRPC calls are used for player, country, military unit, item prices, and active battles. The game controls endpoint availability, response shape, CORS, and identifiers.
- Other sections are navigational or local organization views unless you import JSON you obtained from a source you control. No fake live data is shown.
- The world panel is an illustrative, editable tracker, not the official War Era map, geographic boundaries, or live control information.
- Analysis signals are local rules, not a hosted LLM. GitHub Pages cannot safely store server-side AI credentials; a real AI integration requires a secure backend.
- Optional API keys are stored in browser local storage and sent only to the configured War Era API endpoint. Do not use shared devices or commit credentials.
- The app is read-only and does not automate combat, market orders, or other in-game actions.
