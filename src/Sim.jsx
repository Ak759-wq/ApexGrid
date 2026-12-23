import React, { useState } from "react";
import {
  useApp,
  useParam,
  Head,
  Name,
  Year,
  Stats,
  Select,
  Tabs,
  Table,
  Chart,
  Share,
} from "./ui";
import { season, last, when } from "./api";
import { strategy, tyreLoss, compounds, predict, points } from "./model";
function Prediction() {
  const { db } = useApp(),
    [year, Y] = useParam("year", season),
    [round, set] = useState("1"),
    [raw, change] = useParam("picks", "{}");
  let picks = {};
  try {
    const obj = JSON.parse(raw);
    if (Object.values(obj).every((x) => Array.isArray(x))) picks = obj;
  } catch {}
  const s = db.seasons[year] || db.seasons[season],
    drivers = s.drivers,
    weekends = s.races.filter((r) => +year !== season || when(r) > Date.now()),
    options = weekends.flatMap((r) => [
      [String(r.round), r.name],
      ...(r.sessions.some((x) => x.name === "Sprint") || r.sprint?.length
        ? [[r.round + "s", r.name + " · Sprint"]]
        : []),
    ]);
  const id = options.some((x) => x[0] === round)
      ? round
      : options[0]?.[0] || "1",
    sprint = id.endsWith("s"),
    assigned = picks[id] || [],
    projected = predict(
      drivers.map((d) => (+year === season ? d : { ...d, points: 0, wins: 0 })),
      picks,
    );
  return (
    <>
      <div className="tools">
        <Year
          min={2022}
          value={year}
          onChange={(v) => {
            Y(v);
            change("{}");
            set("1");
          }}
        />
        <Select hide label="Race" items={options} value={id} onChange={set} />
        <button className="btn sm" onClick={() => change("{}")}>
          Reset predictions
        </button>
      </div>
      <p>
        Predictions use{" "}
        {+year === season
          ? "published points or zero before the opener"
          : "a fresh season starting at zero"}
        . Assign scoring places across weekends. Unassigned positions earn no
        points. Points ties remain provisional.
      </p>
      <div className="two">
        <section className="panel">
          <h2>Predicted finish</h2>
          {Array.from({ length: sprint ? 8 : 10 }, (_, i) => (
            <div className="spread" key={i}>
              <b>P{i + 1}</b>
              <Select
                hide
                label={"Position " + (i + 1)}
                value={assigned[i] || ""}
                items={[
                  ["", "Select driver"],
                  ...drivers
                    .filter(
                      (d) => !assigned.includes(d.id) || assigned[i] === d.id,
                    )
                    .map((d) => [d.id, db.drivers[d.id]?.name]),
                ]}
                onChange={(v) => {
                  const next = assigned.slice();
                  next[i] = v;
                  change(JSON.stringify({ ...picks, [id]: next }));
                }}
              />
              <small>+{points(i, sprint)} pts</small>
            </div>
          ))}
        </section>
        <section className="panel">
          <h2>Projected standings</h2>
          <Table
            head={["Pos", "Driver", "Added", "Projected"]}
            rows={projected.map((x, i) => [
              i + 1,
              <Name id={x.id} />,
              x.extra,
              x.projected,
            ])}
          />
        </section>
      </div>
    </>
  );
}
function Num({ label, v, change, min = 0, max = 200, step = 1 }) {
  return (
    <label>
      <small>{label}</small>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={v}
        onChange={(e) => change(Math.max(min, Math.min(max, +e.target.value)))}
      />
    </label>
  );
}
const defaults = {
  base: 92,
  rate: 0.07,
  fuel: 0.04,
  loss: 20,
  stop: 2.5,
  rain: 0,
  safety: 0,
};
function Planner({ mode }) {
  const { db, next } = useApp(),
    [round, R] = useParam("round", next?.round || 1),
    [raw, set] = useParam("plan", "{}");
  const races = db.seasons[season].races,
    r = races.find((x) => x.round == round) || races[0];
  let opts = {};
  try {
    const v = JSON.parse(raw);
    for (const k of [...Object.keys(defaults), "laps"])
      if (Number.isFinite(v[k]) && v[k] >= 0 && v[k] <= 200) opts[k] = v[k];
    if (opts.laps != null)
      opts.laps = Math.min(100, Math.max(10, Math.round(opts.laps)));
    if (
      Array.isArray(v.stops) &&
      v.stops.length >= 1 &&
      v.stops.length <= 3 &&
      v.stops.every(
        (n, i) =>
          Number.isInteger(n) &&
          n > (v.stops[i - 1] || 0) &&
          n < (opts.laps || r.laps || 57),
      )
    )
      opts.stops = v.stops;
    if (
      Array.isArray(v.tyres) &&
      v.tyres.length === 4 &&
      v.tyres.every((t) => Object.hasOwn(compounds, t))
    )
      opts.tyres = v.tyres;
  } catch {}
  const update = (obj) => set(JSON.stringify({ ...opts, ...obj }));
  const laps = opts.laps || r.laps || 57;
  const conf = {
    ...defaults,
    laps,
    stops: [Math.round(laps * 0.44)],
    tyres: ["Medium", "Hard", "Medium", "Soft"],
    ...opts,
  };
  const stops = conf.stops,
    delta = mode === "Tyres",
    plans = [1, 2, 3].map((n) => ({
      ...conf,
      stops:
        n === stops.length
          ? stops
          : Array.from({ length: n }, (_, i) =>
              Math.round((laps * (i + 1)) / (n + 1)),
            ),
    })),
    run = strategy(conf),
    base = plans.map(strategy);
  const series = delta
    ? Object.keys(compounds).map((name, i) => ({
        name,
        color: ["#ff6363", "#ffd942", "#eef2fa", "#46e09e", "#46adff"][i],
        data: Array.from(
          { length: laps },
          (_, i) =>
            +tyreLoss(
              name,
              i,
              conf.rate,
              conf.rain && i + 1 >= conf.rain,
            ).toFixed(2),
        ),
      }))
    : base.map((p, i) => ({
        name: i + 1 + " stop" + (i ? "s" : ""),
        color: ["#f59235", "#5ccbff", "#8ad67b"][i],
        data: p.times,
      }));
  return (
    <>
      <div className="tools">
        <Select
          label="Circuit"
          value={r.round}
          items={races.map((r) => [r.round, db.circuits[r.circuit]?.short])}
          onChange={(v) => {
            R(v);
            set("{}");
          }}
        />
        <Num
          label="Race laps"
          v={laps}
          min={10}
          max={100}
          change={(v) =>
            update({ laps: Math.round(v), stops: [Math.round(v / 2)] })
          }
        />
        <button className="btn sm" onClick={() => set("{}")}>
          Reset inputs
        </button>
      </div>
      <div className="rankgrid">
        <section className="panel">
          <h2>{delta ? "Tyre degradation" : "Lap time by strategy"}</h2>
          <Chart
            series={series}
            unit={delta ? "loss (s) · tyre age" : "seconds · lap"}
          />
          {!delta && (
            <>
              <Stats
                values={{
                  "Estimated time":
                    Math.floor(run.total / 60) +
                    "m " +
                    (run.total % 60).toFixed(1) +
                    "s",
                  "Pit loss": run.pitLoss.toFixed(1) + "s",
                  Stops: stops.length,
                }}
              />
              <Table
                head={["Stops", "Pit laps", "Time (s)", "Δ to fastest"]}
                rows={base.map((b, i) => [
                  i + 1,
                  plans[i].stops.join(", "),
                  b.total.toFixed(2),
                  (b.total - Math.min(...base.map((p) => p.total))).toFixed(2),
                ])}
              />
            </>
          )}
          {delta && (
            <Table
              head={["Tyre", "Initial offset", "Loss per lap"]}
              rows={Object.entries(compounds).map(([n, [v, m]]) => [
                n,
                v + "s",
                (m * conf.rate).toFixed(3) + "s",
              ])}
            />
          )}
        </section>
        <section className="panel">
          <h2>Model inputs</h2>
          <div className="fields">
            {Object.entries({
              base: ["Base lap (s)", 40, 200, 0.1],
              rate: ["Wear (s/lap)", 0, 1, 0.01],
              fuel: ["Fuel gain (s/lap)", 0, 0.2, 0.01],
              loss: ["Lane loss (s)", 0, 60, 0.1],
              stop: ["Stationary (s)", 0, 20, 0.1],
              rain: ["Rain from lap", 0, laps, 1],
              safety: ["Safety car lap", 0, laps, 1],
            })
              .filter(([k]) => !delta || ["rate", "rain"].includes(k))
              .map(([k, [label, min, max, step]]) => (
                <Num
                  key={k}
                  label={label}
                  v={conf[k]}
                  min={min}
                  max={max}
                  step={step}
                  change={(v) => update({ [k]: v })}
                />
              ))}
          </div>
          {!delta && (
            <>
              <div className="tools">
                <Select
                  label="Number of stops"
                  items={[1, 2, 3]}
                  value={stops.length}
                  onChange={(v) => update({ stops: plans[v - 1].stops })}
                />
              </div>
              {[0, ...stops].map((x, i) => (
                <div className="fields" key={i}>
                  <Select
                    label={"Stint " + (i + 1)}
                    items={Object.keys(compounds)}
                    value={conf.tyres[i]}
                    onChange={(v) =>
                      update({
                        tyres: conf.tyres.map((a, j) => (i === j ? v : a)),
                      })
                    }
                  />
                  {i < stops.length && (
                    <Num
                      label="Pit after lap"
                      v={stops[i]}
                      min={x + 1}
                      max={(stops[i + 1] || laps) - 1}
                      change={(v) =>
                        update({
                          stops: stops.map((a, j) =>
                            i === j ? Math.round(v) : a,
                          ),
                        })
                      }
                    />
                  )}
                </div>
              ))}
            </>
          )}
        </section>
      </div>
      <p className="source">
        Illustrative estimates. Linear tyre wear resets after each stop. Fuel
        burn reduces lap time. Rain adds 12 seconds to slick laps. A safety car
        reduces transit loss by 40% on the selected lap. Zero disables an event.
        Alternate strategies use evenly spaced stops and the same tyre sequence.
        Traffic and regulations are excluded.
      </p>
    </>
  );
}
export default function Sim() {
  const [mode, set] = useParam("mode", "Race");
  return (
    <div className="page">
      <Head
        technical
        tag="Simulators · Predictions"
        image={
          mode === "Championship"
            ? "/img/story1.webp"
            : mode === "Pits"
              ? "/img/wide-3.webp"
              : mode === "Tyres"
                ? "/studio/edition-1.webp"
                : "/studio/edition-2.webp"
        }
        title={
          mode === "Championship"
            ? "Championship Predictor"
            : mode === "Pits"
              ? "Pit Stop Simulator"
              : mode === "Tyres"
                ? "Tyre Strategy Simulator"
                : "Race Strategy Simulator"
        }
      >
        <Share label={mode + " scenario"} />
      </Head>
      <Tabs
        value={mode}
        onChange={set}
        items={["Championship", "Race", "Tyres", "Pits"]}
      />
      {mode === "Championship" ? <Prediction /> : <Planner mode={mode} />}
    </div>
  );
}
