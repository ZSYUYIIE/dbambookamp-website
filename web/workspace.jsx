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
} from "lucide-react";
import { anchors, readGuide, measureNames, stages, weighted } from "./model.js";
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
const format = (value) => (value == null ? "—" : value.toFixed(1));
const choices = (items) =>
  items.map((item) => ({ value: item.id, label: item.name }));
const navIcons = {
  analysis: ChartColumn,
  experiments: FlaskConical,
  assessment: NotebookPen,
};

function Header({ view, titles }) {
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
        <nav aria-label="Workspace">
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
                    : "More"}
                </Button>
              </Menu.Target>
              <Menu.Dropdown>{links.slice(3)}</Menu.Dropdown>
            </Menu>
          )}
        </nav>
        <div className="mode">
          <Menu position="bottom-end">
            <Menu.Target>
              <ActionIcon
                className="mobile-menu"
                variant="default"
                aria-label="Navigation"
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
        {row.treatment} · {stage} · {row.assessed} of {row.total} assessed
      </p>
      <TextInput
        my="md"
        label="Find a plant"
        leftSection={<Search size={16} />}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {!visible.length && <p>No matching plant IDs.</p>}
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
                    : "Pending"}
                </span>
              </Accordion.Control>
              <Accordion.Panel>
                {record ? (
                  <>
                    <p>{record.observed}</p>
                    {measureNames(rule).map((name, i) => (
                      <p key={i}>
                        {name} · {record.scores[i] ?? "N/A"}
                      </p>
                    ))}
                    {record.notes && (
                      <p className="field-note">{record.notes}</p>
                    )}
                  </>
                ) : (
                  <Button onClick={() => enter(row.id, stage, plant.id)}>
                    Score {plant.label}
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
          <p className="eyebrow">Bintan · Field trials</p>
          <h1 id="start-title">Choose your first crop</h1>
          <p>
            Start with a template, then adjust the measures and weights before
            you register your plants.
          </p>
          <Button component="a" href="#types" leftSection={<Plus size={16} />}>
            Add a custom crop
          </Button>
        </div>
        <Orchard />
      </div>
      <h2 className="catalog-title">Bintan crop templates</h2>
      <div className="catalog">
        {cropTemplates.map((crop) => (
          <a
            key={crop.id}
            href={"#types?template=" + crop.id}
            aria-label={"Use " + crop.name + " template"}
          >
            <div>
              <h3>{crop.name}</h3>
              {crop.localName !== crop.name && (
                <span lang="id">{crop.localName}</span>
              )}
              <ArrowRight size={19} />
            </div>
            <p>{crop.measures.join(" · ")}</p>
          </a>
        ))}
      </div>
    </section>
  );
}

