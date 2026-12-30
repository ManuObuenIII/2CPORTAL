// Puts a version of app/ live on both deployments of the Apps Script project "2C DRIVER PORTAL".
// Run by .github/workflows/publish.yml. No packages, no keys in this file. See publish/README.md.
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import vm from "node:vm";

const env = process.env;
const SCRIPT_ID = env.TEST_SCRIPT_ID || "1d5wR9YBasqYpMy7id-ql2Y7pU0MfyISOlz5L82cCqohkHgr_KbjeQP8b";
const API = env.TEST_API || "https://script.googleapis.com/v1";
const TOKEN_URL = env.TEST_TOKEN_URL || "https://oauth2.googleapis.com/token";
const EXEC = env.TEST_EXEC || "https://script.google.com/macros/s";
const WAIT = env.TEST_API ? 5 : 10000;
const DEPLOYMENTS = 2;                      // the portal has two links; any other number stops the run
const FILES = { Code: "Code.gs", Index: "Index.html", Board: "Board.html" };      // name in the editor: file in app/
const TYPES = { Code: "SERVER_JS", Index: "HTML", Board: "HTML" };

const say = (s) => { console.log(s); if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, s + "\n\n"); };
const stop = (s) => { throw new Error(s); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] });
const short = (id) => "…" + id.slice(-6);
const same = (a, b) => a.replace(/\r\n/g, "\n").trimEnd() === b.replace(/\r\n/g, "\n").trimEnd();

