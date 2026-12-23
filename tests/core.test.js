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
