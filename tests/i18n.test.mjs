import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  dictionaries,
  errorMessage,
  formatNumber,
  lang,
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
  assert.deepEqual(measureLabels({ labels: null }), ["Produksi", "Batang", "Daun"]);
  assert.deepEqual(measureLabels({ labels: ["A", "B", "C"] }), ["A", "B", "C"]);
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
  const source = readFileSync(new URL("../worker/index.js", import.meta.url), "utf8");
  const codes = [...source.matchAll(/problem\('(\w+)'/g)].map((m) => m[1]);
  assert.ok(codes.length > 20);
  for (const code of codes) assert.ok(dictionaries.en["errors." + code], code);
});

test("templates are complete in both languages", () => {
  for (const code of ["id", "en"]) {
    setLang(code);
    for (const template of cropTemplates) {
      const text = templateText(template);
      assert.equal(text.measures.length, 3);
      for (const guide of text.rubrics) for (const key of guideKeys) assert.ok(guide[key].trim(), template.id + " " + key);
    }
  }
  setLang("id");
  assert.equal(templateText(cropTemplates.find((c) => c.id === "banana")).name, "Pisang");
});
