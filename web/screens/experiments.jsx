import { useState } from "react";
import {
  Button,
  Modal,
  NativeSelect,
  SegmentedControl,
  TextInput,
  Textarea,
} from "@mantine/core";
import {
  addMonths,
  dateToday,
  experimentDateError,
  experimentStatus,
  plantRange,
  splitLabels,
  validDate,
} from "../model.js";
import { formatDate, stageName, t } from "../i18n.js";
import {
  isLoaded,
  latestRule,
  plantsFor,
  ruleOf,
  stageProgress,
  typeOfRule,
} from "../data.js";
import { href } from "../route.js";
import {
  ConfirmDelete,
  Empty,
  LoadRecords,
  Meter,
  PageHead,
  Panel,
  PlantTag,
  StatusBadge,
  useApp,
} from "../ui.jsx";
import { Missing } from "./crops.jsx";

const durations = [8, 10, 12];

// Plants can be typed as a numbered range (B-01 … B-40) or pasted as a list.
function PlantInput({ value, onChange, taken = [] }) {
  const [mode, setMode] = useState(value.mode);
  const update = (patch) => onChange({ ...value, mode, ...patch });
  const labels = plantLabels({ ...value, mode });
  const lower = new Set(taken.map((label) => label.toLowerCase()));
  const clash = labels.find((label) => lower.has(label.toLowerCase()));
  return (
    <div className="plant-input">
      <SegmentedControl
        value={mode}
        onChange={(next) => {
          setMode(next);
          onChange({ ...value, mode: next });
        }}
        data={[
          { value: "range", label: t("plants.range") },
          { value: "list", label: t("plants.list") },
        ]}
      />
      {mode === "range" ? (
        <div className="range-fields">
          <TextInput
            label={t("plants.prefix")}
            value={value.prefix}
            maxLength={30}
            onChange={(e) => update({ prefix: e.target.value })}
          />
          <TextInput
            label={t("plants.from")}
            type="number"
            min="0"
            inputMode="numeric"
            value={value.from}
            onChange={(e) => update({ from: e.target.value })}
            required
          />
          <TextInput
            label={t("plants.to")}
            type="number"
            min="0"
            inputMode="numeric"
            value={value.to}
            onChange={(e) => update({ to: e.target.value })}
            required
          />
        </div>
      ) : (
        <Textarea
          label={t("plants.listLabel")}
          description={t("plants.listHint")}
          value={value.list}
          onChange={(e) => update({ list: e.target.value })}
          autosize
          minRows={4}
          required
        />
      )}
      <p className={"preview" + (clash ? " off" : "")} aria-live="polite">
        {clash
          ? t("plants.clash", { label: clash })
          : labels.length
            ? t("plants.preview", {
                count: labels.length,
                first: labels[0],
                last: labels[labels.length - 1],
              })
            : t("plants.none")}
      </p>
    </div>
  );
}
export const plantLabels = (value) =>
  value.mode === "range"
    ? plantRange(value.prefix, value.from, value.to)
    : splitLabels(value.list);
const emptyPlants = { mode: "range", prefix: "", from: "1", to: "20", list: "" };

