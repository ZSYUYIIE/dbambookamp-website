// One draft per person, scoring version, plant, stage and assessment.
// Write synchronously on input so changing screens cannot outrun persistence.
const memory = new Map();
export const draftKey = (email, rule, plant, stage, assessment = "new") =>
  "dbamboo-score-draft-v1:" + JSON.stringify([email.toLowerCase(), rule, plant, stage, assessment]);
const storage = () => {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
};
export function readDraft(key, store = storage()) {
  if (memory.has(key) && !memory.get(key).durable) return memory.get(key).value;
  try {
    const value = JSON.parse(store?.getItem(key) ?? "null");
    if (
      !value ||
      typeof value.observed !== "string" ||
      typeof value.notes !== "string" ||
      !Array.isArray(value.scores) ||
      value.scores.length !== 3 ||
      value.scores.some((s) => typeof s !== "string") ||
      !Array.isArray(value.excluded) ||
      value.excluded.length !== 3 ||
      value.excluded.some((s) => typeof s !== "boolean")
    )
      return null;
    return value;
  } catch {
    return memory.get(key)?.value ?? null;
  }
}
export function writeDraft(key, value, store = storage()) {
  memory.set(key, { value, durable: false });
  try {
    store.setItem(key, JSON.stringify(value));
    memory.set(key, { value, durable: true });
    return true;
  } catch {
    return false;
  }
}
export function clearDraft(key, expected, store = storage()) {
  const current = readDraft(key, store);
  if (expected && JSON.stringify(current) !== JSON.stringify(expected)) return false;
  memory.set(key, { value: null, durable: false });
  try {
    store.removeItem(key);
    memory.set(key, { value: null, durable: true });
    return true;
  } catch {
    return false;
  }
}
export const scoreSnapshot = (record) =>
  record ? JSON.stringify([record.observed, record.scores, record.notes]) : null;
