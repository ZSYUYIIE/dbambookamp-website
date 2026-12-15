import { createContext, useContext, useEffect, useState } from "react";
import { Button, Modal, TextInput } from "@mantine/core";
import { anchors, readGuide } from "./model.js";
import { formatNumber, t } from "./i18n.js";

// Everything a screen needs from the app: records, saving and navigation.
export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export const format = (value) => formatNumber(value, 1);
export const percent = (value) => formatNumber(value, Number.isInteger(value) ? 0 : 1) + "%";

export function PageHead({ trail, title, children, note }) {
  return (
    <div className="page-head">
      <div>
        {trail?.length > 0 && (
          <nav className="trail" aria-label={t("nav.trail")}>
            {trail.map(([label, link]) => (
              <a key={link} href={link}>
                {label}
              </a>
            ))}
          </nav>
        )}
        <h1>{title}</h1>
        {note && <p className="page-note">{note}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className = "" }) {
  return (
    <section className={"panel " + className}>
      {(title || action) && (
        <header className="panel-head">
          {title && <h2>{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

// Plant IDs look like the printed tag on the plant.
export function PlantTag({ label, done }) {
  return (
    <span className={"plant-tag" + (done ? " done" : "")}>
      {label}
      {done && <span className="sr-only"> ({t("score.done")})</span>}
    </span>
  );
}

export function StatusBadge({ status }) {
  return <span className={"status status-" + status}>{t("status." + status)}</span>;
}

export function Stat({ label, children }) {
  return (
    <div className="stat">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function ScoreGuide({ value }) {
  const guide = readGuide(value);
  if (guide.legacy) {
    return (
      <div className="score-guide">
        <strong>{t("guide.legacyTitle")}</strong>
        <p>{guide.method}</p>
        <p>{t("guide.legacyHint")}</p>
      </div>
    );
  }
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

export function Meter({ value, label, strong }) {
  return (
    <span className={"meter" + (strong ? " strong" : "")} role="img" aria-label={label}>
      <span style={{ width: Math.max(0, Math.min(100, value ?? 0)) + "%" }} />
    </span>
  );
}

// Destructive actions name what will be lost. Large deletions ask for the name to be typed.
export function ConfirmDelete({
  opened,
  title,
  children,
  confirmName,
  confirmLabel,
  onClose,
  onConfirm,
}) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready = !confirmName || typed.trim().toLowerCase() === confirmName.trim().toLowerCase();
  // A dialog that stays on the page (Staff access) starts fresh each time it opens.
  useEffect(() => {
    if (!opened) return;
    setTyped("");
    setBusy(false);
    setError("");
  }, [opened]);
  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <Modal
      opened={opened}
      onClose={() => !busy && onClose()}
      title={<span className="drawer-title">{title}</span>}
      centered
    >
      <div className="confirm">
        {children}
        {confirmName && (
          <TextInput
            label={t("delete.typeName", { name: confirmName })}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            data-autofocus
          />
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <Button variant="default" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button color="red" onClick={confirm} disabled={!ready} loading={busy}>
            {confirmLabel ?? t("delete.confirm")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// Shown while a screen's plants and scores load. Mount it in place of the screen until
// isLoaded() is true; it asks for the records once.
export function LoadRecords({ ids, stage }) {
  const { data, ensure } = useApp();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([data.viewer.email, data.viewer.role, data.version, ids, stage]);
  useEffect(() => {
    let live = true;
    setError("");
    ensure(ids, stage).catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [key, attempt]);
  if (error) {
    return (
      <div className="notice error">
        <p role="alert">{error}</p>
        <Button variant="default" onClick={() => setAttempt((n) => n + 1)}>
          {t("common.retry")}
        </Button>
      </div>
    );
  }
  return <div className="loading-records" aria-busy="true" aria-label={t("common.loading")} />;
}