export function NewExperiment({ params }) {
  const { data, save, go } = useApp();
  const today = dateToday();
  const [typeId, setType] = useState(
    data.types.some((type) => type.id === params.crop) ? params.crop : (data.types[0]?.id ?? ""),
  );
  const [form, setForm] = useState({ name: "", treatment: "", site: "", start: today });
  const [months, setMonths] = useState("10");
  const [end, setEnd] = useState("");
  const [plants, setPlants] = useState(emptyPlants);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!data.types.length)
    return (
      <Empty title={t("experiments.needCrop")} action={<Button component="a" href="#crops/new">{t("crops.add")}</Button>}>
        {t("experiments.needCropHint")}
      </Empty>
    );
  const type = data.types.find((item) => item.id === typeId);
  const rule = latestRule(data, typeId);
  const endDate = months === "custom" ? end : addMonths(form.start, Number(months));
  const labels = plantLabels(plants);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(event) {
    event.preventDefault();
    setError("");
    const dateError = experimentDateError(form.start, endDate);
    if (dateError) return setError(t(validDate(form.start) && validDate(endDate) ? "errors.dates_order" : "errors.dates_invalid"));
    if (!labels.length || labels.length > 150) return setError(t("errors.plant_count"));
    setBusy(true);
    try {
      const result = await save(
        "experiments",
        { ...form, ruleId: rule.id, end: endDate, labels },
        t("experiments.created", { name: form.name.trim() }),
      );
      go(href("experiments", result.id), { replace: true });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead
        trail={[
          [t("crops.title"), "#crops"],
          [type.name, href("crops", type.id)],
        ]}
        title={t("experiments.new")}
        note={t("experiments.newNote")}
      />
      <form className="stack" onSubmit={submit}>
        <Panel title={t("experiments.what")}>
          <div className="grid-2">
            <NativeSelect
              label={t("experiments.crop")}
              value={typeId}
              onChange={(e) => setType(e.target.value)}
              data={data.types.map((item) => ({ value: item.id, label: item.name }))}
              description={t("experiments.cropHint", { version: rule.version })}
            />
            <TextInput
              label={t("experiments.name")}
              placeholder={t("experiments.namePlaceholder")}
              value={form.name}
              onChange={set("name")}
              maxLength={100}
              required
            />
            <TextInput
              label={t("experiments.treatment")}
              description={t("experiments.treatmentHint")}
              value={form.treatment}
              onChange={set("treatment")}
              maxLength={100}
              required
            />
            <TextInput
              label={t("experiments.site")}
              description={t("common.optionalHint")}
              value={form.site}
              onChange={set("site")}
              maxLength={100}
            />
          </div>
        </Panel>

        <Panel title={t("experiments.when")}>
          <div className="grid-2">
            <TextInput
              type="date"
              label={t("experiments.start")}
              value={form.start}
              onChange={set("start")}
              required
            />
            <NativeSelect
              label={t("experiments.length")}
              value={months}
              onChange={(e) => {
                setMonths(e.target.value);
                if (e.target.value === "custom" && !end) setEnd(addMonths(form.start, 10));
              }}
              data={[
                ...durations.map((n) => ({ value: String(n), label: t("experiments.months", { count: n }) })),
                { value: "custom", label: t("experiments.customEnd") },
              ]}
            />
            {months === "custom" ? (
              <TextInput
                type="date"
                label={t("experiments.end")}
                value={end}
                min={form.start}
                onChange={(e) => setEnd(e.target.value)}
                required
              />
            ) : (
              <p className="derived">
                {t("experiments.endsOn", { date: endDate ? formatDate(endDate) : "—" })}
              </p>
            )}
          </div>
        </Panel>

        <Panel title={t("experiments.plants")}>
          <p className="hint">{t("experiments.plantsHint")}</p>
          <PlantInput value={plants} onChange={setPlants} />
        </Panel>

        <div className="save-bar">
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <Button variant="default" component="a" href={href("crops", type.id)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" loading={busy}>
              {t("experiments.create", { count: labels.length })}
            </Button>
          </div>
        </div>
      </form>
    </>
  );
}

function EditDetails({ experiment, close }) {
  const { save } = useApp();
  const [form, setForm] = useState({
    name: experiment.name,
    treatment: experiment.treatment,
    site: experiment.site || "",
    end: experiment.end,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await save("experiments/update", { id: experiment.id, ...form }, t("experiments.updated"));
      close();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <Modal opened onClose={() => !busy && close()} title={<span className="drawer-title">{t("experiments.editTitle")}</span>} centered>
      <form className="stack tight" onSubmit={submit}>
        <TextInput label={t("experiments.name")} value={form.name} onChange={set("name")} maxLength={100} required data-autofocus />
        <TextInput label={t("experiments.treatment")} value={form.treatment} onChange={set("treatment")} maxLength={100} required />
        <TextInput label={t("experiments.site")} value={form.site} onChange={set("site")} maxLength={100} />
        <TextInput
          type="date"
          label={t("experiments.end")}
          description={t("experiments.startFixed", { date: formatDate(experiment.start) })}
          value={form.end}
          min={experiment.start}
          onChange={set("end")}
          required
        />
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <Button variant="default" onClick={close} disabled={busy}>{t("common.cancel")}</Button>
          <Button type="submit" loading={busy}>{t("common.save")}</Button>
        </div>
      </form>
    </Modal>
  );
}

function AddPlants({ experiment, existing, close }) {
  const { save } = useApp();
  const taken = existing.map((plant) => plant.label);
  const [plants, setPlants] = useState({ ...emptyPlants, from: String(existing.length + 1), to: String(existing.length + 5) });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const labels = plantLabels(plants);
  const lower = new Set(taken.map((label) => label.toLowerCase()));
  const clash = labels.some((label) => lower.has(label.toLowerCase()));
  async function submit(event) {
    event.preventDefault();
    if (!labels.length) return setError(t("errors.plant_count"));
    setBusy(true);
    setError("");
    try {
      await save("plants", { experimentId: experiment.id, labels }, t("plants.added", { count: labels.length }));
      close();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <Modal opened onClose={() => !busy && close()} title={<span className="drawer-title">{t("plants.addTitle")}</span>} centered>
      <form className="stack tight" onSubmit={submit}>
        <p className="hint">{t("plants.room", { count: existing.length, room: 150 - existing.length })}</p>
        <PlantInput value={plants} onChange={setPlants} taken={taken} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <Button variant="default" onClick={close} disabled={busy}>{t("common.cancel")}</Button>
          <Button type="submit" loading={busy} disabled={!labels.length || clash}>
            {t("plants.addCount", { count: labels.length })}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// One plant: rename it, see its scores, or remove it.
function PlantSheet({ plant, experiment, close }) {
  const { data, save } = useApp();
  const [label, setLabel] = useState(plant.label);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const records = data.assessments.filter((row) => row.plant_id === plant.id);
  async function rename(event) {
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
    <>
      <Modal opened={!deleting} onClose={() => !busy && close()} title={<span className="drawer-title">{t("plants.sheetTitle", { label: plant.label })}</span>} centered>
        <form className="stack tight" onSubmit={rename}>
          <TextInput label={t("plants.label")} value={label} onChange={(e) => setLabel(e.target.value)} maxLength={40} required />
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">
            <Button variant="default" onClick={close} disabled={busy}>{t("common.cancel")}</Button>
            <Button type="submit" loading={busy}>{t("plants.rename")}</Button>
          </div>
        </form>
        <h3 className="sheet-heading">{t("plants.scores")}</h3>
        {records.length ? (
          <ul className="mini-rows">
            {records.map((row) => (
              <li key={row.id}>
                <span>{stageName(row.stage)}</span>
                <span className="muted">{formatDate(row.observed)}</span>
                <a href={href("score", null, { experiment: experiment.id, stage: row.stage, plant: plant.id })}>{t("common.open")}</a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t("plants.noScores")}</p>
        )}
        <div className="sheet-danger">
          <Button color="red" variant="subtle" onClick={() => setDeleting(true)}>{t("plants.delete")}</Button>
        </div>
      </Modal>
      <ConfirmDelete
        opened={deleting}
        title={t("plants.deleteConfirm", { label: plant.label })}
        onClose={() => setDeleting(false)}
        onConfirm={async () => {
          await save("plants/delete", { id: plant.id }, t("plants.deleted", { label: plant.label }));
          close();
        }}
      >
        <p>{records.length ? t("plants.deleteWithScores", { count: records.length }) : t("plants.deleteEmpty")}</p>
      </ConfirmDelete>
    </>
  );
}

export function Experiment({ id }) {
  const { data, save, go } = useApp();
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [plantId, setPlantId] = useState(null);
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState(false);
  const experiment = data.experiments.find((item) => item.id === id);
  if (!experiment) return <Missing />;
  if (!isLoaded(data, experiment.id)) return <LoadRecords ids={[experiment.id]} />;
  const rule = ruleOf(data, experiment);
  const type = typeOfRule(data, rule);
  const plants = plantsFor(data, experiment.id);
  const progress = stageProgress(data, experiment.id);
  const plantIds = new Set(plants.map((p) => p.id));
  const scoreCount = data.assessments.filter((row) => plantIds.has(row.plant_id)).length;
  const scoredAny = new Set(data.assessments.filter((row) => plantIds.has(row.plant_id)).map((row) => row.plant_id));
  const visible = plants.filter((p) => p.label.toLowerCase().includes(search.trim().toLowerCase()));
  const selected = plants.find((p) => p.id === plantId);
  const status = experimentStatus(experiment, dateToday());

  return (
    <>
      <PageHead
        trail={[
          [t("crops.title"), "#crops"],
          [type.name, href("crops", type.id)],
        ]}
        title={experiment.name}
        note={[experiment.treatment, experiment.site].filter(Boolean).join(", ")}
      >
        <Button variant="default" onClick={() => setEditing(true)}>{t("experiments.edit")}</Button>
        <Button component="a" href={href("results", null, { crop: type.id })} variant="default">
          {t("experiments.results")}
        </Button>
      </PageHead>

      <dl className="facts">
        <div><dt>{t("experiments.status")}</dt><dd><StatusBadge status={status} /></dd></div>
        <div><dt>{t("experiments.dates")}</dt><dd>{formatDate(experiment.start)} – {formatDate(experiment.end)}</dd></div>
        <div><dt>{t("experiments.scoring")}</dt><dd><a href={href("crops", type.id)}>{type.name}</a>, {t("common.version", { version: rule.version })}</dd></div>
        <div><dt>{t("experiments.plants")}</dt><dd className="num">{plants.length}</dd></div>
      </dl>

      <div className="split">
        <Panel title={t("experiments.stages")}>
          <ol className="stage-list">
            {progress.map((row) => (
              <li key={row.stage} className={row.done === row.total && row.total ? "complete" : ""}>
                <span className="stage-name">{stageName(row.stage)}</span>
                <Meter value={row.total ? (row.done * 100) / row.total : 0} label={t("experiments.stageDone", { done: row.done, total: row.total })} />
                <span className="num stage-count">{row.done}/{row.total}</span>
                <Button
                  size="compact-sm"
                  variant={row.done < row.total ? "light" : "subtle"}
                  component="a"
                  href={href("score", null, { experiment: experiment.id, stage: row.stage })}
                >
                  {row.done === 0 ? t("experiments.startStage") : row.done < row.total ? t("experiments.continueStage") : t("experiments.reviewStage")}
                </Button>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel
          title={t("experiments.plantsTitle", { count: plants.length })}
          action={
            <Button size="compact-sm" variant="light" onClick={() => setAdding(true)} disabled={plants.length >= 150}>
              {plants.length >= 150 ? t("entry.limit") : t("plants.add")}
            </Button>
          }
        >
          {plants.length > 12 && (
            <TextInput
              aria-label={t("entry.findId")}
              placeholder={t("entry.findId")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              mb="sm"
            />
          )}
          <p className="hint">{t("plants.tapHint")}</p>
          <ul className="tag-grid">
            {visible.map((plant) => (
              <li key={plant.id}>
                <button type="button" onClick={() => setPlantId(plant.id)} aria-label={t("plants.manage", { label: plant.label })}>
                  <PlantTag label={plant.label} done={scoredAny.has(plant.id)} />
                </button>
              </li>
            ))}
          </ul>
          {!visible.length && <p className="muted">{t("entry.noMatch")}</p>}
        </Panel>
      </div>

      <section className="danger-zone">
        <div>
          <h2>{t("experiments.deleteTitle")}</h2>
          <p>{t("experiments.deleteHint")}</p>
        </div>
        <Button color="red" variant="outline" onClick={() => setDeleting(true)}>{t("experiments.delete")}</Button>
      </section>

      {editing && <EditDetails experiment={experiment} close={() => setEditing(false)} />}
      {adding && <AddPlants experiment={experiment} existing={plants} close={() => setAdding(false)} />}
      {selected && <PlantSheet key={selected.id} plant={selected} experiment={experiment} close={() => setPlantId(null)} />}
      <ConfirmDelete
        opened={deleting}
        title={t("experiments.deleteConfirm", { name: experiment.name })}
        confirmName={scoreCount ? experiment.name : undefined}
        onClose={() => setDeleting(false)}
        onConfirm={async () => {
          await save("experiments/delete", { id: experiment.id }, t("experiments.deleted", { name: experiment.name }));
          go(href("crops", type.id), { replace: true });
        }}
      >
        <p>{t("experiments.deleteBody", { plants: plants.length, scores: scoreCount })}</p>
      </ConfirmDelete>
    </>
  );
}
