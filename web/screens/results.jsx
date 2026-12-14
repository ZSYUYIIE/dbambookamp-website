import { useState } from "react";
import {
  Button,
  Drawer,
  NativeSelect,
  SegmentedControl,
  TextInput,
} from "@mantine/core";
import { stages, summarize, weighted } from "../model.js";
import {
  formatDate,
  formatNumber,
  measureDetails,
  measureLabels,
  stageName,
  stageOptions,
  t,
} from "../i18n.js";
import {
  plantsFor,
  ruleInUse,
  rulesFor,
  experimentsFor,
} from "../data.js";
import { href } from "../route.js";
import {
  Empty,
  Meter,
  PageHead,
  Panel,
  PlantTag,
  ScoreGuide,
  format,
  percent,
  useApp,
} from "../ui.jsx";

const stageOrder = [...stages].reverse();

function compare(data, rule, stage, measure) {
  const experiments = data.experiments.filter((e) => e.rule_id === rule.id);
  const rows = experiments
    .map((experiment) => {
      const plants = plantsFor(data, experiment.id);
      const ids = new Set(plants.map((p) => p.id));
      const records = data.assessments.filter(
        (row) => row.stage === stage && ids.has(row.plant_id),
      );
      const scores = records
        .map((row) =>
          measure === -1 ? weighted(row.scores, rule.weights) : row.scores[measure],
        )
        .filter((score) => score !== null);
      return {
        ...experiment,
        total: plants.length,
        assessed: records.length,
        ...summarize(scores),
      };
    })
    .sort(
      (a, b) =>
        (b.mean ?? -Infinity) - (a.mean ?? -Infinity) ||
        a.name.localeCompare(b.name),
    );
  const ranked = rows.filter((row) => row.n);
  const difference =
    ranked.length > 1 ? ranked[0].mean - ranked[1].mean : null;
  return { rows, ranked, difference };
}

function PlantDrawer({ row, stage, rule, close }) {
  const { data, go } = useApp();
  const [search, setSearch] = useState("");
  const records = new Map(
    data.assessments.filter((a) => a.stage === stage).map((a) => [a.plant_id, a]),
  );
  const visible = plantsFor(data, row.id).filter((p) =>
    p.label.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <Drawer
      opened
      onClose={close}
      position="right"
      size="lg"
      title={<span className="drawer-title">{row.name}</span>}
    >
      <p className="muted">
        {t("drawer.summary", {
          treatment: row.treatment,
          stage: stageName(stage),
          assessed: row.assessed,
          total: row.total,
        })}
      </p>
      <TextInput
        my="md"
        label={t("drawer.find")}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {!visible.length && <p>{t("drawer.none")}</p>}
      <ul className="record-list">
        {visible.map((plant) => {
          const record = records.get(plant.id);
          return (
            <li key={plant.id}>
              <div className="record-line">
                <PlantTag label={plant.label} done={!!record} />
                {record ? (
                  <strong className="num">
                    {format(weighted(record.scores, rule.weights))}
                  </strong>
                ) : (
                  <Button
                    size="compact-sm"
                    variant="default"
                    onClick={() =>
                      go(
                        href("score", null, {
                          experiment: row.id,
                          stage,
                          plant: plant.id,
                        }),
                      )
                    }
                  >
                    {t("drawer.score")}
                  </Button>
                )}
              </div>
              {record && (
                <dl className="record-scores">
                  {measureLabels().map((name, i) => (
                    <div key={i}>
                      <dt>{name}</dt>
                      <dd className="num">
                        {record.scores[i] ?? t("common.na")}
                      </dd>
                    </div>
                  ))}
                  <div>
                    <dt>{t("drawer.date")}</dt>
                    <dd>{formatDate(record.observed)}</dd>
                  </div>
                </dl>
              )}
              {record?.notes && <p className="field-note">{record.notes}</p>}
            </li>
          );
        })}
      </ul>
    </Drawer>
  );
}

export function MethodDrawer({ rule, opened, close }) {
  return (
    <Drawer
      opened={opened}
      position="right"
      onClose={close}
      title={<span className="drawer-title">{t("method.title")}</span>}
    >
      {measureLabels().map((name, i) => (
        <section className="rubric" key={i}>
          <h3>
            {name} <span className="weight">{percent(rule.weights[i])}</span>
          </h3>
          {measureDetails(rule)[i] && (
            <p className="measure-detail">{measureDetails(rule)[i]}</p>
          )}
          <ScoreGuide value={rule.rubrics[i]} />
        </section>
      ))}
      <p>{t("method.scale")}</p>
      <p>
        {t("method.tolerance", {
          tolerance: formatNumber(
            rule.tolerance,
            Number.isInteger(rule.tolerance) ? 0 : 1,
          ),
        })}
      </p>
      <p>{t("method.stats")}</p>
    </Drawer>
  );
}

