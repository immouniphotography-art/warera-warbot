# WARBOT · War Era Intelligence

Bilingual (Arabic/English), responsive, read-only War Era dashboard for player/country/unit information, active battles, market prices, an illustrative region tracker, and local rule-based analysis.

## Run

Open `index.html` in a modern browser, or publish the repository root with GitHub Pages. No build step or dependencies are required.

## Features

- Arabic RTL and English LTR interface; language selection is saved in browser storage.
- Read-only requests to the War Era tRPC API for player, country, military unit, market prices, and active battles.
- Manual player/battle metrics and editable illustrative map markers stored locally.
- Market price comparisons between refreshes, stored in the browser only.
- Local, transparent rule-based signals. This is not a hosted LLM and it does not execute game actions.
- Optional API key kept in the current browser's local storage. Do not enter a credential on a shared device; never commit secrets.

## Notes and limitations

- API availability, endpoint names, response schemas, CORS policy, and identifiers are controlled by War Era and may change. The dashboard reports fetch/response errors rather than claiming live data was received.
- The map is a user-editable, illustrative tracker; it is not an authoritative live map or geographic boundary dataset.
- GitHub Pages serves static files only. It cannot safely hold private AI/API secrets. A real hosted language-model integration requires a separate backend that protects its key and follows the provider's terms.
- The app is for information and analysis only and does not automate combat, trading, or other in-game actions.
