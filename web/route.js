import { comparisonGroupKey } from "./analysis.js";

// Hash routes. Old links from earlier versions redirect to the matching screen.
export function parseRoute(hash) {
  const [path, query = ""] = hash.replace(/^#\/?/, "").split("?");
  const params = Object.fromEntries(new URLSearchParams(query));
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  const [section = "", id = "", sub = ""] = parts;
  return { section, id, sub, params };
}

export function legacyRedirect({ section, id, params }) {
  if (section === "analysis") return "#results";
  if (section === "assessment") return "#score";
  if (section === "templates") return "#crops/new";
  if (section === "types") {
    return params.template
      ? "#crops/new?template=" + encodeURIComponent(params.template)
      : "#crops";
  }
  if (section === "experiments" && !id) return "#crops";
  return null;
}

export function href(section, id, params) {
  const path = [section, id].filter(Boolean).map(encodeURIComponent).join("/");
  const query =
    params && new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString();
  return "#" + path + (query ? "?" + query : "");
}

export const experimentResultsHref = (experiment, rule, stage) =>
  href("results", null, {
    crop: rule.type_id,
    version: String(rule.version),
    group: comparisonGroupKey(experiment.comparison_group),
    stage,
  });