let token = "";
async function signIn() {
  for (const k of ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REFRESH_TOKEN"]) if (!(env[k] || "").trim()) stop(`The secret ${k} is missing in the environment "live".`);
  const r = await fetch(TOKEN_URL, { method: "POST", body: new URLSearchParams({ grant_type: "refresh_token",
    client_id: env.GOOGLE_CLIENT_ID.trim(), client_secret: env.GOOGLE_CLIENT_SECRET.trim(), refresh_token: env.GOOGLE_REFRESH_TOKEN.trim() }) });
  const d = await r.json().catch(() => ({}));
  if (!d.access_token) stop(`Google refused the sign-in (${d.error || r.status}). invalid_grant = the refresh token ended: make a new one.`);
  token = d.access_token;
  console.log("::add-mask::" + token);
}

async function api(method, path, body) {
  const r = await fetch(`${API}/projects/${SCRIPT_ID}${path}`, { method, headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: body && JSON.stringify(body), signal: AbortSignal.timeout(180000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) stop(`Google answered ${r.status} to ${method} ${path.replace(/AKfyc[\w-]+/, "…")}: ${d.error?.message || "no reason given"}`);
  return d;
}

function filesOf(commit, what) {
  if (!/^[0-9a-f]{40}$/.test(commit || "")) stop(`${what}: give the full commit id, 40 characters.`);
  let branches = "";
  try { branches = git("branch", "-r", "--contains", commit); } catch { /* unknown commit */ }
  if (!branches.trim()) stop(`${what}: ${commit.slice(0, 7)} is not on any branch of this repository.`);
  const out = {};
  for (const n in FILES) out[n] = git("show", `${commit}:app/${FILES[n]}`);
  return out;
}

const buildOf = (code) => Number((code.match(/^var APP_BUILD = (\d+);/m) || [])[1]) || stop("APP_BUILD not found in Code.gs.");
const name = (b) => String(b).split("").join(".");      // 139 = 1.3.9

async function deployments() {
  let list = [], page = "";
  do {
    const d = await api("GET", `/deployments?pageSize=50${page && "&pageToken=" + encodeURIComponent(page)}`);
    list = list.concat(d.deployments || []); page = d.nextPageToken || "";
  } while (page);
  list = list.filter((d) => d.deploymentConfig?.versionNumber);      // without a number = the test link of the editor
  if (list.length !== DEPLOYMENTS) stop(`Expected ${DEPLOYMENTS} deployments, found ${list.length}: ${list.map((d) => short(d.deploymentId)).join(", ")}.`);
  return list;
}

async function setVersion(d, versionNumber, description) {
  const c = { scriptId: SCRIPT_ID, versionNumber, manifestFileName: d.deploymentConfig.manifestFileName || "appsscript", description };
  const r = await api("PUT", `/deployments/${d.deploymentId}`, { deploymentConfig: c });
  if (r.deploymentConfig?.versionNumber !== versionNumber) stop(`Deployment ${short(d.deploymentId)} did not take version ${versionNumber}.`);
}

// The build a link really serves, or 0. The driver app has an address that starts with this number.
async function served(d) {
  try {
    const r = await fetch(`${EXEC}/${d.deploymentId}/exec?page=app&raw=1&t=${Date.now()}`, { signal: AbortSignal.timeout(60000) });
    return Number(((await r.text()).slice(0, 200).match(/<!--2C-RAW (\d+)-->/) || [])[1]) || 0;
  } catch { return 0; }
}
async function waitServed(list, build) {
  let seen = [];
  for (let i = 0; i < 9; i++) {
    seen = await Promise.all(list.map(served));
    if (seen.every((b) => build ? b === build : b > 0)) return seen;
    await sleep(WAIT);
  }
  stop(`The links answer build ${seen.join(" and ")}${build ? `, expected ${build}` : ""}. 0 = an error page or no answer.`);
}

async function putBack(list) {
  for (const d of list) await setVersion(d, d.deploymentConfig.versionNumber, d.deploymentConfig.description || "");
}

async function main() {
  const action = env.ACTION;
  if (!["check", "publish", "rollback"].includes(action)) stop("Unknown action.");
  await signIn();
  const list = await deployments();
  say(`Both links before: ${list.map((d) => `${short(d.deploymentId)} on Apps Script version ${d.deploymentConfig.versionNumber}`).join(", ")}.`);

  if (action === "rollback") {
    const v = Number(env.VERSION);
    if (!Number.isInteger(v) || v < 1) stop("rollback: give the Apps Script version number.");
    const ver = await api("GET", `/versions/${v}`);
    try { for (const d of list) await setVersion(d, v, ver.description || ""); await waitServed(list, 0); }
    catch (e) { await putBack(list); stop(`${e.message} Both links were put back as before.`); }
    say(`**Both links are on Apps Script version ${v} again.** The files in the editor were not changed.`);
    return;
  }

  const content = await api("GET", "/content");
  const now = {};
  for (const f of content.files || []) now[f.name] = f;
  for (const n in FILES) if (now[n]?.type !== TYPES[n]) stop(`The file ${FILES[n]} is not in the Apps Script project.`);
  const web = JSON.parse(now.appsscript.source).webapp || {};
  for (const d of list) {      // an update takes these from the project settings: they must be what the link has now
    const c = d.entryPoints?.find((e) => e.entryPointType === "WEB_APP")?.webApp?.entryPointConfig || {};
    if (c.access !== web.access || c.executeAs !== web.executeAs) stop(`Link ${short(d.deploymentId)} has other access settings (${c.access}, ${c.executeAs}) than the project (${web.access}, ${web.executeAs}).`);
  }
  const liveBuild = buildOf(now.Code.source);
  const seen = await waitServed(list, 0);
  say(`The editor holds ${name(liveBuild)}. The links serve ${seen.map(name).join(" and ")}.`);

  if (env.LIVE_COMMIT || action === "publish") {
    const base = filesOf(env.LIVE_COMMIT, "live_commit");
    const changed = Object.keys(FILES).filter((n) => !same(base[n], now[n].source));
    if (changed.length) stop(`The editor is not the same as ${env.LIVE_COMMIT.slice(0, 7)}: ${changed.join(", ")} changed. Somebody saved there by hand. Nothing was changed.`);
    say(`The editor is the same as commit ${env.LIVE_COMMIT.slice(0, 7)}.`);
  }
  if (!env.COMMIT && action === "check") { say("**Check passed. Nothing was changed.**"); return; }

  const next = filesOf(env.COMMIT, "commit"), build = buildOf(next.Code);
  try { new vm.Script(next.Code); } catch (e) { stop(`Code.gs of ${env.COMMIT.slice(0, 7)} has an error: ${e.message}`); }
  if (build <= liveBuild) stop(`${name(build)} is not newer than ${name(liveBuild)}, which is live.`);
  say(`Commit ${env.COMMIT.slice(0, 7)} is ${name(build)}.`);
  if (action === "check") { say("**Check passed. Nothing was changed.**"); return; }

  const pack = (sources) => ({ files: content.files.map((f) => ({ name: f.name, type: f.type, source: sources[f.name] ?? f.source })) });
  try {
    await api("PUT", "/content", pack(next));
    const back = await api("GET", "/content");
    for (const n in FILES) if (!same(back.files.find((f) => f.name === n)?.source || "", next[n])) stop(`${FILES[n]} did not arrive whole.`);
    const label = `${name(build)} (${env.COMMIT.slice(0, 7)})`;
    const v = (await api("POST", "/versions", { description: label })).versionNumber;
    if (!v) stop("Google gave no version number.");
    for (const d of list) await setVersion(d, v, label);
    await waitServed(list, build);
    say(`**${name(build)} is live on both links**, Apps Script version ${v}, commit ${env.COMMIT}.`);
  } catch (e) {
    const failed = [];
    try { await putBack(list); } catch (x) { failed.push("links: " + x.message); }
    try { await api("PUT", "/content", pack({})); } catch (x) { failed.push("editor: " + x.message); }
    stop(`${e.message} ${failed.length ? "NOT everything could be put back: " + failed.join("; ") : `Everything was put back: ${name(liveBuild)} is live.`}`);
  }
}

main().catch((e) => { say("**Stopped.** " + e.message); process.exitCode = 1; });
