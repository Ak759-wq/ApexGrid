import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { points, predict, strategy, tyreLoss } from "../src/model.js";
import { stamp, normalizeSessions, when, weekend } from "../src/api.js";
const db = JSON.parse(readFileSync("public/data/archive.json"));
test("championship race and sprint points", () => {
  assert.equal(points(0), 25);
  assert.equal(points(7, true), 1);
  assert.equal(points(10), 0);
  assert.equal(
    predict(
      [
        { id: "a", points: 12 },
        { id: "b", points: 3 },
      ],
      { 1: ["b", "a"], "1s": ["b"] },
    )[0].projected,
    36,
  );
});
test("stints, pit losses and degradation", () => {
  const run = strategy({
    base: 100,
    rate: 0.1,
    fuel: 0,
    loss: 20,
    stop: 2,
    stops: [2],
    tyres: ["Medium", "Medium"],
    laps: 4,
    rain: 0,
    safety: 0,
  });
  assert.deepEqual(run.times, [100, 122.1, 100, 100.1]);
  assert.equal(run.pitLoss, 22);
  assert.ok(
    tyreLoss("Soft", 24, 0.1, false) > tyreLoss("Hard", 24, 0.1, false),
  );
});
test("Bahrain start times and local dates", () => {
  const r = db.seasons[2027].races[0];
  assert.equal(weekend(r), "12–14 Mar 2027");
  assert.equal(stamp(r, "Asia/Kolkata"), "20:30");
  assert.equal(stamp(r, "UTC"), "15:00");
  assert.equal(when(r), Date.parse("2027-03-14T15:00Z"));
});
test("session validation and cancellations", () => {
  assert.deepEqual(normalizeSessions([{}]), []);
  assert.equal(
    normalizeSessions([
      {
        session_name: "Race",
        date_start: "2027-03-14T15:00:00+00:00",
        is_cancelled: true,
      },
    ])[0].cancelled,
    true,
  );
});
test("race archive integrity and media", () => {
  for (const [year, s] of Object.entries(db.seasons)) {
    if (year <= 2026) assert.ok(s.drivers.some((x) => x.position === 1));
    else assert.equal(s.races.length, 24);
    for (const r of s.races) {
      assert.ok(db.circuits[r.circuit]);
      if (r.layout)
        assert.ok(existsSync("public/data/tracks/" + r.layout + ".svg"));
      for (const x of r.results) {
        assert.ok(db.drivers[x[0]]);
        assert.ok(db.teams[x[1]]);
      }
    }
    if (year >= 2026)
      for (const d of s.drivers)
        assert.ok(existsSync("public/photos/" + d.id + ".webp"));
  }
});

test("every 2026 team has a distinct, credited 3D car", async () => {
  const { grid, carURL } = await import("../src/cars.js");
  const credits = readFileSync("public/models/credits.txt", "utf8");
  const urls = new Set();
  for (const { id } of db.seasons[2026].teams) {
    const url = carURL(id);
    assert.ok(!urls.has(url), id);
    urls.add(url);
    if (grid[id][2]) {
      assert.match(
        url,
        /^https:\/\/cdn\.jsdelivr\.net\/gh\/[^@]+@[a-f0-9]{40}\//,
      );
      assert.ok(credits.includes(grid[id][2]));
      continue;
    }
    assert.ok(credits.includes(grid[id][1]));
    const data = readFileSync("public" + url);
    assert.equal(data.toString("utf8", 0, 4), "glTF");
    assert.equal(data.readUInt32LE(8), data.length);
    const gltf = JSON.parse(
      data.toString("utf8", 20, 20 + data.readUInt32LE(12)),
    );
    const parts = gltf.nodes.map((n) => n.name);
    for (const name of [
      "Body",
      "Front_Wing",
      "Rear_Wing",
      "FL_Wheel",
      "FR_Wheel",
      "RL_Wheel",
      "RR_Wheel",
    ]) {
      assert.ok(parts.includes(name), id + " / " + name);
    }
    assert.ok(
      gltf.images.length && gltf.images.every((i) => i.bufferView != null),
    );
    assert.ok(gltf.extensionsUsed.includes("EXT_meshopt_compression"));
  }
  assert.equal(urls.size, 11);
});
