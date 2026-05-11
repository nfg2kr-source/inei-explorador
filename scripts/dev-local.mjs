import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const python = join(root, ".venv", "Scripts", "python.exe");

if (!existsSync(python)) {
  console.error("No existe .venv. Ejecuta primero: npm run setup:api");
  process.exit(1);
}

const env = {
  ...process.env,
  INEI_DATA_ROOT: process.env.INEI_DATA_ROOT || join(root, "inei_catalogo_base_datos_2026"),
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000",
};

const children = [
  spawn(python, ["-m", "uvicorn", "app.main:app", "--reload", "--host", "127.0.0.1", "--port", "8000", "--app-dir", "apps/api"], {
    cwd: root,
    env,
    stdio: "inherit",
  }),
  spawn("npm", ["--workspace", "apps/web", "run", "dev"], {
    cwd: root,
    env,
    stdio: "inherit",
    shell: process.platform === "win32",
  }),
];

function stop() {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
}

process.on("SIGINT", () => {
  stop();
  process.exit(130);
});

process.on("SIGTERM", () => {
  stop();
  process.exit(143);
});

for (const child of children) {
  child.on("exit", (code) => {
    if (code && code !== 0) {
      stop();
      process.exit(code);
    }
  });
}

