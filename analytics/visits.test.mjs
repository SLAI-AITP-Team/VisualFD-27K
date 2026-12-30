import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { runInNewContext } from "node:vm";
import worker from "./worker.mjs";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const origin = "https://slai-aitp-team.github.io";

test("one visitor across reloads and calendar days, no public read endpoint", async () => {
  const db = new DatabaseSync(":memory:");
  db.exec(read("schema.sql"));
  let day = "2026-12-27";
  db.function("date", { varargs: true }, () => day);
  const env = {
    IP_KEY: "test-only",
    DB: {
      prepare(sql) {
        return { bind: (...args) => ({ run: () => db.prepare(sql).run(...args) }) };
      },
    },
  };
  const visit = (ip, headers = {}, method = "POST") =>
    worker.fetch(
      new Request("https://example.org/visit?source=github", {
        method,
        headers: {
          Origin: origin,
          "CF-Connecting-IP": ip,
          "User-Agent": "Mozilla/5.0",
          ...headers,
        },
      }),
      env,
    );
  const ip = "192.0.2.1";
  const replies = await Promise.all(Array.from({ length: 8 }, () => visit(ip)));
  assert.ok(replies.every((r) => r.status === 204 && !r.body));
  await visit("192.0.2.2");
  await visit(ip, { "User-Agent": "Googlebot" });
  await visit(ip, { DNT: "1" });
  assert.equal((await visit(ip, { Origin: "https://example.com" })).status, 404);
  assert.equal((await visit(ip, {}, "GET")).status, 404);
  day = "2026-12-28";
  await visit(ip);
  assert.equal(db.prepare("SELECT length(visitor) AS size FROM visits").get().size, 32);
  const totals = db
    .prepare("SELECT count(distinct visitor), sum(views), count(*) FROM visits")
    .get();
  assert.deepEqual(Object.values(totals), [2, 10, 3]);
  const report = new DatabaseSync(":memory:");
  report.exec(read("schema.sql"));
  report.exec(read("report.sql"));
  report.exec(
    "INSERT INTO visits VALUES ('2026-12-27',x'01','direct','XX',2),('2026-12-28',x'01','direct','XX',1)",
  );
  const rows = read("report.sql")
    .trim()
    .split(/;\s*/)
    .filter(Boolean)
    .map((s) => report.prepare(s).all());
  assert.deepEqual(
    rows.map((r) => r.length),
    [1, 2, 2, 1, 1, 1],
  );
  assert.equal(rows[3][0].unique_ips, 1);
  assert.equal(rows[3][0].page_views, 3);
});

test("visible page sends one category only and respects privacy preferences", () => {
  for (const blocked of [false, true]) {
    const calls = [];
    const document = Object.assign(new EventTarget(), {
      currentScript: { dataset: { endpoint: "https://example.org/visit" } },
      referrer: "https://github.com/owner/repo?private=abc",
      visibilityState: "hidden",
    });
    runInNewContext(read("../docs/visits.js"), {
      document,
      URL,
      location: { origin, pathname: "/VisualFD-27K/" },
      navigator: { globalPrivacyControl: blocked },
      fetch: async (...args) => calls.push(args),
    });
    assert.equal(calls.length, 0);
    document.visibilityState = "visible";
    for (let i = 0; i < 3; i++) document.dispatchEvent(new Event("visibilitychange"));
    assert.equal(calls.length, blocked ? 0 : 1);
    if (!blocked) {
      assert.equal(calls[0][0], "https://example.org/visit?source=github");
      assert.equal(calls[0][1].credentials, "omit");
      assert.equal(calls[0][1].referrerPolicy, "no-referrer");
    }
  }
});
