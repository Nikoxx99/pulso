// Installs Pulso in your Cloudflare account, or updates it if it is already there.
//   pnpm run setup
//   pnpm run setup --domain stats.example.com     without questions (PULSO_KEY sets the key)
//   pnpm run setup --workers-dev                  on a free *.workers.dev address
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";

const OWN = "my.wrangler.json";
const { values: args } = parseArgs({ allowPositionals: true, options: {
  domain: { type: "string" }, "workers-dev": { type: "boolean" }, name: { type: "string", default: "pulso" }, location: { type: "string" },
} });
const stop = (message) => { console.error(`\n${message}`); process.exit(1); };
const wrangler = (command, options = {}) => spawnSync(`pnpm exec wrangler ${command}`, { shell: true, encoding: "utf8", stdio: "inherit", ...options });
const quiet = { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, CI: "1" } };

for (const f of ["target/edge.wasm", "dist/panel/index.html"]) if (!existsSync(f)) stop(`${f} is missing. Download a release or run: PANEL_ONLY=1 pnpm build`);
if (!/^[a-z0-9-]{1,50}$/.test(args.name)) stop("The name takes lowercase letters, numbers and dashes.");
if (args.location && !/^[a-z]{3,5}$/.test(args.location)) stop("The location is a Cloudflare region such as enam, weur or apac.");

if (/not authenticated/i.test(wrangler("whoami", quiet).stdout) && wrangler("login").status) stop("Cloudflare did not authorize the session.");

const saved = existsSync(OWN) ? JSON.parse(readFileSync(OWN, "utf8")) : null;
let domain = saved?.vars.CANONICAL_HOST ?? "";
if (args.domain || args["workers-dev"]) domain = args.domain ?? "";
else if (!saved) {
  const ask = createInterface({ input: process.stdin, output: process.stdout });
  domain = await ask.question("\nDomain for Pulso, such as stats.example.com. It has to be on your Cloudflare account.\nLeave it empty to use a free workers.dev address: ");
  ask.close();
}
domain = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
if (domain && !/^([a-z0-9-]+\.)+[a-z0-9-]{2,}$/.test(domain)) stop(`"${domain}" is not a domain.`);

const name = saved?.name ?? args.name;
let id = saved?.d1_databases[0].database_id;
if (!id) {
  const find = () => {
    const r = wrangler("d1 list --json", quiet);
    if (r.status) stop(r.stderr || r.stdout);
    return JSON.parse(r.stdout.slice(r.stdout.indexOf("["))).find((d) => d.name === name)?.uuid;
  };
  id = find();
  if (id) stop(`Your account already has a database called ${name}. Choose another name: pnpm run setup --name my-pulso`);
  const made = wrangler(`d1 create ${name}${args.location ? ` --location ${args.location}` : ""}`, quiet);
  if (made.status) stop(made.stderr || made.stdout);
  id = find();
}

const { $schema, ...base } = JSON.parse(readFileSync("wrangler.jsonc", "utf8").replace(/^\s*\/\/.*$/gm, ""));
writeFileSync(OWN, JSON.stringify({
  $schema, ...base, name,
  workers_dev: !domain,
  routes: domain ? [{ pattern: domain, custom_domain: true }] : [],
  vars: { CANONICAL_HOST: domain },
  d1_databases: [{ ...base.d1_databases[0], database_name: name, database_id: id }],
}, null, 2) + "\n");

if (wrangler(`d1 migrations apply DB --remote -c ${OWN}`, { env: { ...process.env, CI: "1" } }).status) stop("The database was not prepared.");
const out = wrangler(`deploy -c ${OWN}`, { stdio: ["inherit", "pipe", "inherit"] });
process.stdout.write(out.stdout);
if (out.status) stop("The worker was not published.");
const address = domain ? `https://${domain}` : out.stdout.match(/https:\/\/[\w.-]+\.workers\.dev/)?.[0];

const secrets = wrangler(`secret list -c ${OWN}`, quiet).stdout;
if (process.env.PULSO_KEY || !secrets.includes("PULSO_KEY")) {
  const key = process.env.PULSO_KEY || randomBytes(18).toString("base64url");
  if (wrangler(`secret put PULSO_KEY -c ${OWN}`, { input: key, stdio: ["pipe", "ignore", "inherit"] }).status) stop("The key was not saved.");
  if (!process.env.PULSO_KEY) console.log(`\nYour key. Keep it, it is not shown again:\n\n  ${key}`);
}
console.log(`\nPulso is at ${address}/panel/\n`);
