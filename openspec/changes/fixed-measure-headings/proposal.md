# Proposal

## Why

The farm owner asked for staff to enter three scores for every crop: Production, Trunk and Leaf. A later change let each crop rename them, so a banana showed "Pseudostem strength" instead of Trunk. The three measures the owner agreed on disappeared from score entry and analysis, and a renamed measure stays in the language it was typed in when someone switches between Indonesian and English.

## What Changes

- Score entry, analysis, plant details, the scoring method, the plant type list and the templates always use Production, Trunk and Leaf, in the selected language.
- A crop's own wording, such as "Marketable bunch weight", becomes an optional line under each measure that says what staff check. Templates still prefill it.
- Saving a rule no longer requires the wording. It stays limited to 60 characters per measure and versioned with the rule.
- No database change. The existing `labels` column holds the wording.

## Capabilities

### Modified Capabilities

- `trials`: the three measures keep fixed names; crop wording is optional detail.

## Impact

- `web/i18n.js`: `measureLabels()` returns the fixed names; `measureDetails(rule)` returns the crop wording.
- `web/app.js`, `web/workspace.jsx`: headings use the fixed names and show the wording underneath.
- `worker/index.js`: accept empty wording.
- `docs/decisions.md`: the crop rules decision.
