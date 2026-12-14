import { useEffect, useState } from "react";
import { Button, Checkbox, Modal, TextInput, Textarea } from "@mantine/core";
import { dateToday, experimentStatus, stages, weighted } from "../model.js";
import { formatDate, measureDetails, measureLabels, stageName, t } from "../i18n.js";
import { currentStage, isLoaded, plantsFor, ruleOf, stageProgress } from "../data.js";
import { href } from "../route.js";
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
                  <small>{[experiment.treatment, experiment.site].filter(Boolean).join(", ")}</small>
                </span>
                <span className="row-meta">
                  <StatusBadge status={experimentStatus(experiment, today)} />
                  <small>{t("score.lastStage", { stage: stageName(stage), done: row.done, total: row.total })}</small>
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
                <Meter value={row.total ? (row.done * 100) / row.total : 0} label={t("experiments.stageDone", { done: row.done, total: row.total })} />
                <small className="num">{row.done}/{row.total}</small>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

// What was recorded for this plant and stage, with edit and delete.
function Recorded({ record, rule, onEdit, onDeleted }) {
  const { save, data } = useApp();
  const [deleting, setDeleting] = useState(false);
  const mine = data.viewer.role === "admin" || !record.author || record.author === data.viewer.email;
  return (
    <div className="recorded">
      <div className="recorded-head">
        <h3>{t("score.recorded", { date: formatDate(record.observed) })}</h3>
        <strong className="num big">{format(weighted(record.scores, rule.weights))}</strong>
      </div>
      <dl className="measures">
        {measureLabels().map((name, i) => (
          <div key={i}>
            <dt>{name}</dt>
            <dd className="num">{record.scores[i] ?? t("common.na")}</dd>
          </div>
        ))}
      </dl>
      {record.notes && <p className="field-note">{record.notes}</p>}
      {mine && (
        <div className="form-actions">
          <Button variant="subtle" color="red" onClick={() => setDeleting(true)}>{t("score.delete")}</Button>
          <Button variant="default" onClick={onEdit}>{t("score.edit")}</Button>
        </div>
      )}
      <ConfirmDelete
        opened={deleting}
        title={t("score.deleteConfirm")}
        onClose={() => setDeleting(false)}
        onConfirm={async () => {
          await save("assessments/delete", { id: record.id }, t("score.deleted"));
          setDeleting(false);
          onDeleted();
        }}
      >
        <p>{t("score.deleteBody")}</p>
      </ConfirmDelete>
    </div>
  );
}

