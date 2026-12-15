import { useEffect, useRef, useState } from "react";
import { Button } from "@mantine/core";
import { clearDraft, readStoredDraft, writeDraft } from "./drafts.js";
import { t } from "./i18n.js";
import { ConfirmDelete, useApp } from "./ui.jsx";

export function useSetupDraft(context, defaults) {
  const { data, guardNavigation } = useApp();
  const key =
    "dbamboo-setup-draft-v1:" + JSON.stringify([data.viewer.email.toLowerCase(), ...context]);
  const [entry, setEntry] = useState(() => {
    const saved = readStoredDraft(key);
    return saved ? { values: saved, status: "saved" } : { values: defaults(), status: "" };
  });
  const current = useRef(entry);

  useEffect(() => {
    const unguard = guardNavigation(
      () => current.current.status !== "failed" || window.confirm(t("setupDraft.leave")),
    );
    const warn = (event) => {
      if (current.current.status !== "failed") return;
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      unguard();
      window.removeEventListener("beforeunload", warn);
    };
  }, [guardNavigation, key]);

  function set(values) {
    const next = typeof values === "function" ? values(current.current.values) : values;
    current.current = { values: next, status: writeDraft(key, next) ? "saved" : "failed" };
    setEntry(current.current);
  }

  function reset(expected = current.current.values) {
    clearDraft(key, expected);
    current.current = { values: defaults(), status: "" };
    setEntry(current.current);
  }

  return { ...entry, set, reset };
}

export function SetupDraftStatus({ status, reset, busy }) {
  const [discarding, setDiscarding] = useState(false);
  if (!status) return null;
  return (
    <div className="draft-status">
      <p role={status === "failed" ? "alert" : "status"}>{t("setupDraft." + status)}</p>
      <Button
        size="compact-sm"
        variant="subtle"
        onClick={() => setDiscarding(true)}
        disabled={busy}
      >
        {t("draft.discard")}
      </Button>
      <ConfirmDelete
        opened={discarding}
        title={t("draft.discardTitle")}
        confirmLabel={t("draft.discard")}
        onClose={() => setDiscarding(false)}
        onConfirm={() => {
          reset();
          setDiscarding(false);
        }}
      >
        <p>{t("setupDraft.discard")}</p>
      </ConfirmDelete>
    </div>
  );
}
