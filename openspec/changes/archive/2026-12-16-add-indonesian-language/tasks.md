# Tasks

## 1. Language module

- [x] 1.1 Add `web/i18n.js` with `t`, `setLang`, `formatDate`, `formatNumber`, `stageName` and the stored choice. Verify with `node --test tests/i18n.test.mjs`: a missing `id` key falls back to English, `formatNumber(66.6)` gives `66,6` in `id`, and `stageName('Harvest')` gives Panen.

## 2. Interface strings

- [x] 2.1 Replace literal strings in `web/workspace.jsx` with keys and add the language menu to the header. Verify every screen in both languages at 390px and 1440px with no English left in Indonesian mode (search the rendered text for common English words).
- [x] 2.2 Replace literal strings in `web/app.js`. If `connect-crop-workflow` has already removed the HTML renderers, this task covers only what remains.
- [x] 2.3 Use `formatDate` and `formatNumber` for every date, mean, SD and interval. Verify the "Mean score in Indonesian" scenario.

## 3. Server errors

- [x] 3.1 Add a code to each `problem()` call in `worker/index.js` and return `{ error, code }`. Verify the "Weights do not total 100" scenario and that an unknown code shows the English message.

- [x] 3.2 Replace the browser's own messages for empty, out-of-range and badly formatted fields with translated ones, keeping messages the app sets itself. Verify the "Empty field in an English browser" scenario.

## 4. Templates

- [x] 4.1 Give each template and the default guides `id` and `en` text. Verify the "Banana template in Indonesian" scenario and that a crop saved in English still shows English after switching.

## 5. Records and integration

- [x] 5.1 Add a Language entry to `docs/decisions.md` listing the draft terms that need checking by the farm.
- [x] 5.2 Run `npm run build`, `node --test tests/`, `openspec validate --all --strict` and walk through every scenario in `specs/localization/spec.md`.
