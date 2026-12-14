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
  Plus,
  Menu as MenuIcon,
  ChevronDown,
  ChartColumn,
  NotebookPen,
  FlaskConical,
  Info,
  Search,
} from "lucide-react";
import { measureNames, stages, weighted } from "./model.js";
import "@mantine/core/styles.css";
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
  defaultRadius: "md",
});
const format = (value) => (value == null ? "—" : value.toFixed(1));
const choices = (items) =>
  items.map((item) => ({ value: item.id, label: item.name }));
const navIcons = [ChartColumn, FlaskConical, NotebookPen];

function Header({ view, titles, demo, canSwitch, changeMode }) {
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
          Field Ledger
        </a>
        <nav aria-label="Workspace">
          {sections.slice(0, 3).map(([key, title], i) => {
            const Icon = navIcons[i];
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
                  color="dark"
                  rightSection={<ChevronDown size={14} />}
                >
                  More
                </Button>
              </Menu.Target>
              <Menu.Dropdown>{links.slice(3)}</Menu.Dropdown>
            </Menu>
          )}
        </nav>
        <div className="mode">
          {canSwitch ? (
            <Menu position="bottom-end">
              <Menu.Target>
                <Button
                  id="switch-mode"
                  color={demo ? "yellow" : "field"}
                  variant="light"
                  rightSection={<ChevronDown size={14} />}
                >
                  {demo ? "Sample data" : "Workspace"}
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item onClick={changeMode}>
                  {demo ? "Open workspace" : "View sample data"}
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          ) : (
            demo && "Sample data"
          )}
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

function Analysis({ comparison, data, filters, update, enter }) {
  const [detail, setDetail] = useState(null);
  const [method, setMethod] = useState(false);
  const { types, matchingRules, rule, result, ranked, difference } = comparison;
  const { typeFilter, stageFilter, measure } = filters;
  const overall = measure === -1;
  const scale = overall ? 100 : 10;
  const selected = result.find((row) => row.id === detail);
  const total = result.reduce((sum, row) => sum + row.total, 0);
  const assessed = result.reduce((sum, row) => sum + row.assessed, 0);
  const pending = result.find((row) => row.assessed < row.total);
  const gap = difference > 0 && difference < 0.05 ? "<0.1" : format(difference);
  const labels = ["Weighted score", ...measureNames(rule)];
  const outcome =
    difference == null
      ? "Two scored experiments needed"
      : overall
        ? difference <= rule.tolerance
          ? "Within tolerance"
          : "Above tolerance"
        : labels[measure + 1] + " score gap";
  return (
    <>
      <div className="page-title">
        <h1>Trial analysis</h1>
        {result.length ? (
          <Button
            onClick={() =>
              enter((pending || result[0]).id, pending ? stageFilter : "")
            }
            leftSection={<Plus size={17} />}
          >
            Record assessment
          </Button>
        ) : (
          <Button
            component="a"
            href={rule ? "#experiments" : "#types"}
            leftSection={<Plus size={17} />}
          >
            {rule ? "Create experiment" : "Add plant type"}
          </Button>
        )}
      </div>
      {!rule ? (
        <p>Set up your first plant type to compare treatments.</p>
      ) : (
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
            <div className="empty">
              <h2>No trials under this rule</h2>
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
                  <div>
                    <span>{outcome}</span>
                    <strong>
                      {gap} {overall ? "pts" : "/ 10"}
                    </strong>
                    <small>
                      {overall
                        ? "Top two gap · " + rule.tolerance + " pt threshold"
                        : "Top two means · unweighted"}
                    </small>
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
                            color={rank === 1 ? "field.7" : "field.5"}
                            size={13}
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
                <p className="legend">
                  Scored counts exclude N/A for the selected measure. SD and 95%
                  confidence intervals require two or more scores.
                </p>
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
                <p>{rule.rubrics[i]}</p>
              </section>
            ))}
            <p>
              Each plant’s weighted mean is scaled to 100. N/A redistributes the
              weight across applicable scores. A zero counts.
            </p>
            <p>
              Equal displayed means share a rank. The gap uses unrounded means.
              A weighted gap of {rule.tolerance} points or less is within
              practical tolerance.
            </p>
            <p>
              Sample SD describes variation between plants. The 95% t interval
              estimates the mean assuming independent observations.
            </p>
          </Drawer>
        </>
      )}
    </>
  );
}

