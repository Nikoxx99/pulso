# Pulso

Analítica web que alojas tú. Corre en un worker de Cloudflare y una base de datos D1 de tu cuenta, no usa cookies y no guarda datos personales.

**[pulso.nicodelatam.com/es](https://pulso.nicodelatam.com/es/)** · [in English](README.md)

[![Pulso](site/public/card-es.png)](https://pulso.nicodelatam.com/es/)

- **Visitantes, visitas, páginas vistas, tiempo y visitas de una sola página**, comparados con el periodo anterior.
- **Fuentes, enlaces, campañas, páginas, países, navegadores, sistemas, dispositivos y eventos.** Un clic en cualquier fila filtra por ella, y los filtros se combinan.
- **Un script de menos de 1 KB** que sigue los cambios de página en React, Next, Vue o HTML simple.
- **Varios sitios en un panel**, cada uno privado o con página pública. Inglés y español.

El worker, las consultas, el panel y el sitio están escritos en [Blood](https://blood-lang.org) y compilados a WebAssembly.

## Instalar

Necesitas una cuenta de Cloudflare, Node 22 y pnpm.

```sh
curl -L https://github.com/Nikoxx99/pulso/releases/latest/download/pulso.tar.gz | tar xz
cd pulso && pnpm install
pnpm run setup
```

`setup` abre el inicio de sesión de Cloudflare, pregunta el dominio, crea la base de datos, publica el worker y muestra tu clave. Si tu dominio no está en Cloudflare, déjalo vacío y recibes una dirección `workers.dev`.

**Para actualizar**, descomprime la versión nueva sobre la misma carpeta y corre `pnpm install && pnpm run setup` otra vez. Tu dirección, tu clave y tus datos se conservan. Dependen de `my.wrangler.json`, así que guarda ese archivo.

## Medir un sitio

Abre `/es/panel/`, entra con tu clave, agrega el dominio y pega su script dentro de `<head>`:

```html
<script defer src="https://stats.example.com/p.js"></script>
```

Un botón se cuenta con `data-pulso="registro"`, y desde el código con `pulso("registro", { plan: "pro" })`. No pongas ahí nombres, correos ni nada que identifique a una persona.

Si el sitio envía una política de seguridad de contenido (CSP), permite la dirección de tu Pulso en `script-src` y `connect-src`.

## Privacidad

De cada visita se guardan las páginas, la hora, de dónde llegó, la campaña, el país, el tipo de dispositivo, el navegador y el sistema. No se guardan la dirección IP ni el user agent completo.

Para distinguir visitantes se mezclan la IP, el user agent y el sitio con un valor al azar que cambia cada día a las 08:00 UTC; el anterior se borra. El código no se puede unir a una dirección, a otro día ni a otro sitio. Por eso quien vuelve otro día cuenta como otro visitante en los periodos largos.

La API, los límites y el desarrollo están en el [README en inglés](README.md#api).

## Licencia

[MIT](LICENSE).
