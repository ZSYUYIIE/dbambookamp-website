import { useCallback, useEffect, useRef, useState } from "react";
import { Button, MantineProvider, Menu, createTheme } from "@mantine/core";
import "@mantine/core/styles.css";
import "./style.css";
import { errorMessage, lang, languages, setLang, t } from "./i18n.js";
import { backupAge, backupDue } from "./export.js";
import {
  applyPlant,
  applyScore,
  mergeRecords,
  recordsAtVersion,
  sameViewer,
  withSummary,
} from "./data.js";
import { legacyRedirect, parseRoute } from "./route.js";
import { AppContext } from "./ui.jsx";
import { Results } from "./screens/results.jsx";
import { Crop, Crops, EditCrop, Missing, NewCrop } from "./screens/crops.jsx";
import { Experiment, NewExperiment } from "./screens/experiments.jsx";
import { Score } from "./screens/score.jsx";
import { Team } from "./screens/team.jsx";

// Deep field green in place of charcoal; one slight radius everywhere.
const theme = createTheme({
  primaryColor: "forest",
  primaryShade: 8,
  colors: {
    forest: [
      "#eef4f0",
      "#dce8e0",
      "#b8d0c0",
      "#8fb59c",
      "#6a9b7c",
      "#4d8264",
      "#3a6b50",
      "#2a5440",
      "#1f3a2e",
      "#142720",
    ],
  },
  fontFamily: "var(--font-ui)",
  fontFamilyMonospace: "var(--font-mono)",
  headings: { fontFamily: "var(--font-display)", fontWeight: "500" },
  defaultRadius: "xs",
  radius: { xs: "4px", sm: "4px", md: "4px", lg: "4px", xl: "4px" },
  focusRing: "auto",
  cursorType: "pointer",
});

const RETURN = "field-ledger-return";

// Remembers the screen so sign-in comes back to it.
function signIn() {
  sessionStorage.setItem(RETURN, location.hash);
  location.assign("/auth/google");
}

async function signOut(thenSignIn) {
  await fetch("/auth/signout", { method: "POST" }).catch(() => {});
  if (thenSignIn) signIn();
  else location.replace("/");
}

async function request(path, body) {
  let result;
  try {
    result = await fetch(
      "/api/" + path,
      body === undefined
        ? {}
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          },
    );
  } catch {
    // No signal. Browsers word this differently ("Failed to fetch", "Load failed"), so say it
    // plainly; forms keep what was typed, so the person can try again.
    throw Object.assign(new Error(t("errors.offline")), { code: "offline" });
  }
  const payload = await result.json().catch(() => ({}));
  // A save after the session ended keeps the form, so say how to get back in.
  if (result.status === 401 && body !== undefined) {
    throw Object.assign(new Error(t("errors.signed_out")), { code: "sign_in" });
  }
  if (!result.ok) {
    throw Object.assign(new Error(errorMessage(payload)), { code: payload.code, details: payload });
  }
  return payload;
}

