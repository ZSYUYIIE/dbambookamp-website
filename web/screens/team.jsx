import { useState } from "react";
import { Button, TextInput } from "@mantine/core";
import { t } from "../i18n.js";
import { ConfirmDelete, PageHead, Panel, useApp } from "../ui.jsx";

export function Team() {
  const { data, save } = useApp();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(null);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await save("members", { email: email.trim().toLowerCase() }, t("team.added", { email: email.trim() }));
      setEmail("");
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  }
  return (
    <>
      <PageHead title={t("team.title")} note={t("team.note")} />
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
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="form-actions">
              <Button type="submit" loading={busy}>{t("team.submit")}</Button>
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
                ) : (
                  <Button size="compact-sm" variant="subtle" color="red" onClick={() => setRemoving(member.email)}>
                    {t("team.remove")}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <ConfirmDelete
        opened={!!removing}
        title={t("team.removeConfirm", { email: removing })}
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          await save("members/delete", { email: removing }, t("team.removed", { email: removing }));
          setRemoving(null);
        }}
      >
        <p>{t("team.removeBody")}</p>
      </ConfirmDelete>
    </>
  );
}
