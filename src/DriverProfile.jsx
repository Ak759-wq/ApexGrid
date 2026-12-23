import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  ArrowUpRight,
  Box,
  ChevronLeft,
  ChevronRight,
  Trophy,
  FlagTriangleRight,
  Medal,
  Timer,
} from "lucide-react";
import { country, color, last, season, shortDate } from "./api";
import { useApp, Save, Flag, Portrait, Select } from "./ui";
import { pairs, RacingSuit, TeamMark, Livery } from "./Lineup";
import { grid } from "./cars";

const raceUrl = (r) => "/calendar/" + r.year + "/" + r.round;
const position = (v) => (v ? "P" + v : "—");
const percent = (value, count) =>
  count ? ((100 * value) / count).toFixed(1) + "%" : "—";
const formatDate = (date) =>
  date
    ? new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "—";

export function DriverHero({ d, team, s, titles }) {
  const { db } = useApp();
  const isCurrent = +s?.year >= last && pairs[team]?.[d.id];
  const number = s?.number ?? d.number;
  const first = d.name.endsWith(d.surname)
    ? d.name.slice(0, -d.surname.length).trim()
    : "";
  const surname = first ? d.surname : d.name;
  const field = db.seasons[s?.year]?.drivers || [];
  const index = field.findIndex((x) => x.id === d.id);
  const opponent =
    d.id === "max-verstappen" ? "lewis-hamilton" : "max-verstappen";
  const navigateDriver = (step) =>
    field[(index + step + field.length) % field.length];
  return (
    <section className={"pilotHero " + (isCurrent ? "onGrid" : "inArchive")}>
      <div className="pilotCanvas">
        <div className="pilotInk" aria-hidden="true">
          {number ?? d.code}
        </div>
        <div className="profileArt">
          {isCurrent ? (
            <RacingSuit
              key={team}
              driver={d}
              side={1}
              className="portrait cutout"
            />
          ) : (
            <Portrait id={d.id} />
          )}
        </div>
        {isCurrent && (
          <Link
            className="pilotCar"
            to={"/garage?team=" + team}
            aria-label={"Open " + last + " " + grid[team][0] + " in 3D Garage"}
          >
            <Livery team={team} />
            <span>
              <Box size={15} /> {last} {grid[team][0]} · 3D Garage{" "}
              <ArrowUpRight size={14} />
            </span>
          </Link>
        )}
        <Link className="pilotBack" to="/drivers">
          <ArrowLeft size={17} /> All drivers
        </Link>
        <div className="pilotCopy">
          <div className="pilotCountry">
            <Flag code={d.country} />
            {country(d.country)}
            {number != null && <b>#{number}</b>}
          </div>
          <h1
            style={{
              "--letters": Math.max(10, surname.length),
              "--given": Math.max(10, first.length),
            }}
          >
            {first && <>{first} </>}
            <strong>{surname}</strong>
          </h1>
          <div className="pilotTeam">
            <Link to={"/constructors/" + team + "?year=" + s?.year}>
              <TeamMark team={team} key={team} />
              {db.teams[team]?.name}
            </Link>
            <span>
              {d.first}–{d.last}
            </span>
          </div>
        </div>
        <div className="pilotControls">
          <Link
            className="btn primary"
            to={"/compare?a=" + d.id + "&b=" + opponent}
          >
            <ArrowRightLeft size={17} />
            Compare driver
          </Link>
          <Save to={"/drivers/" + d.id} label={d.name} />
        </div>
        {index >= 0 && field.length > 1 && (
          <div className="pilotSwitch">
            {[-1, 1].map((step) => {
              const next = navigateDriver(step);
              return (
                <Link
                  key={step}
                  title={db.drivers[next.id]?.name}
                  aria-label={step === -1 ? "Previous driver" : "Next driver"}
                  to={"/drivers/" + next.id + "?year=" + s.year}
                >
                  {step === -1 ? <ChevronLeft /> : <ChevronRight />}
                </Link>
              );
            })}
          </div>
        )}
        {d.titles > 0 ? (
          <Link className="titlePlaque" to="/champions">
            <Trophy />
            <strong>{d.titles}× World Champion</strong>
            <small>{titles.map((x) => x.year).join(" · ")}</small>
          </Link>
        ) : (
          <div className="titlePlaque">
            <FlagTriangleRight />
            <strong>
              {d.wins
                ? d.wins + " Grand Prix " + (d.wins === 1 ? "win" : "wins")
                : d.podiums
                  ? d.podiums + " podium" + (d.podiums === 1 ? "" : "s")
                  : d.starts +
                    (d.starts === 1 ? " race start" : " race starts")}
            </strong>
            <small>Formula 1 career</small>
          </div>
        )}
      </div>
    </section>
  );
}

// Small per-season bars keep zero-win seasons selectable and make the peak clear.
function SeasonBars({ years, change }) {
  const [metric, select] = useState("wins");
  const [focus, inspect] = useState(null);
  const peak = Math.max(1, ...years.map((y) => y[metric] || 0));
  const interval = Math.ceil(years.length / 7);
  return (
    <section className="pilotPanel">
      <div className="pilotPanelHead">
        <h2>Career form</h2>
        <Select
          hide
          label="Career metric"
          value={metric}
          items={[
            ["wins", "Wins"],
            ["podiums", "Podiums"],
            ["poles", "Poles"],
            ["points", "Points"],
          ]}
          onChange={select}
        />
      </div>
      <div className="pilotPlot" style={{ "--years": years.length }}>
        {years.map((y, i) => (
          <button
            key={y.year}
            aria-label={y.year + " · " + y[metric] + " " + metric}
            onClick={() => change(y.year)}
            onMouseEnter={() => inspect(y)}
            onMouseLeave={() => inspect(null)}
            onFocus={() => inspect(y)}
            onBlur={() => inspect(null)}
          >
            <i
              style={{ height: Math.max(1.7, (100 * y[metric]) / peak) + "%" }}
              className={y.position === 1 ? "titleYear" : ""}
            >
              {(y === focus ||
                (!focus &&
                  (y[metric] === peak ||
                    (years.length <= 12 && metric !== "points")))) && (
                <b>{y[metric]}</b>
              )}
            </i>
            <small>{i % interval === 0 ? y.year : ""}</small>
          </button>
        ))}
      </div>
      <div className="pilotKey">
        {focus ? (
          <span>
            {focus.year} · {focus[metric]} {metric}
          </span>
        ) : (
          <span>
            {years.length} {years.length === 1 ? "season" : "seasons"}
          </span>
        )}
        {years.some((y) => y.position === 1) && (
          <span>
            <i />
            Title years
          </span>
        )}
      </div>
    </section>
  );
}

export function DriverOverview({ d, years, change, races, set }) {
  const recent = races.slice(-4).reverse();
  return (
    <div className="pilotOverview">
      <section className="pilotPanel">
        <h2>Driver information</h2>
        <dl className="pilotFacts">
          {[
            ["Full name", d.fullName],
            ["Born", formatDate(d.birth)],
            ["Birthplace", d.place],
            ["Debut", d.first],
            ["Win rate", percent(d.wins, d.starts)],
            ["Podium rate", percent(d.podiums, d.starts)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value || "—"}</dd>
            </div>
          ))}
        </dl>
      </section>
      {years.length > 0 && (
        <SeasonBars
          years={years}
          change={(y) => {
            change(y);
            set("Season results");
          }}
        />
      )}
      <section className="pilotPanel">
        <div className="pilotPanelHead">
          <h2>Recent races</h2>
          <button onClick={() => set("Race history")}>
            View all <ArrowRight size={15} />
          </button>
        </div>
        {recent.length ? (
          recent.map(({ r, x }) => (
            <Link className="pilotFinish" key={r.date} to={raceUrl(r)}>
              <Flag code={r.country} />
              <div>
                {r.name.replace("Grand Prix", "GP")}
                <small>{shortDate(r, true)}</small>
              </div>
              <b className={x[2] === 1 ? "won" : ""}>
                {x[2] ? position(x[2]) : x[6]}
              </b>
            </Link>
          ))
        ) : (
          <p>No race results recorded.</p>
        )}
      </section>
    </div>
  );
}

