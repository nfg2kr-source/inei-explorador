import fs from "node:fs";
import fsp from "node:fs/promises";
import http from "node:http";
import https from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const root = path.join(projectRoot, "inei_catalogo_base_datos_2026");
const inputPath =
  process.env.INEI_DOWNLOAD_INPUT ||
  path.join(root, "manifiestos", "urls_archivos_extraidos_navegador.txt");
const manifestName = process.env.INEI_DOWNLOAD_MANIFEST || "descargas_archivos.jsonl";
const summaryName = process.env.INEI_DOWNLOAD_SUMMARY || "resumen_descargas.json";
const manifestPath = path.join(root, "manifiestos", manifestName);
const summaryPath = path.join(root, "manifiestos", summaryName);
const concurrency = Number(process.env.INEI_DOWNLOAD_CONCURRENCY || 8);
const maxRetries = Number(process.env.INEI_DOWNLOAD_RETRIES || 3);

const userAgent =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Codex INEI catalog downloader";

function categoryFor(url) {
  const parsed = new URL(url);
  const lower = parsed.href.toLowerCase();
  const pathname = decodeURIComponent(parsed.pathname).toLowerCase();
  const match = lower.match(/\/descarga\/([^/]+)\//);
  if (match) {
    const category = match[1].toUpperCase();
    if (["SPSS", "CSV", "DBF", "STATA"].includes(category)) {
      return ["datos", category];
    }
    if (category === "DOCUMENTOSZIP") {
      return ["documentos", "DocumentosZIP"];
    }
    return ["otros", category];
  }
  if (pathname.endsWith(".pdf")) {
    return ["documentos", "PDF"];
  }
  if (pathname.endsWith(".xlsx") || pathname.endsWith(".xls")) {
    return ["documentos", "Excel"];
  }
  if (pathname.endsWith(".zip")) {
    return ["documentos", "ZIP"];
  }
  if (pathname.endsWith(".rar")) {
    return ["documentos", "RAR"];
  }
  return ["otros", "sin_categoria"];
}

function safeNameFromUrl(url, index) {
  const parsed = new URL(url);
  const rawName = decodeURIComponent(path.posix.basename(parsed.pathname)) || `archivo_${index}`;
  const safe = rawName
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/\s+/g, " ")
    .trim();
  return safe || `archivo_${index}`;
}

async function uniqueOutputPath(url, index, seen) {
  const [group, category] = categoryFor(url);
  const dir = path.join(root, "descargas", group, category);
  await fsp.mkdir(dir, { recursive: true });
  const name = safeNameFromUrl(url, index);
  const ext = path.extname(name);
  const base = ext ? name.slice(0, -ext.length) : name;
  let candidate = path.join(dir, name);
  let suffix = 2;
  const key = `${group}/${category}/${name}`.toLowerCase();
  if (!seen.has(key)) {
    seen.set(key, url);
    return candidate;
  }
  if (seen.get(key) === url) {
    return candidate;
  }
  while (true) {
    const nextName = `${base}_${suffix}${ext}`;
    const nextKey = `${group}/${category}/${nextName}`.toLowerCase();
    candidate = path.join(dir, nextName);
    if (!seen.has(nextKey)) {
      seen.set(nextKey, url);
      return candidate;
    }
    suffix += 1;
  }
}

function requestOnce(url, outputPath, redirectCount = 0) {
  return new Promise((resolve, reject) => {
    if (redirectCount > 8) {
      reject(new Error("too many redirects"));
      return;
    }
    const parsed = new URL(url);
    const client = parsed.protocol === "http:" ? http : https;
    const req = client.get(
      parsed,
      {
        headers: {
          "User-Agent": userAgent,
          Accept: "*/*",
        },
        timeout: 45_000,
      },
      (res) => {
        const status = res.statusCode || 0;
        if ([301, 302, 303, 307, 308].includes(status) && res.headers.location) {
          res.resume();
          const next = new URL(res.headers.location, parsed).href;
          requestOnce(next, outputPath, redirectCount + 1).then(resolve, reject);
          return;
        }
        if (status < 200 || status >= 300) {
          res.resume();
          reject(new Error(`HTTP ${status}`));
          return;
        }
        const tempPath = `${outputPath}.part`;
        const file = fs.createWriteStream(tempPath);
        let bytes = 0;
        res.on("data", (chunk) => {
          bytes += chunk.length;
        });
        res.pipe(file);
        file.on("finish", async () => {
          file.close(async (err) => {
            if (err) {
              reject(err);
              return;
            }
            try {
              await fsp.rename(tempPath, outputPath);
              resolve({ bytes, status });
            } catch (renameError) {
              reject(renameError);
            }
          });
        });
        file.on("error", reject);
      },
    );
    req.on("timeout", () => req.destroy(new Error("request timeout")));
    req.on("error", reject);
  });
}

