import { useEffect, useRef, useState } from "react";
import { Button, Checkbox, Modal, NativeSelect, TextInput, Textarea } from "@mantine/core";
import {
  dateToday,
  experimentStatus,
  stages,
  weighted,
  grade,
  scoreSnapshot,
  shownScore,
} from "../model.js";
import { formatDate, measureDetails, measureLabels, stageName, stageOptions, t } from "../i18n.js";
import { currentStage, isLoaded, plantsFor, ruleOf, stageProgress } from "../data.js";
import { experimentResultsHref, href } from "../route.js";
import {
  ConfirmDelete,
  Empty,
  LoadRecords,
  Meter,
  PageHead,
  PlantTag,
  ScoreGuide,
  StatusBadge,
  format,
  useApp,
} from "../ui.jsx";
import { RenamePlant } from "./plants.jsx";

import { draftKey, readDraft, writeDraft, clearDraft } from "../drafts.js";

const memoryKey = "field-ledger-scoring";
const remembered = () => {
  try {
    return JSON.parse(localStorage.getItem(memoryKey)) || {};
  } catch {
    return {};
  }
};

function ChooseExperiment() {
  const { data } = useApp();
  const today = dateToday();
  const order = { active: 0, planned: 1, ended: 2 };
  const list = [...data.experiments].sort(
    (a, b) => order[experimentStatus(a, today)] - order[experimentStatus(b, today)],
  );
  return (
    <>
      <PageHead title={t("score.title")} note={t("score.chooseExperiment")} />
      <ul className="choice-list">
        {list.map((experiment) => {
          const stage = currentStage(data, experiment.id);
          const row = stageProgress(data, experiment.id).find((item) => item.stage === stage);
          return (
            <li key={experiment.id}>
              <a href={href("score", null, { experiment: experiment.id })}>
                <span className="row-main">
                  <strong>{experiment.name}</strong>
                  <small>
                    {[experiment.treatment, experiment.site].filter(Boolean).join(", ")}
                  </small>
                </span>
                <span className="row-meta">
                  <StatusBadge status={experimentStatus(experiment, today)} />
                  <small>
                    {t("score.lastStage", {
                      stage: stageName(stage),
                      done: row.done,
                      total: row.total,
                    })}
                  </small>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function ChooseStage({ experiment }) {
  const { data } = useApp();
  const progress = stageProgress(data, experiment.id);
  const suggested = currentStage(data, experiment.id);
  return (
    <>
      <PageHead
        trail={[[t("score.title"), href("score", null, { pick: "1" })]]}
        title={experiment.name}
        note={t("score.chooseStage")}
      />
      <ul className="choice-list">
        {progress.map((row) => (
          <li key={row.stage} className={row.stage === suggested ? "suggested" : ""}>
            <a href={href("score", null, { experiment: experiment.id, stage: row.stage })}>
              <span className="row-main">
                <strong>{stageName(row.stage)}</strong>
                {row.stage === suggested && <small>{t("score.suggested")}</small>}
              </span>
              <span className="row-meta wide">
                <Meter
                  value={row.total ? (row.done * 100) / row.total : 0}
                  label={t("experiments.stageDone", { done: row.done, total: row.total })}
                />
                <small className="num">
                  {row.done}/{row.total}
                </small>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

const assessmentTarget = (record) => ({
  id: record.id,
  expectedStage: record.stage,
  expected: scoreSnapshot(record),
});

// Moves a score entered in the wrong round to the right growth stage, keeping everything else.
function MoveStage({ record, label, close, onMoved }) {
  const { save } = useApp();
  const choices = stageOptions(stages).filter((option) => option.value !== record.stage);
  const [stage, setStage] = useState(choices[0].value);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await save(
        "assessments/move",
        { ...assessmentTarget(record), stage },
        t("score.moved", { label, stage: stageName(stage) }),
      );
      onMoved(stage);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <Modal
      opened
      onClose={() => !busy && close()}
      title={<span className="drawer-title">{t("score.moveTitle")}</span>}
      centered
    >
      <form className="stack tight" onSubmit={submit}>
        <p>{t("score.moveBody")}</p>
        <NativeSelect
          label={t("score.moveTo")}
          data={choices}
          value={stage}
          onChange={(e) => setStage(e.target.value)}
        />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <Button variant="default" onClick={close} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" loading={busy}>
            {t("score.move")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// What was recorded for this plant and stage, with edit, move and delete.
function Recorded({ record, rule, label, onEdit, onDeleted, onMoved }) {
  const { save, data } = useApp();
  const [deleting, setDeleting] = useState(null);
  const [moving, setMoving] = useState(null);
  const mine =
    data.viewer.role === "admin" || !record.author || record.author === data.viewer.email;
  return (
    <div className="recorded">
      <div className="recorded-head">
        <h3>{t("score.recorded", { date: formatDate(record.observed) })}</h3>
        <strong className="num big">
          {format(shownScore(weighted(record.scores, rule.weights)))}{" "}
          <span className="grade">{grade(weighted(record.scores, rule.weights))}</span>
        </strong>
      </div>
      <dl className="measures">
        {measureLabels().map((name, i) => (
          <div key={i}>
            <dt>{name}</dt>
            <dd className="num">
              {record.scores[i] ?? t("common.na")}{" "}
              {grade(record.scores[i]) && <span className="grade">{grade(record.scores[i])}</span>}
            </dd>
          </div>
        ))}
      </dl>
      {record.notes && <p className="field-note">{record.notes}</p>}
      {mine && (
        <div className="form-actions">
          <Button
            variant="subtle"
            color="red"
            onClick={() => setDeleting(assessmentTarget(record))}
          >
            {t("score.delete")}
          </Button>
          <Button variant="default" onClick={() => setMoving(record)}>
            {t("score.move")}
          </Button>
          <Button variant="default" onClick={onEdit}>
            {t("score.edit")}
          </Button>
        </div>
      )}
      {moving && (
        <MoveStage record={moving} label={label} close={() => setMoving(null)} onMoved={onMoved} />
      )}
      <ConfirmDelete
        opened={Boolean(deleting)}
        title={t("score.deleteConfirm")}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          await save("assessments/delete", deleting, t("score.deleted"));
          setDeleting(null);
          onDeleted();
        }}
      >
        <p>{t("score.deleteBody")}</p>
      </ConfirmDelete>
    </div>
  );
}

// A date other than today chosen for a new score, per experiment and stage, until the page
// reloads. Scores typed up from paper share a day, so the next plant starts from it.
const chosenDates = new Map();

function ScoreForm({
  experiment,
  rule,
  plant,
  stage,
  record,
  occupied,
  next,
  onSaved,
  onCancel,
  onDraftChange,
}) {
  const { save, data } = useApp();
  const key = draftKey(data.viewer.email, rule.id, plant.id, stage, record?.id);
  const today = dateToday();
  const ended = today > experiment.end;
  // Today inside the experiment's dates. After it ends there is no safe guess: the scorer picks
  // the day they observed. Either way, a day chosen earlier in this sitting is used again.
  const dateKey = experiment.id + "@" + stage;
  const carried = chosenDates.get(dateKey);
  const defaultDate = carried ?? (ended ? "" : today);
  const latestDate = ended ? experiment.end : today;
  const initial = {
    observed: record?.observed ?? defaultDate,
    scores: record ? record.scores.map((s) => (s === null ? "" : String(s))) : ["", "", ""],
    excluded: record ? record.scores.map((s) => s === null) : [false, false, false],
    notes: record?.notes ?? "",
    base: scoreSnapshot(record),
  };
  const newKey = draftKey(data.viewer.email, rule.id, plant.id, stage);
  const recovered = () => readDraft(key) ?? (record ? readDraft(newKey) : null);
  const sourceDraft = useRef(readDraft(newKey));
  const [form, setForm] = useState(() => recovered() ?? initial);
  const [hasDraft, setHasDraft] = useState(() => !!recovered());
  const [durable, setDurable] = useState(() => !recovered() || writeDraft(key, recovered()));
  const [guides, setGuides] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [acknowledged, setAcknowledged] = useState(null);
  const mounted = useRef(true);
  const { observed, scores, excluded, notes } = form;
  const snapshot = scoreSnapshot(record);
  const conflict = form.base !== snapshot;
  const needsReview = conflict && acknowledged !== snapshot;
  const change = (patch) => {
    const nextForm = { ...form, ...patch };
    setForm(nextForm);
    setHasDraft(true);
    setDurable(writeDraft(key, nextForm));
    if (!hasDraft) onDraftChange();
  };
  const discard = () => {
    clearDraft(key, form);
    if (record && sourceDraft.current) clearDraft(newKey, sourceDraft.current);
    setForm(initial);
    setHasDraft(false);
    setDiscarding(false);
    onDraftChange();
    if (record) onCancel();
  };
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (!hasDraft || durable) return;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasDraft, durable]);

  async function submit(event) {
    event.preventDefault();
    if (busy || occupied || needsReview) return;
    const values = scores.map((v, i) => (excluded[i] ? null : Number(v)));
    if (!values.some((v, i) => v !== null && rule.weights[i] > 0)) {
      return setError(t("errors.score_required"));
    }
    setBusy(true);
    setError("");
    try {
      const body = { scoreScale: 100, observed, notes, scores: values };
      if (!record) {
        if (observed === today) chosenDates.delete(dateKey);
        else chosenDates.set(dateKey, observed);
      }
      if (record) {
        await save(
          "assessments/update",
          { ...assessmentTarget(record), ...body },
          t("score.updated", { label: plant.label }),
        );
      } else {
        await save(
          "assessments",
          { ...body, plantId: plant.id, stage },
          t("score.saved", { label: plant.label }),
        );
      }
      clearDraft(key, form);
      if (record && sourceDraft.current) clearDraft(newKey, sourceDraft.current);
      if (mounted.current) onSaved();
    } catch (e) {
      setError(e.message);
      setAcknowledged(null);
      setBusy(false);
    }
  }
  if (!record && today < experiment.start) {
    return (
      <p className="hint" role="status">
        {t("score.opensOn", { date: formatDate(experiment.start) })}
      </p>
    );
  }
  return (
    <form className="score-form" onSubmit={submit}>
      <fieldset className="score-fields" disabled={busy}>
        {hasDraft && (
          <p role="status" className="draft-status">
            {t(durable ? "draft.saved" : "draft.failed")}
          </p>
        )}
        {conflict && record && (
          <p>
            {t("draft.current", {
              date: record.observed,
              scores: record.scores.map((v) => v ?? t("common.na")).join(" / "),
              notes: record.notes || "—",
            })}
          </p>
        )}
        {conflict && (
          <Checkbox
            label={t("draft.conflict")}
            checked={acknowledged !== null && acknowledged === snapshot}
            onChange={(e) => setAcknowledged(e.currentTarget.checked ? snapshot : null)}
          />
        )}

        <div className="score-meta">
          <TextInput
            type="date"
            label={t("entry.date")}
            description={
              record
                ? undefined
                : carried && observed === carried
                  ? t("score.carriedDate")
                  : ended
                    ? t("score.endedDate")
                    : undefined
            }
            value={observed}
            min={experiment.start}
            max={record?.observed > latestDate ? record.observed : latestDate}
            onChange={(e) => change({ observed: e.target.value })}
            required
          />
          <Button
            variant="subtle"
            size="compact-sm"
            aria-expanded={guides}
            onClick={() => setGuides(!guides)}
          >
            {guides ? t("entry.hideGuides") : t("entry.showGuides")}
          </Button>
        </div>
        {measureLabels().map((name, i) => (
          <div key={i} className="score-row">
            <label htmlFor={"score-" + i}>
              {name}
              {measureDetails(rule)[i] && (
                <small className="measure-detail">{measureDetails(rule)[i]}</small>
              )}
            </label>
            <TextInput
              id={"score-" + i}
              type="number"
              inputMode="numeric"
              min="0"
              max="100"
              step="1"
              rightSection={<span className="unit">/100</span>}
              rightSectionWidth={48}
              required={!excluded[i]}
              disabled={excluded[i]}
              value={excluded[i] ? "" : scores[i]}
              onChange={(e) =>
                change({ scores: scores.map((v, j) => (i === j ? e.target.value : v)) })
              }
            />
            <Checkbox
              label={t("common.na")}
              aria-label={t("entry.notApplicable", { name })}
              checked={excluded[i]}
              onChange={() => change({ excluded: excluded.map((v, j) => (i === j ? !v : v)) })}
            />
            {guides && <ScoreGuide value={rule.rubrics[i]} />}
          </div>
        ))}
        <p className="hint">{t("entry.hint")}</p>
        <Textarea
          label={t("entry.notes")}
          placeholder={t("entry.notesPlaceholder")}
          value={notes}
          onChange={(e) => change({ notes: e.target.value })}
          maxLength={1500}
          autosize
          minRows={2}
        />
        <div className="save-bar">
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            {hasDraft && (
              <Button variant="subtle" onClick={() => setDiscarding(true)}>
                {t("draft.discard")}
              </Button>
            )}
            {record && !hasDraft && (
              <Button variant="default" onClick={onCancel}>
                {t("common.cancel")}
              </Button>
            )}
            <Button type="submit" loading={busy} disabled={occupied || needsReview}>
              {record
                ? t("score.saveEdit")
                : next
                  ? t("score.saveNext", { label: next.label })
                  : t("entry.save")}
            </Button>
          </div>
        </div>
      </fieldset>
      <ConfirmDelete
        opened={discarding}
        title={t("draft.discardTitle")}
        confirmLabel={t("draft.discard")}
        onClose={() => setDiscarding(false)}
        onConfirm={discard}
      >
        <p>{t("draft.discardBody")}</p>
      </ConfirmDelete>
    </form>
  );
}

export function Score({ params }) {
  const { data, go } = useApp();
  const [editing, setEditing] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [search, setSearch] = useState("");
  const [, updateDraftIndicators] = useState(0);
  const memory = remembered();
  const experimentId = params.pick
    ? ""
    : params.experiment ||
      (data.experiments.some((e) => e.id === memory.experiment) ? memory.experiment : "");
  const experiment = data.experiments.find((e) => e.id === experimentId);
  const stage = stages.includes(params.stage)
    ? params.stage
    : !params.experiment && experiment && memory.stage
      ? memory.stage
      : "";
  useEffect(() => {
    if (experiment && stage) {
      try {
        localStorage.setItem(
          memoryKey,
          JSON.stringify({
            experiment: experiment.id,
            stage,
            plant:
              params.plant ||
              (memory.experiment === experiment.id && memory.stage === stage ? memory.plant : ""),
          }),
        );
      } catch {
        /* Draft persistence reports storage failures in the form. */
      }
    }
  }, [experiment?.id, stage, params.plant]);
  useEffect(() => setEditing(false), [params.plant, stage]);

  if (!data.experiments.length) {
    return (
      <>
        <PageHead title={t("score.title")} />
        <Empty
          title={t("score.noExperiments")}
          action={
            data.viewer.role === "admin" && (
              <Button component="a" href="#crops">
                {t("score.setUp")}
              </Button>
            )
          }
        >
          {data.viewer.role === "admin"
            ? t("score.noExperimentsAdmin")
            : t("score.noExperimentsStaff")}
        </Empty>
      </>
    );
  }
  if (!experiment) return <ChooseExperiment />;
  if (!stage) return <ChooseStage experiment={experiment} />;

  if (!isLoaded(data, experiment.id)) return <LoadRecords ids={[experiment.id]} />;
  const rule = ruleOf(data, experiment);
  const plants = plantsFor(data, experiment.id);
  if (!plants.length) {
    return (
      <>
        <PageHead
          trail={[[t("score.title"), href("score", null, { pick: "1" })]]}
          title={experiment.name}
        />
        <Empty
          title={t("score.noPlants")}
          action={
            data.viewer.role === "admin" && (
              <Button component="a" href={href("experiments", experiment.id)}>
                {t("score.addPlants")}
              </Button>
            )
          }
        />
      </>
    );
  }
  const records = new Map(
    data.assessments.filter((row) => row.stage === stage).map((row) => [row.plant_id, row]),
  );
  const elsewhere = new Set(
    (data.scoredElsewhere ?? []).filter((row) => row.stage === stage).map((row) => row.plant_id),
  );
  const isScored = (id) => records.has(id) || elsewhere.has(id);
  const done = plants.filter((p) => isScored(p.id)).length;
  const plant =
    plants.find((p) => p.id === (params.plant || (!params.experiment && memory.plant))) ||
    plants.find((p) => !isScored(p.id)) ||
    plants[0];
  const record = plant && records.get(plant.id);
  const findDraft = (id) =>
    readDraft(draftKey(data.viewer.email, rule.id, id, stage, records.get(id)?.id)) ??
    readDraft(draftKey(data.viewer.email, rule.id, id, stage));
  const draft = findDraft(plant.id);
  const occupied = elsewhere.has(plant.id);
  const after = plants
    .slice(plants.indexOf(plant) + 1)
    .concat(plants.slice(0, plants.indexOf(plant)));
  const next = after.find((p) => !isScored(p.id));
  const visible = plants.filter((p) => p.label.toLowerCase().includes(search.trim().toLowerCase()));
  const open = (id) =>
    go(href("score", null, { experiment: experiment.id, stage, plant: id }), { replace: true });

  return (
    <div className="scoring">
      <div className="score-context">
        <div>
          <p className="context-line">
            <a href={href("score", null, { pick: "1" })}>{experiment.name}</a>
            <span aria-hidden="true">/</span>
            <a href={href("score", null, { experiment: experiment.id })}>{stageName(stage)}</a>
          </p>
          <p className="progress-line">
            <Meter
              value={plants.length ? (done * 100) / plants.length : 0}
              label={t("entry.stageProgress")}
            />
            <span className="num">
              {t("entry.progressAdmin", {
                done,
                total: plants.length,
              })}
            </span>
          </p>
        </div>
      </div>
      <div className="score-layout">
        <aside className="roster" aria-label={t("entry.plants")}>
          <TextInput
            aria-label={t("entry.findId")}
            placeholder={t("entry.findId")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <ul className="roster-list">
            {visible.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  aria-current={p.id === plant?.id ? "true" : undefined}
                  onClick={() => open(p.id)}
                >
                  <PlantTag label={p.label} done={isScored(p.id)} />
                  {elsewhere.has(p.id) && <small>{t("score.byAnother")}</small>}
                  {findDraft(p.id) && <small>{t("draft.tag")}</small>}
                </button>
              </li>
            ))}
          </ul>
          {!visible.length && <p className="muted">{t("entry.noMatch")}</p>}
        </aside>
        <section className="score-sheet" aria-labelledby="plant-heading">
          <header className="plant-head">
            <h1 id="plant-heading">
              <PlantTag label={plant.label} />
            </h1>
            <Button variant="subtle" size="compact-sm" onClick={() => setRenaming(true)}>
              {t("plants.rename")}
            </Button>
            <span className="muted">{t("entry.ruleVersion", { version: rule.version })}</span>
          </header>
          {occupied && <p className="notice">{t("score.occupied")}</p>}
          {(record && !editing && !draft) || (occupied && !draft) ? (
            <>
              {record && (
                <Recorded
                  key={record.id + stage}
                  record={record}
                  rule={rule}
                  label={plant.label}
                  onEdit={() => setEditing(true)}
                  onDeleted={() => open(plant.id)}
                  onMoved={(stage) =>
                    go(href("score", null, { experiment: experiment.id, stage, plant: plant.id }))
                  }
                />
              )}
              {next && (
                <Button className="next-button" onClick={() => open(next.id)}>
                  {t("entry.nextPlant", { label: next.label })}
                </Button>
              )}
              {!next && (
                <div className="all-done">
                  <p>{t("score.allDone", { stage: stageName(stage) })}</p>
                  <Button
                    component="a"
                    href={
                      data.viewer.role === "admin"
                        ? experimentResultsHref(experiment, rule, stage)
                        : href("score", null, { pick: "1" })
                    }
                  >
                    {t(data.viewer.role === "admin" ? "score.viewResults" : "score.pickAnother")}
                  </Button>
                </div>
              )}
            </>
          ) : (
            <ScoreForm
              key={plant.id + stage + (record?.id ?? "")}
              experiment={experiment}
              rule={rule}
              plant={plant}
              stage={stage}
              record={record ?? null}
              occupied={occupied}
              onDraftChange={() => updateDraftIndicators((n) => n + 1)}
              next={record ? null : next}
              onCancel={() => setEditing(false)}
              onSaved={() => {
                setEditing(false);
                open(!record && next ? next.id : plant.id);
                window.scrollTo({ top: 0 });
              }}
            />
          )}
        </section>
      </div>
      {renaming && <RenamePlant key={plant.id} plant={plant} close={() => setRenaming(false)} />}
    </div>
  );
}
