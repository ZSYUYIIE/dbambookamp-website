# Proposal

## Why

The farm staff in Bintan are Indonesian speakers. Every label, message, date and number in the app is English, including the score guides they read in the field. Staff who are unsure of a word score inconsistently or ask an administrator.

## What Changes

- The app shows Indonesian by default. An administrator or staff member can switch to English from the language menu in the header. The choice is kept on that device.
- Labels, messages, empty states, button text, dates and numbers follow the selected language (`id-ID` dates such as "14 Des 2026", decimal comma such as "66,6").
- Growth stages keep their stored English values. Only the displayed name changes (Baseline → Awal, Vegetative → Vegetatif, Flowering → Berbunga, Harvest → Panen, Final review → Tinjauan akhir).
- Worker errors return a stable `code` with the English message. The browser shows the translated message for known codes and the English message otherwise.
- The six crop templates and the default guides are available in both languages. Applying a template uses the selected language. A saved crop keeps the words the administrator saved, in whichever language.
- `<html lang>` follows the selected language.

No new dependency. One dictionary module with `t(key, values)` and `Intl` for dates, numbers and plurals.

## Capabilities

### New Capabilities

- `localization`: interface language, defaults and formatting.

### Modified Capabilities

None. Scoring, analysis and access rules are unchanged.

## Impact

- New `web/i18n.js` with the `id` and `en` dictionaries, `t()`, `formatDate`, `formatNumber`, `stageName` and the stored language choice.
- `web/app.js`, `web/workspace.jsx`: replace literal strings with `t()` keys.
- `web/templates.js`, `web/model.js`: template names, measures and guides, and the default guides, in both languages.
- `worker/index.js`: add `code` to each error response.
- `docs/decisions.md`: a Language entry with the terms that need checking by the farm.
- No database migration.

## Out of scope

- Translating records people have already typed (crop names, notes, plant IDs).
- More languages. The dictionary shape allows them later.
