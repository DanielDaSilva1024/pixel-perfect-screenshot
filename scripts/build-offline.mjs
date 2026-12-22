// Gera a interface como ficheiros estáticos em ./dist/offline, prontos a serem
// servidos pelo backend local (FastAPI). Uso: bun run build:offline
import { spawnSync } from "node:child_process";
import { cpSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const env = { ...process.env, GTM_STATIC: "1", VITE_API_MODE: "live" };
if (!env.VITE_API_BASE_URL) env.VITE_API_BASE_URL = "http://127.0.0.1:8000";

const build = spawnSync("npx", ["vite", "build"], {
  stdio: "inherit",
  env,
  shell: process.platform === "win32",
});
if (build.status !== 0) process.exit(build.status ?? 1);

const out = join("dist", "offline");
rmSync(out, { recursive: true, force: true });
cpSync(join("dist", "client"), out, { recursive: true });
rmSync(join(out, "_headers"), { force: true });
// A API simulada nunca é carregada em produção; o ficheiro é removido do pacote final.
for (const file of readdirSync(join(out, "assets"))) {
  if (/^mock-.*\.js$/.test(file)) rmSync(join(out, "assets", file));
}
console.log(`\nInterface pronta em ./dist/offline — copiar para a pasta "web" do backend local.`);
