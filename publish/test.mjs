// Tests publish.mjs against a stand-in of Google (no real project is touched): node publish/test.mjs
import http from "node:http";
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const tool = fileURLToPath(new URL("publish.mjs", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "pub-")), sh = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: dir, encoding: "utf8" }).trim();
sh("init", "-q"); mkdirSync(join(dir, "app"));
const files = (b, bad) => ({ Code: `var APP_BUILD = ${b}; // x\n${bad ? "function (" : ""}\n`, Index: `<i>${b}</i>\n`, Board: `<b>${b}</b>\n` });
function commit(b, bad) {
  const f = files(b, bad);
  writeFileSync(join(dir, "app/Code.gs"), f.Code); writeFileSync(join(dir, "app/Index.html"), f.Index); writeFileSync(join(dir, "app/Board.html"), f.Board);
  sh("add", "."); sh("commit", "-qm", "v" + b);
  const c = sh("rev-parse", "HEAD"); sh("update-ref", "refs/remotes/origin/x" + b + (bad ? "bad" : ""), c); return c;
}
const c136 = commit(136), c139 = commit(139), cBad = commit(140, true);
sh("commit", "-q", "--allow-empty", "-m", "nobranch"); const cLoose = sh("rev-parse", "HEAD");

const web = { executeAs: "USER_DEPLOYING", access: "ANYONE_ANONYMOUS" };
let S, writes;
function reset(o = {}) {
  const f = files(136); writes = 0;
  const content = [{ name: "appsscript", type: "JSON", source: JSON.stringify({ webapp: web }) }, { name: "Code", type: "SERVER_JS", source: f.Code }, { name: "Index", type: "HTML", source: f.Index },
    { name: "Board", type: "HTML", source: f.Board }, { name: "Extra", type: "HTML", source: "keep me" }];
  S = { content, versions: { 64: { b: 135 }, 65: { b: 136 } }, deps: { AKfycA: 65, AKfycB: 65 }, access: web.access, ...o };
}
const buildIn = (c) => Number(c.find((f) => f.name === "Code").source.match(/= (\d+)/)[1]);
const srv = http.createServer((q, r) => {
  let body = ""; q.on("data", (x) => body += x).on("end", () => {
    const send = (d, code = 200) => { r.writeHead(code, { "content-type": "application/json" }); r.end(JSON.stringify(d)); };
    const p = q.url.split("?")[0].replace("/v1/projects/SID", ""), j = body.startsWith("{") ? JSON.parse(body) : {};
    if (p === "/token") return S.noToken ? send({ error: "invalid_grant" }, 400) : send({ access_token: "SECRETTOKEN" });
    if (p.startsWith("/exec/")) { const v = S.versions[S.deps[p.split("/")[2]]]; return r.end(S.authPage && v.b === 139 ? "<html>Authorization needed" : `<!--2C-RAW ${v.b}-->`); }
    if (q.headers.authorization !== "Bearer SECRETTOKEN") return send({}, 401);
    const dep = (id) => ({ deploymentId: id, deploymentConfig: { versionNumber: S.deps[id], manifestFileName: "appsscript", description: "d" }, entryPoints: [{ entryPointType: "WEB_APP", webApp: { entryPointConfig: { ...web, access: S.access } } }] });
    if (q.method !== "GET") writes++;
    if (p === "/content" && q.method === "GET") return send({ files: S.content });
    if (p === "/content") { S.content = j.files; return send(j); }
    if (p === "/versions") { if (S.noVersion) return send({ error: { message: "limit" } }, 400); S.versions[66] = { b: buildIn(S.content) }; return send({ versionNumber: 66 }); }
    if (p.startsWith("/versions/")) return S.versions[p.split("/")[2]] ? send({ description: "old" }) : send({ error: { message: "not found" } }, 404);
    if (p === "/deployments") return send({ deployments: [{ deploymentId: "HEAD", deploymentConfig: {} }, ...Object.keys(S.deps).map(dep)] });
    const id = p.split("/")[2];
    if (S.failB && id === "AKfycB" && j.deploymentConfig.versionNumber === 66) return send({ error: { message: "boom" } }, 500);
    S.deps[id] = j.deploymentConfig.versionNumber; send(dep(id));
  });
}).listen(0);
await new Promise((r) => srv.on("listening", r));
const u = `http://127.0.0.1:${srv.address().port}`;
const run = (e) => new Promise((ok) => {
  const p = spawn(process.execPath, [tool], { cwd: dir, env: { PATH: process.env.PATH, TEST_SCRIPT_ID: "SID", TEST_API: u + "/v1", TEST_TOKEN_URL: u + "/token", TEST_EXEC: u + "/exec",
    GOOGLE_CLIENT_ID: "a", GOOGLE_CLIENT_SECRET: "CSECRET", GOOGLE_REFRESH_TOKEN: "RTOKEN", ...e } });
  let out = ""; p.stdout.on("data", (x) => out += x); p.stderr.on("data", (x) => out += x); p.on("close", (code) => ok({ code, out }));
});
let bad = 0;
async function t(title, state, e, want) {
  reset(state); const r = await run(e);
  const leak = /CSECRET|RTOKEN/.test(r.out) || r.out.replace("::add-mask::SECRETTOKEN", "").includes("SECRETTOKEN");
  const ok = !leak && want(r); if (!ok) { bad++; console.log(r.out, S.deps); } console.log((ok ? "ok   " : "FAIL ") + title);
}
const pub = { ACTION: "publish", COMMIT: c139, LIVE_COMMIT: c136 };
const untouched = (r) => r.code === 1 && writes === 0;
const restored = (r) => r.code === 1 && buildIn(S.content) === 136 && S.deps.AKfycA === 65 && S.deps.AKfycB === 65 && r.out.includes("Everything was put back");
await t("check changes nothing", {}, { ...pub, ACTION: "check" }, (r) => r.code === 0 && writes === 0);
await t("check without a commit", {}, { ACTION: "check" }, (r) => r.code === 0 && writes === 0);
await t("publish moves both links and keeps other files", {}, pub, (r) => r.code === 0 && S.deps.AKfycA === 66 && S.deps.AKfycB === 66 && buildIn(S.content) === 139 && S.content.length === 5 && S.content[4].source === "keep me");
await t("editor changed by hand", {}, { ...pub, LIVE_COMMIT: c139 }, untouched);
await t("publish needs live_commit", {}, { ...pub, LIVE_COMMIT: "" }, untouched);
await t("a third link", { deps: { AKfycA: 65, AKfycB: 65, AKfycC: 3 } }, pub, untouched);
await t("other access settings", { access: "MYSELF" }, pub, untouched);
await t("code with an error", {}, { ...pub, COMMIT: cBad }, untouched);
await t("commit on no branch", {}, { ...pub, COMMIT: cLoose }, untouched);
await t("not newer", {}, { ...pub, COMMIT: c136 }, untouched);
await t("short or odd commit", {}, { ...pub, COMMIT: "--help" }, untouched);
await t("sign-in ended", { noToken: true }, pub, untouched);
await t("missing secret", {}, { ...pub, GOOGLE_REFRESH_TOKEN: "" }, untouched);
await t("second link fails: all back", { failB: true }, pub, restored);
await t("no new version: all back", { noVersion: true }, pub, restored);
await t("new version shows an error page: all back", { authPage: true }, pub, restored);
await t("rollback", {}, { ACTION: "rollback", VERSION: "64" }, (r) => r.code === 0 && S.deps.AKfycA === 64 && S.deps.AKfycB === 64 && buildIn(S.content) === 136);
await t("rollback to an unknown version", {}, { ACTION: "rollback", VERSION: "99" }, untouched);
srv.close(); console.log(bad ? bad + " failed" : "all passed"); process.exitCode = bad ? 1 : 0;
