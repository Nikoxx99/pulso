import wasm from "../target/edge.wasm";
import { createWorker } from "../vendor/blood-web/js/blood-worker.js";

const worker = createWorker(wasm, {
  maxBody: 8192,
  trusted: (request, env) => ({
    "x-pulso-now": Math.floor(Date.now() / 1000),
    "x-pulso-landing": env.LANDING || "",
    "x-pulso-key": env.PULSO_KEY || "",
    "x-pulso-country": request.cf?.country || "",
    "x-pulso-ip": request.headers.get("cf-connecting-ip") || "",
  }),
});

export default {
  async fetch(request, env, ctx) {
    if (request.method === "POST") {
      const { pathname } = new URL(request.url);
      const limit = pathname === "/b" ? env.BEATS : pathname === "/api/login" ? env.LOGINS : null;
      const key = request.headers.get("cf-connecting-ip") || "local";
      if (limit && !(await limit.limit({ key })).success) return new Response("slow down", { status: 429 });
    }
    return worker.fetch(request, env, ctx);
  },
};
