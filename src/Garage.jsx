import React, { useState, useRef, useEffect } from "react";
import { Box, Maximize, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { useApp, useParam, Head, Select, Tabs, Stats, Table } from "./ui";
import { color, last } from "./api";
import { grid, carURL } from "./cars";
const parts = [
  [
    "Front wing",
    "The flaps shape the air reaching the front wheels and create load on the front axle.",
    -2.44,
    0.2,
    0,
  ],
  [
    "Rear wing",
    "The rear aerofoil adds stability at speed, with a drag cost on straights.",
    2.37,
    1,
    0,
  ],
  [
    "Halo",
    "A titanium structure diverts large objects away from the driver’s head.",
    -0.45,
    0.97,
    0,
  ],
  [
    "Cockpit",
    "The survival cell surrounds the driver and houses the seat and controls.",
    -0.28,
    0.74,
    0,
  ],
  [
    "Sidepods",
    "The inlets feed cooling air to heat exchangers beside the survival cell.",
    0.45,
    0.55,
    0.64,
  ],
  [
    "Floor",
    "The underbody controls airflow beneath the car to generate downforce.",
    0.2,
    0.1,
    0.79,
  ],
  [
    "Diffuser",
    "An expanding passage lets underfloor flow recover pressure toward the rear.",
    2.1,
    0.16,
    0,
  ],
  [
    "Suspension",
    "Wishbones locate the wheels and transmit forces to the chassis.",
    -1.54,
    0.39,
    0.58,
  ],
  [
    "Brake ducts",
    "Ducts direct cooling air toward the brake discs and calipers.",
    -1.64,
    0.4,
    0.68,
  ],
  [
    "Tyres",
    "The contact patches carry braking, acceleration and cornering loads.",
    -1.64,
    0.37,
    0.9,
  ],
  [
    "Power unit",
    "The engine and electrical system deliver torque through the gearbox.",
    1.14,
    0.61,
    0,
  ],
  [
    "Air intake",
    "The opening above the driver feeds the engine and auxiliary cooling systems.",
    0.19,
    1.09,
    0,
  ],
  [
    "Steering wheel",
    "The driver controls steering, energy settings and brake balance from the wheel.",
    -0.62,
    0.69,
    0,
  ],
];
export function Model({ team, part, light, compact }) {
  const ref = useRef(),
    ctrl = useRef({ part, light, explode: false }),
    [status, setStatus] = useState("loading"),
    [attempt, retry] = useState(0),
    [explode, set] = useState(false);
  const custom = import.meta.env.VITE_MODEL_URL;
  const fallback = status === "error";
  useEffect(() => {
    const controller = new AbortController();
    let dispose;
    // Keep the matching team photo visible while retrying after a WebGL failure.
    setStatus((previous) => (previous === "error" ? "error" : "loading"));
    import("./scene")
      .then(async (m) => {
        if (controller.signal.aborted) return;
        dispose = await m.scene(
          ref.current,
          custom || carURL(team),
          parts,
          ctrl,
          controller.signal,
          Boolean(custom),
          compact,
        );
        if (controller.signal.aborted) dispose();
        else setStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    return () => {
      controller.abort();
      dispose?.();
      ctrl.current = { ...ctrl.current, update: null, command: null };
    };
  }, [team, attempt, compact, custom]);
  useEffect(() => {
    const reset =
      ctrl.current.part !== part || ctrl.current.explode !== explode;
    Object.assign(ctrl.current, { part, light, explode });
    ctrl.current.update?.(reset);
  }, [part, light, explode]);
  function command(type) {
    ctrl.current?.command?.(type);
  }
  return (
    <>
      <div className="showroom" data-light={light} ref={ref}>
        {status === "loading" && (
          <div className="carLoading" role="status">
            <span />
            Loading {custom ? "model" : grid[team][0]}…
          </div>
        )}
        {fallback && (
          <>
            <img
              alt="Archive race photograph"
              src={"/photos/team-" + team + ".webp"}
            />
            <div className="carError">
              <small>Model or WebGL unavailable · 2026 photo</small>
              <button
                onClick={() => {
                  setStatus("loading");
                  retry((n) => n + 1);
                }}
              >
                Retry 3D
              </button>
            </div>
          </>
        )}
        {status === "ready" && !compact && (
          <>
            <button
              className="icon full"
              aria-label="Fullscreen"
              onClick={() =>
                document.fullscreenElement
                  ? document.exitFullscreen()
                  : ref.current.requestFullscreen?.()
              }
            >
              <Maximize />
            </button>
            <div className="tools">
              <button
                className="icon"
                aria-label="Zoom in"
                onClick={() => command("in")}
              >
                <ZoomIn />
              </button>
              <button
                className="icon"
                aria-label="Zoom out"
                onClick={() => command("out")}
              >
                <ZoomOut />
              </button>
              <button
                className="icon"
                aria-label="Reset camera"
                onClick={() => command("Reset")}
              >
                <RotateCcw />
              </button>
              {["Front", "Side", "Rear", "Top"].map((x) => (
                <button key={x} onClick={() => command(x)}>
                  {x}
                </button>
              ))}
              {!import.meta.env.VITE_MODEL_URL && (
                <button
                  className={explode ? "accent" : ""}
                  onClick={() => set(!explode)}
                >
                  {explode ? "Assemble" : "Explode"}
                </button>
              )}
            </div>
          </>
        )}
      </div>
      {!compact && (
        <div className="modelNote">
          {!fallback && <small>Drag to orbit · Pinch or scroll to zoom</small>}
          {!custom && (
            <a href="/models/credits.txt">
              3D model · {grid[team][2] || "Tyler_Dave"} ↗
            </a>
          )}
        </div>
      )}
    </>
  );
}
export default function Garage() {
  const { db } = useApp(),
    [id, choose] = useParam("team", "mclaren"),
    [part, P] = useState(-1),
    [light, L] = useState("Studio");
  const s = db.seasons[last],
    team =
      s.teams.find((t) => t.id === id) ||
      s.teams.find((t) => t.id === "mclaren"),
    cars = Object.entries(db.seasons)
      .reverse()
      .filter(([y]) => y <= last)
      .map(([y, v]) => [y, v.teams.find((t) => t.id === team.id)])
      .filter((x) => x[1]);
  return (
    <div className="page garage" style={{ "--paint": color(team.id) }}>
      <Head
        tag="3D Garage"
        title="The F1 Garage"
        desc={
          import.meta.env.VITE_MODEL_URL
            ? "Explore the car in 3D."
            : db.teams[team.id].name + " " + grid[team.id][0] + " · 2026 season"
        }
      >
        <div className="paintSelector">
          <span style={{ background: color(team.id) }} />
          <Select
            hide
            label="Livery"
            value={team.id}
            items={s.teams.map((t) => [t.id, db.teams[t.id].name])}
            onChange={(v) => {
              P(-1);
              choose(v);
            }}
          />
        </div>
      </Head>
      <div className="rankgrid">
        <div>
          <Model key={team.id} team={team.id} light={light} part={part} />
        </div>
        <section className="panel">
          <div className="finish">
            {db.teams[team.id].name} · {grid[team.id][0]}
          </div>
          <h2>Car anatomy</h2>
          <Tabs
            items={["Studio", "Sunset", "Cool"]}
            value={light}
            onChange={L}
          />
          <div className="tools anatomy">
            {parts.map(([name], i) => (
              <button
                key={name}
                className={"btn sm " + (part === i ? "orange" : "")}
                onClick={() => P(part === i ? -1 : i)}
              >
                <small>{String(i + 1).padStart(2, "0")}</small>
                {name}
              </button>
            ))}
          </div>
          <p>
            {parts[part]?.[1] ||
              "Select a component to focus the camera and learn how it works."}
          </p>
        </section>
      </div>
      <div className="two">
        <section className="panel">
          <h2>{db.teams[team.id].name} · Car evolution</h2>
          <Table
            head={["Year", "Chassis", "Power unit", "Wins"]}
            rows={cars.map(([y, t]) => [y, t.car, t.engine, t.wins])}
          />
        </section>
        <div>
          <img
            className="feature"
            src={"/photos/team-" + team.id + ".webp"}
            alt={db.teams[team.id].name}
          />
          <small>Chinese Grand Prix · 2026 · {team.car}</small>
        </div>
      </div>
    </div>
  );
}
