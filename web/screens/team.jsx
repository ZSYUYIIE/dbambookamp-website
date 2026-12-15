import { useRef, useState } from "react";
import { Button, TextInput } from "@mantine/core";
import { formatDate, t } from "../i18n.js";
import { dateToday, farmDate } from "../model.js";
import { backupAge, downloadFile, fullBackup, scoresCsv } from "../export.js";
import { ConfirmDelete, PageHead, Panel, useApp } from "../ui.jsx";

function DataCopy() {
  const { data, save, request } = useApp();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [downloadNotice, setDownloadNotice] = useState("");
  const activeExport = useRef(false);
  const age = backupAge(data);
  async function take(kind) {
    if (activeExport.current) return;
    activeExport.current = true;
    setError("");
    setDownloadNotice("");
    setBusy(kind);
    try {
      // Screens only hold the experiments they show, so a copy fetches everything once.
      const [summary, records] = await Promise.all([request("state"), request("records?all=1")]);
      if (summary.version !== records.version) throw new Error(t("backup.changed"));
      const all = { ...summary, ...records };
      const day = dateToday();
      if (kind === "csv") {
        downloadFile(
          "dbamboo-kamp-scores-" + day + ".csv",
          scoresCsv(all),
          "text/csv;charset=utf-8",
        );
        setDownloadNotice(t("backup.csvStarted"));
      } else {
        downloadFile("dbamboo-kamp-backup-" + day + ".json", fullBackup(all), "application/json");
        setDownloadNotice(t("backup.jsonStarted"));
        await save("backups", { kind: "full" }, t("backup.saved"));
      }
    } catch (e) {
      setError(e.message);
    } finally {
      activeExport.current = false;
      setBusy("");
    }
  }
  return (
    <Panel title={t("backup.title")}>
      <div className="stack tight">
        <p>{t("backup.note")}</p>
        <p className="muted">
          {age === null
            ? t("backup.none")
            : t("backup.last", {
                date: formatDate(farmDate(data.backup.at)),
                email: data.backup.by,
              })}
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {downloadNotice && <p role="status">{downloadNotice}</p>}
        <div className="form-actions">
          <Button onClick={() => take("csv")} loading={busy === "csv"} disabled={!!busy}>
            {t("backup.csv")}
          </Button>
          <Button
            variant="default"
            onClick={() => take("json")}
            loading={busy === "json"}
            disabled={!!busy}
          >
            {t("backup.json")}
          </Button>
        </div>
        <p className="muted">{t("backup.keep")}</p>
      </div>
    </Panel>
  );
}

// People who signed in with Google and asked to join.
function Requests() {
  const { data, save } = useApp();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  if (!data.requests?.length) return null;
  async function decide(email, approve) {
    setBusy(email + approve);
    setError("");
    try {
      await save(
        "access-requests/" + (approve ? "approve" : "decline"),
        { email },
        t(approve ? "team.added" : "team.declined", { email }),
      );
    } catch (e) {
      setError(e.message);
    }
    setBusy("");
  }
  return (
    <Panel title={t("team.requests")}>
      <div className="stack tight">
        <p className="muted">{t("team.requestsNote")}</p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <ul className="rows">
          {data.requests.map((item) => (
            <li key={item.email} className="member">
              <span className="row-main">
                <strong>{item.email}</strong>
                <small>
                  {t("team.requestedOn", { date: formatDate(farmDate(item.requested_at)) })}
                </small>
              </span>
              <span className="form-actions">
                <Button
                  size="compact-sm"
                  variant="subtle"
                  color="red"
                  onClick={() => decide(item.email, false)}
                  loading={busy === item.email + false}
                >
                  {t("team.decline")}
                </Button>
                <Button
                  size="compact-sm"
                  onClick={() => decide(item.email, true)}
                  loading={busy === item.email + true}
                >
                  {t("team.approve")}
                </Button>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

export function Team() {
  const { data, save } = useApp();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // The email stays set while the dialog closes, so its title never shows a blank.
  const [removing, setRemoving] = useState({ open: false, email: "" });
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await save(
        "members",
        { email: email.trim().toLowerCase() },
        t("team.added", { email: email.trim().toLowerCase() }),
      );
      setEmail("");
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  }
  return (
    <>
      <PageHead title={t("team.title")} note={t("team.note")} />
      <Requests />
      <div className="split">
        <Panel title={t("team.register")}>
          <form className="stack tight" onSubmit={submit}>
            <TextInput
              type="email"
              label={t("team.email")}
              description={t("team.siteNote")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={254}
              required
            />
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions">
              <Button type="submit" loading={busy}>
                {t("team.submit")}
              </Button>
            </div>
          </form>
        </Panel>
        <Panel title={t("team.accounts")}>
          <ul className="rows">
            {data.members.map((member) => (
              <li key={member.email} className="member">
                <span className="row-main">
                  <strong>{member.email}</strong>
                  <small>{member.role === "admin" ? t("team.admin") : t("team.staff")}</small>
                </span>
                {member.email === data.viewer.email ? (
                  <span className="muted">{t("team.you")}</span>
                ) : member.fixed ? (
                  <span className="muted">{t("team.fixed")}</span>
                ) : (
                  <Button
                    size="compact-sm"
                    variant="subtle"
                    color="red"
                    onClick={() => setRemoving({ open: true, email: member.email })}
                  >
                    {t("team.remove")}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <DataCopy />
      <ConfirmDelete
        opened={removing.open}
        title={t("team.removeConfirm", { email: removing.email })}
        onClose={() => setRemoving({ ...removing, open: false })}
        onConfirm={async () => {
          const { email } = removing;
          await save("members/delete", { email }, t("team.removed", { email }));
          setRemoving({ email, open: false });
        }}
      >
        <p>{t("team.removeBody")}</p>
      </ConfirmDelete>
    </>
  );
}
