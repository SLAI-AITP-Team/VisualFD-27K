// Run with Node 22+ and an authenticated Wrangler CLI. Keep Cloudflare's local state off OneDrive.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const cli = process.env.WRANGLER || "npx";
const prefix = process.env.WRANGLER ? [] : ["--yes", "wrangler@4.177.0"];
const name = "visualfd-page-visits";
const action = process.argv[2];
if (!["deploy", "report"].includes(action)) throw new Error("Use deploy or report");
const cwd = mkdtempSync(join(tmpdir(), "visualfd-visits-"));
const path = (file) => new URL(file, import.meta.url);
const read = (file) => readFileSync(path(file), "utf8");
function wrangler(...args) {
  return execFileSync(cli, [...prefix, ...args], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
    env: { ...process.env, WRANGLER_HIDE_BANNER: "true", CI: "true" },
  });
}
function sql(query) {
  return JSON.parse(wrangler("d1", "execute", name, "--remote", "--json", "--command=" + query));
}
function deploy() {
  const html = read("../docs/index.html");
  const tag = /<script defer src="\.\/visits\.js" data-endpoint="[^"]*"><\/script>/;
  if (!tag.test(html)) throw new Error("Missing visits script tag");
  const findDatabase = () =>
    JSON.parse(wrangler("d1", "list", "--json")).find((d) => d.name === name);
  let database = findDatabase();
  if (!database) {
    wrangler("d1", "create", name, "--update-config=false");
    database = findDatabase();
  }
  if (!database?.uuid) throw new Error("D1 database unavailable");
  copyFileSync(path("worker.mjs"), join(cwd, "worker.mjs"));
  const config = {
    name,
    main: "worker.mjs",
    compatibility_date: "2026-01-01",
    workers_dev: true,
    preview_urls: false,
    observability: { enabled: false },
    d1_databases: [{ binding: "DB", database_name: name, database_id: database.uuid }],
  };
  writeFileSync(join(cwd, "wrangler.json"), JSON.stringify(config));
  sql(read("schema.sql"));
  const output = wrangler("deploy");
  const endpoint = output.match(/https:\/\/visualfd-page-visits\.[a-z0-9-]+\.workers\.dev/)?.[0];
  if (!endpoint) throw new Error("Check the workers.dev address in Cloudflare");
  const secrets = JSON.parse(wrangler("secret", "list", "--format", "json"));
  if (!secrets.some((s) => s.name === "IP_KEY")) {
    if (sql("SELECT 1 FROM visits LIMIT 1")[0].results.length)
      throw new Error("Restore the original IP_KEY to preserve deduplication");
    execFileSync(cli, [...prefix, "secret", "put", "IP_KEY"], {
      cwd,
      input: randomBytes(32).toString("hex"),
      stdio: ["pipe", "ignore", "inherit"],
    });
  }
  writeFileSync(
    path("../docs/index.html"),
    html.replace(
      tag,
      '<script defer src="./visits.js" data-endpoint="' + endpoint + '/visit"></script>',
    ),
  );
  console.log(endpoint + "/visit");
}
try {
  if (action === "report") {
    const sections = ["Total", "Daily", "Weekly", "Monthly", "Source", "Region"];
    sql(read("report.sql")).forEach(({ results }, i) => {
      console.log(sections[i]);
      console.table(results);
    });
  } else {
    deploy();
  }
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
