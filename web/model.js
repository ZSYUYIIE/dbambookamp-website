export const criteria = ["Production", "Trunk", "Leaf"];
export const maxMeasureName = 60;
// Rule versions saved before measures were named have no labels.
export const measureNames = (rule) =>
  Array.isArray(rule?.labels) && rule.labels.length === criteria.length ? rule.labels : criteria;
export const stages = ["Baseline", "Vegetative", "Flowering", "Harvest", "Final review"];
export const anchors = [0, 50, 100];
export const guideKeys = ["method", ...anchors.map(String)];
export const defaultRubrics = [
  {
    method: "Assess yield and quality against the trial target.",
    0: "No production",
    50: "Meets the expected yield or quality",
    100: "Exceptional yield and quality",
  },
  {
    method: "Inspect the trunk or stem for growth and stability.",
    0: "Severe damage or no growth",
    50: "Expected growth and stability",
    100: "Exceptional strength and growth",
  },
  {
    method: "Inspect foliage health and coverage.",
    0: "Severe damage or loss",
    50: "Expected foliage health",
    100: "Excellent colour, coverage and condition",
  },
];

// Existing versions keep their original text. Only split familiar anchor sequences.
export function readGuide(value) {
  if (typeof value !== "string") return value;
  const parts = value.match(/^(?:(.*?)\s+)?0 = (.+?) · (5|50) = (.+?) · (10|100) = (.+)$/s);
  if (!parts || Number(parts[3]) * 2 !== Number(parts[5])) {
    return { method: value, legacy: true };
  }
  return { method: parts[1] || "", 0: parts[2], 50: parts[4], 100: parts[6] };
}
export const dateToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
export function validDate(value) {
  return (
    typeof value === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(value) &&
    !value.startsWith("0000-") &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
export function addMonths(value, months) {
  if (!validDate(value) || !Number.isSafeInteger(months) || months < 1) return "";
  const last = new Date(value);
  const day = last.getUTCDate();
  const targetMonth = last.getUTCMonth() + months;
  if (last.getUTCFullYear() + Math.floor(targetMonth / 12) > 9999) return "";
  last.setUTCMonth(targetMonth + 1, 0);
  last.setUTCDate(Math.min(day, last.getUTCDate()));
  return last.toISOString().slice(0, 10);
}
export function experimentDateError(start, end) {
  if (!validDate(start) || !validDate(end)) return "Enter a valid start and end date.";
  if (end <= start) return "The end date must be after the start date.";
  return "";
}
export function weighted(scores, weights) {
  const available = weights.reduce(
    (sum, weight, index) => sum + (scores[index] === null ? 0 : weight),
    0,
  );
  if (!available) return null;
  return weights.reduce((sum, weight, index) => sum + (scores[index] ?? 0) * weight, 0) / available;
}
const criticalValues = [
  0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16,
  2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086, 2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052,
  2.048, 2.045, 2.042,
];
export function summarize(values) {
  const n = values.length;
  if (!n) return { n, mean: null, sd: null, interval: null };
  const mean = values.reduce((total, value) => total + value, 0) / n;
  if (n === 1) return { n, mean, sd: null, interval: null };
  const sd = Math.sqrt(values.reduce((total, value) => total + (value - mean) ** 2, 0) / (n - 1));
  const df = n - 1;
  const critical = criticalValues[df] ?? 1.959964 + 2.3723 / df + 2.8225 / df ** 2;
  const margin = (critical * sd) / Math.sqrt(n);
  return { n, mean, sd, interval: [mean - margin, mean + margin] };
}

// Changing one weight spreads the difference over the others in proportion,
// so the three always total exactly 100.
export function balanceWeights(weights, index, value) {
  const set = Math.min(100, Math.max(0, Math.round(Number(value) * 100) / 100));
  const others = weights.map((_, i) => i).filter((i) => i !== index);
  const before = others.reduce((sum, i) => sum + weights[i], 0);
  const left = Math.round((100 - set) * 100);
  const next = [...weights];
  next[index] = set;
  let given = 0;
  others.forEach((i, n) => {
    const share =
      n === others.length - 1
        ? left - given
        : Math.round(left * (before > 0 ? weights[i] / before : 1 / others.length));
    next[i] = share / 100;
    given += share;
  });
  return next;
}
// The most plants one experiment can have. The server and the screens both use it.
export const maxPlants = 1000;

// Prefix BC with 9 to 12 gives BC-09 … BC-12.
export function plantRange(prefix, from, to) {
  const start = Number(from),
    end = Number(to);
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end < start ||
    end - start >= maxPlants
  )
    return [];
  const width = Math.max(2, String(end).length);
  const base = prefix.trim();
  const join = !base || /[-_ ./]$/.test(base) ? base : base + "-";
  return Array.from(
    { length: end - start + 1 },
    (_, i) => join + String(start + i).padStart(width, "0"),
  );
}
export const splitLabels = (text) =>
  text
    .split(/[\r\n,;]+/)
    .map((label) => label.trim())
    .filter(Boolean);
export const experimentStatus = (experiment, today) =>
  today < experiment.start ? "planned" : today > experiment.end ? "ended" : "active";
