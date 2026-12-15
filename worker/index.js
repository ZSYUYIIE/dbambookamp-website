// The Cloudflare Worker: every request to the app starts here.
//
//   access.js       sign-in checks, administrators, rate limits, asking for access
//   load.js         what screens load (GET /api/state and /api/records)
//   crops.js        crops and their scoring versions
//   experiments.js  experiments
//   plants.js       plants in an experiment
//   scores.js       scores
//   team.js         staff access, access requests and data copies
//   session.js      Google sign-in and the session cookie
//   db.js, http.js  shared helpers
import { assets } from "./assets.js";
import { membership, requestAccess, signInAllowed } from "./access.js";
import { deleteCrop, saveCrop } from "./crops.js";
import { bumpVersion, readVersion } from "./db.js";
import { deleteExperiment, saveExperiment, updateExperiment } from "./experiments.js";
import { fromOtherSite, json, problem } from "./http.js";
import { records, state } from "./load.js";
import { addPlants, deletePlant, renamePlant } from "./plants.js";
import { addScore, deleteScore, moveScore, updateScore } from "./scores.js";
import { finishSignIn, sessionCookie, signOutCookie, startSignIn } from "./session.js";
import { addMember, approveRequest, declineRequest, deleteMember, recordBackup } from "./team.js";

// Reading. Each screen loads only what it shows.
const reads = {
  "/api/state": ({ db, viewer, env }) => state(db, viewer, env),
  "/api/records": ({ db, viewer, url }) => records(db, viewer, url),
  // Open screens ask every 30 seconds whether anything changed: one small read.
  "/api/version": async ({ db }) => ({ version: await readVersion(db) }),
};

// Changing. Staff can score and correct plant IDs; everything else needs an administrator.
const staff = (run) => ({ run, adminOnly: false });
const admin = (run) => ({ run, adminOnly: true });
const changes = {
  "/api/assessments": staff(addScore),
  "/api/assessments/update": staff(updateScore),
  "/api/assessments/move": staff(moveScore),
  "/api/assessments/delete": staff(deleteScore),
  "/api/plants/update": staff(renamePlant),

  "/api/rules": admin(saveCrop),
  "/api/rules/delete": admin(deleteCrop),
  "/api/experiments": admin(saveExperiment),
  "/api/experiments/update": admin(updateExperiment),
  "/api/experiments/delete": admin(deleteExperiment),
  "/api/plants": admin(addPlants),
  "/api/plants/delete": admin(deletePlant),
  "/api/members": admin(addMember),
  "/api/members/delete": admin(deleteMember),
  "/api/access-requests/approve": admin(approveRequest),
  "/api/access-requests/decline": admin(declineRequest),
  "/api/backups": admin(recordBackup),
};

