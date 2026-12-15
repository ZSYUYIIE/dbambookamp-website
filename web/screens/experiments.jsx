import { useEffect, useState } from "react";
import { Autocomplete, Button, Modal, NativeSelect, TextInput } from "@mantine/core";
import {
  addMonths,
  dateToday,
  experimentDateError,
  experimentStatus,
  maxPlants,
  validDate,
} from "../model.js";
import { formatDate, stageName, t } from "../i18n.js";
import {
  isLoaded,
  latestRule,
  plantsFor,
  ruleOf,
  rulesFor,
  stageProgress,
  typeOfRule,
} from "../data.js";
import { experimentResultsHref, href } from "../route.js";
import { comparisonGroupKey, comparisonGroups, unassignedGroup } from "../analysis.js";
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
import { AddPlants, PlantInput, PlantSheet, emptyPlants, plantLabels } from "./plants.jsx";
import { SetupDraftStatus, useSetupDraft } from "../setup-drafts.jsx";

const durations = [8, 10, 12];

function GroupField({ experiments, ruleId, value, onChange }) {
  const names = comparisonGroups(experiments.filter((experiment) => experiment.rule_id === ruleId))
    .filter((group) => group.key !== unassignedGroup)
    .map((group) => group.name);
  return (
    <Autocomplete
      label={t("experiments.group")}
      description={t("experiments.groupHint")}
      placeholder={t("experiments.groupExample")}
      data={names}
      value={value}
      onChange={onChange}
      maxLength={100}
    />
  );
}

export function NewExperiment({ params }) {
  const { data } = useApp();
  if (!data.types.length) {
    return (
      <Empty
        title={t("experiments.needCrop")}
        action={
          <Button component="a" href="#crops/new">
            {t("crops.add")}
          </Button>
        }
      >
        {t("experiments.needCropHint")}
      </Empty>
    );
  }
  const initialType = data.types.find((item) => item.id === params.crop) ?? data.types[0];
  const versions = rulesFor(data, initialType.id);
  const pinnedRule = params.version
    ? versions.find((rule) => String(rule.version) === params.version)
    : versions[0];
  const group =
    params.group &&
    params.group !== unassignedGroup &&
    data.experiments.find(
      (experiment) =>
        experiment.rule_id === pinnedRule?.id &&
        comparisonGroupKey(experiment.comparison_group) === params.group,
    )?.comparison_group;
  if (params.group && !group) {
    return (
      <Empty
        title={t("experiments.groupUnavailable")}
        action={
          <Button component="a" href={href("results", null, { crop: initialType.id })}>
            {t("nav.results")}
          </Button>
        }
      />
    );
  }
  return (
    <ExperimentForm
      key={JSON.stringify([
        data.viewer.email,
        initialType.id,
        group && pinnedRule.id,
        params.group,
      ])}
      initialType={initialType}
      pinnedRule={group ? pinnedRule : null}
      group={group || ""}
    />
  );
}

