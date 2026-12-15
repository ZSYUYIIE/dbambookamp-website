import { useState } from "react";
import { Button, NumberInput, TextInput, Textarea } from "@mantine/core";
import {
  anchors,
  criteria,
  dateToday,
  experimentStatus,
  maxMeasureName,
  readGuide,
} from "../model.js";
import { cropTemplates } from "../templates.js";
import { localDefaultRubrics, measureDetails, measureLabels, t, templateText } from "../i18n.js";
import {
  experimentsFor,
  latestRule,
  plantCount,
  ruleInUse,
  rulesFor,
  stageProgress,
} from "../data.js";
import { href } from "../route.js";
import { SetupDraftStatus, useSetupDraft } from "../setup-drafts.jsx";
import {
  ConfirmDelete,
  Empty,
  PageHead,
  Panel,
  ScoreGuide,
  StatusBadge,
  percent,
  useApp,
} from "../ui.jsx";

const blankGuide = () => ({ method: "", 0: "", 50: "", 100: "" });

// One crop row in the list: what it is scored on and what is running.
function CropRow({ type }) {
  const { data } = useApp();
  const rule = latestRule(data, type.id);
  const experiments = experimentsFor(data, type.id);
  const today = dateToday();
  const active = experiments.filter((e) => experimentStatus(e, today) === "active").length;
  return (
    <li>
      <a className="row-link" href={href("crops", type.id)}>
        <span className="row-main">
          <strong>{type.name}</strong>
          <small>
            {measureLabels()
              .map((name, i) => name + " " + percent(rule?.weights[i] ?? 0))
              .join(", ")}
          </small>
        </span>
        <span className="row-meta">
          {t("crops.experimentCount", { count: experiments.length })}
          {active > 0 && <small>{t("crops.activeCount", { count: active })}</small>}
        </span>
      </a>
    </li>
  );
}

export function Crops() {
  const { data } = useApp();
  if (!data.types.length) return <CropPicker first />;
  return (
    <>
      <PageHead title={t("crops.title")} note={t("crops.note")}>
        <Button component="a" href="#crops/new">
          {t("crops.add")}
        </Button>
      </PageHead>
      <Panel>
        <ul className="rows">
          {data.types.map((type) => (
            <CropRow key={type.id} type={type} />
          ))}
        </ul>
      </Panel>
    </>
  );
}

// Starting points for a new crop. The farm's own crops are marked as already added.
export function CropPicker({ first }) {
  const { data } = useApp();
  const added = new Set(data.types.map((type) => type.name.toLowerCase()));
  return (
    <>
      <PageHead
        trail={first ? [] : [[t("crops.title"), "#crops"]]}
        title={first ? t("crops.firstTitle") : t("crops.add")}
        note={t("crops.pickNote")}
      />
      <ul className="template-grid">
        {cropTemplates.map((template) => {
          const text = templateText(template);
          const exists = [template.name, template.localName].some((name) =>
            added.has(name.toLowerCase()),
          );
          return (
            <li key={template.id}>
              <a
                className="template-card"
                href={href("crops", "new", { template: template.id })}
                aria-disabled={exists || undefined}
                onClick={(e) => exists && e.preventDefault()}
              >
                <strong>{text.name}</strong>
                {text.otherName !== text.name && <small>{text.otherName}</small>}
                <span className="weights-line">
                  {measureLabels()
                    .map((name, i) => name + " " + percent(template.weights[i]))
                    .join(" · ")}
                </span>
                {exists && <em>{t("crops.alreadyAdded")}</em>}
              </a>
            </li>
          );
        })}
        <li>
          <a className="template-card custom" href={href("crops", "new", { template: "custom" })}>
            <strong>{t("crops.custom")}</strong>
            <span className="weights-line">{t("crops.customHint")}</span>
          </a>
        </li>
      </ul>
      <p className="source-note">
        {t("templates.source")}{" "}
        <a href="https://bintankab.bps.go.id/" target="_blank" rel="noreferrer">
          {t("templates.sourceLink")}
        </a>
      </p>
    </>
  );
}

const cropParts = {
  name: "crops.name",
  weights: "crops.weights",
  labels: "crops.measureNote",
  rubrics: "crops.guides",
};

