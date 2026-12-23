import {
  RaceBanner,
  Timezone,
  hasSprint,
  SessionBoard,
  FeedNote,
} from "./Weekend";
import React, { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  CalendarPlus,
  LayoutGrid,
  List,
  ChevronDown,
  CalendarDays,
  Zap,
  Trophy,
  Clock3,
  ChevronRight,
  Download,
  MapPin,
  Radio,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from "lucide-react";
import {
  useApp,
  useParam,
  Select,
  Head,
  Save,
  Flag,
  Name,
  Track,
  Year,
  Tabs,
  Table,
  Countdown,
  Stats,
  Missing,
  Loading,
} from "./ui";
import {
  last,
  season,
  get,
  pad,
  when,
  weekend,
  country,
  shortDate,
  stamp,
  ics,
  fetchResults,
  norm,
} from "./api";
export function Source() {
  const { db } = useApp();
  return (
    <p className="source">
      {db.at
        ? "Schedule refreshed from OpenF1 · " + new Date(db.at).toLocaleString()
        : "Saved schedule · 22 Dec 2026 · F1DB & OpenF1"}{" "}
      · Session times are provisional.{" "}
      {!db.at && (
        <button onClick={() => location.reload()}>Retry update</button>
      )}
    </p>
  );
}
export function Sessions({ r }) {
  const { prefs, now } = useApp();
  return (
    <>
      <div className="spread">
        <h2>Session schedule</h2>
        <Timezone />
      </div>
      {r.sessions.map((s, i) => {
        const t = when(s);
        return (
          <div className="session" key={i}>
            <strong>{s.name}</strong>
            <small>
              {s.time
                ? stamp(s, prefs.tz, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })
                : shortDate(s)}
            </small>
            <span>{s.time ? stamp(s, prefs.tz) : "TBC"}</span>
            {s.cancelled ? (
              "Cancelled"
            ) : t < now ? (
              <small>
                {now <
                  (s.end
                    ? Date.parse(s.end)
                    : t + (s.name === "Race" ? 7200000 : 3600000)) && s.time
                  ? "Scheduled now"
                  : "Ended"}
              </small>
            ) : s.time ? (
              <button
                className="icon"
                aria-label={"Add " + s.name + " to calendar"}
                onClick={() => ics(r, [s])}
              >
                <CalendarPlus size={18} />
              </button>
            ) : null}
          </div>
        );
      })}
      {r.sessions.some((s) => s.time && when(s) > now) && (
        <button
          className="btn sm"
          onClick={() =>
            ics(
              r,
              r.sessions.filter((s) => when(s) > now),
            )
          }
        >
          <CalendarPlus /> Add to calendar
        </button>
      )}
    </>
  );
}
const directions = [
  "All races",
  "Upcoming",
  "Completed",
  "Cancelled",
  "Favourites",
];
const destinations = new Set(
  "bahrain jeddah melbourne suzuka shanghai miami montreal monaco portimao silverstone spielberg spa-francorchamps hungaroring monza madring baku istanbul marina-bay austin mexico-city interlagos las-vegas lusail yas-marina".split(
    " ",
  ),
);
function Round({ r, status }) {
  const { db, prefs } = useApp();
  const url = "/calendar/" + r.year + "/" + r.round;
  const next = status === "Next race" || status === "Scheduled now";
  const winner = db.drivers[r.results.find((row) => row[2] === 1)?.[0]];
  const cover = destinations.has(r.circuit)
    ? "/venues/" + r.circuit + ".webp"
    : "/img/" +
      (r.year < 1980 ? "story3" : r.round % 2 ? "story2" : "cover-2") +
      ".webp";
  const start = r.time && !r.cancelled ? stamp(r, prefs.tz) : null;
  return (
    <article className={"roundEntry" + (next ? " featuredRound" : "")}>
      <Link to={url}>
        <div className="roundArt">
          <img loading={r.round > 6 ? "lazy" : "eager"} alt="" src={cover} />
        </div>
        <div className="roundTags">
          <span>Round {pad(r.round)}</span>
          {hasSprint(r) && (
            <span>
              <Zap size={12} fill="currentColor" />
              Sprint
            </span>
          )}
        </div>
        <div className="roundDates">{weekend(r).replace(" " + r.year, "")}</div>
        <div className="roundHeading">
          <h2>
            <Flag code={r.country} />
            {r.name}
          </h2>
          <small>{db.circuits[r.circuit]?.name}</small>
        </div>
        <Track r={r} />
        <div className="roundInfo">
          <span>
            <i />
            {status}
          </span>
          {winner ? (
            <strong>
              <Trophy />
              {winner.name}
            </strong>
          ) : (
            !r.cancelled && (
              <strong>
                <Clock3 />
                {start
                  ? stamp(r, prefs.tz, { weekday: "short" }) + " · " + start
                  : "Time TBC"}
              </strong>
            )
          )}
          <ChevronRight size={17} />
        </div>
      </Link>
      <Save label={r.name + " " + r.year} to={url} />
    </article>
  );
}
export function Calendar() {
  const { db, next, now, prefs } = useApp();
  const [year, setYear] = useParam("year", season),
    [filter, filterBy] = useState("All races"),
    [view, show] = useParam("layout", "Grid");
  const races = db.seasons[year]?.races;
  if (!races) return <Missing />;
  const status = (r) =>
    r.cancelled
      ? "Cancelled"
      : r === next
        ? when(r) <= now
          ? "Scheduled now"
          : "Next race"
        : when(r) < now
          ? "Completed"
          : "Upcoming";
  const list = races.filter(
    (r) =>
      filter === "All races" ||
      status(r) === filter ||
      (filter === "Upcoming" && r === next) ||
      (filter === "Favourites" &&
        prefs.saved?.["/calendar/" + year + "/" + r.round]),
  );
  const testing =
    +year === season &&
    ["All races", "Upcoming"].includes(filter) &&
    db.testing?.length &&
    (Date.parse(db.testing.at(-1).end) || when(db.testing.at(-1))) > now;
  return (
    <div className="weekSite">
      <RaceBanner year={year} races={races} />
      <div className="wrap">
        <div className="weekTools">
          <div className="raceFilters">
            {directions.map((text) => (
              <button
                key={text}
                aria-pressed={filter === text}
                onClick={() => filterBy(text)}
              >
                {text}
              </button>
            ))}
          </div>
          <div className="weekActions">
            <Year
              value={year}
              onChange={(y) => {
                setYear(y);
                filterBy("All races");
              }}
            />
            <Timezone />
            <div className="viewSwitch">
              {[
                ["Grid", LayoutGrid],
                ["List", List],
              ].map(([name, Icon]) => (
                <button
                  key={name}
                  aria-label={name + " view"}
                  title={name + " view"}
                  aria-pressed={view === name}
                  onClick={() => show(name)}
                >
                  <Icon size={18} />
                </button>
              ))}
            </div>
          </div>
        </div>
        {testing && (
          <details className="testDates">
            <summary>
              <CalendarDays size={18} />
              <strong>Pre-season testing</strong>
              <span>
                Bahrain ·{" "}
                {weekend({ ...db.testing.at(-1), sessions: db.testing })}
              </span>
              <ChevronDown size={17} />
            </summary>
            <SessionBoard
              testing
              r={{
                name: "Bahrain pre-season testing",
                year: season,
                round: "test",
                sessions: db.testing,
              }}
            />
          </details>
        )}
        <div
          className={
            "rounds " + (view === "List" ? "listRounds" : "gridRounds")
          }
        >
          {list.map((r) => (
            <Round key={year + "-" + r.round} r={r} status={status(r)} />
          ))}
        </div>
        {!list.length && (
          <div className="weekPanel emptyRounds">
            <CalendarDays />
            <h2>No {filter.toLowerCase()} in this selection.</h2>
            <p>
              {filter === "Favourites"
                ? "Use the heart on a race to save it here."
                : "Try a different season or view all Grands Prix."}
            </p>
            <button
              className="weekButton"
              onClick={() => filterBy("All races")}
            >
              Show all races
            </button>
          </div>
        )}
        <FeedNote year={year} />
      </div>
    </div>
  );
}
function Weather({ c, r }) {
  const [forecast, set] = useState(),
    [err, error] = useState(false);
  useEffect(() => {
    get(
      "https://api.open-meteo.com/v1/forecast?latitude=" +
        c.lat +
        "&longitude=" +
        c.lon +
        "&daily=temperature_2m_max,precipitation_probability_max&forecast_days=16",
    )
      .then((x) => set(x.value.daily))
      .catch(() => error(true));
  }, [r]);
  const index = forecast?.time.indexOf(r.date);
  return (
    <div className="source">
      {index >= 0
        ? "Forecast · " +
          forecast.temperature_2m_max[index] +
          "°C high · " +
          forecast.precipitation_probability_max[index] +
          "% rain · Open-Meteo"
        : err
          ? "Weather unavailable"
          : "Checking forecast…"}
    </div>
  );
}
export function Results({ r }) {
  const { db } = useApp(),
    [rows, set] = useState(r.results),
    [loading, load] = useState(false),
    [sprint, toggle] = useState("Race");
  function run() {
    load(true);
    fetchResults(db, r)
      .then(set)
      .catch(() => set([]))
      .finally(() => load(false));
  }
  useEffect(() => {
    set(r.results);
    if (!r.results.length) run();
  }, [r.round, r.year]);
  return (
    <section className="panel block">
      <div className="spread">
        <h2>Results</h2>
        {r.sprint?.length > 0 && (
          <Tabs items={["Race", "Sprint"]} value={sprint} onChange={toggle} />
        )}
      </div>
      {loading ? (
        <Loading />
      ) : rows.length ? (
        <Table
          head={[
            "Pos",
            "Driver",
            "Team",
            "Grid",
            "Laps",
            "Time / status",
            "Points",
          ]}
          rows={(sprint === "Sprint" ? r.sprint : rows).map((x) => [
            x[2] || "—",
            <Name id={x[0]} />,
            <Name team id={x[1]} />,
            x[4],
            x[7],
            x[5] || x[10] || x[6],
            x[3],
          ])}
        />
      ) : (
        <Loading error="Classification is unavailable." retry={run} />
      )}
    </section>
  );
}
export function Race() {
  const { db, now } = useApp(),
    { year, round } = useParams();
  const r = db.seasons[year]?.races.find((x) => x.round == round);
  if (!r) return <Missing />;
  const c = db.circuits[r.circuit],
    future = when(r) > now;
  return (
    <div className="page">
      <Link to={"/calendar?year=" + year} className="textlink backWeekend">
        ← {year} calendar
      </Link>
      <Head
        image={
          r.circuit === "monaco"
            ? "/img/wide-2.webp"
            : r.circuit === "bahrain"
              ? "/img/story0.webp"
              : r.circuit === "spa-francorchamps"
                ? "/img/cover-2.webp"
                : "/img/wide-0.webp"
        }
        tag={"Round " + pad(round) + " · " + weekend(r)}
        title={
          <>
            <Flag code={r.country} /> {r.name}
          </>
        }
        desc={c.name + " · " + c.place + ", " + country(c.country)}
      >
        <Save
          to={"/calendar/" + year + "/" + round}
          label={r.name + " " + year}
        />
      </Head>
      <div className="two">
        <section className="panel">
          <Sessions r={r} />
          <Source />
        </section>
        <section className="panel circuitcard">
          <div className="spread">
            <h2>{future ? "Race countdown" : "Track guide"}</h2>
            <Link className="textlink" to={"/circuits/" + c.id}>
              Explore circuit
            </Link>
          </div>
          <div className="spread">
            <Track r={r} />
            {future && <Countdown race={r} />}
          </div>
          <Stats
            values={{
              Laps: r.laps,
              "Length (km)": r.length,
              "Distance (km)": r.distance,
              Turns: r.turns,
            }}
          />
          {future && when(r) - now < 15 * 86400000 && <Weather c={c} r={r} />}
          <Link
            to={"/live?round=" + r.round + "&year=" + year}
            className="btn sm"
          >
            <Radio /> Race Centre
          </Link>
        </section>
      </div>
      {!future && <Results r={r} />}
      <Winners c={c} before={r.date} />
    </div>
  );
}
function Winners({ c, before = "9999" }) {
  const { db } = useApp();
  const list = db.races
    .filter((r) => r.date < before && r.circuit === c.id && r.results.length)
    .reverse();
  return (
    <section className="panel block">
      <h2>Previous winners at {c.short}</h2>
      <Table
        head={["Year", "Grand Prix", "Driver", "Constructor", "Race time"]}
        rows={list.map((r) => [
          r.year,
          <Link to={"/calendar/" + r.year + "/" + r.round}>{r.name}</Link>,
          <Name id={r.results[0][0]} />,
          <Name team id={r.results[0][1]} />,
          r.results[0][5],
        ])}
      />
    </section>
  );
}
const corners = {
  "spa-francorchamps": [
    "Eau Rouge and Raidillon",
    "The left at the bottom of the valley leads directly into a steep, right-left climb over a blind crest.",
  ],
  suzuka: ["130R", "A high-speed left sweeps toward the final chicane."],
  monza: [
    "Curva Alboreto",
    "The long final right-hander, formerly known as Parabolica, opens onto the pit straight.",
  ],
  monaco: [
    "Fairmont hairpin",
    "The tight downhill left requires exceptional steering lock.",
  ],
  silverstone: [
    "Maggotts and Becketts",
    "Rapid direction changes demand a stable car before the run onto Hangar Straight.",
  ],
  bahrain: [
    "Turn 10",
    "Drivers brake while turning left on the downhill approach, making front-wheel lockups a risk.",
  ],
};
export function Circuits() {
  const { db, next } = useApp(),
    go = useNavigate(),
    { id } = useParams(),
    [q, search] = useState(""),
    [zoom, set] = useState(1),
    [rotate, spin] = useState(0);
  const c = db.circuits[id || next?.circuit || "bahrain"];
  if (!c) return <Missing />;
  const events = db.races.filter((r) => r.circuit === c.id),
    r = events.at(-1) || c;
  const record = (k) =>
    events
      .filter((x) => x.layout === r.layout && x[k]?.ms)
      .sort((a, b) => a[k].ms - b[k].ms)[0];
  const list = Object.values(db.circuits)
    .filter((x) =>
      norm(x.name + x.place + x.short + country(x.country)).includes(norm(q)),
    )
    .sort((a, b) => b.races - a.races);
  return (
    <div className="page">
      <Head
        image={
          c.id === "monaco"
            ? "/img/wide-2.webp"
            : c.id === "bahrain"
              ? "/img/story0.webp"
              : "/studio/edition-2.webp"
        }
        tag="Circuit Explorer"
        title={c.name}
        desc={c.place + ", " + country(c.country)}
      >
        <Save label={c.name} to={"/circuits/" + c.id} />
      </Head>
      <div className="circuitgrid">
        <aside className="panel">
          <input
            placeholder="Search circuits"
            aria-label="Search circuits"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <div>
            {list.map((x) => (
              <button
                key={x.id}
                className={x === c ? "active" : ""}
                onClick={() => {
                  set(1);
                  spin(0);
                  go("/circuits/" + x.id);
                }}
              >
                <Flag code={x.country} />
                {x.short}
              </button>
            ))}
            {!list.length && <p>No matching circuits</p>}
          </div>
        </aside>
        <div>
          <div className="panel map">
            <div
              style={{
                transform: "scale(" + zoom + ") rotate(" + rotate + "deg)",
              }}
            >
              <Track r={r} />
            </div>
            <div className="tools">
              <button
                className="icon"
                aria-label="Zoom in"
                onClick={() => set(Math.min(2, zoom + 0.15))}
              >
                <ZoomIn />
              </button>
              <button
                className="icon"
                aria-label="Zoom out"
                onClick={() => set(Math.max(0.5, zoom - 0.15))}
              >
                <ZoomOut />
              </button>
              <button
                className="icon"
                aria-label="Rotate"
                onClick={() => spin(rotate + 45)}
              >
                <RotateCcw />
              </button>
              <button
                onClick={() => {
                  spin(0);
                  set(1);
                }}
              >
                Reset
              </button>
            </div>
          </div>
          <Stats
            values={{
              "Length (km)": r.length,
              Turns: r.turns,
              Laps: r.laps,
              "Races held": c.races,
            }}
          />
        </div>
        <section className="panel">
          <h2>Fastest laps</h2>
          <small>Current archived layout</small>
          {["fastest", "qualifying"].map((k) => {
            const x = record(k);
            return (
              <div className="block" key={k}>
                <small>{k === "fastest" ? "Race" : "Qualifying"}</small>
                {x ? (
                  <>
                    <h2>{x[k].time}</h2>
                    <Name id={x[k].driver} /> · {x.year}
                  </>
                ) : (
                  <p>No lap recorded</p>
                )}
              </div>
            );
          })}
          {corners[c.id] && (
            <div className="block">
              <h3>{corners[c.id][0]}</h3>
              <p>{corners[c.id][1]}</p>
            </div>
          )}
        </section>
      </div>
      {events.length > 0 && (
        <Link
          className="textlink block"
          to={"/calendar/" + r.year + "/" + r.round}
        >
          {r.year} {r.name} <ChevronRight />
        </Link>
      )}
      <Winners c={c} />
    </div>
  );
}