// Someone signed in but not registered can ask for access, then check back later.
function AccessRequest({ details }) {
  const [requested, setRequested] = useState(Boolean(details?.requested));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function ask() {
    setBusy(true);
    setError("");
    try {
      const result = await request("access-requests", {});
      // Registered in the meantime: open the app.
      if (result.registered) location.reload();
      else setRequested(true);
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  }
  return (
    <>
      {details?.email && <p>{t("signin.signedInAs", { email: details.email })}</p>}
      {requested ? <p role="status">{t("signin.requested")}</p> : <p>{t("signin.requestNote")}</p>}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {requested ? (
        <Button size="md" onClick={() => location.reload()}>
          {t("signin.check")}
        </Button>
      ) : (
        <Button size="md" onClick={ask} loading={busy}>
          {t("signin.request")}
        </Button>
      )}
      <Button variant="subtle" onClick={() => signOut(true)}>
        {t("signin.other")}
      </Button>
    </>
  );
}

function SignIn({ code, message, details, onLanguage }) {
  const kind = code === "sign_in" ? "signin" : code === "not_registered" ? "other" : "error";
  const failed = new URLSearchParams(location.search).get("signin") === "failed";
  const actions = {
    signin: [t("signin.google"), signIn],
    error: [t("signin.retry"), () => location.reload()],
  };
  const [label, action] = actions[kind] ?? [];
  return (
    <main className="page signin" id="main">
      <div className="signin-card">
        <p className="signin-brand">
          DBamboo Kamp <span>Experiment</span>
        </p>
        <label className="signin-language">
          <span>Bahasa / Language</span>
          <select value={lang} onChange={(event) => onLanguage(event.target.value)}>
            {languages.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <h1>
          {kind === "signin"
            ? t("signin.title")
            : kind === "other"
              ? t("signin.notRegistered")
              : t("signin.problem")}
        </h1>
        <p>{t("signin.description")}</p>
        {kind === "other" ? (
          <AccessRequest details={details} />
        ) : (
          <>
            <p>{kind === "signin" ? t("signin.note") : message}</p>
            {failed && kind === "signin" && (
              <p className="form-error" role="alert">
                {t("signin.failed")}
              </p>
            )}
            <Button size="md" onClick={action}>
              {label}
            </Button>
            {kind === "signin" && <p className="muted">{t("signin.help")}</p>}
          </>
        )}
        <nav aria-label={t("public.information")}>
          <a href="/about">{t("public.about")}</a>
          {" · "}
          <a href="/privacy">{t("public.privacy")}</a>
          {" · "}
          <a href="/terms">{t("public.terms")}</a>
        </nav>
      </div>
    </main>
  );
}

function Header({ data, route, onLanguage }) {
  const admin = data.viewer.role === "admin";
  const links = admin
    ? [
        ["results", t("nav.results")],
        ["crops", t("nav.crops")],
        ["score", t("nav.score")],
      ]
    : [["score", t("nav.score")]];
  const section = route.section === "experiments" ? "crops" : route.section;
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a className="brand" href="#">
          DBamboo Kamp <span>Experiment</span>
        </a>
        <nav className="mainnav" aria-label={t("nav.menu")}>
          {links.map(([key, label]) => (
            <a key={key} href={"#" + key} aria-current={section === key ? "page" : undefined}>
              {label}
            </a>
          ))}
        </nav>
        <Menu position="bottom-end" width={240} withinPortal>
          <Menu.Target>
            <button type="button" className="account" aria-label={t("nav.account")}>
              <span className="account-mark" aria-hidden="true">
                {data.viewer.email[0]}
              </span>
              <span className="account-lang">{lang.toUpperCase()}</span>
            </button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Label>{data.viewer.email}</Menu.Label>
            {admin && (
              <Menu.Item component="a" href="#team">
                {t("nav.team")}
              </Menu.Item>
            )}
            <Menu.Divider />
            <Menu.Label>{t("nav.language")}</Menu.Label>
            {languages.map((item) => (
              <Menu.Item
                key={item.value}
                onClick={() => onLanguage(item.value)}
                aria-current={item.value === lang ? "true" : undefined}
                rightSection={item.value === lang ? "✓" : null}
              >
                {item.label}
              </Menu.Item>
            ))}
            {data.viewer.signOut && (
              <>
                <Menu.Divider />
                <Menu.Item onClick={() => signOut(false)}>{t("nav.signOut")}</Menu.Item>
              </>
            )}
          </Menu.Dropdown>
        </Menu>
      </div>
    </header>
  );
}

function Screen({ route, data }) {
  const { section, id, sub, params } = route;
  const admin = data.viewer.role === "admin";
  if (!admin || section === "score") return <Score params={params} />;
  if (section === "") return data.experiments.length ? <Results params={params} /> : <Crops />;
  if (section === "results") return <Results params={params} />;
  if (section === "crops") {
    if (!id) return <Crops />;
    if (id === "new") return <NewCrop params={params} />;
    if (sub === "scoring") return <EditCrop id={id} />;
    return <Crop id={id} />;
  }
  if (section === "experiments") {
    if (id === "new") return <NewExperiment params={params} />;
    return <Experiment id={id} />;
  }
  if (section === "team") return <Team />;
  return <Missing />;
}

export function App() {
  const [data, setData] = useState(null);
  const [failure, setFailure] = useState(null);
  const [hash, setHash] = useState(location.hash);
  const [notice, setNotice] = useState("");
  const [, setLanguage] = useState(lang);
  const main = useRef(null);

  const current = useRef(null);
  current.current = data;
  const activeHash = useRef(location.hash);
  const navigationGuard = useRef(null);
  const lastLoad = useRef(0);
  const refreshing = useRef(false);
  const loadSequence = useRef(0);

  // The summary is small; plants and scores stay loaded while nothing has changed.
  const load = useCallback(async () => {
    lastLoad.current = Date.now();
    const sequence = ++loadSequence.current;
    try {
      const summary = await request("state");
      if (sequence !== loadSequence.current) return;
      setData((data) => withSummary(data, summary));
      setFailure(null);
    } catch (error) {
      if (sequence !== loadSequence.current) return;
      const message = error.code === "offline" ? t("signin.offline") : error.message;
      setFailure({ code: error.code, message, details: error.details });
    }
  }, []);

  // Only publish records for the same viewer and revision as the summary.
  const ensure = useCallback(async (ids, stage) => {
    const viewer = current.current.viewer;
    let summary;
    for (let attempt = 0; attempt < 2; attempt++) {
      const snapshot = summary ? withSummary(current.current, summary) : current.current;
      if (!sameViewer(viewer, snapshot.viewer)) {
        if (summary) setData((latest) => withSummary(latest, summary));
        return;
      }
      const batches = await recordsAtVersion(snapshot, ids, stage, request);
      if (!sameViewer(viewer, current.current.viewer)) return;
      if (batches && current.current.version <= snapshot.version) {
        setData((latest) => {
          if (!sameViewer(viewer, latest.viewer)) return latest;
          const base = summary ? withSummary(latest, summary) : latest;
          if (base.version !== snapshot.version) return base;
          return batches.reduce(
            (data, [batch, result]) => mergeRecords(data, batch, stage, result),
            base,
          );
        });
        return;
      }
      if (attempt === 0) summary = await request("state");
    }
    throw new Error(t("common.recordsChanged"));
  }, []);

  // Brings in other people's changes without blanking the screen. The summary and the records
  // this tab has open are fetched at the same version and swapped in at once, so open forms
  // and dialogs keep what was typed. Most checks only ask for the version number.
  const refresh = useCallback(async () => {
    const before = current.current;
    if (!before || refreshing.current) return;
    refreshing.current = true;
    try {
      const { version } = await request("version");
      if (version === before.version) return;
      lastLoad.current = Date.now();
      const summary = await request("state");
      let next = withSummary(before, summary);
      if (next.loaded !== before.loaded) {
        // The records were dropped as out of date: load the same ones again before showing.
        const open = new Set(summary.experiments.map((experiment) => experiment.id));
        const groups = new Map();
        for (const key of Object.keys(before.loaded ?? {})) {
          const [id, stage = ""] = key.split("@");
          if (open.has(id)) groups.set(stage, [...(groups.get(stage) ?? []), id]);
        }
        for (const [stage, ids] of groups) {
          const batches = await recordsAtVersion(next, ids, stage || null, request);
          if (!batches) return; // changed again meanwhile; the next check catches up
          next = batches.reduce(
            (data, [batch, result]) => mergeRecords(data, batch, stage || null, result),
            next,
          );
        }
      }
      // Skipped if this tab saved something meanwhile; that save brought its own update.
      setData((latest) => (latest === before ? next : latest));
    } catch {
      // No signal or signed out: the next check or save says so.
    } finally {
      refreshing.current = false;
    }
  }, []);

  useEffect(() => {
    // Back from Google: drop ?signin=… and return to the screen the person started on.
    const back = sessionStorage.getItem(RETURN);
    if (data && (back !== null || location.search)) {
      sessionStorage.removeItem(RETURN);
      history.replaceState(null, "", "/" + (location.hash || back || ""));
      activeHash.current = location.hash;
      setHash(location.hash);
    }
  }, [data]);

  useEffect(() => {
    load();
    // Each screen change also fetches fresh records, so staff see each other's scores.
    const onHash = () => {
      if (location.hash !== activeHash.current && navigationGuard.current?.() === false) {
        history.replaceState(null, "", location.pathname + location.search + activeHash.current);
        return;
      }
      activeHash.current = location.hash;
      setHash(location.hash);
      load();
      setNotice("");
      window.scrollTo({ top: 0 });
      main.current?.focus({ preventScroll: true });
    };
    // Others keep working: check every 30 seconds while this tab is in view, and on return.
    const onVisible = () => document.visibilityState === "visible" && refresh();
    const timer = setInterval(onVisible, 30_000);
    window.addEventListener("hashchange", onHash);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load, refresh]);

  const go = useCallback((target, { replace } = {}) => {
    if (target !== activeHash.current && navigationGuard.current?.() === false) return;
    history[replace ? "replaceState" : "pushState"](null, "", target);
    activeHash.current = target;
    setHash(target);
    window.scrollTo({ top: 0 });
    main.current?.focus({ preventScroll: true });
  }, []);

  const guardNavigation = useCallback((guard) => {
    navigationGuard.current = guard;
    return () => {
      if (navigationGuard.current === guard) navigationGuard.current = null;
    };
  }, []);

  const save = useCallback(
    async (path, body, message) => {
      const viewer = current.current?.viewer;
      let result;
      try {
        result = await request(path, body);
      } catch (error) {
        if (error.code === "assessment_stage_changed") setNotice(error.message);
        if (
          [
            "assessment_changed",
            "assessment_stage_changed",
            "assessment_exists",
            "assessment_invalid",
            "experiment_changed",
            "crop_changed",
            "scores_changed",
          ].includes(error.code)
        ) {
          void refresh();
        }
        throw error;
      }
      const text = typeof message === "function" ? message(result) : message;
      if (result.assessment || result.deleted || result.plant) {
        // Scores and plant IDs update in place, so scoring a row of plants does not reload the workspace.
        if (result.version > current.current.version + 1) await load();
        setData((data) => {
          if (!sameViewer(viewer, data.viewer) || result.version !== data.version + 1) return data;
          return result.plant ? applyPlant(data, result) : applyScore(data, result);
        });
        setNotice(text);
        return result;
      }
      try {
        const summary = await request("state");
        setData((data) => withSummary(data, summary));
        setNotice(text);
      } catch (error) {
        setNotice(t("common.reload", { message: text }));
      }
      return result;
    },
    [load, refresh],
  );

  function changeLanguage(code) {
    setLang(code);
    document.querySelector(".skip").textContent = t("app.skip");
    setLanguage(code);
  }

  let route = parseRoute(hash);
  const redirect = legacyRedirect(route);
  if (redirect) {
    history.replaceState(null, "", redirect);
    activeHash.current = redirect;
    route = parseRoute(redirect);
  }

  return (
    <MantineProvider theme={theme}>
      {failure && !data ? (
        <SignIn {...failure} onLanguage={changeLanguage} />
      ) : !data ? (
        <main className="page loading" id="main" aria-busy="true" />
      ) : (
        <AppContext.Provider value={{ data, save, go, request, ensure, guardNavigation }}>
          <Header data={data} route={route} onLanguage={changeLanguage} />
          <main className="page" id="main" tabIndex={-1} ref={main}>
            {notice && (
              <p role="status" className="notice">
                {notice}
                <button
                  type="button"
                  className="notice-close"
                  aria-label={t("common.dismiss")}
                  onClick={() => setNotice("")}
                >
                  ×
                </button>
              </p>
            )}
            {failure?.code === "sign_in" && (
              <p role="alert" className="notice error">
                {t("errors.signed_out")}{" "}
                <button type="button" className="link-button" onClick={signIn}>
                  {t("signin.again")}
                </button>
              </p>
            )}
            {data.requests?.length > 0 && route.section !== "team" && (
              <p role="status" className="notice reminder">
                {t("team.waiting", { count: data.requests.length })}{" "}
                <a href="#team">{t("team.review")}</a>
              </p>
            )}
            {backupDue(data) && route.section !== "team" && (
              <p role="status" className="notice reminder">
                {backupAge(data) === null
                  ? t("backup.never")
                  : t("backup.old", { days: backupAge(data) })}{" "}
                <a href="#team">{t("backup.go")}</a>
              </p>
            )}
            <Screen
              key={[route.section, route.id, route.sub].join("/")}
              route={route}
              data={data}
            />
          </main>
        </AppContext.Provider>
      )}
    </MantineProvider>
  );
}