// The same form adds a crop and edits its scoring.
function CropForm({ type, template }) {
  const { data, save, go } = useApp();
  const rule = type && latestRule(data, type.id);
  const text = template && templateText(template);
  const draft = useSetupDraft(
    type ? ["crop-scoring", type.id] : ["new-crop", template?.id ?? "custom"],
    () => {
      const source = rule?.rubrics ?? text?.rubrics ?? localDefaultRubrics();
      return {
        baseRule: rule?.id ?? null,
        // The saved scoring this edit starts from, so the server can tell if it changed since.
        base:
          type && rule
            ? { name: type.name, weights: rule.weights, labels: rule.labels, rubrics: rule.rubrics }
            : null,
        name: type?.name ?? text?.name ?? "",
        weights: rule?.weights ?? template?.weights ?? [50, 25, 25],
        notes: rule ? measureDetails(rule) : (text?.measures ?? ["", "", ""]),
        guides: source.map((guide) => {
          const read = readGuide(guide);
          return read.legacy ? { ...blankGuide(), method: read.method } : { ...read };
        }),
      };
    },
  );
  const { name, weights, notes, guides, baseRule } = draft.values;
  const ruleChanged = Boolean(draft.status) && baseRule !== (rule?.id ?? null);
  const [error, setError] = useState("");
  const [changedParts, setChangedParts] = useState([]);
  const [busy, setBusy] = useState(false);
  const total = weights.reduce((sum, w) => sum + Math.round(w * 100), 0) / 100;
  const inUse = rule && ruleInUse(data, rule.id);
  const usedBy = rule ? data.experiments.filter((e) => e.rule_id === rule.id).length : 0;

  async function submit(event) {
    event.preventDefault();
    if (ruleChanged) return;
    if (weights.some((weight) => weight === "") || total !== 100) {
      setError(t("errors.weights_total"));
      return;
    }
    setBusy(true);
    setError("");
    setChangedParts([]);
    try {
      const result = await save(
        "rules",
        {
          typeId: type?.id,
          name: name.trim(),
          weights,
          labels: notes.map((note) => note.trim()),
          rubrics: guides,
          ...(draft.values.base && { base: draft.values.base }),
        },
        type
          ? (result) => (result.updated ? t("crops.savedSame") : t("crops.savedVersion"))
          : t("crops.created"),
      );
      draft.reset(draft.values);
      go(href("crops", result.typeId), { replace: !type });
    } catch (e) {
      if (e.code === "crop_changed") {
        // Saving again starts from what is saved now, so it keeps this editor's settings.
        draft.set((current) => ({
          ...current,
          base: e.details.saved,
          baseRule: e.details.ruleId,
        }));
      }
      // Name and weights are short enough to show as they are saved now.
      const savedText = (part) =>
        part === "weights"
          ? e.details.saved.weights.map(percent).join(" / ")
          : part === "name"
            ? e.details.saved.name
            : "";
      setChangedParts(
        e.code === "crop_changed"
          ? e.details.fields.map((part) =>
              savedText(part)
                ? t(cropParts[part]) + " (" + savedText(part) + ")"
                : t(cropParts[part]),
            )
          : [],
      );
      setError(e.message);
      setBusy(false);
    }
  }
  const setGuide = (i, key, value) =>
    draft.set((current) => ({
      ...current,
      guides: current.guides.map((guide, j) => (i === j ? { ...guide, [key]: value } : guide)),
    }));
  const setWeight = (index, value) =>
    draft.set((current) => ({
      ...current,
      weights: current.weights.map((weight, i) => (i === index ? value : weight)),
    }));

  return (
    <form className="stack" onSubmit={submit}>
      <Panel title={t("crops.basics")}>
        <TextInput
          label={t("crops.name")}
          value={name}
          onChange={(e) => draft.set({ ...draft.values, name: e.target.value })}
          maxLength={100}
          required
        />
      </Panel>

      <Panel
        title={t("crops.weights")}
        action={
          <span className={"total" + (Math.abs(total - 100) > 0.001 ? " off" : "")}>
            {t("crops.total", { total: percent(total) })}
          </span>
        }
      >
        <p className="hint">{t("crops.weightsHint")}</p>
        <div className="weights">
          {measureLabels().map((label, i) => (
            <div className="weight-row" key={i}>
              <label htmlFor={"weight-" + i}>{label}</label>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                aria-label={label}
                value={Number(weights[i])}
                onChange={(e) => setWeight(i, Number(e.target.value))}
              />
              <NumberInput
                id={"weight-" + i}
                aria-label={t("crops.weightOf", { name: label })}
                value={weights[i]}
                min={0}
                max={100}
                decimalScale={2}
                suffix="%"
                hideControls
                onChange={(value) => setWeight(i, value === "" ? "" : Number(value))}
              />
            </div>
          ))}
        </div>
      </Panel>

      <Panel title={t("crops.guides")}>
        <p className="hint">{t("crops.guidesHint")}</p>
        {measureLabels().map((label, i) => (
          <fieldset className="guide" key={i}>
            <legend>
              {label} <span className="weight">{percent(weights[i])}</span>
            </legend>
            <TextInput
              label={t("crops.measureNote")}
              description={t("crops.noteHint")}
              value={notes[i]}
              maxLength={maxMeasureName}
              onChange={(e) =>
                draft.set({
                  ...draft.values,
                  notes: notes.map((n, j) => (i === j ? e.target.value : n)),
                })
              }
            />
            <Textarea
              label={t("guide.method")}
              value={guides[i].method}
              onChange={(e) => setGuide(i, "method", e.target.value)}
              autosize
              minRows={2}
              maxLength={600}
              required
            />
            <div className="anchors">
              {anchors.map((score) => (
                <TextInput
                  key={score}
                  label={score + " · " + t("guide." + score)}
                  value={guides[i][score]}
                  onChange={(e) => setGuide(i, score, e.target.value)}
                  maxLength={300}
                  required
                />
              ))}
            </div>
          </fieldset>
        ))}
      </Panel>

      {inUse && (
        <p className="version-notice" role="note">
          {t("crops.versionNotice", { version: rule.version, next: rule.version + 1 })}
        </p>
      )}
      <div className="save-bar">
        <SetupDraftStatus
          status={draft.status}
          reset={() => {
            draft.reset();
            setError("");
          }}
          busy={busy}
        />
        {ruleChanged && (
          <p className="form-error" role="alert">
            {t("setupDraft.ruleChanged")}
          </p>
        )}
        <p className="save-note">
          {!rule
            ? t("crops.saveNew")
            : inUse
              ? t("crops.saveNewVersion", {
                  count: usedBy,
                  version: rule.version,
                  next: rule.version + 1,
                })
              : t("crops.saveSame", { version: rule.version })}
        </p>
        {error && (
          <div className="form-error" role="alert">
            <p>{error}</p>
            {changedParts.length > 0 && (
              <p>
                {t("crops.changedParts", {
                  parts: changedParts.join(", "),
                })}
              </p>
            )}
          </div>
        )}
        <div className="form-actions">
          <Button variant="default" component="a" href={type ? href("crops", type.id) : "#crops"}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            loading={busy}
            disabled={ruleChanged || Math.abs(total - 100) > 0.001}
          >
            {type ? t("crops.saveChanges") : t("crops.create")}
          </Button>
        </div>
      </div>
    </form>
  );
}

