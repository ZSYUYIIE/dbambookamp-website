import { useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import {
  MantineProvider,
  Button,
  Select,
  SegmentedControl,
  Drawer,
  Menu,
  Modal,
  ActionIcon,
  Progress,
  Accordion,
  Checkbox,
  Textarea,
  TextInput,
  NativeSelect,
  createTheme,
} from "@mantine/core";
import {
  Sprout,
  BookOpen,
  Check,
  ArrowRight,
  Plus,
  Menu as MenuIcon,
  ChevronDown,
  ChartColumn,
  NotebookPen,
  FlaskConical,
  Info,
  Search,
  Languages,
} from "lucide-react";
import { anchors, readGuide, stages, weighted } from "./model.js";
import {
  formatDate,
  formatNumber,
  lang,
  languages,
  measureLabels,
  stageName,
  stageOptions,
  t,
  templateText,
} from "./i18n.js";
import "@mantine/core/styles.css";
import { cropTemplates } from "./templates.js";
import "./style.css";
import "./workspace.css";

const theme = createTheme({
  fontFamily: "system-ui, sans-serif",
  primaryColor: "field",
  primaryShade: 7,
  colors: {
    field: [
      "#f0faf7",
      "#daf3e9",
      "#b4e5d5",
      "#88d5bc",
      "#52bfa1",
      "#329f86",
      "#13816d",
      "#096556",
      "#075446",
      "#063e36",
    ],
  },
  defaultRadius: 6,
});
const format = (value) => formatNumber(value, 1);
const choices = (items) =>
  items.map((item) => ({ value: item.id, label: item.name }));
const navIcons = {
  analysis: ChartColumn,
  experiments: FlaskConical,
  assessment: NotebookPen,
};

function LanguageMenu({ setLanguage }) {
  return (
    <Menu position="bottom-end">
      <Menu.Target>
        <Button
          variant="default"
          className="language"
          leftSection={<Languages size={16} />}
          aria-label={t("nav.language")}
        >
          {lang.toUpperCase()}
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{t("nav.language")}</Menu.Label>
        {languages.map((item) => (
          <Menu.Item
            key={item.value}
            lang={item.value}
            rightSection={lang === item.value ? <Check size={15} /> : null}
            onClick={() => setLanguage(item.value)}
          >
            {item.label}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  );
}

function Header({ view, titles, setLanguage }) {
  const sections = Object.entries(titles);
  const links = sections.map(([key, title]) => (
    <Menu.Item key={key} component="a" href={"#" + key}>
      {title}
    </Menu.Item>
  ));
  return (
    <header className="mast">
      <div className="mast-inner">
        <a className="wordmark" href={"#" + sections[0][0]}>
          <Sprout size={25} />
          DBamboo Kamp Experiment
        </a>
        <nav aria-label={t("nav.workspace")}>
          {sections.slice(0, 3).map(([key, title]) => {
            const Icon = navIcons[key];
            return (
              <a
                key={key}
                href={"#" + key}
                aria-current={view === key ? "page" : undefined}
              >
                <Icon size={17} />
                {title}
              </a>
            );
          })}
          {sections.length > 3 && (
            <Menu position="bottom-start">
              <Menu.Target>
                <Button
                  variant="subtle"
                  color="white"
                  rightSection={<ChevronDown size={14} />}
                >
                  {sections.slice(3).some(([key]) => key === view)
                    ? titles[view]
                    : t("nav.more")}
                </Button>
              </Menu.Target>
              <Menu.Dropdown>{links.slice(3)}</Menu.Dropdown>
            </Menu>
          )}
        </nav>
        <div className="mode">
          <LanguageMenu setLanguage={setLanguage} />
          <Menu position="bottom-end">
            <Menu.Target>
              <ActionIcon
                className="mobile-menu"
                variant="default"
                aria-label={t("nav.menu")}
              >
                <MenuIcon size={19} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>{links}</Menu.Dropdown>
          </Menu>
        </div>
      </div>
    </header>
  );
}

function PlantDrawer({ row, stage, rule, data, close, enter }) {
  const [search, setSearch] = useState("");
  const records = new Map(
    data.assessments
      .filter((a) => a.stage === stage)
      .map((a) => [a.plant_id, a]),
  );
  const plants = data.plants.filter((p) => p.experiment_id === row.id);
  const visible = plants.filter((p) =>
    p.label.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <Drawer
      opened
      onClose={close}
      position="right"
      size="lg"
      title={<strong>{row.name}</strong>}
    >
      <p>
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
        leftSection={<Search size={16} />}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {!visible.length && <p>{t("drawer.none")}</p>}
      <Accordion multiple>
        {visible.map((plant) => {
          const record = records.get(plant.id);
          return (
            <Accordion.Item key={plant.id} value={plant.id}>
              <Accordion.Control>
                <span className="plant-line">
                  <strong>{plant.label}</strong>
                  {record
                    ? format(weighted(record.scores, rule.weights)) + " / 100"
                    : t("common.pending")}
                </span>
              </Accordion.Control>
              <Accordion.Panel>
                {record ? (
                  <>
                    <p>{formatDate(record.observed)}</p>
                    {measureLabels(rule).map((name, i) => (
                      <p key={i}>
                        {name} · {record.scores[i] ?? t("common.na")}
                      </p>
                    ))}
                    {record.notes && (
                      <p className="field-note">{record.notes}</p>
                    )}
                  </>
                ) : (
                  <Button onClick={() => enter(row.id, stage, plant.id)}>
                    {t("drawer.score", { label: plant.label })}
                  </Button>
                )}
              </Accordion.Panel>
            </Accordion.Item>
          );
        })}
      </Accordion>
    </Drawer>
  );
}

function Orchard() {
  return (
    <svg
      className="orchard"
      viewBox="0 0 440 192"
      aria-hidden="true"
      fill="none"
    >
      <circle cx="287" cy="78" r="48" fill="#f3bd66" />
      <path d="M0 136 Q110 40 232 98 T440 66 V192 H0Z" fill="#a3b593" />
      <path d="M0 165 Q96 139 274 99 T440 118 V192 H0Z" fill="#457861" />
      <g stroke="#cfe0b9" strokeWidth="1.4">
        {Array.from({ length: 13 }, (_, i) => (
          <path
            key={i}
            d={`M${65 + i * 31} 192 Q${140 + i * 20} 135 ${358 + i * 9} ${89 + i * 3}`}
          />
        ))}
      </g>
      <path d="M0 114 Q204 82 359 192 H0Z" fill="#164c40" />
      <g stroke="#84af91" strokeWidth="1.4">
        {Array.from({ length: 10 }, (_, i) => (
          <path
            key={i}
            d={`M0 ${116 + i * 8} Q161 ${90 + i * 10} ${346 - i * 32} 192`}
          />
        ))}
      </g>
      {[90, 144, 184].map((x, i) => (
        <g
          key={x}
          transform={`translate(${x},${109 + i * 3}) scale(${[0.7, 1, 0.56][i]})`}
        >
          <path d="M0 0V-57" stroke="#143f35" strokeWidth="5" />
          <path
            d="M0 -15 C-47 -15 -21 -86 0 -86 C23 -86 44 -15 0 -15Z"
            fill="#205646"
          />
          <path
            d="M0 -11V-68 M0 -34L-14 -50 M0 -47L11 -59"
            stroke="#acc69a"
            strokeWidth="2"
          />
        </g>
      ))}
    </svg>
  );
}

function StartTrial() {
  return (
    <section aria-labelledby="start-title">
      <div className="intro">
        <div>
          <p className="eyebrow">{t("start.kicker")}</p>
          <h1 id="start-title">{t("start.title")}</h1>
          <p>{t("start.lead")}</p>
          <Button component="a" href="#types" leftSection={<Plus size={16} />}>
            {t("start.custom")}
          </Button>
        </div>
        <Orchard />
      </div>
      <h2 className="catalog-title">{t("start.catalog")}</h2>
      <div className="catalog">
        {cropTemplates.map((crop) => {
          const text = templateText(crop);
          return (
            <a
              key={crop.id}
              href={"#types?template=" + crop.id}
              aria-label={t("start.useTemplate", { name: text.name })}
            >
              <div>
                <h3>{text.name}</h3>
                {text.otherName !== text.name && (
                  <span lang={lang === "id" ? "en" : "id"}>
                    {text.otherName}
                  </span>
                )}
                <ArrowRight size={19} />
              </div>
              <p>{text.measures.join(" · ")}</p>
            </a>
          );
        })}
      </div>
    </section>
  );
}

function ScoreGuide({ value }) {
  const guide = readGuide(value);
  if (guide.legacy)
    return (
      <div className="score-guide">
        <strong>{t("guide.legacyTitle")}</strong>
        <p>{guide.method}</p>
        <p>{t("guide.legacyHint")}</p>
      </div>
    );
  return (
    <div className="score-guide">
      {guide.method && <p>{guide.method}</p>}
      <dl>
        {anchors.map((score) => (
          <div key={score}>
            <dt>{score}</dt>
            <dd>{guide[score]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Analysis({ comparison, data, filters, update, enter }) {
  const [detail, setDetail] = useState(null);
  const [method, setMethod] = useState(false);
  const { types, matchingRules, rule, result, ranked, difference } = comparison;
  const { typeFilter, stageFilter, measure } = filters;
  const overall = measure === -1;
  const scale = 100;
  const selected = result.find((row) => row.id === detail);
  const total = result.reduce((sum, row) => sum + row.total, 0);
  const assessed = result.reduce((sum, row) => sum + row.assessed, 0);
  const pending = result.find((row) => row.assessed < row.total);
  const gap =
    difference > 0 && difference < 0.05 ? "<" + format(0.1) : format(difference);
  if (!rule) return <StartTrial />;
  const labels = [t("analysis.weighted"), ...measureLabels(rule)];
  const within = overall && difference != null && difference <= rule.tolerance;
  const outcome = !ranked.length
    ? t("analysis.noScores")
    : ranked.length === 1
      ? t("analysis.oneScored")
      : overall
        ? within
          ? t("analysis.within")
          : t("analysis.above")
        : t("analysis.topTwo");
  const pair = { a: ranked[0]?.name, b: ranked[1]?.name, gap };
  const explanation = !ranked.length
    ? assessed
      ? t("analysis.allNa")
      : t("analysis.first")
    : ranked.length === 1
      ? t("analysis.second")
      : (difference === 0
          ? t("analysis.tied", pair)
          : t("analysis.apart", pair)) +
        " " +
        (overall
          ? t("analysis.tolerance", {
              tolerance: formatNumber(
                rule.tolerance,
                Number.isInteger(rule.tolerance) ? 0 : 1,
              ),
            })
          : t("analysis.measureScale"));
  return (
    <>
      <div className="page-title">
        <div>
          <p className="eyebrow">{t("analysis.kicker")}</p>
          <h1>
            {types.find((type) => type.id === typeFilter)?.name} ·{" "}
            {stageName(stageFilter)}
          </h1>
        </div>
        {result.length ? (
          <Button
            onClick={() =>
              enter((pending || result[0]).id, pending ? stageFilter : "")
            }
            leftSection={<Plus size={17} />}
          >
            {pending
              ? t("analysis.scoreNextPlant")
              : t("analysis.recordAssessment")}
          </Button>
        ) : (
          <Button
            component="a"
            href={"#experiments?rule=" + encodeURIComponent(rule.id)}
            leftSection={<Plus size={17} />}
          >
            {t("analysis.createExperiment")}
          </Button>
        )}
      </div>
      <>
        <div className="scope">
          <Select
            label={t("analysis.plantType")}
            searchable
            allowDeselect={false}
            data={choices(types)}
            value={typeFilter}
            onChange={(value) => update("type", value)}
          />
          <Select
            label={t("analysis.stage")}
            allowDeselect={false}
            data={stageOptions(stages)}
            value={stageFilter}
            onChange={(value) => update("stage", value)}
          />
          <Select
            label={t("analysis.rule")}
            allowDeselect={false}
            data={matchingRules.map((r) => ({
              value: r.id,
              label: t("common.version", { version: r.version }),
            }))}
            value={rule.id}
            onChange={(value) => update("rule", value)}
          />
          <Button
            variant="subtle"
            leftSection={<Info size={16} />}
            onClick={() => setMethod(true)}
          >
            {t("analysis.method")}
          </Button>
        </div>
        {!result.length ? (
          <div className="empty ledger setup-empty">
            <h2>{t("analysis.noTrials")}</h2>
            <p>{t("analysis.noTrialsHint")}</p>
          </div>
        ) : (
          <>
            <section className="ledger">
              <div className="ledger-head">
                <h2>{t("analysis.compare")}</h2>
                <SegmentedControl
                  aria-label={t("analysis.rankBy")}
                  data={labels.map((label, i) => ({
                    value: String(i - 1),
                    label,
                  }))}
                  value={String(measure)}
                  onChange={(value) => update("measure", Number(value))}
                />
              </div>
              <div className="readout" aria-live="polite">
                <div className="verdict">
                  <strong>{outcome}</strong>
                  <p>{explanation}</p>
                </div>
                <div>
                  <span>{t("analysis.highest")}</span>
                  <strong>
                    {format(ranked[0]?.mean)} / {scale}
                  </strong>
                  <small>
                    {ranked.length
                      ? ranked
                          .filter(
                            (row) =>
                              format(row.mean) === format(ranked[0].mean),
                          )
                          .map((row) => row.name)
                          .join(" · ")
                      : t("analysis.noApplicable")}
                  </small>
                </div>
                <div>
                  <span>{t("analysis.assessed")}</span>
                  <strong>
                    {assessed} / {total}
                  </strong>
                  <Progress
                    aria-label={t("analysis.coverage")}
                    size={6}
                    radius={2}
                    value={total ? (assessed * 100) / total : 0}
                  />
                  <small>
                    {t("analysis.pendingTrials", {
                      pending: total - assessed,
                      trials: result.length,
                    })}
                  </small>
                </div>
              </div>
              <div className="rank-list">
                <div className="trial-line column-labels" aria-hidden="true">
                  <span>{t("analysis.colExperiment")}</span>
                  <span>{t("analysis.colMean")}</span>
                  <span>{t("analysis.colScored")}</span>
                  <span>{t("analysis.colSd")}</span>
                  <span>{t("analysis.colCi")}</span>
                  <span />
                </div>
                {result.map((row) => {
                  const rank =
                    ranked.findIndex(
                      (item) => format(item.mean) === format(row.mean),
                    ) + 1;
                  return (
                    <div key={row.id} className="trial-line trial-row">
                      <button
                        className="trial-name"
                        onClick={() => setDetail(row.id)}
                        aria-label={t("analysis.viewPlants", { name: row.name })}
                      >
                        <span>{rank || "–"}</span>
                        <span>
                          {row.name}
                          <small>
                            {[
                              row.name !== row.treatment && row.treatment,
                              row.site,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </small>
                        </span>
                      </button>
                      <div className="mean">
                        <Progress
                          value={((row.mean ?? 0) * 100) / scale}
                          color={rank === 1 ? "field.7" : "#669785"}
                          size={14}
                          radius={3}
                          aria-label={t("analysis.meanPercent", { name: row.name })}
                        />
                        <b>
                          <span className="sr-only">{t("analysis.mean")} </span>
                          {format(row.mean)}
                          <span className="sr-only"> / {scale}</span>
                        </b>
                      </div>
                      <span>
                        <span className="stat-label">
                          {t("analysis.colScored")}{" "}
                        </span>
                        {row.n}/{row.total}
                        {row.assessed > row.n && (
                          <small>
                            {t("analysis.naCount", {
                              count: row.assessed - row.n,
                            })}
                          </small>
                        )}
                      </span>
                      <span>
                        <span className="stat-label">{t("analysis.colSd")} </span>
                        {format(row.sd)}
                      </span>
                      <span>
                        <span className="stat-label">{t("analysis.colCi")} </span>
                        {row.interval?.map(format).join(" – ") ?? "—"}
                      </span>
                      {row.assessed < row.total ? (
                        <Button
                          size="compact-sm"
                          variant="light"
                          onClick={() => enter(row.id, stageFilter)}
                        >
                          {t("analysis.scoreNext")}
                        </Button>
                      ) : (
                        <Button
                          size="compact-sm"
                          variant="subtle"
                          aria-label={t("analysis.detailsFor", { name: row.name })}
                          onClick={() => setDetail(row.id)}
                        >
                          {t("analysis.details")}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
            {selected && (
              <PlantDrawer
                row={selected}
                rule={rule}
                data={data}
                stage={stageFilter}
                close={() => setDetail(null)}
                enter={enter}
              />
            )}
          </>
        )}
        <Drawer
          opened={method}
          position="right"
          onClose={() => setMethod(false)}
          title={
            <strong>
              {t("analysis.methodTitle", { version: rule.version })}
            </strong>
          }
        >
          {measureLabels(rule).map((name, i) => (
            <section className="rubric" key={i}>
              <h3>
                {name} · {rule.weights[i]}%
              </h3>
              <ScoreGuide value={rule.rubrics[i]} />
            </section>
          ))}
          <p>{t("analysis.methodScale")}</p>
          <p>
            {t("analysis.methodTolerance", {
              tolerance: formatNumber(
                rule.tolerance,
                Number.isInteger(rule.tolerance) ? 0 : 1,
              ),
            })}
          </p>
          <p>{t("analysis.methodStats")}</p>
        </Drawer>
      </>
    </>
  );
}

function Entry({ data, initial, onExperiment, addPlant }) {
  const [experimentId, setExperiment] = useState(initial.experiment);
  const [plantId, setPlant] = useState(initial.plant);
  const [stage, setStage] = useState(initial.stage);
  const [scores, setScores] = useState(["", "", ""]);
  const [excluded, setExcluded] = useState([false, false, false]);
  const experiment = data.experiments.find((item) => item.id === experimentId);
  const plants = data.plants.filter(
    (item) => item.experiment_id === experimentId,
  );
  const rule = data.rules.find((item) => item.id === experiment.rule_id);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [guides, setGuides] = useState(false);
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");
  const dirty =
    scores.some((v) => v !== "") || excluded.some(Boolean) || !!notes;
  const current = plants.find((plant) => plant.id === plantId);
  function resetDraft() {
    if (dirty && !window.confirm(t("entry.discard")))
      return false;
    setNotes("");
    setScores(["", "", ""]);
    setExcluded([false, false, false]);
    return true;
  }
  function choose(id) {
    if (id && id !== plantId && resetDraft()) setPlant(id);
  }
  async function register(event) {
    event.preventDefault();
    if (saving || dirty) return;
    setSaving(true);
    try {
      const id = await addPlant(
        experimentId,
        new FormData(event.currentTarget).get("label"),
      );
      setSearch("");
      setPlant(id);
      setAdding(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }
  const assessedIds = new Set(
    data.assessments
      .filter((row) => row.stage === stage)
      .map((row) => row.plant_id),
  );
  const plantLabels = new Map(plants.map((p) => [p.id, p.label]));
  const recent = data.assessments
    .filter((row) => plantLabels.has(row.plant_id))
    .sort((a, b) =>
      (b.recorded || b.observed).localeCompare(a.recorded || a.observed),
    )
    .slice(0, 6);
  const completed = plants.filter((plant) => assessedIds.has(plant.id)).length;
  const duplicate = assessedIds.has(plantId);
  const visible = plants.filter((p) =>
    p.label.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const next = plants.find((p) => p.id !== plantId && !assessedIds.has(p.id));
  return (
    <div className="scoring">
      <div className="page-title">
        <h1>{t("entry.title")}</h1>
        {data.viewer.role === "admin" && (
          <Button
            variant="outline"
            leftSection={<Plus size={16} />}
            disabled={plants.length >= 150}
            onClick={() => {
              setError("");
              setAdding(true);
            }}
          >
            {plants.length >= 150 ? t("entry.limit") : t("entry.addPlant")}
          </Button>
        )}
      </div>
      <Modal
        opened={adding}
        onClose={() => !saving && setAdding(false)}
        title={<strong>{t("entry.addTo", { name: experiment.name })}</strong>}
        centered
      >
        <form onSubmit={register}>
          <TextInput
            name="label"
            autoComplete="off"
            label={t("entry.newId")}
            data-autofocus
            maxLength={40}
            required
            error={error || undefined}
          />
          <p className="score-hint">
            {t("entry.registered", { count: plants.length })}{" "}
            {dirty ? t("entry.saveFirst") : t("entry.willSelect")}
          </p>
          <Button mt="md" type="submit" loading={saving} disabled={dirty}>
            {t("entry.addSelect")}
          </Button>
        </form>
      </Modal>
      <div className="entry-layout">
        <aside className="roster">
          <div className="roster-title">
            <h2>{t("entry.plants")}</h2>
            <span>{plants.length}</span>
          </div>
          <TextInput
            aria-label={t("entry.findId")}
            leftSection={<Search size={15} />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("entry.findId")}
          />
          <div className="plant-list">
            {visible.map((plant) => (
              <button
                key={plant.id}
                type="button"
                aria-current={plantId === plant.id ? "true" : undefined}
                onClick={() => choose(plant.id)}
              >
                {plant.label}
                {assessedIds.has(plant.id) && (
                  <Check size={17} aria-label={t("entry.scored")} />
                )}
              </button>
            ))}
            {!visible.length && <p>{t("entry.noMatch")}</p>}
          </div>
        </aside>
        <form id="assessment-form" className="ledger entry-form">
          <div className="entry-context">
            <Select
              label={t("entry.experiment")}
              data={choices(data.experiments)}
              value={experimentId}
              searchable
              allowDeselect={false}
              onChange={(value) => {
                if (!value || value === experimentId || !resetDraft()) return;
                setSearch("");
                setExperiment(value);
                onExperiment(value);
                setPlant(data.plants.find((p) => p.experiment_id === value).id);
                setStage("");
              }}
            />

            <Select
              className="mobile-plant"
              label={t("entry.plantId")}
              name="plantId"
              value={plantId}
              onChange={choose}
              searchable
              allowDeselect={false}
              data={plants.map((p) => ({ value: p.id, label: p.label }))}
            />
            <NativeSelect
              label={t("entry.stage")}
              name="stage"
              value={stage}
              onChange={(event) => setStage(event.target.value)}
              required
              data={[
                { value: "", label: t("entry.chooseStage") },
                ...stageOptions(stages),
              ]}
            />
            <TextInput
              key={experiment.id}
              type="date"
              label={t("entry.date")}
              name="observed"
              required
              min={experiment.start}
              max={experiment.end}
              defaultValue={
                initial.today < experiment.start
                  ? experiment.start
                  : initial.today > experiment.end
                    ? experiment.end
                    : initial.today
              }
            />
          </div>
          <div className="plant-heading">
            <h2>{current?.label}</h2>
            <span>
              {[experiment.site, t("entry.ruleVersion", { version: rule.version })]
                .filter(Boolean)
                .join(" · ")}
            </span>
            {stage && (
              <div className="entry-progress">
                <span>
                  {t(
                    data.viewer.role === "admin"
                      ? "entry.progressAdmin"
                      : "entry.progressStaff",
                    { done: completed, total: plants.length },
                  )}
                </span>
                <Progress
                  aria-label={t("entry.stageProgress")}
                  value={(completed * 100) / plants.length}
                  size={5}
                />
              </div>
            )}
          </div>
          {duplicate && (
            <p role="alert">
              {t("entry.duplicate")}{" "}
              {next && (
                <Button
                  variant="subtle"
                  size="compact-sm"
                  onClick={() => choose(next.id)}
                >
                  {t("entry.nextPlant", { label: next.label })}
                </Button>
              )}
            </p>
          )}
          <div className="sheet-head">
            <strong>{t("entry.measure")}</strong>
            <Button
              aria-expanded={guides}
              onClick={() => setGuides(!guides)}
              size="compact-sm"
              variant="subtle"
              leftSection={<BookOpen size={16} />}
            >
              {guides ? t("entry.hideGuides") : t("entry.showGuides")}
            </Button>
          </div>
          {measureLabels(rule).map((name, i) => (
            <div key={i} className="entry-score">
              <label htmlFor={"number-" + i}>{name}</label>
              <div className="number-cell">
                <TextInput
                  type="number"
                  name={"score-" + i}
                  id={"number-" + i}
                  rightSection="/ 100"
                  rightSectionWidth={51}
                  inputMode="numeric"
                  min="0"
                  max="100"
                  step="1"
                  required={!excluded[i]}
                  disabled={excluded[i]}
                  value={scores[i]}
                  onChange={(event) =>
                    setScores(
                      scores.map((v, j) => (i === j ? event.target.value : v)),
                    )
                  }
                />
              </div>
              <Checkbox
                label={t("common.na")}
                aria-label={t("entry.notApplicable", { name })}
                checked={excluded[i]}
                onChange={() =>
                  setExcluded(excluded.map((v, j) => (i === j ? !v : v)))
                }
              />
              {guides && <ScoreGuide value={rule.rubrics[i]} />}
            </div>
          ))}
          <p className="score-hint">
            {t("entry.hint")}
          </p>
          <Textarea
            key={"notes" + experiment.id}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            name="notes"
            label={t("entry.notes")}
            placeholder={t("entry.notesPlaceholder")}
            maxLength={1500}
            autosize
            minRows={2}
          />
          {recent.length > 0 && (
            <details className="recent-entries">
              <summary>{t("entry.recent")}</summary>
              {recent.map((row) => (
                <p key={row.id}>
                  {plantLabels.get(row.plant_id)} · {stageName(row.stage)} ·{" "}
                  {formatDate(row.observed)}
                </p>
              ))}
            </details>
          )}
          <div className="form-actions">
            {dirty && (
              <Button variant="subtle" type="button" onClick={resetDraft}>
                {t("entry.clear")}
              </Button>
            )}
            <Button type="submit" disabled={duplicate}>
              {stage && next ? t("entry.saveContinue") : t("entry.save")}
            </Button>
            <span className="form-message" role="alert" />
          </div>
        </form>
      </div>
    </div>
  );
}

export function mountWorkspace(element) {
  const root = createRoot(element);
  return (props) => {
    const { view, data, notice, legacy, initial, error } = props;
    if (error) {
      flushSync(() =>
        root.render(
          <MantineProvider theme={theme}>
            <main className="workspace" id="main" tabIndex={-1}>
              <p role="alert" className="notice">
                {error}
              </p>
            </main>
          </MantineProvider>,
        ),
      );
      return;
    }
    flushSync(() =>
      root.render(
        <MantineProvider theme={theme}>
          <Header {...props} />
          <main className="workspace" id="main" tabIndex={-1}>
            {notice && (
              <p role="status" className="notice">
                {notice}
                {view === "types" &&
                  data.rules.length === 1 &&
                  !data.experiments.length && (
                    <a href="#experiments">{t("notice.firstExperiment")}</a>
                  )}
                {view === "experiments" &&
                  data.experiments.length === 1 &&
                  !data.assessments.length && (
                    <a href="#assessment">{t("notice.firstAssessment")}</a>
                  )}
              </p>
            )}
            {view === "analysis" ? (
              <Analysis {...props} />
            ) : view === "assessment" && data.experiments.length ? (
              <Entry
                key={data.assessments.length}
                data={data}
                initial={initial}
                onExperiment={props.onExperiment}
                addPlant={props.addPlant}
              />
            ) : (
              <div
                className="legacy"
                dangerouslySetInnerHTML={{ __html: legacy }}
              />
            )}
          </main>
        </MantineProvider>,
      ),
    );
  };
}
