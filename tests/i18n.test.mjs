import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import {
  validationText,
  dictionaries,
  errorMessage,
  formatNumber,
  lang,
  measureDetails,
  measureLabels,
  setLang,
  stageName,
  t,
  templateText,
} from "../web/i18n.js";
import { guideKeys } from "../web/model.js";
import { cropTemplates } from "../web/templates.js";

test("Indonesian is the default and every English key has a translation", () => {
  assert.equal(lang, "id");
  const missing = Object.keys(dictionaries.en).filter((key) => !dictionaries.id[key]);
  assert.deepEqual(missing, []);
});

test("formats, stages and fallbacks follow the language", () => {
  setLang("id");
  assert.equal(formatNumber(66.6), "66,6");
  assert.equal(stageName("Harvest"), "Panen");
  // Headings stay Production, Trunk and Leaf; a crop's wording is extra detail.
  assert.deepEqual(measureLabels(), ["Produksi", "Batang", "Daun"]);
  assert.deepEqual(measureDetails({ labels: [" Berat tandan ", "", "Daun hijau"] }), [
    "Berat tandan",
    "",
    "Daun hijau",
  ]);
  assert.deepEqual(measureDetails({ labels: null }), ["", "", ""]);
  assert.equal(t("no.such.key"), "no.such.key");
  setLang("en");
  assert.equal(formatNumber(66.6), "66.6");
  assert.equal(stageName("Harvest"), "Harvest");
  setLang("id");
});

test("server errors are translated by code and fall back to the sent message", () => {
  setLang("id");
  assert.match(errorMessage({ code: "weights_total", error: "Weights must…" }), /Total bobot/);
  assert.equal(
    errorMessage({ code: "text_length", field: "plantId", max: 40, error: "x" }),
    "ID tanaman wajib diisi, maksimal 40 karakter.",
  );
  assert.equal(errorMessage({ code: "unknown", error: "Server said no." }), "Server said no.");
});

test("every worker error code has a message", () => {
  const folder = new URL("../worker/", import.meta.url);
  const source = readdirSync(folder)
    .filter((file) => file.endsWith(".js"))
    .map((file) => readFileSync(new URL(file, folder), "utf8"))
    .join("\n");
  const codes = [...source.matchAll(/problem\(\s*["'](\w+)["']/g)].map((m) => m[1]);
  assert.ok(codes.length > 20);
  for (const code of codes) assert.ok(dictionaries.en["errors." + code], code);
});

test("templates are complete in both languages", () => {
  for (const code of ["id", "en"]) {
    setLang(code);
    for (const template of cropTemplates) {
      const text = templateText(template);
      assert.equal(text.measures.length, 3);
      for (const guide of text.rubrics) {
        for (const key of guideKeys) assert.ok(guide[key].trim(), template.id + " " + key);
      }
    }
  }
  setLang("id");
  assert.equal(templateText(cropTemplates.find((c) => c.id === "banana")).name, "Pisang");
});

test("browser form errors are worded in the selected language", () => {
  const field = (type, validity, extra = {}) => ({
    type,
    tagName: "INPUT",
    min: "",
    max: "",
    maxLength: -1,
    validity: { valid: false, ...validity },
    ...extra,
  });
  setLang("id");
  assert.equal(validationText(field("text", { valueMissing: true })), "Kolom ini wajib diisi.");
  assert.equal(
    validationText(field("select-one", { valueMissing: true }, { tagName: "SELECT" })),
    "Pilih salah satu.",
  );
  assert.equal(
    validationText(field("number", { rangeOverflow: true }, { min: "0", max: "100" })),
    "Isi angka 0 sampai 100.",
  );
  assert.equal(validationText(field("number", { stepMismatch: true })), "Isi bilangan bulat.");
  setLang("en");
  assert.equal(
    validationText(field("email", { typeMismatch: true })),
    "Enter a valid email address.",
  );
  setLang("id");
});

test("dates and limits in server errors read naturally", () => {
  setLang("en");
  assert.equal(
    errorMessage({ code: "start_after_assessment", date: "2026-12-01" }),
    "The start date cannot be after the earliest score on 1 Dec 2026.",
  );
  assert.equal(
    errorMessage({ code: "plant_total", max: 1000, room: 3 }),
    "An experiment can have up to 1000 plants. There is room for 3 more.",
  );
  setLang("id");
  assert.match(errorMessage({ code: "end_before_assessment", date: "2026-12-01" }), /1 Des 2026/);
  setLang("en");
});