function Entry({ data, initial, onExperiment }) {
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
  const recent = data.assessments
    .filter((row) => plants.some((p) => p.id === row.plant_id))
    .sort((a, b) =>
      (b.recorded || b.observed).localeCompare(a.recorded || a.observed),
    )
    .slice(0, 6);
  const duplicate = data.assessments.some(
    (row) => row.plant_id === plantId && row.stage === stage,
  );
  return (
    <>
      <div className="page-title">
        <h1>Record assessment</h1>
      </div>
      <div className="entry-layout">
        <form id="assessment-form" className="ledger entry-form">
          <Select
            label="Experiment"
            data={choices(data.experiments)}
            value={experimentId}
            searchable
            allowDeselect={false}
            onChange={(value) => {
              setExperiment(value);
              onExperiment(value);
              setPlant(data.plants.find((p) => p.experiment_id === value).id);
              setStage("");
              setScores(["", "", ""]);
              setExcluded([false, false, false]);
            }}
          />
          <div className="entry-fields">
            <Select
              label="Plant ID"
              name="plantId"
              value={plantId}
              onChange={setPlant}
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
          {duplicate && (
            <p role="alert">
              This plant already has a score for this stage. Choose another
              plant or stage.
            </p>
          )}
          {measureNames(rule).map((name, i) => (
            <div key={i} className="entry-score">
              <TextInput
                type="number"
                name={"score-" + i}
                label={name + " / 10"}
                inputMode="decimal"
                min="0"
                max="10"
                step="any"
                required={!excluded[i]}
                disabled={excluded[i]}
                value={scores[i]}
                onChange={(event) =>
                  setScores(
                    scores.map((v, j) => (i === j ? event.target.value : v)),
                  )
                }
              />
              <Checkbox
                label="N/A"
                aria-label={name + " not applicable"}
                checked={excluded[i]}
                onChange={() =>
                  setExcluded(excluded.map((v, j) => (i === j ? !v : v)))
                }
              />
              <p>{rule.rubrics[i]}</p>
            </div>
          ))}
          <Textarea
            key={"notes" + experiment.id}
            name="notes"
            label="Observations"
            placeholder="Optional field notes"
            maxLength={1500}
            autosize
            minRows={2}
          />
          <div className="form-actions">
            <Button type="submit" disabled={duplicate}>
              Save assessment
            </Button>
            <span className="form-message" role="alert" />
          </div>
        </form>
        <aside className="entry-aside">
          <h2>{experiment.name}</h2>
          <p>
            {experiment.site} · Rule v{rule.version}
          </p>
          <p>
            {experiment.start} – {experiment.end}
          </p>
          <h3>Recent assessments</h3>
          {recent.length ? (
            recent.map((row) => (
              <p key={row.id}>
                {plants.find((p) => p.id === row.plant_id).label} · {row.stage}
                <small>{row.observed}</small>
              </p>
            ))
          ) : (
            <p>No entries yet.</p>
          )}
        </aside>
      </div>
    </>
  );
}

export function mountWorkspace(element) {
  const root = createRoot(element);
  return (props) => {
    const { view, data, notice, legacy, initial } = props;
    flushSync(() =>
      root.render(
        <MantineProvider theme={theme}>
          <Header {...props} />
          <main className="workspace" id="main" tabIndex={-1}>
            {notice && (
              <p role="status" className="notice">
                {notice}
              </p>
            )}
            {view === "analysis" ? (
              <Analysis {...props} />
            ) : view === "assessment" && data.experiments.length ? (
              <Entry
                key={data.assessments.length + ":" + props.demo}
                data={data}
                initial={initial}
                onExperiment={props.onExperiment}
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