function ExperimentForm({ initialType, pinnedRule, group }) {
  const { data, save, go } = useApp();
  const draft = useSetupDraft(
    ["new-experiment", initialType.id, pinnedRule?.id, comparisonGroupKey(group)],
    () => ({
      typeId: initialType.id,
      form: { name: "", treatment: "", site: "", start: dateToday(), comparisonGroup: "" },
      months: "10",
      end: "",
      plants: emptyPlants,
    }),
  );
  const { typeId, form, months, end, plants } = draft.values;
  const update = (patch) => draft.set((values) => ({ ...values, ...patch }));
  const updateForm = (patch) =>
    draft.set((values) => ({ ...values, form: { ...values.form, ...patch } }));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const type = data.types.find((item) => item.id === typeId) ?? initialType;
  const rule = pinnedRule ?? latestRule(data, type.id);
  const endDate = months === "custom" ? end : addMonths(form.start, Number(months));
  const labels = plantLabels(plants);
  const set = (key) => (e) => updateForm({ [key]: e.target.value });

  async function submit(event) {
    event.preventDefault();
    setError("");
    const dateError = experimentDateError(form.start, endDate);
    if (dateError) {
      return setError(
        t(
          validDate(form.start) && validDate(endDate)
            ? "errors.dates_order"
            : "errors.dates_invalid",
        ),
      );
    }
    if (!labels.length || labels.length > maxPlants) {
      return setError(t("errors.plant_count", { max: maxPlants }));
    }
    setBusy(true);
    try {
      const result = await save(
        "experiments",
        {
          ...form,
          comparisonGroup: group || form.comparisonGroup,
          ruleId: rule.id,
          end: endDate,
          labels,
        },
        t("experiments.created", { name: form.name.trim() }),
      );
      draft.reset(draft.values);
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
              value={type.id}
              disabled={Boolean(pinnedRule)}
              onChange={(e) =>
                update({ typeId: e.target.value, form: { ...form, comparisonGroup: "" } })
              }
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
            {pinnedRule ? (
              <TextInput
                label={t("experiments.group")}
                value={group}
                readOnly
                description={t("experiments.pinnedGroup")}
              />
            ) : (
              <GroupField
                experiments={data.experiments}
                ruleId={rule.id}
                value={form.comparisonGroup}
                onChange={(comparisonGroup) => updateForm({ comparisonGroup })}
              />
            )}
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
              onChange={(e) =>
                update({
                  months: e.target.value,
                  end: e.target.value === "custom" && !end ? addMonths(form.start, 10) : end,
                })
              }
              data={[
                ...durations.map((n) => ({
                  value: String(n),
                  label: t("experiments.months", { count: n }),
                })),
                { value: "custom", label: t("experiments.customEnd") },
              ]}
            />
            {months === "custom" ? (
              <TextInput
                type="date"
                label={t("experiments.end")}
                value={end}
                min={form.start}
                onChange={(e) => update({ end: e.target.value })}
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
          <PlantInput value={plants} onChange={(plants) => update({ plants })} />
        </Panel>

        <div className="save-bar">
          <SetupDraftStatus
            status={draft.status}
            reset={() => {
              draft.reset();
              setError("");
            }}
            busy={busy}
          />
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <Button
              variant="default"
              component="a"
              href={
                pinnedRule
                  ? href("results", null, {
                      crop: type.id,
                      version: String(pinnedRule.version),
                      group: comparisonGroupKey(group),
                    })
                  : href("crops", type.id)
              }
            >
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

const detailsOf = (experiment) => ({
  name: experiment.name,
  treatment: experiment.treatment,
  site: experiment.site || "",
  start: experiment.start,
  end: experiment.end,
  comparisonGroup: experiment.comparison_group ?? "",
});

const fieldLabels = {
  name: "experiments.name",
  treatment: "experiments.treatment",
  site: "experiments.site",
  start: "experiments.start",
  end: "experiments.end",
  comparisonGroup: "experiments.group",
};

const shownValue = (field, value) =>
  !value ? "—" : field === "start" || field === "end" ? formatDate(value) : value;

function EditDetails({ experiment, close }) {
  const { data, save } = useApp();
  // `base` is what this editor started from, so the server keeps fields they did not touch.
  const [edit, setEdit] = useState(() => ({
    form: detailsOf(experiment),
    base: detailsOf(experiment),
  }));
  const [conflicts, setConflicts] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { form } = edit;
  const latest = JSON.stringify(detailsOf(experiment));
  // Values saved elsewhere while the dialog is open replace the ones this editor left alone.
  useEffect(() => {
    const saved = JSON.parse(latest);
    setEdit(({ form, base }) => {
      const untouched = (key) => form[key] === base[key];
      const pick = (values, key) => (untouched(key) ? saved[key] : values[key]);
      const keys = Object.keys(form);
      return {
        form: Object.fromEntries(keys.map((key) => [key, pick(form, key)])),
        base: Object.fromEntries(keys.map((key) => [key, pick(base, key)])),
      };
    });
  }, [latest]);
  const setField = (key, value) =>
    setEdit((edit) => ({ ...edit, form: { ...edit.form, [key]: value } }));
  const set = (key) => (e) => setField(key, e.target.value);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setConflicts([]);
    try {
      await save(
        "experiments/update",
        { id: experiment.id, ...form, base: edit.base },
        t("experiments.updated"),
      );
      close();
    } catch (e) {
      const changed = e.code === "experiment_changed" ? (e.details?.conflicts ?? []) : [];
      // Saving again keeps this editor's values, now that they have seen the others.
      setEdit((edit) => ({
        ...edit,
        base: { ...edit.base, ...Object.fromEntries(changed.map((c) => [c.field, c.saved])) },
      }));
      setConflicts(changed);
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <Modal
      opened
      onClose={() => !busy && close()}
      title={<span className="drawer-title">{t("experiments.editTitle")}</span>}
      centered
    >
      <form className="stack tight" onSubmit={submit}>
        <TextInput
          label={t("experiments.name")}
          value={form.name}
          onChange={set("name")}
          maxLength={100}
          required
          data-autofocus
        />
        <TextInput
          label={t("experiments.treatment")}
          value={form.treatment}
          onChange={set("treatment")}
          maxLength={100}
          required
        />
        <TextInput
          label={t("experiments.site")}
          value={form.site}
          onChange={set("site")}
          maxLength={100}
        />
        <GroupField
          experiments={data.experiments}
          ruleId={experiment.rule_id}
          value={form.comparisonGroup}
          onChange={(comparisonGroup) => setField("comparisonGroup", comparisonGroup)}
        />
        <TextInput
          type="date"
          label={t("experiments.start")}
          description={t("experiments.datesNote")}
          value={form.start}
          max={form.end}
          onChange={set("start")}
          required
        />
        <TextInput
          type="date"
          label={t("experiments.end")}
          value={form.end}
          min={form.start}
          onChange={set("end")}
          required
        />
        {error && (
          <div className="form-error" role="alert">
            <p>{error}</p>
            {conflicts.length > 0 && (
              <ul>
                {conflicts.map((c) => (
                  <li key={c.field}>
                    {t("experiments.conflict", {
                      field: t(fieldLabels[c.field]),
                      saved: shownValue(c.field, c.saved),
                      pending: shownValue(c.field, c.pending),
                    })}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <div className="form-actions">
          <Button variant="default" onClick={close} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" loading={busy}>
            {t("common.save")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function Experiment({ id }) {
  const { data } = useApp();
  const [editing, setEditing] = useState(false);
  const experiment = data.experiments.find((item) => item.id === id);
  if (!experiment) return <Missing />;
  // The details dialog sits outside the page, so it stays open while records reload after
  // someone else's change, and keeps what was typed and any conflict it shows.
  return (
    <>
      {isLoaded(data, experiment.id) ? (
        <ExperimentPage experiment={experiment} edit={() => setEditing(true)} />
      ) : (
        <LoadRecords ids={[experiment.id]} />
      )}
      {editing && <EditDetails experiment={experiment} close={() => setEditing(false)} />}
    </>
  );
}

function ExperimentPage({ experiment, edit }) {
  const { data, save, go } = useApp();
  const [adding, setAdding] = useState(false);
  const [plantId, setPlantId] = useState(null);
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState(false);
  const rule = ruleOf(data, experiment);
  const type = typeOfRule(data, rule);
  const plants = plantsFor(data, experiment.id);
  const progress = stageProgress(data, experiment.id);
  const plantIds = new Set(plants.map((p) => p.id));
  const scoreCount = data.assessments.filter((row) => plantIds.has(row.plant_id)).length;
  const scoredAny = new Set(
    data.assessments.filter((row) => plantIds.has(row.plant_id)).map((row) => row.plant_id),
  );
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
        <Button variant="default" onClick={edit}>
          {t("experiments.edit")}
        </Button>
        <Button component="a" href={experimentResultsHref(experiment, rule)} variant="default">
          {t("experiments.results")}
        </Button>
      </PageHead>

      <dl className="facts">
        <div>
          <dt>{t("experiments.group")}</dt>
          <dd>{experiment.comparison_group || t("results.ungrouped")}</dd>
        </div>
        <div>
          <dt>{t("experiments.status")}</dt>
          <dd>
            <StatusBadge status={status} />
          </dd>
        </div>
        <div>
          <dt>{t("experiments.dates")}</dt>
          <dd>
            {formatDate(experiment.start)} – {formatDate(experiment.end)}
          </dd>
        </div>
        <div>
          <dt>{t("experiments.scoring")}</dt>
          <dd>
            <a href={href("crops", type.id)}>{type.name}</a>,{" "}
            {t("common.version", { version: rule.version })}
          </dd>
        </div>
        <div>
          <dt>{t("experiments.plants")}</dt>
          <dd className="num">{plants.length}</dd>
        </div>
      </dl>

      <div className="split">
        <Panel title={t("experiments.stages")}>
          <ol className="stage-list">
            {progress.map((row) => (
              <li key={row.stage} className={row.done === row.total && row.total ? "complete" : ""}>
                <span className="stage-name">{stageName(row.stage)}</span>
                <Meter
                  value={row.total ? (row.done * 100) / row.total : 0}
                  label={t("experiments.stageDone", { done: row.done, total: row.total })}
                />
                <span className="num stage-count">
                  {row.done}/{row.total}
                </span>
                <Button
                  size="compact-sm"
                  variant={row.done < row.total ? "light" : "subtle"}
                  component="a"
                  href={href("score", null, { experiment: experiment.id, stage: row.stage })}
                >
                  {row.done === 0
                    ? t("experiments.startStage")
                    : row.done < row.total
                      ? t("experiments.continueStage")
                      : t("experiments.reviewStage")}
                </Button>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel
          title={t("experiments.plantsTitle", { count: plants.length })}
          action={
            <Button
              size="compact-sm"
              variant="light"
              onClick={() => setAdding(true)}
              disabled={plants.length >= maxPlants}
            >
              {plants.length >= maxPlants ? t("entry.limit", { max: maxPlants }) : t("plants.add")}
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
                <button
                  type="button"
                  onClick={() => setPlantId(plant.id)}
                  aria-label={t("plants.manage", { label: plant.label })}
                >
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
        <Button color="red" variant="outline" onClick={() => setDeleting(true)}>
          {t("experiments.delete")}
        </Button>
      </section>

      {adding && (
        <AddPlants experiment={experiment} existing={plants} close={() => setAdding(false)} />
      )}
      {selected && (
        <PlantSheet
          key={selected.id}
          plant={selected}
          experiment={experiment}
          close={() => setPlantId(null)}
        />
      )}
      <ConfirmDelete
        opened={deleting}
        title={t("experiments.deleteConfirm", { name: experiment.name })}
        confirmName={scoreCount ? experiment.name : undefined}
        onClose={() => setDeleting(false)}
        onConfirm={async () => {
          await save(
            "experiments/delete",
            { id: experiment.id, scores: scoreCount },
            t("experiments.deleted", { name: experiment.name }),
          );
          go(href("crops", type.id), { replace: true });
        }}
      >
        <p>{t("experiments.deleteBody", { plants: plants.length, scores: scoreCount })}</p>
      </ConfirmDelete>
    </>
  );
}
