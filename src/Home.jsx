import { TeamIndex } from "./Lineup";
import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  MapPin,
  Rotate3d,
  X,
} from "lucide-react";
import {
  useApp,
  Save,
  Name,
  DriverArt,
  Flag,
  Track,
  Countdown,
  Tabs,
  Table,
} from "./ui";
import { country, season, last, when, weekend, pad, color } from "./api";
import news from "./news.json";
import { layouts, preload } from "./spotlight.json";

const Model = React.lazy(() =>
  import("./Garage").then((m) => ({ default: m.Model })),
);
const paints = [
  ["ferrari", "Ferrari"],
  ["mclaren", "McLaren"],
  ["mercedes", "Mercedes"],
  ["red-bull", "Red Bull"],
];
const circuits = {
  "lewis-hamilton": "silverstone",
  "max-verstappen": "zandvoort",
  "charles-leclerc": "monaco",
  "lando-norris": "silverstone",
};
const lineup = Object.keys(circuits);
function TrackGraphic({ circuit }) {
  const c = layouts[circuit.layout];
  const stroke = React.useId();
  return (
    <svg className="homeTrack" aria-hidden="true" viewBox="0 0 500 500">
      <defs>
        <linearGradient id={stroke} x1="0%" y1="0%" x2="75%" y2="75%">
          <stop stopColor="#fff" />
          <stop offset=".58" stopColor="#fff" />
          <stop offset="1" stopColor="#ff7565" />
        </linearGradient>
      </defs>
      <path
        stroke={"url(#" + stroke + ")"}
        strokeWidth="5.5"
        fill="none"
        strokeLinejoin="round"
        d={c}
      />
      <path
        stroke="var(--sun)"
        strokeWidth="6"
        strokeLinecap="round"
        pathLength="100"
        strokeDasharray="7 93"
        fill="none"
        d={c}
      />
      <path
        stroke="#fff"
        strokeWidth="13"
        strokeLinecap="round"
        pathLength="100"
        strokeDasharray=".01 14.2757"
        fill="none"
        d={c}
      />
      <path
        stroke="var(--sun)"
        strokeWidth="21"
        strokeLinecap="round"
        pathLength="100"
        strokeDasharray=".01 100"
        fill="none"
        d={c}
      />
    </svg>
  );
}
export function Hero() {
  const app = useApp();
  const [index, choose] = useState(0),
    [metric, stat] = useState(0);
  const start = useRef(null);
  const id = lineup[index],
    info = app?.db?.drivers[id] || preload.driver,
    team = info.team,
    c = app?.db?.circuits[circuits[id]] || preload.circuit;
  const records = [
    ["Career points", info.points],
    ["Grand Prix wins", info.wins],
    ["Podiums", info.podiums],
    ["World titles", info.titles],
  ];
  const step = (dir) => choose((index + dir + lineup.length) % lineup.length);
  const path = "/drivers/" + id;
  return (
    <section
      className={"poster livery-" + team}
      aria-label="Driver spotlight"
      onPointerCancel={() => {
        start.current = null;
      }}
      onPointerDown={(e) => {
        if (!app) return;
        start.current = e.target.closest("a,button") ? null : e.clientX;
        if (start.current !== null)
          e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerUp={(e) => {
        if (start.current === null) return;
        const dx = e.clientX - start.current;
        start.current = null;
        if (Math.abs(dx) > 64) step(dx < 0 ? 1 : -1);
      }}
    >
      <div className="posterStage wrap">
        <div className="posterNumber" aria-hidden="true" key={"no" + id}>
          {info.number}
        </div>
        <img
          className="posterDriver"
          key={id}
          src={"/studio/" + id + ".webp"}
          alt=""
          fetchPriority="high"
          draggable="false"
        />
        <div className="spotCopy" aria-live="polite">
          <div className="overline">
            <i />
            Driver spotlight
          </div>
          <h1 className={"name-" + index}>
            {info.name.slice(0, -info.surname.length)}
            <span>{info.surname}</span>
          </h1>
          <div className="spotTeam">
            <Flag code={info.country} />
            {country(info.country)}
            <i />
            <Link to={"/constructors/" + team}>
              {app?.db?.teams[team]?.name || "Ferrari"}
            </Link>
          </div>
          <div className="spotActions">
            <Link className="profileLink" to={path}>
              View profile <ArrowUpRight size={21} />
            </Link>
            {app && <Save to={path} label={info.name} />}
          </div>
        </div>
        <Link className="circuitMark" to={"/circuits/" + c.id}>
          <TrackGraphic circuit={c} />
          <span>Home circuit</span>
          <strong>
            {c.short}
            <ArrowUpRight size={18} />
          </strong>
        </Link>
        <div className="spotFooter">
          <div className="spotChoices">
            {lineup.map((key, i) => (
              <button
                key={key}
                aria-label={"Feature " + (app?.db?.drivers[key]?.name || key)}
                aria-pressed={i === index}
                disabled={!app}
                onClick={() => choose(i)}
              >
                <img
                  draggable="false"
                  alt=""
                  src={"/studio/" + key + ".webp"}
                />
              </button>
            ))}
            <Link to="/drivers" aria-label="All drivers">
              All
            </Link>
          </div>
          <div className="spotPager">
            <button
              disabled={!app}
              aria-label="Previous slide"
              onClick={() => step(-1)}
            >
              <ChevronLeft size={19} />
            </button>
            <span>
              {pad(index + 1)} <i>/</i> <small>{pad(lineup.length)}</small>
            </span>
            <button
              disabled={!app}
              aria-label="Next slide"
              onClick={() => step(1)}
            >
              <ChevronRight size={19} />
            </button>
          </div>
        </div>
        <button
          className="careerReadout"
          title="Show next career statistic"
          onClick={() => stat((metric + 1) % records.length)}
        >
          <span>
            {records[metric][0]}
            <RefreshCw size={15} />
          </span>
          <b aria-live="polite" key={metric + id}>
            {records[metric][1].toLocaleString("en-US")}
          </b>
        </button>
      </div>
    </section>
  );
}
function Studio() {
  const [paint, repaint] = useState("ferrari"),
    [show, open] = useState(false);
  return (
    <section
      className={
        "studioBanner wrap featureShelf" + (show ? " activeModel" : "")
      }
    >
      {!show ? (
        <img
          className="studioArt"
          src="/img/wide-1.webp"
          alt=""
          loading="lazy"
        />
      ) : (
        <div className="turntable">
          <React.Suspense fallback={<span>Opening model…</span>}>
            <Model team={paint} light="Studio" part={-1} compact />
          </React.Suspense>
        </div>
      )}
      <div className="modelCopy">
        <div className="overline">
          <i />
          Engineering
        </div>
        <h2>3D Garage</h2>
        {show && (
          <div className="swatches" role="group" aria-label="Team colours">
            {paints.map(([key, label]) => (
              <button
                key={key}
                aria-label={label + " colours"}
                title={label}
                aria-pressed={paint === key}
                onClick={() => repaint(key)}
                style={{ "--paint": color(key) }}
              />
            ))}
            <span aria-live="polite">
              {paints.find(([k]) => k === paint)[1]}
            </span>
          </div>
        )}
        <div className="studioActions">
          <button
            aria-label="Toggle 3D car model"
            aria-pressed={show}
            onClick={() => open(!show)}
          >
            {show ? (
              <>
                <X /> Close 3D
              </>
            ) : (
              <>
                <Rotate3d />
                360° View
              </>
            )}
          </button>
          <Link className="hotLink" to={"/garage?team=" + paint}>
            Enter garage
            <ArrowUpRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
function NextRace() {
  const { db, next, now } = useApp();
  if (!next)
    return (
      <Link className="wrap raceSummary" to="/calendar">
        Season calendar <ArrowRight />
      </Link>
    );
  const c = db.circuits[next.circuit],
    url = "/calendar/" + next.year + "/" + next.round;
  return (
    <section
      className={
        "raceSummary wrap " + (next.circuit === "bahrain" ? "gulf" : "")
      }
      aria-label="Next Grand Prix"
    >
      <div className="raceInfo">
        <Link to={url} className="raceTitle">
          <div className="raceLabel">
            <i className="checked" aria-hidden="true" />
            <strong>
              {when(next) > now ? "Next Grand Prix" : "Race window"}
            </strong>
            <span />
            Round {pad(next.round)}
          </div>
          <h2>
            <Flag code={next.country} />
            {next.name}
          </h2>
          <div className="raceDetails">
            <span>
              <CalendarDays />
              {weekend(next)}
            </span>
            <span>
              <MapPin />
              {c.name}
            </span>
          </div>
        </Link>
        <Link
          to={"/circuits/" + next.circuit}
          className="trackArt"
          aria-label={"Explore " + c.name}
        >
          <Track r={next} />
        </Link>
      </div>
      <div className="raceTime">
        {when(next) > now ? (
          <Countdown race={next} />
        ) : (
          <Link to="/live">Open Race Centre</Link>
        )}
      </div>
      <Link to={url} className="scheduleLink">
        Race Weekend
        <ArrowRight size={18} />
      </Link>
    </section>
  );
}
const doors = [
  ["Drivers", "drivers"],
  ["Constructors", "constructors"],
  ["Circuit Explorer", "circuits"],
  ["Time Machine", "history"],
];
function SectionTitle({ title, link, action, children }) {
  return (
    <div className="sectionLine">
      <h2>{title}</h2>
      {children}
      {link && (
        <Link to={link}>
          {action}
          <ArrowRight size={17} />
        </Link>
      )}
    </div>
  );
}
function Directory() {
  return (
    <section className="wrap featureShelf">
      <SectionTitle title="Explore" link="/calendar" action="Race calendar" />
      <div className="covers">
        {doors.map(([name, url], i) => (
          <Link className="cover" key={url} to={"/" + url}>
            <img alt="" src={"/studio/edition-" + i + ".webp"} />
            <h3>{name}</h3>
            <ArrowUpRight size={22} />
          </Link>
        ))}
      </div>
    </section>
  );
}
function Agenda() {
  const { db, next, now } = useApp(),
    [offset, shift] = useState(0);
  const all = db.seasons[season].races.filter(
    (r) => !r.cancelled && when(r) > now,
  );
  if (!all.length) return null;
  const x = Math.min(offset, Math.max(0, all.length - 3));
  return (
    <section className="wrap featureShelf">
      <SectionTitle
        title="Upcoming races"
        link="/calendar"
        action="Full calendar"
      />
      <div className="raceRoll">
        {all.slice(x, x + 3).map((r) => (
          <Link key={r.round} to={"/calendar/" + r.year + "/" + r.round}>
            <div>
              <div className="roundName">
                <Flag code={r.country} /> Round {pad(r.round)}
              </div>
              <h3>{r.name.replace("Grand Prix", "GP")}</h3>
              <small>{weekend(r)}</small>
            </div>
            <Track r={r} />
          </Link>
        ))}
      </div>
      {all.length > 3 && (
        <div className="pager">
          <button
            className="round"
            disabled={!x}
            aria-label="Previous races"
            onClick={() => shift(Math.max(0, x - 3))}
          >
            <ChevronLeft />
          </button>
          <button
            className="round"
            aria-label="Later races"
            disabled={x + 3 >= all.length}
            onClick={() => shift(x + 3)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </section>
  );
}
function Standings() {
  const { db } = useApp(),
    [tab, set] = useState("Drivers"),
    team = tab === "Constructors",
    year = db.standings ? season : last,
    s = db.seasons[year];
  const list = s[team ? "teams" : "drivers"].filter((d) => d.position),
    leader = list[0],
    id = leader?.id;
  if (!id) return null;
  const url = (team ? "/constructors/" : "/drivers/") + id;
  return (
    <section className="wrap featureShelf">
      <SectionTitle
        title={"Championship standings"}
        link={"/standings?year=" + year + "&view=" + tab}
        action="Full standings"
      />
      <div className="seasonBoard">
        <div className="leaderTable">
          <div className="spread">
            <Tabs
              value={tab}
              items={["Drivers", "Constructors"]}
              onChange={set}
            />
            <small>{year} Season</small>
          </div>
          <Table
            head={[
              "Pos",
              team ? "Constructor" : "Driver",
              team ? "Wins" : "Team",
              "Pts",
            ]}
            rows={list
              .slice(0, 5)
              .map((d) => [
                pad(d.position),
                <Name team={team} id={d.id} photo={!team} />,
                team ? d.wins : <Name team id={d.team} />,
                <b>{d.points}</b>,
              ])}
          />
        </div>
        <Link className="leaderImage" key={id} to={url}>
          <img
            src={"/photos/" + (team ? "team-" : "") + id + ".webp"}
            alt=""
            loading="lazy"
          />
          <div>
            <span>
              {year} {year === last ? "World Champion" : "Championship Leader"}
            </span>
            <h3>{db[team ? "teams" : "drivers"][id].name}</h3>
            <small>
              {leader.wins} wins &nbsp; · &nbsp; {leader.points} points
            </small>
          </div>
        </Link>
      </div>
    </section>
  );
}
function DriverGallery() {
  const { db } = useApp();
  return (
    <section className="featureShelf wrap">
      <SectionTitle
        title="On the grid"
        link="/compare"
        action="Compare drivers"
      />
      <div className="driversRow">
        {db.seasons[last].drivers.slice(0, 4).map((d) => {
          const entry =
            db.seasons[season].drivers.find((x) => x.id === d.id) || d;
          return (
            <Link
              to={"/drivers/" + d.id}
              key={d.id}
              style={{ "--team": color(entry.team) }}
            >
              <DriverArt id={d.id} team={entry.team} />
              <div>
                <small>{db.teams[entry.team]?.name}</small>
                <h3>{db.drivers[d.id].name}</h3>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
function News() {
  const [stories, change] = useState(news);
  useEffect(() => {
    fetch("https://www.espn.com/espn/rss/f1/news", {
      signal: AbortSignal.timeout(4500),
    })
      .then((r) => r.text())
      .then((t) => {
        const feed = Array.from(
          new DOMParser()
            .parseFromString(t, "text/xml")
            .querySelectorAll("item"),
        )
          .slice(0, 5)
          .map((n) =>
            ["title", "link", "pubDate"].map(
              (k) => n.querySelector(k)?.textContent,
            ),
          )
          .filter((x) => x[1]?.startsWith("https://www.espn.com/"));
        if (feed.length) change(feed);
      })
      .catch(() => {});
  }, []);
  return (
    <section className="featureShelf wrap">
      <SectionTitle title="Latest news" />
      <div className="journal">
        {stories.slice(0, 3).map(([title, url, d]) => (
          <a href={url} target="_blank" rel="noreferrer" key={url}>
            <small>
              {url.includes("espn.com") ? "ESPN" : "Autosport"} ·{" "}
              {new Date(d).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </small>
            <h3>{title}</h3>
            <ArrowUpRight size={21} />
          </a>
        ))}
      </div>
    </section>
  );
}
function Technical() {
  const { db, next } = useApp(),
    c = next?.circuit || "bahrain";
  return (
    <section className="wrap featureShelf">
      <SectionTitle
        title="Inside the sport"
        link="/simulators"
        action="Run a simulation"
      />
      <div className="specials">
        {[
          ["Race strategy", "simulators", "riviera"],
          ["Telemetry Lab", "telemetry", "wide-3"],
          ["Senna’s first title", "history/1988", "senna"],
          [
            db.circuits[c].short + " circuit",
            "circuits/" + c,
            c === "monaco" ? "wide-2" : c === "bahrain" ? "sakhir" : "cover-2",
          ],
        ].map(([name, to, img]) => (
          <Link key={to} className="cover" to={"/" + to}>
            <img
              alt=""
              loading="lazy"
              src={
                img === "senna"
                  ? "/photos/hist-senna-10.webp"
                  : "/img/" + img + ".webp"
              }
            />
            <h3>{name}</h3>
            <ArrowUpRight size={22} />
          </Link>
        ))}
      </div>
    </section>
  );
}
export default function Home() {
  return (
    <div className="front">
      <Hero />
      <NextRace />
      <Agenda />
      <Directory />
      <Standings />
      <Studio />
      <DriverGallery />
      <section className="featureShelf wrap">
        <SectionTitle
          title="Teams &amp; drivers"
          link="/teams"
          action="All teams"
        />
        <TeamIndex ids={["mclaren", "aston-martin", "ferrari"]} />
      </section>
      <Technical />
      <News />
    </div>
  );
}
