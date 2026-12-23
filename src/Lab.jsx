import {
  RaceBanner,
  SessionBoard,
  weekendState,
  FeedNote,
  hasSprint,
  useCompactControls,
} from "./Weekend";
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Play,
  Pause,
  RotateCcw,
  Download,
  CalendarDays,
  MapPin,
  ArrowUpRight,
  Radio,
  FlagTriangleRight,
} from "lucide-react";
import {
  useApp,
  useParam,
  Select,
  Head,
  Track,
  Year,
  Tabs,
  Table,
  Countdown,
  Save,
  Flag,
  Chart,
  Share,
  Loading,
} from "./ui";
import { season, get, pad, weekend, stamp, csv } from "./api";
import { Results } from "./Racing";
import events from "./sessions.json";
const session = (id) => events.find((e) => e.id == id) || events[0];
const circuit = (e) =>
  e.circuitId === "albert_park" ? "melbourne" : e.circuitId;
const fmt = (v) =>
  v == null
    ? "—"
    : Math.floor(v / 60) + ":" + (v % 60).toFixed(3).padStart(6, "0");
function EventSelect({ e, change }) {
  return (
    <Select
      hide
      label="Recorded race"
      value={e.id}
      onChange={change}
      items={events.map((x) => [x.id, x.year + " " + x.name + " · Race"])}
    />
  );
}
function useData(url) {
  const [value, set] = useState(),
    [err, error] = useState(false),
    [n, run] = useState(0);
  useEffect(() => {
    let ok = true;
    error(false);
    get("/timing/" + url + ".json", 0)
      .then((r) => {
        if (ok) set({ url, data: r.value });
      })
      .catch(() => {
        if (ok) error(true);
      });
    return () => {
      ok = false;
    };
  }, [url, n]);
  return [
    value?.url === url ? value.data : null,
    <Loading error={err && "Recording unavailable"} retry={() => run(n + 1)} />,
  ];
}
function RaceSummary({ r }) {
  const { db, now, prefs } = useApp();
  const c = db.circuits[r.circuit];
  const { active, up, status } = weekendState(r, now);
  const focus = active || up;
  const winner = db.drivers[r.results.find((x) => x[2] === 1)?.[0]];
  return (
    <section className="weekPanel hubSummary">
      <div className="weekRow">
        <span className="raceLabel">
          Round {pad(r.round)}
          {hasSprint(r) && (
            <>
              {" "}
              <i />
              Sprint weekend
            </>
          )}
        </span>
        <Save
          label={r.name + " " + r.year}
          to={"/calendar/" + r.year + "/" + r.round}
        />
      </div>
      <h2>
        <Flag code={r.country} />
        {r.name}
      </h2>
      <p>
        <CalendarDays />
        {weekend(r)}
        <MapPin />
        {c.place}
      </p>
      <div className="nextSession">
        <div>
          <strong>
            {status}
            {focus ? " · " + focus.name : ""}
          </strong>
          {up && !active ? (
            <Countdown race={up} />
          ) : winner ? (
            <h3>
              {winner.name}
              <small>Race winner</small>
            </h3>
          ) : focus ? (
            <h3>
              {stamp(focus, prefs.tz)}
              <small>Scheduled start</small>
            </h3>
          ) : null}
        </div>
        <Link aria-label="Explore circuit" to={"/circuits/" + c.id}>
          <Track r={r} />
        </Link>
      </div>
      <Link className="weekRow venueLink" to={"/circuits/" + c.id}>
        {c.name}
        <ArrowUpRight size={18} />
      </Link>
      <dl className="raceFigures">
        {[
          ["Length", r.length ? r.length + " km" : null],
          ["Turns", r.turns],
          ["Laps", r.laps],
          ["Distance", r.distance ? r.distance + " km" : null],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v ?? "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
export function Live() {
  const { db, next, now } = useApp();
  const [view, change] = useParam("view", "Weekend"),
    [id, choose] = useParam("session", 9472),
    [year, Y] = useParam("year", season),
    [round, R] = useParam("round", +year === season ? next?.round || 1 : 1);
  const s = db.seasons[year] || db.seasons[season],
    r = s.races.find((x) => x.round == round) || s.races[0],
    e = session(id);
  const compact = useCompactControls();
  const replay = view === "Race replay";
  const closest =
    events
      .filter((x) => circuit(x) === r.circuit)
      .sort((a, b) => b.year - a.year)[0] || events[0];
  return (
    <div className="weekSite">
      <RaceBanner live replay={replay} year={replay ? e.year : r.year}>
        <div className="viewSwitch">
          <button aria-pressed={!replay} onClick={() => change("Weekend")}>
            <CalendarDays />
            Weekend
          </button>
          <button aria-pressed={replay} onClick={() => change("Race replay")}>
            <Play />
            Race replay
          </button>
        </div>
      </RaceBanner>
      <div className="wrap">
        {!replay ? (
          <>
            <div className="weekTools hubTools">
              <div className="weekActions">
                <Year
                  value={r.year}
                  onChange={(v) => {
                    Y(v);
                    R(1);
                  }}
                />
                <Select
                  hide
                  label="Weekend"
                  value={r.round}
                  onChange={R}
                  items={s.races.map((x) => [
                    x.round,
                    compact ? x.name.replace("Grand Prix", "GP") : x.name,
                  ])}
                />
              </div>
              <Link
                className="weekButton"
                title="Race details"
                to={"/calendar/" + r.year + "/" + r.round}
              >
                Race details <ArrowUpRight size={17} />
              </Link>
            </div>
            <div className="hubGrid">
              <RaceSummary r={r} />
              <SessionBoard r={r} />
            </div>
            {weekendState(r, now).status === "Completed" && (
              <Results key={r.date} r={r} />
            )}
            <section className="replayStrip">
              <div>
                <span className="raceLabel">Race replay</span>
                <h2>
                  {closest.year} {closest.name}
                </h2>
                <p>
                  Recorded laps, pit stops and race control messages. Real-time
                  timing is unavailable.
                </p>
              </div>
              <button
                className="weekButton primary"
                onClick={() => {
                  choose(closest.id);
                  change("Race replay");
                  window.scrollTo(0, 0);
                }}
              >
                <Play size={16} fill="currentColor" />
                Watch lap replay
              </button>
            </section>
            <FeedNote year={r.year}>
              <Link to={"/calendar?year=" + r.year}>
                Full calendar <ArrowUpRight size={16} />
              </Link>
            </FeedNote>
          </>
        ) : (
          <>
            <div className="weekTools hubTools">
              <EventSelect e={e} change={choose} />
              <Link className="weekButton" to={"/telemetry?session=" + e.id}>
                Analyse laps <ArrowUpRight size={16} />
              </Link>
            </div>
            <Replay e={e} key={e.id} />
          </>
        )}
      </div>
    </div>
  );
}
function Replay({ e }) {
  const [data, loading] = useData(e.id),
    [lap, set] = useState(0),
    [playing, play] = useState(false),
    [speed, S] = useState(1),
    [driver, pick] = useState(e.traces[0]);
  useEffect(() => {
    if (!playing) return;
    if (lap >= e.laps - 1) {
      play(false);
      return;
    }
    const t = setTimeout(() => set(lap + 1), 2000 / speed);
    return () => clearTimeout(t);
  }, [playing, lap, speed]);
  if (!data) return loading;
  const f = data.frames[lap],
    w = f.weather,
    d = f.rows.find((row) => row.num == driver),
    log = data.frames
      .slice(0, lap + 1)
      .reverse()
      .flatMap((x) => [
        ...x.rows
          .filter((r) => r.pit)
          .map((r) => [x.lap, e.drivers[r.num].code + " pitted · " + r.tyre]),
        ...x.messages.map((m) => [x.lap, m]),
      ]);
  const selected = e.drivers[driver];
  return (
    <>
      <section className="weekPanel lapPlayer">
        <div className="lapControls">
          <button
            className="weekButton primary"
            onClick={() => {
              if (lap === e.laps - 1) set(0);
              play(!playing);
            }}
          >
            {playing ? <Pause /> : <Play fill="currentColor" />}
            {playing ? "Pause" : "Play"}
          </button>
          <button
            aria-label="Restart"
            onClick={() => {
              play(false);
              set(0);
            }}
          >
            <RotateCcw size={18} />
          </button>
          <b>
            Lap {lap + 1} / {e.laps}
          </b>
          <div className="lapRail">
            <input
              type="range"
              aria-label="Lap"
              value={lap}
              min="0"
              max={e.laps - 1}
              onChange={(v) => set(+v.target.value)}
            />
            <div>
              {data.frames
                .filter((x) => x.rows.some((row) => row.pit))
                .map((x) => (
                  <button
                    key={x.lap}
                    title={"Pit stop · Lap " + x.lap}
                    aria-label={"Pit stop on lap " + x.lap}
                    style={{ left: ((x.lap - 1) * 100) / (e.laps - 1) + "%" }}
                    onClick={() => set(x.lap - 1)}
                  />
                ))}
            </div>
          </div>
          <Select
            hide
            label="Playback speed"
            items={[0.5, 1, 2, 4, 8].map((s) => [s, s + "×"])}
            value={speed}
            onChange={S}
          />
        </div>
        <small>
          Orange markers show pit stops. Select a driver to see sector times.
        </small>
      </section>
      <div className="timingGrid">
        <section className="weekPanel crossing">
          <div className="weekRow">
            <h2>
              <FlagTriangleRight />
              Lap crossings
            </h2>
            <span>{f.rows.length} drivers</span>
          </div>
          <Table
            head={[
              "Pos",
              "Driver",
              "± Grid",
              "Gap",
              "Interval",
              "Tyre",
              "Age",
              "Pits",
              "Best",
            ]}
            rows={f.rows.map((row) => [
              pad(row.pos),
              <button
                style={{ "--team": e.drivers[row.num].color }}
                onClick={() => pick(row.num)}
                aria-pressed={+driver === row.num}
              >
                {e.drivers[row.num].code}
              </button>,
              row.change > 0 ? "+" + row.change : row.change,
              row.deficit
                ? "+" + row.deficit + "L"
                : row.pos === 1
                  ? "Leader"
                  : row.gap,
              row.interval,
              <span className={"tyreDot " + row.tyre} title={row.tyre}>
                {row.tyre?.[0] || "–"}
              </span>,
              row.age,
              row.pits,
              fmt(row.best),
            ])}
          />
        </section>
        <div className="driverFeed">
          <section
            className="weekPanel lapDriver"
            style={{ "--team": selected.color }}
          >
            <div className="weekRow">
              <h2>{selected.name}</h2>
              <b>#{driver}</b>
            </div>
            <small>{selected.team}</small>
            {d ? (
              <dl className="raceFigures">
                {[fmt(d.time), ...d.sectors].map((v, i) => (
                  <div key={i}>
                    <dt>{i ? "S" + i : "Lap"}</dt>
                    <dd>{v ?? "—"}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p>No crossing this lap.</p>
            )}
            <div className="weekRow trackWeather">
              <Track r={{ circuit: circuit(e) }} />
              <div>
                {e.circuit}
                {w && (
                  <small>
                    Track {w.track}°C · Air {w.air}°C
                  </small>
                )}
              </div>
            </div>
          </section>
          <section className="weekPanel lapNews">
            <h2>
              <Radio />
              Race control
            </h2>
            {f.flag && <strong>{f.flag}</strong>}
            {log.length ? (
              log.slice(0, 16).map(([n, msg], i) => (
                <div key={i}>
                  <b>Lap {n}</b>
                  {msg}
                </div>
              ))
            ) : (
              <p>No messages yet</p>
            )}
          </section>
        </div>
      </div>
      <div className="feedNote">
        <span>
          Recorded lap crossings before post-race penalties ·{" "}
          {new Date(e.updated).toLocaleString()}
        </span>
        <a href="/timing/CREDITS.txt">OpenF1 & Jolpica</a>
      </div>
    </>
  );
}
const channels = [
  "Distance",
  "Speed",
  "Throttle",
  "Brake",
  "Gear",
  "RPM",
  "DRS",
  "Elapsed",
  "Delta",
];
function align(lap) {
  return Array.from({ length: 201 }, (_, i) => {
    const f = i / 200;
    const j = lap.samples.findIndex((x) => x[0] >= f);
    const b = lap.samples[j < 0 ? lap.samples.length - 1 : j],
      a = lap.samples[Math.max(j - 1, 0)],
      ratio = j <= 0 ? 1 : (f - a[0]) / (b[0] - a[0] || 1);
    return b.map((v, k) =>
      k === 0
        ? f
        : v == null || a[k] == null
          ? null
          : [2, 3, 4, 6].includes(k)
            ? ratio > 0.5
              ? v
              : a[k]
            : +(a[k] + (v - a[k]) * ratio).toFixed(3),
    );
  });
}
function Trace({ e }) {
  const [a, A] = useParam("a", e.traces[0]),
    [b, B] = useParam("b", e.traces[1]),
    [la, LA] = useParam("lapA", "fast"),
    [lb, LB] = useParam("lapB", "fast"),
    [metric, pick] = useParam("channel", "Speed"),
    [zoom, Z] = useState(0),
    [cursor, C] = useState(null);
  const ids = [a, b].map((x, i) => (e.traces.includes(+x) ? +x : e.traces[i]));
  const [one, l1] = useData(e.id + "-" + ids[0]),
    [two, l2] = useData(e.id + "-" + ids[1]);
  if (!one || !two) return !one ? l1 : l2;
  const laps = [one, two].map(
      (data, i) =>
        data.find((x) => x.lap === [+la, +lb][i]) ||
        data.reduce((p, x) => (p.time < x.time ? p : x)),
    ),
    names = ids.map((i) => e.drivers[i].code);
  const aligned = laps.map(align),
    labels = aligned[0].map((x) => +((x[0] * e.length) / 1000).toFixed(2)),
    delta = aligned[0].map((v, i) => +(v[7] - aligned[1][i][7]).toFixed(3)),
    k = channels.indexOf(metric);
  const series = (ch) =>
    aligned.map((d, i) => ({
      name: names[i] + " L" + laps[i].lap,
      color: i ? "#ff983f" : "#61caff",
      data: d.map((r) => r[ch]).slice(zoom, zoom ? zoom + 81 : 201),
    }));
  const visible = labels.slice(zoom, zoom ? zoom + 81 : 201);
  const timing = [
    ...laps.map((l) => [
      l.time,
      ...l.sectors,
      Math.max(...l.samples.map((s) => s[1])),
    ]),
  ];
  return (
    <>
      <div className="two">
        {[one, two].map((data, i) => (
          <div className="tools" key={i}>
            <Select
              label={"Driver " + (i ? "B" : "A")}
              items={e.traces.map((x) => [x, e.drivers[x].name])}
              value={ids[i]}
              onChange={(v) => {
                (i ? B : A)(v);
                (i ? LB : LA)("fast");
              }}
            />
            <Select
              label="Lap"
              value={
                data.some((x) => x.lap == [la, lb][i]) ? [la, lb][i] : "fast"
              }
              items={[
                ["fast", "Fastest lap"],
                ...data.map((x) => [
                  x.lap,
                  "Lap " + x.lap + " · " + fmt(x.time),
                ]),
              ]}
              onChange={i ? LB : LA}
            />
            <b>{laps[i].tyre}</b>
          </div>
        ))}
      </div>
      <div className="rankgrid">
        <section className="panel">
          <div className="spread">
            <h2>Lap comparison</h2>
            <button
              className="btn sm"
              onClick={() => {
                Z(zoom ? 0 : Math.max(1, Math.min(120, (cursor ?? 100) - 40)));
                C(null);
              }}
            >
              {zoom ? "Reset zoom" : "Zoom in"}
            </button>
          </div>
          <Tabs
            value={metric}
            items={channels
              .slice(1, 7)
              .filter((x) => x !== "DRS" || e.year < 2026)}
            onChange={pick}
          />
          <Chart
            index={cursor}
            onHover={C}
            labels={visible}
            unit={
              ["", "km/h", "%", "%", "gear", "rpm", "DRS code"][k] + " · km"
            }
            series={series(k)}
          />
          <h3 className="block">Time delta</h3>
          <Chart
            index={cursor}
            onHover={C}
            labels={visible}
            unit="seconds · km"
            series={[
              {
                data: delta.slice(zoom, zoom ? zoom + 81 : 201),
                color: "#bca1ff",
                name: names[0] + " − " + names[1],
              },
            ]}
          />
        </section>
        <div>
          <section className="panel">
            <h2>Lap summary</h2>
            <Table
              head={["Metric", ...names, "Δ"]}
              rows={[
                "Time",
                "Sector 1",
                "Sector 2",
                "Sector 3",
                "Max km/h",
              ].map((m, i) => [
                m,
                ...timing.map((t) => (i ? t[i] : fmt(t[i]))),
                timing.every((t) => t[i] != null)
                  ? +(timing[0][i] - timing[1][i]).toFixed(3)
                  : null,
              ])}
            />
            <p className="block">
              {names[timing[0][0] <= timing[1][0] ? 0 : 1]} recorded the quicker
              lap by {Math.abs(timing[0][0] - timing[1][0]).toFixed(3)} s.
            </p>
          </section>
          <div className="panel block">
            <div className="spread">
              <Track r={{ circuit: circuit(e) }} />
              <div>
                {e.circuit}
                <small>{e.length / 1000} km · historical</small>
              </div>
            </div>
            <button
              className="btn sm"
              onClick={() =>
                csv("lap-comparison", [
                  [
                    "Driver",
                    "Lap",
                    "Distance fraction",
                    ...channels.slice(1, 8),
                  ],
                  ...aligned.flatMap((d, i) =>
                    d.map((v) => [names[i], laps[i].lap, ...v]),
                  ),
                ])
              }
            >
              <Download /> Export CSV
            </button>
          </div>
        </div>
      </div>
      <p className="source">
        Recorded OpenF1 samples aligned by estimated distance. Delta uses
        elapsed sample times. <a href="/timing/CREDITS.txt">Data notes</a> ·{" "}
        {new Date(e.updated).toLocaleDateString()}
      </p>
    </>
  );
}
export function Lab() {
  const [id, set] = useParam("session", 9472),
    e = session(id);
  return (
    <div className="page">
      <Head
        tag="Telemetry Lab · Historical"
        title="Telemetry Analysis"
        technical
      >
        <Share label={"Telemetry · " + e.year + " " + e.name} />
      </Head>
      <EventSelect
        e={e}
        change={(v) => location.assign("/telemetry?session=" + v)}
      />
      <Trace e={e} key={id} />
    </div>
  );
}