async function downloadWithRetries(item) {
  const started = Date.now();
  try {
    const existing = await fsp.stat(item.outputPath).catch(() => null);
    if (existing && existing.size > 0) {
      return {
        ...item,
        status: "skipped_existing",
        bytes: existing.size,
        elapsed_ms: Date.now() - started,
      };
    }
    let lastError = null;
    for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
      try {
        const result = await requestOnce(item.url, item.outputPath);
        return {
          ...item,
          status: "downloaded",
          http_status: result.status,
          bytes: result.bytes,
          attempts: attempt,
          elapsed_ms: Date.now() - started,
        };
      } catch (error) {
        lastError = error;
        await fsp.rm(`${item.outputPath}.part`, { force: true }).catch(() => {});
        await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
      }
    }
    return {
      ...item,
      status: "failed",
      error: String(lastError?.message || lastError || "unknown error"),
      attempts: maxRetries,
      elapsed_ms: Date.now() - started,
    };
  } catch (error) {
    return {
      ...item,
      status: "failed",
      error: String(error?.message || error),
      elapsed_ms: Date.now() - started,
    };
  }
}

async function main() {
  const raw = await fsp.readFile(inputPath, "utf8");
  const urls = [...new Set(raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean))];
  await fsp.mkdir(path.dirname(manifestPath), { recursive: true });
  await fsp.writeFile(manifestPath, "", "utf8");

  const seen = new Map();
  const items = [];
  for (let i = 0; i < urls.length; i += 1) {
    const url = urls[i];
    const [group, category] = categoryFor(url);
    items.push({
      index: i + 1,
      url,
      group,
      category,
      outputPath: await uniqueOutputPath(url, i + 1, seen),
    });
  }

  let cursor = 0;
  let done = 0;
  const counts = new Map();
  const failures = [];

  async function worker() {
    while (cursor < items.length) {
      const item = items[cursor];
      cursor += 1;
      const result = await downloadWithRetries(item);
      await fsp.appendFile(manifestPath, `${JSON.stringify(result)}\n`, "utf8");
      done += 1;
      counts.set(result.status, (counts.get(result.status) || 0) + 1);
      if (result.status === "failed") failures.push(result);
      if (done % 25 === 0 || done === items.length) {
        console.log(
          JSON.stringify({
            done,
            total: items.length,
            downloaded: counts.get("downloaded") || 0,
            skipped: counts.get("skipped_existing") || 0,
            failed: counts.get("failed") || 0,
          }),
        );
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));

  const manifestRows = (await fsp.readFile(manifestPath, "utf8"))
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  const totalBytes = manifestRows
    .filter((row) => row.status !== "failed")
    .reduce((sum, row) => sum + Number(row.bytes || 0), 0);
  const byCategory = {};
  for (const row of manifestRows) {
    const key = `${row.group}/${row.category}`;
    if (!byCategory[key]) byCategory[key] = { files: 0, bytes: 0, failed: 0 };
    byCategory[key].files += 1;
    if (row.status === "failed") byCategory[key].failed += 1;
    byCategory[key].bytes += Number(row.bytes || 0);
  }
  const summary = {
    total_urls: items.length,
    downloaded: counts.get("downloaded") || 0,
    skipped_existing: counts.get("skipped_existing") || 0,
    failed: counts.get("failed") || 0,
    total_bytes: totalBytes,
    total_gb: Number((totalBytes / 1024 / 1024 / 1024).toFixed(3)),
    by_category: byCategory,
    manifest: manifestPath,
    failures: failures.map((row) => ({ url: row.url, outputPath: row.outputPath, error: row.error })),
  };
  await fsp.writeFile(summaryPath, JSON.stringify(summary, null, 2), "utf8");
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
