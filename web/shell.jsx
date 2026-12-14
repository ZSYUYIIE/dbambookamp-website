import { useCallback, useEffect, useRef, useState } from "react";
import { MantineProvider, Menu, createTheme } from "@mantine/core";
import "@mantine/core/styles.css";
import "./style.css";
import { errorMessage, lang, languages, setLang, t } from "./i18n.js";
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
    forest: ["#eef4f0", "#dce8e0", "#b8d0c0", "#8fb59c", "#6a9b7c", "#4d8264", "#3a6b50", "#2a5440", "#1f3a2e", "#142720"],
  },
  fontFamily: "var(--font-ui)",
  fontFamilyMonospace: "var(--font-mono)",
  headings: { fontFamily: "var(--font-display)", fontWeight: "500" },
  defaultRadius: "xs",
  radius: { xs: "4px", sm: "4px", md: "4px", lg: "4px", xl: "4px" },
  focusRing: "auto",
  cursorType: "pointer",
});

async function request(path, body) {
  const result = await fetch("/api/" + path, body === undefined ? {} : {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await result.json().catch(() => ({}));
  if (!result.ok) throw new Error(errorMessage(payload));
  return payload;
}

function Header({ data, route, onLanguage }) {
  const admin = data.viewer.role === "admin";
  const links = admin
    ? [["results", t("nav.results")], ["crops", t("nav.crops")], ["score", t("nav.score")]]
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
              <span className="account-mark" aria-hidden="true">{data.viewer.email[0]}</span>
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
  if (section === "" ) return data.experiments.length ? <Results params={params} /> : <Crops />;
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
  const [failure, setFailure] = useState("");
  const [hash, setHash] = useState(location.hash);
  const [notice, setNotice] = useState("");
  const [, setLanguage] = useState(lang);
  const main = useRef(null);

  const load = useCallback(async () => {
    try {
      setData(await request("state"));
      setFailure("");
    } catch (error) {
      setFailure(error.message);
    }
  }, []);

  useEffect(() => {
    load();
    // Each screen change also fetches fresh records, so staff see each other's scores.
    const onHash = () => {
      setHash(location.hash);
      load();
      setNotice("");
      window.scrollTo({ top: 0 });
      main.current?.focus({ preventScroll: true });
    };
    // Someone else may have scored while this tab was in the background.
    const onVisible = () => document.visibilityState === "visible" && load();
    window.addEventListener("hashchange", onHash);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  const go = useCallback((target, { replace } = {}) => {
    history[replace ? "replaceState" : "pushState"](null, "", target);
    setHash(target);
    window.scrollTo({ top: 0 });
    main.current?.focus({ preventScroll: true });
  }, []);

  const save = useCallback(async (path, body, message) => {
    const result = await request(path, body);
    const text = typeof message === "function" ? message(result) : message;
    try {
      setData(await request("state"));
      setNotice(text);
    } catch (error) {
      setNotice(t("common.reload", { message: text }));
    }
    return result;
  }, []);

  function changeLanguage(code) {
    setLang(code);
    document.querySelector(".skip").textContent = t("app.skip");
    setLanguage(code);
  }

  let route = parseRoute(hash);
  const redirect = legacyRedirect(route);
  if (redirect) {
    history.replaceState(null, "", redirect);
    route = parseRoute(redirect);
  }

  return (
    <MantineProvider theme={theme}>
      {failure && !data ? (
        <main className="page" id="main">
          <p role="alert" className="notice error">{failure}</p>
        </main>
      ) : !data ? (
        <main className="page loading" id="main" aria-busy="true" />
      ) : (
        <AppContext.Provider value={{ data, save, go, request }}>
          <Header data={data} route={route} onLanguage={changeLanguage} />
          <main className="page" id="main" tabIndex={-1} ref={main}>
            {notice && (
              <p role="status" className="notice">
                {notice}
                <button type="button" className="notice-close" aria-label={t("common.dismiss")} onClick={() => setNotice("")}>
                  ×
                </button>
              </p>
            )}
            <Screen key={[route.section, route.id, route.sub].join("/")} route={route} data={data} />
          </main>
        </AppContext.Provider>
      )}
    </MantineProvider>
  );
}
