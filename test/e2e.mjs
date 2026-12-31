// Drives a running copy over HTTP: node test/e2e.mjs [base] (key in PULSO_KEY, "dev" by default).
// It creates its own site and deletes it at the end.
import assert from "node:assert/strict";
import { test, after } from "node:test";

const base = process.argv[2] || process.env.PULSO_URL || "http://127.0.0.1:4410";
const key = process.env.PULSO_KEY || "dev";
const host = `e2e-${Date.now().toString(36)}.example`;
const auth = { authorization: `Bearer ${key}` };
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

const beat = (b, ua = CHROME, headers = {}) => fetch(`${base}/b`, {
  method: "POST",
  headers: { "user-agent": ua, origin: `https://${host}`, ...headers },
  body: typeof b === "string" ? b : JSON.stringify({ k: "v", h: host, u: "/", q: "", r: "", w: 1200, n: "", p: "", ...b }),
}).then((r) => r.status);
const change = (what, body, headers = auth) => fetch(`${base}/api/sites/${what}`, { method: "POST", headers, body: JSON.stringify(body) });
const stats = async (extra = "", headers = auth) => {
  const r = await fetch(`${base}/api/stats?site=${host}&by=hour&from=${Math.floor(Date.now() / 1000) - 3600}${extra}`, { headers });
  return r.ok ? r.json() : r.status;
};

after(() => change("delete", { host, public: false }));

test("a visit, an event and a goodbye become numbers", async () => {
  assert.equal(await beat({}), 404, "unregistered site");
  assert.equal((await change("add", { host: `https://www.${host}/x`, public: false })).status, 200);
  assert.equal(await beat({ u: "/", r: "https://www.google.com/", q: "utm_campaign=launch" }), 202, "counts right after adding it");
  assert.equal(await beat({ u: "/pricing/?secret=1" }), 202);
  assert.equal(await beat({ k: "e", u: "/pricing", n: "signup", p: '{"plan":"pro","seats":3}' }), 202);
  assert.equal(await beat({ k: "e", u: "/pricing", n: "odd", p: "not json" }), 202);
  assert.equal(await beat({ k: "l", u: "/pricing" }), 202);
  assert.equal(await beat({ u: "/pricing", r: "https://t.co/x" }, IPHONE), 202);
  const s = await stats();
  assert.deepEqual({ ...s.totals[0], seconds: 0 }, { visitors: 2, visits: 2, views: 3, bounces: 1, seconds: 0 });
  assert.deepEqual(s.pages, [{ name: "/pricing", visitors: 2, count: 2 }, { name: "/", visitors: 1, count: 1 }]);
  assert.deepEqual(s.sources.map((x) => x.name).sort(), ["Google", "X"]);
  assert.deepEqual(s.campaigns.map((x) => x.name), ["launch"]);
  assert.deepEqual(s.devices.map((x) => x.name).sort(), ["desktop", "mobile"]);
  assert.deepEqual(s.details.map((x) => x.name).sort(), ["signup · plan: pro", "signup · seats: 3"]);
  assert.equal(s.live[0].visitors, 2);
  assert.ok(!JSON.stringify(s).includes("secret"));
});

test("filters combine", async () => {
  assert.equal((await stats("&source=Google")).totals[0].visits, 1);
  assert.equal((await stats("&page=/")).totals[0].visits, 1);
  assert.equal((await stats("&event=signup&device=mobile")).totals[0].visits, 0);
  assert.equal((await stats("&source=" + encodeURIComponent("x' OR '1'='1"))).totals[0].visits, 0);
  assert.equal((await stats("&by=month")).series.length > 0, true);
});

test("bots, forged origins and broken bodies leave nothing", async () => {
  const before = (await stats()).totals[0].visits;
  assert.equal(await beat({}, "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"), 202);
  assert.equal(await beat({}, CHROME + " x", { origin: "https://evil.example" }), 400);
  assert.equal(await beat("nonsense"), 400);
  assert.equal(await beat("x".repeat(20000)), 413);
  assert.equal((await stats()).totals[0].visits, before);
});

test("numbers are private until the owner shares them", async () => {
  assert.equal(await stats("", {}), 401);
  assert.equal(await stats("", { authorization: "Bearer wrong" }), 401);
  assert.equal((await fetch(`${base}/api/sites`)).status, 401);
  assert.equal((await change("add", { host: "a.example", public: true }, {})).status, 401);
  await change("update", { host, public: true });
  assert.equal((await stats("", {})).totals[0].visits, 2);
  assert.equal((await fetch(`${base}/api/sites`)).status, 401);
  await change("update", { host, public: false });
  assert.equal(await stats("", {}), 401);
});

test("the session cookie opens and closes the panel", async () => {
  const login = (k, headers = {}) => fetch(`${base}/api/login`, { method: "POST", headers, body: JSON.stringify({ key: k }) });
  assert.equal((await login("wrong")).status, 401);
  assert.equal((await login(key, { origin: "https://evil.example" })).status, 403);
  const r = await login(key);
  const set = r.headers.get("set-cookie");
  assert.match(set, /HttpOnly; Secure; SameSite=Strict/);
  const cookie = set.split(";")[0];
  assert.equal((await fetch(`${base}/api/sites`, { headers: { cookie } })).status, 200);
  assert.equal((await change("update", { host, public: true }, { cookie, origin: "https://evil.example" })).status, 403);
  await fetch(`${base}/api/logout`, { method: "POST", headers: { cookie } });
  assert.equal((await fetch(`${base}/api/sites`, { headers: { cookie } })).status, 401);
});

test("the tracker loads from anywhere", async () => {
  const r = await fetch(`${base}/p.js`);
  assert.equal(r.headers.get("access-control-allow-origin"), "*");
  assert.match(r.headers.get("content-type"), /javascript/);
  assert.ok((await r.text()).length < 1200);
});