export function NewCrop({ params }) {
  const { data } = useApp();
  const template = cropTemplates.find((item) => item.id === params.template);
  if (!template && params.template !== "custom") return <CropPicker />;
  const title = template ? templateText(template).name : t("crops.custom");
  return (
    <>
      <PageHead
        trail={[
          [t("crops.title"), "#crops"],
          [t("crops.add"), "#crops/new"],
        ]}
        title={t("crops.setUp", { name: title })}
        note={t("crops.setUpNote")}
      />
      <CropForm key={JSON.stringify([data.viewer.email, params.template])} template={template} />
    </>
  );
}

export function EditCrop({ id }) {
  const { data } = useApp();
  const type = data.types.find((item) => item.id === id);
  if (!type) return <Missing />;
  return (
    <>
      <PageHead
        trail={[
          [t("crops.title"), "#crops"],
          [type.name, href("crops", type.id)],
        ]}
        title={t("crops.editTitle", { name: type.name })}
      />
      <CropForm key={JSON.stringify([data.viewer.email, type.id])} type={type} />
    </>
  );
}

export function Missing() {
  return (
    <Empty
      title={t("common.missing")}
      action={
        <Button variant="default" component="a" href="#">
          {t("common.home")}
        </Button>
      }
    />
  );
}

function ExperimentRow({ experiment }) {
  const { data } = useApp();
  const plants = plantCount(data, experiment.id);
  const progress = stageProgress(data, experiment.id);
  const scored = progress.filter((row) => row.done).length;
  return (
    <li>
      <a className="row-link" href={href("experiments", experiment.id)}>
        <span className="row-main">
          <strong>{experiment.name}</strong>
          <small>{[experiment.treatment, experiment.site].filter(Boolean).join(", ")}</small>
        </span>
        <span className="row-meta">
          <StatusBadge status={experimentStatus(experiment, dateToday())} />
          <small>{t("crops.plantsStages", { plants, stages: scored })}</small>
        </span>
      </a>
    </li>
  );
}