export function DriverTimeline({ races, titles }) {
  const milestones = [
    ["First Grand Prix", races[0]],
    ["First points", races.find(({ x }) => x[3] > 0)],
    ["First podium", races.find(({ x }) => x[2] && x[2] <= 3)],
    ["First P1 in qualifying", races.find(({ x }) => x[8] === 1)],
    ["First win", races.find(({ x }) => x[2] === 1)],
    ["Latest Grand Prix", races.length > 1 ? races.at(-1) : null],
  ]
    .filter(([, row]) => row)
    .map(([name, { r }]) => ({
      name,
      year: r.year,
      date: r.date,
      detail: r.name,
      link: raceUrl(r),
      country: r.country,
    }));
  titles.forEach((y) =>
    milestones.push({
      name: "World Champion",
      year: y.year,
      date: y.year + "-12-31",
      detail: y.points + " points",
      link: "/history/" + y.year,
    }),
  );
  return (
    <section className="pilotPanel">
      <h2>Career timeline</h2>
      {milestones
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((m) => (
          <Link className="pilotEvent" key={m.name + m.year} to={m.link}>
            <strong>{m.year}</strong>
            {m.country ? <Flag code={m.country} /> : <Trophy />}
            <div>
              <b>{m.name}</b>
              <span>{m.detail}</span>
            </div>
            <ArrowUpRight size={18} />
          </Link>
        ))}
      {!milestones.length && <p>No milestones recorded.</p>}
    </section>
  );
}

