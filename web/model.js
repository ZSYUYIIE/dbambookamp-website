export const criteria = ["Production", "Trunk", "Leaf"];
export const maxMeasureName = 60;
// Rule versions saved before measures were named have no labels.
export const measureNames = (rule) =>
  Array.isArray(rule?.labels) && rule.labels.length === criteria.length ? rule.labels : criteria;
export const stages = ["Baseline", "Vegetative", "Flowering", "Harvest", "Final review"];
export const scoreSnapshot = (record) =>
  record ? JSON.stringify([record.observed, record.scores, record.notes]) : null;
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
// The farm's calendar day (Jakarta time) of a moment, as YYYY-MM-DD.
export const farmDate = (moment = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(moment));
export const dateToday = () => farmDate();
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
// Removes floating-point dust, so 30 on every measure is 30 and not 29.999999999999996,
// which would grade a band lower. Nine decimals is far below anything shown.
const settle = (value) => Math.round(value * 1e9) / 1e9;

export function weighted(scores, weights) {
  const available = weights.reduce(
    (sum, weight, index) => sum + (scores[index] === null ? 0 : weight),
    0,
  );
  if (!available) return null;
  return settle(
    weights.reduce((sum, weight, index) => sum + (scores[index] ?? 0) * weight, 0) / available,
  );
}
const criticalValues = [
  0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16,
  2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086, 2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052,
  2.048, 2.045, 2.042,
];
export const gradeBands = [
  [90, "A+"],
  [80, "A"],
  [70, "A-"],
  [60, "B+"],
  [50, "B"],
  [40, "B-"],
  [30, "C"],
  [20, "D"],
  [0, "F"],
];
export function grade(score) {
  if (!Number.isFinite(score) || score < 0 || score > 100) return null;
  return gradeBands.find(([minimum]) => score >= minimum)[1];
}

// A score rounded for the screen and spreadsheet without crossing into another grade: 79.96
// shows as 79.9 beside A-, never as 80, where A begins. Cut-offs are whole numbers, so cutting
// off the extra decimals always stays in the same grade.
export function shownScore(score, digits = 1) {
  if (!Number.isFinite(score)) return score;
  const factor = 10 ** digits;
  const rounded = Math.round(score * factor) / factor;
  return grade(rounded) === grade(score) ? rounded : Math.floor(score * factor) / factor;
}

// Two-sided 95% t critical value. Rounding df down is conservative.
export function tCritical(df) {
  if (df === Infinity) return 1.959964;
  if (!Number.isFinite(df) || df < 1) return null;
  const whole = Math.floor(df);
  return criticalValues[whole] ?? 1.959964 + 2.3723 / whole + 2.8225 / whole ** 2;
}

// Exploratory comparison of the two highest observed means, not a claim about
// every treatment. The samples must represent independently treated plants.
export function compareTop(a, b) {
  const difference =
    a && b && Number.isFinite(a.mean) && Number.isFinite(b.mean) ? a.mean - b.mean : null;
  if (difference === null) return { reason: "needTreatments", difference, interval: null };
  if ([a, b].some((row) => row.n < 2 || !Number.isFinite(row.sd) || row.sd < 0)) {
    return { reason: "needPlants", difference, interval: null };
  }
  const va = a.sd ** 2 / a.n;
  const vb = b.sd ** 2 / b.n;
  const variance = va + vb;
  // Two constant samples have zero estimated standard error, including ties.
  const df =
    variance === 0 ? Infinity : variance ** 2 / (va ** 2 / (a.n - 1) + vb ** 2 / (b.n - 1));
  const margin = tCritical(df) * Math.sqrt(variance);
  const interval = [difference - margin, difference + margin];
  const reason = difference < 10 ? "smallGap" : interval[0] <= 0 ? "uncertain" : "winner";
  return { reason, difference, interval };
}

export function summarize(values) {
  const n = values.length;
  if (!n) return { n, mean: null, sd: null, interval: null };
  const mean = settle(values.reduce((total, value) => total + value, 0) / n);
  if (n === 1) return { n, mean, sd: null, interval: null };
  const sd = Math.sqrt(values.reduce((total, value) => total + (value - mean) ** 2, 0) / (n - 1));
  const df = n - 1;
  const critical = tCritical(df);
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
