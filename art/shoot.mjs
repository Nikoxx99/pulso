// node art/shoot.mjs <page.html> <width> <height> <out.png>: photographs a local page
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const [page, w, h, out] = process.argv.slice(2);
const [file, query] = page.split("?");
const chrome = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const r = spawnSync(chrome, ["--headless=new", "--allow-file-access-from-files", "--hide-scrollbars", "--force-device-scale-factor=1", `--window-size=${w},${h}`, "--virtual-time-budget=4000", `--screenshot=${resolve(out)}`, pathToFileURL(resolve(file)).href + (query ? `?${query}` : "")], { encoding: "utf8" });
if (r.status) { console.error(r.stderr); process.exit(1); }
