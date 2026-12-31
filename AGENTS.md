# pulso

Analítica web autohospedada en `pulso.nicodelatam.com`, código abierto (MIT). Mide los productos de Ni.CO y cualquiera puede instalar su copia en su cuenta de Cloudflare. Worker, consultas, panel y sitio son Blood 0.0.23 compilado a wasm sobre `vendor/blood-web`; el JS es solo el del framework, `edge/entry.js` y el script de seguimiento.

## Piezas

- `tracker/p.js`: lo que cargan los sitios. Una prueba exige menos de 1200 B sin comprimir.
- `edge/`: `collect` (recibe `/b`), `stats` (consultas), `auth` (clave y sesiones), `client` (navegador y origen), `db` (lotes para D1), `main` (rutas). El worker avanza por pasos: cada `WorkerAction.Query` vuelve a entrar con sus resultados.
- `panel/`: una isla con tres modos según su estado inicial: `panel|es`, `demo|es` y `visit|es`. `demo.blood` genera los datos de ejemplo.
- `site/`: genera las páginas. Sin el argumento `landing` sale solo el panel, que es lo que recibe quien instala su copia.
- `art/`: tarjetas para compartir. `node art/shoot.mjs art/card.html 1200 630 site/public/card.png` y `art/card.html?es` para `card-es.png`.
- `vendor/blood-web`: ampliado con `WorkerAction.Query` y `Cmds.clock`.

## Comandos

- `pnpm build`, `pnpm dev` (puerto 4410, clave `dev`), `pnpm test` (tipos y pruebas) y `pnpm test:e2e [base]`, que crea y borra su propio sitio y también corre contra producción con `PULSO_KEY`.
- `pnpm run release` compila, migra y despliega producción con `wrangler.jsonc`, después de fusionar en `main`. `pnpm run setup` es para copias ajenas y escribe `my.wrangler.json`; no se usa para producción.
- Una etiqueta `v*` publica `pulso.tar.gz` en GitHub, que es lo que descarga la landing.

## Reglas

- La IP y el user agent completo nunca se guardan ni se registran: `invocation_logs` queda en `false` y el valor al azar del día se borra al cambiar.
- Una ausencia de sitio no se guarda en caché: un sitio recién agregado debe contar de inmediato.
- Las migraciones solo agregan. Las copias ajenas se actualizan corriendo `setup` otra vez.
- Todo valor que venga de fuera entra a SQL como parámetro.
- Textos en inglés y español con `s.t("en", "es")` o `t(es, "en", "es")`.
- Tinta `#dc1f3a` sobre `#0a0a0a`; Anton solo para PULSO, OpenMono condensada en títulos y OpenMono en lo demás. La pieza protagonista es la línea de pulso junto al nombre.
