import { criteria, defaultRubrics } from "./model.js";
import en from "./i18n/en.js";
import id from "./i18n/id.js";

// The text itself lives in web/i18n/en.js and web/i18n/id.js. This file picks the
// language and formats dates, numbers and messages.
export const dictionaries = { id, en };
export const languages = [
  { value: "id", label: "Bahasa Indonesia" },
  { value: "en", label: "English" },
];
const storageKey = "field-ledger-lang";
const locales = { id: "id-ID", en: "en-GB" };
let storage;
let savedLanguage;
try {
  storage = globalThis.localStorage;
  savedLanguage = storage?.getItem(storageKey);
} catch {
  /* Browser storage can be disabled. Language still works in this tab. */
}
export let lang = dictionaries[savedLanguage] ? savedLanguage : "id";

export function setLang(code) {
  if (!dictionaries[code]) return;
  lang = code;
  try {
    storage?.setItem(storageKey, code);
  } catch {
    /* Keep this tab's selection. */
  }
  if (globalThis.document) document.documentElement.lang = code;
}
export function t(key, values = {}) {
  const text = dictionaries[lang][key] ?? en[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
}
export const formatDate = (value) =>
  new Intl.DateTimeFormat(locales[lang], {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
export const formatNumber = (value, digits = 1) =>
  value == null
    ? "—"
    : new Intl.NumberFormat(locales[lang], {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }).format(value);
// Stages are stored in English and only translated for display.
export const stageName = (stage) => t("stage." + stage);
export const stageOptions = (stages) =>
  stages.map((stage) => ({ value: stage, label: stageName(stage) }));
// Rules saved before measures were named fall back to the translated default names.
// The owner scores every crop on Production, Trunk and Leaf. A crop may add its own wording for what staff check.
export const measureLabels = () => criteria.map((name) => t("measure." + name));
export const measureDetails = (rule) =>
  criteria.map((_, i) =>
    Array.isArray(rule?.labels) && typeof rule.labels[i] === "string" ? rule.labels[i].trim() : "",
  );
export const errorMessage = (payload) => {
  if (!payload?.code || !dictionaries.en["errors." + payload.code]) {
    return payload?.error || t("common.retry");
  }
  return t("errors." + payload.code, {
    ...payload,
    field: payload.field ? t("field." + payload.field) : "",
    ...(payload.stage && { stage: stageName(payload.stage) }),
    // Dates arrive as 2026-12-15 and are shown the way the rest of the app shows them.
    ...(/^\d{4}-\d{2}-\d{2}$/.test(payload.date ?? "") && { date: formatDate(payload.date) }),
  });
};

const defaultRubricsId = [
  {
    method: "Nilai hasil dan mutu terhadap target percobaan.",
    0: "Tidak ada hasil",
    50: "Hasil atau mutu sesuai harapan",
    100: "Hasil dan mutu luar biasa",
  },
  {
    method: "Periksa pertumbuhan dan kekokohan batang.",
    0: "Rusak parah atau tidak tumbuh",
    50: "Pertumbuhan dan kekokohan sesuai harapan",
    100: "Kekuatan dan pertumbuhan luar biasa",
  },
  {
    method: "Periksa kesehatan dan tutupan daun.",
    0: "Rusak parah atau daun hilang",
    50: "Kesehatan daun sesuai harapan",
    100: "Warna, tutupan dan kondisi daun sangat baik",
  },
];
export const localDefaultRubrics = () => (lang === "id" ? defaultRubricsId : defaultRubrics);
// Templates hold English at the top level and Indonesian under `indonesian`.
export const templateText = (template) =>
  lang === "id"
    ? {
        name: template.localName,
        otherName: template.name,
        measures: template.indonesian.measures,
        rubrics: template.indonesian.rubrics,
      }
    : {
        name: template.name,
        otherName: template.localName,
        measures: template.measures,
        rubrics: template.rubrics,
      };

// Browsers word their own form errors in the browser's language, not the app's.
export function validationText(field) {
  const v = field.validity;
  const { min, max } = field;
  if (v.valid) return "";
  if (v.valueMissing) {
    return t(field.tagName === "SELECT" ? "validation.choose" : "validation.required");
  }
  if (v.badInput) return t(field.type === "date" ? "validation.date" : "validation.number");
  if (v.typeMismatch) return t(field.type === "email" ? "validation.email" : "validation.invalid");
  if ((v.rangeUnderflow || v.rangeOverflow) && min !== "" && max !== "") {
    return t("validation.range", { min, max });
  }
  if (v.rangeUnderflow) return t("validation.min", { min });
  if (v.rangeOverflow) return t("validation.max", { max });
  if (v.stepMismatch) return t("validation.whole");
  if (v.tooLong) return t("validation.tooLong", { max: field.maxLength });
  return t("validation.invalid");
}
