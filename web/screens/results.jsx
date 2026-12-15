import { useState } from "react";
import { Button, Drawer, NativeSelect, SegmentedControl, TextInput } from "@mantine/core";
import { stages, grade, gradeBands, shownScore, weighted } from "../model.js";
import { formatDate, measureDetails, measureLabels, stageName, stageOptions, t } from "../i18n.js";
import {
  experimentsFor,
  isLoaded,
  observedStages,
  plantsFor,
  ruleInUse,
  rulesFor,
} from "../data.js";
import { href } from "../route.js";
import {
  Empty,
  LoadRecords,
  Meter,
  PageHead,
  Panel,
  PlantTag,
  ScoreGuide,
  format,
  percent,
  useApp,
} from "../ui.jsx";

import {
  comparisonGroupKey,
  comparisonGroups,
  compareTreatments,
  treatmentVerdict,
  unassignedGroup,
} from "../analysis.js";

const stageOrder = [...stages].reverse();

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
      <p className="muted">
        {t("chart.stats", {
          n: row.n,
          sd: format(row.sd),
          interval: row.interval?.map(format).join("–") ?? "—",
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
                    {format(shownScore(weighted(record.scores, rule.weights)))}{" "}
                    <Grade score={weighted(record.scores, rule.weights)} />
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
                        {record.scores[i] ?? t("common.na")} <Grade score={record.scores[i]} />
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

function Grade({ score }) {
  const label = grade(score);
  return label ? (
    <span className="grade" aria-label={t("chart.grade", { grade: label })}>
      {label}
    </span>
  ) : null;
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
          {measureDetails(rule)[i] && <p className="measure-detail">{measureDetails(rule)[i]}</p>}
          <ScoreGuide value={rule.rubrics[i]} />
        </section>
      ))}
      <p>{t("method.scale")}</p>
      <p>{t("method.verdict")}</p>
      <p>{t("method.grades")}</p>
      <ul className="grade-bands">
        {gradeBands.map(([minimum, label], i) => (
          <li key={label}>
            <b>{label}</b> {minimum}–{i ? "<" + gradeBands[i - 1][0] : "100"}
          </li>
        ))}
      </ul>
      <p>{t("method.exploratory")}</p>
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
  if (!types.length) {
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
  }
  const typeId = types.some((type) => type.id === params.crop)
    ? params.crop
    : (types.find((type) => experimentsFor(data, type.id).length) || types[0]).id;
  const type = types.find((item) => item.id === typeId);
  const versions = rulesFor(data, typeId);
  const used = versions.filter((rule) => ruleInUse(data, rule.id));
  const rule =
    used.find((item) => String(item.version) === params.version) || used[0] || versions[0];
  const experiments = data.experiments.filter((experiment) => experiment.rule_id === rule.id);
  const groups = comparisonGroups(experiments);
  const group = groups.find((item) => item.key === params.group) ?? groups[0];
  const groupKey = group?.key ?? unassignedGroup;
  const grouped = groupKey !== unassignedGroup;
  const ruleExperiments = experiments
    .filter((e) => comparisonGroupKey(e.comparison_group) === groupKey)
    .map((e) => e.id);
  const observed = observedStages(data, ruleExperiments);
  const stage = stages.includes(params.stage)
    ? params.stage
    : stageOrder.find((item) => observed.has(item)) || stages[0];
  const set = (key, value) =>
    go(
      href("results", null, {
        crop: typeId,
        stage,
        version: String(rule.version),
        group: groupKey,
        [key]: value,
        ...(key === "crop" ? { version: "" } : {}),
        ...(["crop", "group", "version"].includes(key) ? { stage: "" } : {}),
        ...(["crop", "version"].includes(key) ? { group: "" } : {}),
      }),
      { replace: true },
    );

  // Only the selected scoring version, comparison group and stage are loaded.
  if (!ruleExperiments.every((id) => isLoaded(data, id, stage))) {
    return <LoadRecords ids={ruleExperiments} stage={stage} />;
  }
  const rows = compareTreatments(data, rule, stage, measure, groupKey);
  const ranked = rows.filter((row) => row.n);
  const verdict = treatmentVerdict(rows);
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const assessed = rows.reduce((sum, row) => sum + row.assessed, 0);
  const pending = rows.find((row) => row.assessed < row.total);
  const outcome = !ranked.length
    ? t("results.noScores")
    : ranked.length === 1
      ? t("results.oneScored")
      : verdict.reason === "incomplete"
        ? t("verdict.incompleteTitle", { name: ranked[0].name })
        : verdict.reason === "winner"
          ? t("verdict.winner", { name: ranked[0].name })
          : t("verdict.close");
  const explanation = !ranked.length
    ? t(assessed ? "results.allNa" : "results.first")
    : t("verdict." + (verdict.reason === "winner" ? "winnerReason" : verdict.reason), {
        a: ranked[0]?.name,
        b: ranked[1]?.name,
        gap: format(verdict.difference),
        interval: verdict.interval?.map(format).join("–"),
      });
  const labels = [t("results.weighted"), ...measureLabels()];
  const selected = rows.find((row) => row.id === detail);
  const scoreLink = (row) => href("score", null, { experiment: row.id, stage });

  return (
    <>
      <PageHead
        title={t("results.title")}
        note={t(grouped ? "results.note" : "results.individualNote", {
          crop: type.name,
          stage: stageName(stage),
        })}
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
        {!!groups.length && (
          <NativeSelect
            label={t("experiments.group")}
            value={groupKey}
            onChange={(e) => set("group", e.target.value)}
            data={groups.map((item) => ({
              value: item.key,
              label: t("results.groupOption", {
                name: item.name || t("results.ungrouped"),
                count: item.count,
              }),
            }))}
          />
        )}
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

      {used.length > 1 && (
        <p className="version-notice" role="note">
          {t("results.versionNotice", { version: rule.version })}{" "}
          {used.map((item) => (
            <a
              key={item.id}
              href={href("results", null, { crop: typeId, stage, version: String(item.version) })}
            >
              {t("common.version", { version: item.version })} (
              {experimentsFor(data, typeId).filter((e) => e.rule_id === item.id).length}){" "}
            </a>
          ))}
        </p>
      )}
      {rows.length > 0 && !grouped && (
        <p className="version-notice">{t("results.ungroupedHint")}</p>
      )}
      {grouped && (
        <p>
          <a
            href={href("experiments", "new", {
              crop: typeId,
              version: String(rule.version),
              group: groupKey,
            })}
          >
            {t("results.addToGroup")}
          </a>
        </p>
      )}
      {!rows.length ? (
        <Empty
          title={t("results.noExperiments", { crop: type.name })}
          action={
            <Button component="a" href={href("experiments", "new", { crop: typeId })}>
              {t("experiments.new")}
            </Button>
          }
        >
          {t("results.noExperimentsHint")}
        </Empty>
      ) : (
        <>
          <section className="verdict" aria-live="polite">
            {grouped && (
              <>
                <h2>{outcome}</h2>
                <p>{explanation}</p>
                {ranked.length > 1 && <p>{t("verdict.scope")}</p>}
              </>
            )}
            <p className="coverage">
              <Meter value={total ? (assessed * 100) / total : 0} label={t("results.coverage")} />
              <span>{t("results.assessed", { done: assessed, total })}</span>
            </p>
          </section>

          <Panel
            className="ranking"
            title={t(grouped ? "results.compare" : "results.individual")}
            action={
              <div className="measure-switch">
                <SegmentedControl
                  className="wide-only"
                  aria-label={t(grouped ? "results.rankBy" : "results.measure")}
                  data={labels.map((label, i) => ({
                    value: String(i - 1),
                    label,
                  }))}
                  value={String(measure)}
                  onChange={(value) => setMeasure(Number(value))}
                />
                <NativeSelect
                  className="narrow-only"
                  aria-label={t(grouped ? "results.rankBy" : "results.measure")}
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
            <p className="chart-legend">{t("chart.legend")}</p>
            <div className="chart-axis" aria-hidden="true">
              {[0, 25, 50, 75, 100].map((n) => (
                <span key={n}>{n}</span>
              ))}
            </div>
            <ol
              className="treatment-chart"
              aria-label={t(grouped ? "results.compare" : "results.individual")}
            >
              {rows.map((row) => (
                <li className="treatment-row" key={row.id}>
                  <div className="chart-heading">
                    <div>
                      <a href={href("experiments", row.id)}>{row.name}</a>
                      <p className="muted">{row.treatment}</p>
                    </div>
                    <span className="chart-score num">
                      {format(shownScore(row.mean))} <Grade score={row.mean} />
                    </span>
                  </div>
                  {row.mean !== null ? (
                    <div
                      className="chart-track"
                      role="img"
                      aria-label={t("chart.description", {
                        mean: format(shownScore(row.mean)),
                        grade: grade(row.mean),
                        interval: row.interval?.map(format).join("–") ?? t("chart.unavailable"),
                      })}
                    >
                      <span className="chart-bar" style={{ width: row.mean + "%" }} />
                      {row.interval && (
                        <span
                          className="chart-interval"
                          style={{
                            left: Math.max(0, row.interval[0]) + "%",
                            width:
                              Math.min(100, row.interval[1]) - Math.max(0, row.interval[0]) + "%",
                          }}
                        />
                      )}
                      <span className="chart-mean" style={{ left: row.mean + "%" }} />
                    </div>
                  ) : (
                    <p className="muted">{t("chart.unscored")}</p>
                  )}
                  <div className="chart-footer">
                    <p className="muted">
                      {t("chart.stats", {
                        n: row.n,
                        sd: format(row.sd),
                        interval: row.interval?.map(format).join("–") ?? "—",
                      })}
                      {row.assessed > row.n && (
                        <> · {t("results.naCount", { count: row.assessed - row.n })}</>
                      )}
                      {row.total > row.assessed && (
                        <> · {t("chart.pending", { count: row.total - row.assessed })}</>
                      )}
                    </p>
                    <div className="chart-actions">
                      <Button
                        size="compact-sm"
                        variant="subtle"
                        onClick={() => setDetail(row.id)}
                        aria-label={t("results.plantsOf", { name: row.name })}
                      >
                        {t("results.plants")}
                      </Button>
                      {row.assessed < row.total && (
                        <Button
                          size="compact-sm"
                          variant="default"
                          component="a"
                          href={scoreLink(row)}
                        >
                          {t("results.scoreRow")}
                        </Button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
          {selected && (
            <PlantDrawer row={selected} rule={rule} stage={stage} close={() => setDetail(null)} />
          )}
        </>
      )}
      <MethodDrawer rule={rule} opened={method} close={() => setMethod(false)} />
    </>
  );
}
