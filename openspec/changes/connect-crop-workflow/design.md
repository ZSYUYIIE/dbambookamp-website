# Design

## Routes

| Hash | Screen | Who |
| --- | --- | --- |
| `#results?crop=…&stage=…` | Comparison (current analysis) | Admin |
| `#crops` | Crop list, "Add crop" | Admin |
| `#crops/new?template=banana` | Guided crop setup | Admin |
| `#crops/<typeId>` | Crop page | Admin |
| `#crops/<typeId>/scoring` | Guided scoring edit | Admin |
| `#experiments/new?crop=<typeId>` | Guided experiment setup | Admin |
| `#experiments/<id>` | Experiment page | Admin |
| `#score?experiment=…&stage=…&plant=…` | Scoring | Admin, staff |

Old hashes map to these in `navigate()`. Every screen links to the next one, so the first-run path is: Crops (empty) → Add crop → template → review → crop page → New experiment → experiment page → Score this stage → Results.

## Rule versions without the word

`saveRule` receives `typeId`. If no experiment references the latest version of that type, the worker updates that row. Otherwise it inserts version n+1 as today. The client asks `/api/state` which case applies (experiments already list `rule_id`), so the review step can show the sentence only when it is true. The `trials` requirement that experiments keep their version is unchanged.

## Experiment updates

`POST /api/experiments/update` accepts `id`, `name`, `treatment`, `site` and `end`. The end date must stay after the start and on or after the latest assessment date in that experiment, so no saved assessment falls outside the window. Plants keep using `POST /api/plants`, which gains an array form for ranges and lists, still capped at 150 unique IDs.

## State

`load()` already fetches `/api/state`. It also runs on `visibilitychange` to visible and after each save. Unsaved form input lives in React state and is not replaced by a reload.