function ScoreForm({ experiment, rule, plant, stage, record, next, onSaved, onCancel }) {
  const { save } = useApp();
  const today = dateToday();
  const defaultDate = today < experiment.start ? experiment.start : today > experiment.end ? experiment.end : today;
  const [observed, setObserved] = useState(record?.observed ?? defaultDate);
  const [scores, setScores] = useState(record ? record.scores.map((s) => (s === null ? "" : String(s))) : ["", "", ""]);
  const [excluded, setExcluded] = useState(record ? record.scores.map((s) => s === null) : [false, false, false]);
  const [notes, setNotes] = useState(record?.notes ?? "");
  const [guides, setGuides] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const dirty = !record && (scores.some((v) => v !== "") || excluded.some(Boolean) || !!notes);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function submit(event) {
    event.preventDefault();
    const values = scores.map((v, i) => (excluded[i] ? null : Number(v)));
    if (!values.some((v, i) => v !== null && rule.weights[i] > 0)) return setError(t("errors.score_required"));
    setBusy(true);
    setError("");
    try {
      const body = { scoreScale: 100, observed, notes, scores: values };
      if (record) await save("assessments/update", { id: record.id, ...body }, t("score.updated", { label: plant.label }));
      else await save("assessments", { ...body, plantId: plant.id, stage }, t("score.saved", { label: plant.label }));
      onSaved();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <form className="score-form" onSubmit={submit}>
      <div className="score-meta">
        <TextInput
          type="date"
          label={t("entry.date")}
          value={observed}
          min={experiment.start}
          max={experiment.end}
          onChange={(e) => setObserved(e.target.value)}
          required
        />
        <Button variant="subtle" size="compact-sm" aria-expanded={guides} onClick={() => setGuides(!guides)}>
          {guides ? t("entry.hideGuides") : t("entry.showGuides")}
        </Button>
      </div>
      {measureLabels().map((name, i) => (
        <div key={i} className="score-row">
          <label htmlFor={"score-" + i}>
            {name}
            {measureDetails(rule)[i] && <small className="measure-detail">{measureDetails(rule)[i]}</small>}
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
            onChange={(e) => setScores(scores.map((v, j) => (i === j ? e.target.value : v)))}
          />
          <Checkbox
            label={t("common.na")}
            aria-label={t("entry.notApplicable", { name })}
            checked={excluded[i]}
            onChange={() => setExcluded(excluded.map((v, j) => (i === j ? !v : v)))}
          />
          {guides && <ScoreGuide value={rule.rubrics[i]} />}
        </div>
      ))}
      <p className="hint">{t("entry.hint")}</p>
      <Textarea
        label={t("entry.notes")}
        placeholder={t("entry.notesPlaceholder")}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        maxLength={1500}
        autosize
        minRows={2}
      />
      <div className="save-bar">
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          {record ? (
            <Button variant="default" onClick={onCancel}>{t("common.cancel")}</Button>
          ) : (
            dirty && (
              <Button
                variant="subtle"
                onClick={() => {
                  setScores(["", "", ""]);
                  setExcluded([false, false, false]);
                  setNotes("");
                }}
              >
                {t("entry.clear")}
              </Button>
            )
          )}
          <Button type="submit" loading={busy}>
            {record ? t("score.saveEdit") : next ? t("score.saveNext", { label: next.label }) : t("entry.save")}
          </Button>
        </div>
      </div>
    </form>
  );
}

export function Score({ params }) {
  const { data, go } = useApp();
  const [editing, setEditing] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [search, setSearch] = useState("");
  const memory = remembered();
  const experimentId = params.pick ? "" : params.experiment || (data.experiments.some((e) => e.id === memory.experiment) ? memory.experiment : "");
  const experiment = data.experiments.find((e) => e.id === experimentId);
  const stage = stages.includes(params.stage) ? params.stage : !params.experiment && experiment && memory.stage ? memory.stage : "";
  useEffect(() => {
    if (experiment && stage) localStorage.setItem(memoryKey, JSON.stringify({ experiment: experiment.id, stage }));
  }, [experiment?.id, stage]);
  useEffect(() => setEditing(false), [params.plant, stage]);

  if (!data.experiments.length)
    return (
      <>
        <PageHead title={t("score.title")} />
        <Empty
          title={t("score.noExperiments")}
          action={data.viewer.role === "admin" && <Button component="a" href="#crops">{t("score.setUp")}</Button>}
        >
          {data.viewer.role === "admin" ? t("score.noExperimentsAdmin") : t("score.noExperimentsStaff")}
        </Empty>
      </>
    );
  if (!experiment) return <ChooseExperiment />;
  if (!stage) return <ChooseStage experiment={experiment} />;

  if (!isLoaded(data, experiment.id)) return <LoadRecords ids={[experiment.id]} />;
  const rule = ruleOf(data, experiment);
  const plants = plantsFor(data, experiment.id);
  if (!plants.length)
    return (
      <>
        <PageHead trail={[[t("score.title"), href("score", null, { pick: "1" })]]} title={experiment.name} />
        <Empty
          title={t("score.noPlants")}
          action={data.viewer.role === "admin" && <Button component="a" href={href("experiments", experiment.id)}>{t("score.addPlants")}</Button>}
        />
      </>
    );
  const records = new Map(data.assessments.filter((row) => row.stage === stage).map((row) => [row.plant_id, row]));
  const done = plants.filter((p) => records.has(p.id)).length;
  const plant = plants.find((p) => p.id === params.plant) || plants.find((p) => !records.has(p.id)) || plants[0];
  const record = plant && records.get(plant.id);
  const after = plants.slice(plants.indexOf(plant) + 1).concat(plants.slice(0, plants.indexOf(plant)));
  const next = after.find((p) => !records.has(p.id));
  const visible = plants.filter((p) => p.label.toLowerCase().includes(search.trim().toLowerCase()));
  const open = (id) => go(href("score", null, { experiment: experiment.id, stage, plant: id }), { replace: true });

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
            <Meter value={plants.length ? (done * 100) / plants.length : 0} label={t("entry.stageProgress")} />
            <span className="num">
              {t(data.viewer.role === "admin" ? "entry.progressAdmin" : "entry.progressStaff", { done, total: plants.length })}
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
                <button type="button" aria-current={p.id === plant?.id ? "true" : undefined} onClick={() => open(p.id)}>
                  <PlantTag label={p.label} done={records.has(p.id)} />
                </button>
              </li>
            ))}
          </ul>
          {!visible.length && <p className="muted">{t("entry.noMatch")}</p>}
        </aside>
        <section className="score-sheet" aria-labelledby="plant-heading">
          <header className="plant-head">
            <h1 id="plant-heading"><PlantTag label={plant.label} /></h1>
            <Button variant="subtle" size="compact-sm" onClick={() => setRenaming(true)}>
              {t("plants.rename")}
            </Button>
            <span className="muted">{t("entry.ruleVersion", { version: rule.version })}</span>
          </header>
          {record && !editing ? (
            <>
              <Recorded record={record} rule={rule} onEdit={() => setEditing(true)} onDeleted={() => open(plant.id)} />
              {next && (
                <Button className="next-button" onClick={() => open(next.id)}>
                  {t("entry.nextPlant", { label: next.label })}
                </Button>
              )}
              {!next && <p className="all-done">{t("score.allDone", { stage: stageName(stage) })}</p>}
            </>
          ) : (
            <ScoreForm
              key={plant.id + stage + (record?.id ?? "")}
              experiment={experiment}
              rule={rule}
              plant={plant}
              stage={stage}
              record={editing ? record : null}
              next={editing ? null : next}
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

// Anyone scoring can correct a plant ID, for example when the tag in the field differs.
function RenamePlant({ plant, close }) {
  const { save } = useApp();
  const [label, setLabel] = useState(plant.label);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (label.trim() === plant.label) return close();
    setBusy(true);
    setError("");
    try {
      await save("plants/update", { id: plant.id, label }, t("plants.renamed", { label: label.trim() }));
      close();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <Modal opened onClose={() => !busy && close()} title={<span className="drawer-title">{t("plants.renameTitle", { label: plant.label })}</span>} centered>
      <form className="stack tight" onSubmit={submit}>
        <TextInput label={t("plants.label")} value={label} onChange={(e) => setLabel(e.target.value)} maxLength={40} required data-autofocus />
        <p className="hint">{t("plants.renameHint")}</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <Button variant="default" onClick={close} disabled={busy}>{t("common.cancel")}</Button>
          <Button type="submit" loading={busy}>{t("plants.rename")}</Button>
        </div>
      </form>
    </Modal>
  );
}
