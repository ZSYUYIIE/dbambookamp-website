// Plants in an experiment: typing plant IDs, adding more, and renaming or removing one.
import { useState } from "react";
import { Button, Modal, SegmentedControl, TextInput, Textarea } from "@mantine/core";
import { maxPlants, plantRange, splitLabels } from "../model.js";
import { formatDate, stageName, t } from "../i18n.js";
import { href } from "../route.js";
import { ConfirmDelete, useApp } from "../ui.jsx";

// Plants can be typed as a numbered range (B-01 … B-40) or pasted as a list.
export function PlantInput({ value, onChange, taken = [] }) {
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
  value.mode === "range" ? plantRange(value.prefix, value.from, value.to) : splitLabels(value.list);
export const emptyPlants = { mode: "range", prefix: "", from: "1", to: "20", list: "" };

// Renaming a plant, shared by the plant sheet (Experiments) and the Rename button (Score).
function useRename(plant, close) {
  const { save } = useApp();
  const [label, setLabel] = useState(plant.label);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function rename(event) {
    event.preventDefault();
    if (label.trim() === plant.label) return close();
    setBusy(true);
    setError("");
    try {
      await save(
        "plants/update",
        { id: plant.id, label },
        t("plants.renamed", { label: label.trim() }),
      );
      close();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return { label, setLabel, error, busy, rename };
}

export function AddPlants({ experiment, existing, close }) {
  const { save } = useApp();
  const taken = existing.map((plant) => plant.label);
  const [plants, setPlants] = useState({
    ...emptyPlants,
    from: String(existing.length + 1),
    to: String(existing.length + 5),
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const labels = plantLabels(plants);
  const lower = new Set(taken.map((label) => label.toLowerCase()));
  const clash = labels.some((label) => lower.has(label.toLowerCase()));
  async function submit(event) {
    event.preventDefault();
    if (!labels.length) return setError(t("errors.plant_count", { max: maxPlants }));
    setBusy(true);
    setError("");
    try {
      await save(
        "plants",
        { experimentId: experiment.id, labels },
        t("plants.added", { count: labels.length }),
      );
      close();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <Modal
      opened
      onClose={() => !busy && close()}
      title={<span className="drawer-title">{t("plants.addTitle")}</span>}
      centered
    >
      <form className="stack tight" onSubmit={submit}>
        <p className="hint">
          {t("plants.room", { count: existing.length, room: maxPlants - existing.length })}
        </p>
        <PlantInput value={plants} onChange={setPlants} taken={taken} />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <Button variant="default" onClick={close} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" loading={busy} disabled={!labels.length || clash}>
            {t("plants.addCount", { count: labels.length })}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// One plant: rename it, see its scores, or remove it.
export function PlantSheet({ plant, experiment, close }) {
  const { data, save } = useApp();
  const { label, setLabel, error, busy, rename } = useRename(plant, close);
  const [deleting, setDeleting] = useState(false);
  const records = data.assessments.filter((row) => row.plant_id === plant.id);
  return (
    <>
      <Modal
        opened={!deleting}
        onClose={() => !busy && close()}
        title={
          <span className="drawer-title">{t("plants.sheetTitle", { label: plant.label })}</span>
        }
        centered
      >
        <form className="stack tight" onSubmit={rename}>
          <TextInput
            label={t("plants.label")}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            maxLength={40}
            required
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
              {t("plants.rename")}
            </Button>
          </div>
        </form>
        <h3 className="sheet-heading">{t("plants.scores")}</h3>
        {records.length ? (
          <ul className="mini-rows">
            {records.map((row) => (
              <li key={row.id}>
                <span>{stageName(row.stage)}</span>
                <span className="muted">{formatDate(row.observed)}</span>
                <a
                  href={href("score", null, {
                    experiment: experiment.id,
                    stage: row.stage,
                    plant: plant.id,
                  })}
                >
                  {t("common.open")}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t("plants.noScores")}</p>
        )}
        <div className="sheet-danger">
          <Button color="red" variant="subtle" onClick={() => setDeleting(true)}>
            {t("plants.delete")}
          </Button>
        </div>
      </Modal>
      <ConfirmDelete
        opened={deleting}
        title={t("plants.deleteConfirm", { label: plant.label })}
        onClose={() => setDeleting(false)}
        onConfirm={async () => {
          await save(
            "plants/delete",
            { id: plant.id },
            t("plants.deleted", { label: plant.label }),
          );
          close();
        }}
      >
        <p>
          {records.length
            ? t("plants.deleteWithScores", { count: records.length })
            : t("plants.deleteEmpty")}
        </p>
      </ConfirmDelete>
    </>
  );
}

// Anyone scoring can correct a plant ID, for example when the tag in the field differs.
export function RenamePlant({ plant, close }) {
  const { label, setLabel, error, busy, rename } = useRename(plant, close);
  return (
    <Modal
      opened
      onClose={() => !busy && close()}
      title={
        <span className="drawer-title">{t("plants.renameTitle", { label: plant.label })}</span>
      }
      centered
    >
      <form className="stack tight" onSubmit={rename}>
        <TextInput
          label={t("plants.label")}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={40}
          required
          data-autofocus
        />
        <p className="hint">{t("plants.renameHint")}</p>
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
            {t("plants.rename")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