async function readBody(request) {
  if (fromOtherSite(request)) {
    problem("origin", "This request must come from DBamboo Kamp Experiment.", 403);
  }
  if (!request.headers.get("Content-Type")?.startsWith("application/json")) {
    problem("bad_request", "Expected JSON.");
  }
  let body;
  try {
    body = await request.json();
  } catch {
    problem("bad_request", "Invalid request.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    problem("bad_request", "Invalid request.");
  }
  return body;
}

async function api(request, env, path) {
  // The one request open to people who are signed in but not registered yet.
  if (path === "/api/access-requests" && request.method === "POST") {
    await readBody(request);
    return json(await requestAccess(request, env), 201);
  }
  const { viewer, renew } = await membership(request, env);
  const response = await answer(request, env, path, viewer);
  // Sessions last 30 days and are renewed while the app is in use.
  if (renew) response.headers.append("Set-Cookie", await sessionCookie(viewer.email, env));
  return response;
}

async function answer(request, env, path, viewer) {
  const context = { db: env.DB, env, viewer, url: new URL(request.url) };
  if (request.method === "GET" && Object.hasOwn(reads, path)) {
    return json(await reads[path](context));
  }
  if (request.method !== "POST") problem("not_found", "Page unavailable.", 404);

  const body = await readBody(request);
  const change = Object.hasOwn(changes, path) ? changes[path] : null;
  if (!change) problem("not_found", "Page unavailable.", 404);
  if (change.adminOnly && viewer.role !== "admin") {
    problem("admin_only", "Administrator access is required.", 403);
  }
  // Score and plant changes return the changed record, so the screen updates without reloading.
  const result = (await change.run({ ...context, body })) ?? { saved: true };
  return json(
    { ...result, version: await (result.replayed ? readVersion : bumpVersion)(env.DB) },
    201,
  );
}

const contentSecurityPolicy =
  "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; " +
  "form-action 'self'; frame-ancestors 'none'";

const plainText = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" };

async function route(request, env, pathname) {
  const get = request.method === "GET";
  if (pathname.startsWith("/api/")) return await api(request, env, pathname);

  if (get && (pathname === "/auth/google" || pathname === "/auth/callback")) {
    if (!(await signInAllowed(request, env))) {
      return new Response(
        "Too many sign-in attempts from this network. Wait a minute and try again.\n" +
          "Terlalu banyak percobaan masuk dari jaringan ini. Tunggu satu menit lalu coba lagi.\n",
        { status: 429, headers: { ...plainText, "Retry-After": "60" } },
      );
    }
    return pathname === "/auth/google"
      ? await startSignIn(request, env)
      : await finishSignIn(request, env);
  }

  if (pathname === "/auth/signout" && request.method === "POST") {
    // Another site must not be able to sign people out with a hidden form.
    if (fromOtherSite(request)) {
      return json(
        { error: "This request must come from DBamboo Kamp Experiment.", code: "origin" },
        403,
      );
    }
    return new Response(null, {
      status: 204,
      headers: { "Set-Cookie": signOutCookie(), "Cache-Control": "no-store" },
    });
  }

  const asset = Object.hasOwn(assets, pathname) ? assets[pathname] : null;
  if (!asset) return new Response("Page unavailable", { status: 404 });
  return new Response(asset.body, {
    headers: {
      "Content-Type": asset.type,
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": contentSecurityPolicy,
    },
  });
}

// The database refuses duplicates even when two phones save at the same moment.
const duplicates = [
  [
    "assessments",
    "assessment_exists",
    "This plant already has an assessment for that growth stage.",
  ],
  ["plants", "plant_exists", "This plant ID is already registered in the experiment."],
  [
    "plant_types",
    "type_exists",
    "That plant type already exists. Add a rule version from its settings.",
  ],
];

function errorResponse(error) {
  const message = String(error.message);
  for (const [table, code, text] of duplicates) {
    if (message.includes("UNIQUE constraint failed: " + table)) {
      return json({ error: text, code }, 409);
    }
  }
  if (!error.status) {
    console.error("DBamboo Kamp Experiment request failed", error);
    return json({ error: "The request could not be completed. Try again.", code: "server" }, 500);
  }
  const response = json({ error: message, code: error.code, ...error.details }, error.status);
  if (error.status === 429) response.headers.set("Retry-After", "60");
  return response;
}

const localHost = (hostname) =>
  ["localhost", "127.0.0.1", "[::1]"].includes(hostname) || hostname.endsWith(".localhost");

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Sign-in cookies only travel over HTTPS, so on plain http nobody could sign in.
    // The local preview runs on http://localhost and is left alone.
    if (url.protocol === "http:" && !localHost(url.hostname)) {
      url.protocol = "https:";
      return new Response(null, {
        status: 308,
        headers: { Location: url.href, "Cache-Control": "no-store" },
      });
    }

    let response;
    try {
      response = await route(request, env, url.pathname);
    } catch (error) {
      response = errorResponse(error);
    }

    const headers = new Headers(response.headers);
    // No other site may show the app inside its own page, where clicks could be misdirected.
    headers.set("X-Frame-Options", "DENY");
    headers.set("X-Content-Type-Options", "nosniff");
    // Browsers that have visited once go straight to HTTPS for a year, even for a typed http:// address.
    if (url.protocol === "https:") headers.set("Strict-Transport-Security", "max-age=31536000");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