export function Crop({ id }) {
  const { data, save, go } = useApp();
  const [deleting, setDeleting] = useState(false);
  const type = data.types.find((item) => item.id === id);
  if (!type) return <Missing />;
  const versions = rulesFor(data, type.id);
  const rule = versions[0];
  const experiments = experimentsFor(data, type.id);
  return (
    <>
      <PageHead trail={[[t("crops.title"), "#crops"]]} title={type.name}>
        <Button variant="default" component="a" href={href("crops", type.id) + "/scoring"}>
          {t("crops.edit")}
        </Button>
        <Button component="a" href={href("experiments", "new", { crop: type.id })}>
          {t("experiments.new")}
        </Button>
      </PageHead>

      <div className="split">
        <Panel
          title={t("crops.experiments")}
          action={
            experiments.length > 0 && (
              <a href={href("results", null, { crop: type.id })}>{t("crops.seeResults")}</a>
            )
          }
        >
          {experiments.length ? (
            <ul className="rows">
              {experiments.map((experiment) => (
                <ExperimentRow key={experiment.id} experiment={experiment} />
              ))}
            </ul>
          ) : (
            <div className="inline-empty">
              <p>{t("crops.noExperiments")}</p>
              <Button component="a" href={href("experiments", "new", { crop: type.id })}>
                {t("crops.firstExperiment")}
              </Button>
            </div>
          )}
        </Panel>

        <Panel
          title={t("crops.scoring")}
          action={<span className="version">{t("common.version", { version: rule.version })}</span>}
        >
          <dl className="measures">
            {measureLabels().map((name, i) => (
              <div key={i}>
                <dt>
                  {name}
                  {measureDetails(rule)[i] && <small>{measureDetails(rule)[i]}</small>}
                </dt>
                <dd className="num">{percent(rule.weights[i])}</dd>
              </div>
            ))}
          </dl>
          <details className="guides-detail">
            <summary>{t("crops.showGuides")}</summary>
            {criteria.map((_, i) => (
              <section className="rubric" key={i}>
                <h3>{measureLabels()[i]}</h3>
                <ScoreGuide value={rule.rubrics[i]} />
              </section>
            ))}
          </details>
          {versions.length > 1 && (
            <p className="hint">
              {t("crops.versions", {
                count: versions.length,
                list: versions
                  .slice(1)
                  .map((v) => "v" + v.version)
                  .join(", "),
              })}
            </p>
          )}
        </Panel>
      </div>

      <section className="danger-zone">
        <div>
          <h2>{t("crops.deleteTitle")}</h2>
          <p>
            {experiments.length
              ? t("crops.deleteBlocked", { count: experiments.length })
              : t("crops.deleteHint")}
          </p>
        </div>
        <Button
          color="red"
          variant="outline"
          disabled={experiments.length > 0}
          onClick={() => setDeleting(true)}
        >
          {t("crops.delete")}
        </Button>
      </section>
      <ConfirmDelete
        opened={deleting}
        title={t("crops.deleteConfirm", { name: type.name })}
        onClose={() => setDeleting(false)}
        onConfirm={async () => {
          await save("rules/delete", { typeId: type.id }, t("crops.deleted", { name: type.name }));
          go("#crops", { replace: true });
        }}
      >
        <p>{t("crops.deleteBody")}</p>
      </ConfirmDelete>
    </>
  );
}
