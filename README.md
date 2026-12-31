# Pulso

Web analytics you host yourself. It runs on one Cloudflare Worker and one D1 database in your account, uses no cookies and stores no personal data.

**[pulso.nicodelatam.com](https://pulso.nicodelatam.com)** · [en español](README.es.md)

[![Pulso](site/public/card.png)](https://pulso.nicodelatam.com)

- **Visitors, visits, page views, time and single-page visits**, compared with the previous period.
- **Sources, links, campaigns, pages, countries, browsers, systems, devices and events.** Click any row to filter by it, and combine filters.
- **A tracker under 1 KB** that follows page changes in React, Next, Vue or plain HTML.
- **Many sites in one panel**, each private or with a public page. English and Spanish.

The worker, the queries, the panel and the site are written in [Blood](https://blood-lang.org) and compiled to WebAssembly.

## Install

You need a Cloudflare account, Node 22 and pnpm.

```sh
curl -L https://github.com/Nikoxx99/pulso/releases/latest/download/pulso.tar.gz | tar xz
cd pulso && pnpm install
pnpm run setup
```

`setup` opens the Cloudflare login, asks for the domain, creates the database, publishes the worker and prints your key. If your domain is not on Cloudflare, leave it empty and you get a `workers.dev` address.

Without questions: `PULSO_KEY=... pnpm run setup --domain stats.example.com`. Other options are `--workers-dev`, `--name` and `--location` (the region of the database, such as `enam` or `weur`).

**To update**, unpack the new version over the same folder and run `pnpm install && pnpm run setup` again. Your address, key and data stay. They depend on `my.wrangler.json`, so keep that file.

## Measure a site

Open `/panel/`, enter your key, add the domain and paste its script inside `<head>`:

```html
<script defer src="https://stats.example.com/p.js"></script>
```

`www.` counts as the same site. Visits from `localhost` are ignored unless the script has `data-local`.

If the site sends a Content Security Policy, allow your Pulso address in `script-src` and `connect-src`.

### Events

```html
<button data-pulso="signup">Create account</button>
```

```js
pulso("signup", { plan: "pro", seats: 3 });
```

If your code can run before the script loads, define this first and the calls wait for it:

```js
window.pulso ||= function () { (pulso.q ||= []).push(arguments); };
```

Properties show up under *details*. Do not put names, emails or anything that identifies a person in them.

### Campaigns

`utm_source`, `utm_medium`, `utm_campaign` and `ref` are read from the address. The rest of the query string never leaves the browser.

## Privacy

For each visit Pulso stores the pages, the time, where it came from, the campaign, the country, the type of device, the browser and the system. It does not store the IP address or the full user agent.

To tell visitors apart it mixes the IP address, the user agent and the site with a random value, and keeps 16 characters of the SHA-256. That value changes every day at 08:00 UTC and the old one is deleted, so the code cannot be linked to an address or to another day or site. As a consequence, someone who comes back on another day counts as another visitor in longer periods.

Nothing is stored in the browser. Whether you need a notice depends on your country and on what else your site loads.

## API

Everything the panel shows comes from one endpoint:

```sh
curl "https://stats.example.com/api/stats?site=example.com&by=day" -H "Authorization: Bearer $PULSO_KEY"
```

| Parameter | |
|---|---|
| `site` | the domain. Sites with a public page need no key |
| `from`, `to` | epoch seconds; the last 30 days by default |
| `by` | `hour`, `day` or `month` |
| `offset` | minutes east of UTC, for the limits of each day |
| `page`, `event`, `entry`, `exit`, `source`, `referrer`, `medium`, `campaign`, `country`, `device`, `browser`, `os` | filters |

`GET /api/sites` lists the sites. `POST /api/sites/add`, `/update` and `/delete` take `{"host": "example.com", "public": false}`. Deleting removes its visits.

## Limits

Cloudflare's free plan currently covers 100,000 requests and 100,000 rows written a day in D1. A page view writes a few rows, counting indexes, so expect the database to be the first limit. Check [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) for your traffic.

## Develop

Blood 0.0.23, `lld`, Node and pnpm. On Windows the compiler runs inside WSL.

```sh
pnpm install
pnpm build
pnpm dev        # http://127.0.0.1:4410, the key is "dev"
pnpm test
pnpm test:e2e   # against the running copy
```

| Folder | |
|---|---|
| `tracker/` | the script that sites load |
| `edge/` | the worker: collection, queries, access |
| `panel/` | the panel, the sample on the landing and the visit card |
| `site/` | page generator, styles and public files |
| `migrations/` | database schema |
| `vendor/blood-web/` | the web framework, extended here with database queries in the worker |

## License

[MIT](LICENSE). `vendor/blood-web` is © Anomaly, under the [MIT license](vendor/blood-web/LICENSE). [OpenMono](site/public/fonts/OpenMono-OFL.txt) and [Anton](site/public/fonts/Anton-OFL.txt) are under the SIL Open Font License 1.1.
