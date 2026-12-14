# Design

## Dictionary

`web/i18n.js` exports `lang`, `setLang(code)`, `t(key, values)`, `formatDate`, `formatNumber` and `stageName`. Dictionaries are plain objects keyed by short dotted names (`nav.results`, `score.save`). `t()` falls back to English, then to the key, so a missing translation is visible but never blank. Interpolation uses `{name}` placeholders. Indonesian does not inflect plurals; English uses `Intl.PluralRules` for the handful of counts ("1 plant", "2 plants").

The language is read from `localStorage` (`field-ledger-lang`), then defaults to `id`. Changing it re-renders the app and sets `document.documentElement.lang`. No reload, no server setting: staff often share one phone and the choice belongs to the device.

## Stored values

Growth stages are written to `assessments.stage` as English words and compared in SQL and in analysis. They stay as keys. `stageName(stage)` maps them for display only.

Production, Trunk and Leaf are fixed and translated. Crop names, a crop's notes on what staff check, guides, experiment names and field notes are user data and are shown as stored.

## Worker errors

Each `problem(message)` call gains a code: `problem('weights_total', 'Weights must total 100%…')`. Responses become `{ error, code }`. The client looks up `errors.<code>`; an unknown code shows `error` as sent. Older clients keep working because `error` is unchanged.

## Templates

Each template keeps one `id` and gains `{ en: {...}, id: {...} }` for name, measures and rubrics. Weights are shared. The Indonesian crop name is already present as `localName`; it becomes the `id` name.

## Draft terms (to be checked by the farm)

| English | Indonesian |
| --- | --- |
| Results | Hasil |
| Crops / crop | Tanaman |
| Scoring | Penilaian |
| Experiment | Percobaan |
| Treatment | Perlakuan |
| Plant ID | ID tanaman |
| Round (growth stage) | Tahap |
| Weight | Bobot |
| Scoring guide | Panduan penilaian |
| N/A | Tidak berlaku (T/B) |
| Save and next plant | Simpan, lanjut ke tanaman berikutnya |
| Too close to call | Belum ada pemenang yang jelas |