export function Results({ params }) {
  const { data, go } = useApp();
  const [measure, setMeasure] = useState(-1);
  const [detail, setDetail] = useState(null);
  const [method, setMethod] = useState(false);
  const { types } = data;
  if (!types.length)
    return (
      <>
        <PageHead title={t("results.title")} />
        <Empty
          title={t("results.noCrops")}
          action={
            <Button component="a" href="#crops/new">
              {t("crops.add")}
            </Button>
          }
        >
          {t("results.noCropsHint")}
        </Empty>
      </>
    );
  const typeId = types.some((type) => type.id === params.crop)
    ? params.crop
    : (types.find((type) => experimentsFor(data, type.id).length) || types[0]).id;
  const type = types.find((item) => item.id === typeId);
  const versions = rulesFor(data, typeId);
  const used = versions.filter((rule) => ruleInUse(data, rule.id));
  const rule =
    used.find((item) => String(item.version) === params.version) ||
    used[0] ||
    versions[0];
  const ruleExperiments = new Set(
    data.experiments.filter((e) => e.rule_id === rule.id).map((e) => e.id),
  );
  const rulePlants = new Set(
    data.plants
      .filter((p) => ruleExperiments.has(p.experiment_id))
      .map((p) => p.id),
  );
  const observed = new Set(
    data.assessments
      .filter((row) => rulePlants.has(row.plant_id))
      .map((row) => row.stage),
  );
  const stage = stages.includes(params.stage)
    ? params.stage
    : stageOrder.find((item) => observed.has(item)) || stages[0];
  const set = (key, value) =>
    go(
      href("results", null, {
        crop: typeId,
        stage,
        version: used.length > 1 ? String(rule.version) : "",
        [key]: value,
        ...(key === "crop" ? { stage: "", version: "" } : {}),
      }),
      { replace: true },
    );

  const { rows, ranked, difference } = compare(data, rule, stage, measure);
  const overall = measure === -1;
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const assessed = rows.reduce((sum, row) => sum + row.assessed, 0);
  const pending = rows.find((row) => row.assessed < row.total);
  const within = overall && difference != null && difference <= rule.tolerance;
  const gap =
    difference > 0 && difference < 0.05 ? "<" + format(0.1) : format(difference);
  const pair = { a: ranked[0]?.name, b: ranked[1]?.name, gap };
  const outcome = !ranked.length
    ? t("results.noScores")
    : ranked.length === 1
      ? t("results.oneScored")
      : overall
        ? within
          ? t("results.within")
          : t("results.above")
        : t("results.topTwo");
  const explanation = !ranked.length
    ? assessed
      ? t("results.allNa")
      : t("results.first")
    : ranked.length === 1
      ? t("results.second")
      : (difference === 0 ? t("results.tied", pair) : t("results.apart", pair)) +
        " " +
        (overall
          ? t("results.tolerance", {
              tolerance: formatNumber(
                rule.tolerance,
                Number.isInteger(rule.tolerance) ? 0 : 1,
              ),
            })
          : t("results.measureScale"));
  const labels = [t("results.weighted"), ...measureLabels()];
  const selected = rows.find((row) => row.id === detail);
  const scoreLink = (row) =>
    href("score", null, { experiment: row.id, stage });

  return (
    <>
      <PageHead
        title={t("results.title")}
        note={t("results.note", { crop: type.name, stage: stageName(stage) })}
      >
        {rows.length > 0 && (
          <Button component="a" href={scoreLink(pending || rows[0])}>
            {pending ? t("results.scoreNext") : t("results.scoreStage")}
          </Button>
        )}
      </PageHead>

      <div className="filters">
        <NativeSelect
          label={t("results.crop")}
          value={typeId}
          onChange={(e) => set("crop", e.target.value)}
          data={types.map((item) => ({ value: item.id, label: item.name }))}
        />
        <NativeSelect
          label={t("results.stage")}
          value={stage}
          onChange={(e) => set("stage", e.target.value)}
          data={stageOptions(stages)}
        />
        {used.length > 1 && (
          <NativeSelect
            label={t("results.version")}
            value={String(rule.version)}
            onChange={(e) => set("version", e.target.value)}
            data={used.map((item) => ({
              value: String(item.version),
              label: t("common.version", { version: item.version }),
            }))}
          />
        )}
        <Button variant="subtle" onClick={() => setMethod(true)}>
          {t("results.method")}
        </Button>
      </div>

      {!rows.length ? (
        <Empty
          title={t("results.noExperiments", { crop: type.name })}
          action={
            <Button
              component="a"
              href={href("experiments", "new", { crop: typeId })}
            >
              {t("experiments.new")}
            </Button>
          }
        >
          {t("results.noExperimentsHint")}
        </Empty>
      ) : (
        <>
          <section className="verdict" aria-live="polite">
            <h2>{outcome}</h2>
            <p>{explanation}</p>
            <p className="coverage">
              <Meter
                value={total ? (assessed * 100) / total : 0}
                label={t("results.coverage")}
              />
              <span>
                {t("results.assessed", { done: assessed, total })}
              </span>
            </p>
          </section>

          <Panel
            className="ranking"
            title={t("results.compare")}
            action={
              <div className="measure-switch">
                <SegmentedControl
                  className="wide-only"
                  aria-label={t("results.rankBy")}
                  data={labels.map((label, i) => ({
                    value: String(i - 1),
                    label,
                  }))}
                  value={String(measure)}
                  onChange={(value) => setMeasure(Number(value))}
                />
                <NativeSelect
                  className="narrow-only"
                  aria-label={t("results.rankBy")}
                  data={labels.map((label, i) => ({
                    value: String(i - 1),
                    label,
                  }))}
                  value={String(measure)}
                  onChange={(e) => setMeasure(Number(e.target.value))}
                />
              </div>
            }
          >
            <table className="rank-table">
              <thead>
                <tr>
                  <th scope="col">{t("results.colRank")}</th>
                  <th scope="col">{t("results.colExperiment")}</th>
                  <th scope="col">{t("results.colMean")}</th>
                  <th scope="col" className="num">
                    {t("results.colScored")}
                  </th>
                  <th scope="col" className="num">
                    {t("results.colSd")}
                  </th>
                  <th scope="col" className="num">
                    {t("results.colCi")}
                  </th>
                  <th scope="col">
                    <span className="sr-only">{t("results.colAction")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const rank =
                    ranked.findIndex(
                      (item) => format(item.mean) === format(row.mean),
                    ) + 1;
                  return (
                    <tr key={row.id} className={rank === 1 ? "leader" : ""}>
                      <td className="rank">{rank || "–"}</td>
                      <th scope="row">
                        <a href={href("experiments", row.id)}>{row.name}</a>
                        <small>{row.treatment}</small>
                      </th>
                      <td className="mean">
                        <span className="mean-cell">
                        <Meter
                          value={row.mean}
                          strong={rank === 1}
                          label={t("results.meanOf", {
                            name: row.name,
                            mean: format(row.mean),
                          })}
                        />
                        <b className="num">{format(row.mean)}</b>
                        </span>
                      </td>
                      <td className="num" data-label={t("results.colScored")}>
                        {row.n}/{row.total}
                        {row.assessed > row.n && (
                          <small>
                            {t("results.naCount", {
                              count: row.assessed - row.n,
                            })}
                          </small>
                        )}
                      </td>
                      <td className="num" data-label={t("results.colSd")}>
                        {format(row.sd)}
                      </td>
                      <td className="num" data-label={t("results.colCi")}>
                        {row.interval?.map(format).join("–") ?? "—"}
                      </td>
                      <td className="row-action">
                        {row.assessed < row.total ? (
                          <Button
                            size="compact-sm"
                            variant="default"
                            component="a"
                            href={scoreLink(row)}
                          >
                            {t("results.scoreRow")}
                          </Button>
                        ) : (
                          <Button
                            size="compact-sm"
                            variant="subtle"
                            onClick={() => setDetail(row.id)}
                            aria-label={t("results.plantsOf", {
                              name: row.name,
                            })}
                          >
                            {t("results.plants")}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="table-foot">
              {rows.some((row) => row.assessed) &&
                rows.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    className="link"
                    onClick={() => setDetail(row.id)}
                  >
                    {t("results.plantsOf", { name: row.name })}
                  </button>
                ))}
            </p>
          </Panel>
          {selected && (
            <PlantDrawer
              row={selected}
              rule={rule}
              stage={stage}
              close={() => setDetail(null)}
            />
          )}
        </>
      )}
      <MethodDrawer rule={rule} opened={method} close={() => setMethod(false)} />
    </>
  );
}