function ScoreGuide({ value }) {
  const guide = readGuide(value);
  if (guide.legacy)
    return (
      <div className="score-guide">
        <strong>Original guide (0–10)</strong>
        <p>{guide.method}</p>
        <p>Multiply the original score by 10 before entering it here.</p>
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
  const gap = difference > 0 && difference < 0.05 ? "<0.1" : format(difference);
  const labels = ["Weighted score", ...measureNames(rule)];
  if (!rule) return <StartTrial />;
  const within = overall && difference != null && difference <= rule.tolerance;
  const outcome = !ranked.length
    ? "No scores for this measure"
    : ranked.length === 1
      ? "One treatment scored"
      : overall
        ? within
          ? "Within tolerance"
          : "Above tolerance"
        : "Top two scores";
  const explanation = !ranked.length
    ? assessed
      ? "All recorded values for this measure are N/A."
      : "Record the first assessment to see results here."
    : ranked.length === 1
      ? "Score a second treatment to compare results."
      : ranked[0].name +
        " and " +
        ranked[1].name +
        (difference === 0 ? " are tied." : " are " + gap + " points apart.") +
        (overall
          ? " The tolerance is " + rule.tolerance + " points."
          : " This measure uses a 100-point scale.");
  return (
    <>
      <div className="page-title">
        <div>
          <p className="eyebrow">Trial analysis</p>
          <h1>
            {types.find((t) => t.id === typeFilter)?.name} · {stageFilter}
          </h1>
        </div>
        {result.length ? (
          <Button
            onClick={() =>
              enter((pending || result[0]).id, pending ? stageFilter : "")
            }
            leftSection={<Plus size={17} />}
          >
            {pending ? "Score next plant" : "Record assessment"}
          </Button>
        ) : (
          <Button
            component="a"
            href={"#experiments?rule=" + encodeURIComponent(rule.id)}
            leftSection={<Plus size={17} />}
          >
            Create experiment
          </Button>
        )}
      </div>
      <>
        <div className="scope">
          <Select
            label="Plant type"
            searchable
            allowDeselect={false}
            data={choices(types)}
            value={typeFilter}
            onChange={(value) => update("type", value)}
          />
          <Select
            label="Growth stage"
            allowDeselect={false}
            data={stages}
            value={stageFilter}
            onChange={(value) => update("stage", value)}
          />
          <Select
            label="Scoring rule"
            allowDeselect={false}
            data={matchingRules.map((r) => ({
              value: r.id,
              label: "Version " + r.version,
            }))}
            value={rule.id}
            onChange={(value) => update("rule", value)}
          />
          <Button
            variant="subtle"
            leftSection={<Info size={16} />}
            onClick={() => setMethod(true)}
          >
            Scoring method
          </Button>
        </div>
        {!result.length ? (
          <div className="empty ledger setup-empty">
            <h2>No trials under this rule</h2>
            <p>
              Create an experiment with a treatment, dates and plant IDs. Add a
              second treatment under the same rule to compare results.
            </p>
          </div>
        ) : (
          <>
            <section className="ledger">
              <div className="ledger-head">
                <h2>Compare treatments</h2>
                <SegmentedControl
                  aria-label="Rank by"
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
                  <span>Highest mean</span>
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
                      : "No applicable scores"}
                  </small>
                </div>
                <div>
                  <span>Plants assessed</span>
                  <strong>
                    {assessed} / {total}
                  </strong>
                  <Progress
                    aria-label="Assessment coverage"
                    size={6}
                    radius={2}
                    value={total ? (assessed * 100) / total : 0}
                  />
                  <small>
                    {total - assessed} pending · {result.length} trials
                  </small>
                </div>
              </div>
              <div className="rank-list">
                <div className="trial-line column-labels" aria-hidden="true">
                  <span>Experiment</span>
                  <span>Mean / {scale}</span>
                  <span>Scored</span>
                  <span>SD</span>
                  <span>95% CI</span>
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
                        aria-label={"View plants in " + row.name}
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
                          aria-label={row.name + " mean as percent"}
                        />
                        <b>
                          <span className="sr-only">Mean </span>
                          {format(row.mean)}
                          <span className="sr-only"> / {scale}</span>
                        </b>
                      </div>
                      <span>
                        <span className="stat-label">Scored </span>
                        {row.n}/{row.total}
                        {row.assessed > row.n && (
                          <small>{row.assessed - row.n} N/A</small>
                        )}
                      </span>
                      <span>
                        <span className="stat-label">SD </span>
                        {format(row.sd)}
                      </span>
                      <span>
                        <span className="stat-label">95% CI </span>
                        {row.interval?.map(format).join(" – ") ?? "—"}
                      </span>
                      {row.assessed < row.total ? (
                        <Button
                          size="compact-sm"
                          variant="light"
                          onClick={() => enter(row.id, stageFilter)}
                        >
                          Score next
                        </Button>
                      ) : (
                        <Button
                          size="compact-sm"
                          variant="subtle"
                          aria-label={"Details for " + row.name}
                          onClick={() => setDetail(row.id)}
                        >
                          Details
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
          title={<strong>Scoring method · v{rule.version}</strong>}
        >
          {measureNames(rule).map((name, i) => (
            <section className="rubric" key={i}>
              <h3>
                {name} · {rule.weights[i]}%
              </h3>
              <ScoreGuide value={rule.rubrics[i]} />
            </section>
          ))}
          <p>
            All scores use a 100-point scale. N/A redistributes the weight
            across applicable scores. A zero counts.
          </p>
          <p>
            A gap of {rule.tolerance} points or less between the top two
            treatments counts as no practical difference.
          </p>
          <p>
            Sample SD describes variation between plants. The 95% t interval
            estimates the mean assuming independent observations.
          </p>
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
    if (dirty && !window.confirm("Discard unsaved scores and observations?"))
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
        <h1>Score entry</h1>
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
            {plants.length >= 150 ? "150 plant limit" : "Add plant"}
          </Button>
        )}
      </div>
      <Modal
        opened={adding}
        onClose={() => !saving && setAdding(false)}
        title={<strong>Add plant to {experiment.name}</strong>}
        centered
      >
        <form onSubmit={register}>
          <TextInput
            name="label"
            autoComplete="off"
            label="New plant ID"
            data-autofocus
            maxLength={40}
            required
            error={error || undefined}
          />
          <p className="score-hint">
            {plants.length} of 150 plants registered.{" "}
            {dirty
              ? "Save or clear the current entry before adding a plant."
              : "The new plant will be selected for scoring."}
          </p>
          <Button mt="md" type="submit" loading={saving} disabled={dirty}>
            Add and select
          </Button>
        </form>
      </Modal>
      <div className="entry-layout">
        <aside className="roster">
          <div className="roster-title">
            <h2>Plants</h2>
            <span>{plants.length}</span>
          </div>
          <TextInput
            aria-label="Find plant ID"
            leftSection={<Search size={15} />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find plant ID"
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
                  <Check size={17} aria-label="Scored" />
                )}
              </button>
            ))}
            {!visible.length && <p>No matching plants</p>}
          </div>
        </aside>
        <form id="assessment-form" className="ledger entry-form">
          <div className="entry-context">
            <Select
              label="Experiment"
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
              label="Plant ID"
              name="plantId"
              value={plantId}
              onChange={choose}
              searchable
              allowDeselect={false}
              data={plants.map((p) => ({ value: p.id, label: p.label }))}
            />
            <NativeSelect
              label="Growth stage"
              name="stage"
              value={stage}
              onChange={(event) => setStage(event.target.value)}
              required
              data={[{ value: "", label: "Choose stage" }, ...stages]}
            />
            <TextInput
              key={experiment.id}
              type="date"
              label="Assessment date"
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
              {[experiment.site, "Rule v" + rule.version]
                .filter(Boolean)
                .join(" · ")}
            </span>
            {stage && (
              <div className="entry-progress">
                <span>
                  {completed} of {plants.length}{" "}
                  {data.viewer.role === "admin"
                    ? "assessed"
                    : "assessed by you"}
                </span>
                <Progress
                  aria-label="Stage progress"
                  value={(completed * 100) / plants.length}
                  size={5}
                />
              </div>
            )}
          </div>
          {duplicate && (
            <p role="alert">
              Already scored at this stage.{" "}
              {next && (
                <Button
                  variant="subtle"
                  size="compact-sm"
                  onClick={() => choose(next.id)}
                >
                  Next plant · {next.label}
                </Button>
              )}
            </p>
          )}
          <div className="sheet-head">
            <strong>Measure</strong>
            <Button
              aria-expanded={guides}
              onClick={() => setGuides(!guides)}
              size="compact-sm"
              variant="subtle"
              leftSection={<BookOpen size={16} />}
            >
              {guides ? "Hide guides" : "Scoring guides"}
            </Button>
          </div>
          {measureNames(rule).map((name, i) => (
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
                label="N/A"
                aria-label={name + " not applicable"}
                checked={excluded[i]}
                onChange={() =>
                  setExcluded(excluded.map((v, j) => (i === j ? !v : v)))
                }
              />
              {guides && <ScoreGuide value={rule.rubrics[i]} />}
            </div>
          ))}
          <p className="score-hint">
            Use whole numbers from 0 to 100. N/A excludes the measure from the
            score.
          </p>
          <Textarea
            key={"notes" + experiment.id}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            name="notes"
            label="Observations"
            placeholder="Optional field notes"
            maxLength={1500}
            autosize
            minRows={2}
          />
          {recent.length > 0 && (
            <details className="recent-entries">
              <summary>Recent assessments</summary>
              {recent.map((row) => (
                <p key={row.id}>
                  {plantLabels.get(row.plant_id)} · {row.stage} · {row.observed}
                </p>
              ))}
            </details>
          )}
          <div className="form-actions">
            {dirty && (
              <Button variant="subtle" type="button" onClick={resetDraft}>
                Clear
              </Button>
            )}
            <Button type="submit" disabled={duplicate}>
              {stage && next ? "Save and continue" : "Save assessment"}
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
                    <a href="#experiments">Create your first experiment →</a>
                  )}
                {view === "experiments" &&
                  data.experiments.length === 1 &&
                  !data.assessments.length && (
                    <a href="#assessment">Record the first assessment →</a>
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