export function DriverAwards({ years }) {
  return (
    <div className="pilotAwards">
      {[
        ["Best championship finish", "position", Trophy],
        ["Most wins", "wins", FlagTriangleRight],
        ["Most podiums", "podiums", Medal],
        ["Most poles", "poles", Timer],
        ["Most points", "points", Trophy],
        ["Fastest laps in a season", "fastest", Timer],
      ].map(([label, key, Icon]) => {
        const ranked = years.filter((y) => y[key] > 0);
        const best = ranked.length
          ? (key === "position" ? Math.min : Math.max)(
              ...ranked.map((y) => y[key]),
            )
          : null;
        return (
          <section className="pilotPanel" key={key}>
            <Icon />
            <h2>{label}</h2>
            <strong>
              {key === "position" ? position(best) : (best ?? "—")}
            </strong>
            <div>
              {ranked
                .filter((y) => y[key] === best)
                .map((y) => (
                  <Link to={"/history/" + y.year} key={y.year}>
                    {y.year} <ArrowUpRight size={14} />
                  </Link>
                ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function DriverCars({ seasons }) {
  const { db } = useApp();
  return (
    <div className="pilotCars">
      {seasons
        .slice()
        .reverse()
        .map((y) => {
          const t = y.team;
          const car = db.seasons[y.year].teams.find((c) => c.id === t);
          const model = +y.year === last && grid[t];
          return (
            <section
              className="pilotPanel"
              style={{ "--paint": color(t) }}
              key={y.year}
            >
              <div>
                <small>
                  {y.year}
                  {+y.year === season ? " · Provisional" : ""}
                </small>
                <h2>
                  {db.teams[t]?.name} {car?.car}
                </h2>
                <span>{car?.engine}</span>
              </div>
              {model ? (
                <Link to={"/garage?team=" + t}>
                  <Livery team={t} />
                  <span>
                    <Box size={16} /> 3D Garage
                  </span>
                </Link>
              ) : (
                <Link to={"/constructors/" + t + "?year=" + y.year}>
                  Constructor <ArrowUpRight size={16} />
                </Link>
              )}
            </section>
          );
        })}
    </div>
  );
}
