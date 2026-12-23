import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CarFront,
  ChartLine,
  ChevronRight,
  Download,
  Flag,
  FlagTriangleRight,
  Medal,
  Trophy,
  Users,
} from "lucide-react";
import { last, season, shortDate, color, csv, pad } from "./api";
import {
  Flag as Nation,
  Missing,
  Portrait,
  Select,
  Year,
  useApp,
  useParam,
} from "./ui";
import { Livery, RacingSuit, TeamMark, pairs } from "./Lineup";
import { score } from "./scoring";
import "./standings.css";

const modes = [
  ["Drivers", Users],
  ["Constructors", CarFront],
  ["Race results", Flag],
];
const format = (v) =>
  v == null ? "—" : v.toLocaleString("en-US", { maximumFractionDigits: 3 });
const roundLink = (r) => "/calendar/" + r.year + "/" + r.round;
const bio = (id, team, year) =>
  (team ? "/constructors/" : "/drivers/") + id + "?year=" + year;
const gap = (leader, d) =>
  d === leader ? null : +(leader.points - d.points).toFixed(3);
const roundPoints = (d, i) =>
  d.progress?.[i] == null
    ? null
    : +(d.progress[i] - (d.progress[i - 1] || 0)).toFixed(3);

function Podium({ top, year, teams }) {
  const { db } = useApp();
  return (
    <div className="podiumLine">
      {top.map((d, i) => {
        const team = teams ? d.id : d.team;
        const driver = !teams && db.drivers[d.id];
        const constructor = db.teams[team];
        const current =
          +year >= last && (teams ? pairs[team] : pairs[team]?.[d.id]);
        const model = teams && current;
        const name = teams ? constructor.name : driver.surname;
        const given =
          driver && driver.name.endsWith(name)
            ? driver.name.slice(0, -name.length).trim()
            : "";
        const label = teams ? constructor.name : driver.name;
        const Icon = i === 0 ? Trophy : Medal;
        return (
          <Link
            className={
              "cupCard " +
              (teams ? "factory" : "pilot") +
              (model ? " factoryModel" : "")
            }
            key={d.id}
            to={bio(d.id, teams, year)}
            style={{
              "--paint": color(team),
              "--letters": Math.max(10, name.length),
            }}
            aria-label={
              "P" +
              d.position +
              " · " +
              label +
              " · " +
              format(d.points) +
              " points"
            }
          >
            <div className="cupStage">
              {!teams && (
                <span className="cupDigit" aria-hidden="true">
                  {d.number || driver.code}
                </span>
              )}
              {current ? (
                teams ? (
                  <Livery team={team} />
                ) : (
                  <RacingSuit driver={driver} side={1} />
                )
              ) : teams ? (
                db.photos["team-" + team] && (
                  <img
                    className="portrait"
                    alt=""
                    src={"/photos/team-" + team + ".webp"}
                  />
                )
              ) : (
                <Portrait id={d.id} />
              )}
              <div className="cupPlace">
                <Icon size={16} /> P{d.position}
              </div>
              <div className="cupName">
                {given && <span>{given} </span>}
                <strong>{given ? name : label}</strong>
                {!teams && (
                  <div>
                    <TeamMark team={team} />
                    {constructor?.name}
                  </div>
                )}
                {teams && !model && <div>{d.car}</div>}
              </div>
              {model && (
                <div className="cupLogo">
                  <TeamMark team={team} />
                </div>
              )}
            </div>
            <dl>
              {[
                ["Points", d.points],
                ["Wins", d.wins],
                ["Podiums", d.podiums],
              ].map(([title, value]) => (
                <div key={title}>
                  <dt>{title}</dt>
                  <dd>{format(value)}</dd>
                </div>
              ))}
            </dl>
          </Link>
        );
      })}
    </div>
  );
}

function Entry({ d, teams, year }) {
  const { db } = useApp();
  const team = teams ? d.id : d.team;
  const info = db[teams ? "teams" : "drivers"][d.id];
  return (
    <Link className="rankIdentity" to={bio(d.id, teams, year)}>
      <span
        className={"rankFace" + (teams ? " teamFace" : "")}
        style={{ "--paint": color(team) }}
      >
        {teams ? (
          <TeamMark team={team} />
        ) : +year >= last && pairs[team]?.[d.id] ? (
          <RacingSuit side={1} driver={info} loading="lazy" />
        ) : (
          <Portrait id={d.id} />
        )}
      </span>
      <span>
        {info.name}
        <small>{teams ? d.car : db.teams[team]?.name}</small>
      </span>
    </Link>
  );
}
function RankingTable({ ranked, teams, year, races }) {
  const { db } = useApp();
  const [byRound, toggle] = useState(false);
  const hasRounds = ranked.some((d) => d.progress?.some(Number.isFinite));
  const titles = [
    "Pos",
    teams ? "Constructor" : "Driver",
    teams ? "Chassis" : "Team",
    "Wins",
    "Podiums",
    "Gap",
    "Pts",
  ];
  const download = () =>
    csv("ApexGrid-" + year + "-" + (teams ? "constructors" : "drivers"), [
      byRound ? [titles[1], ...races.map((r) => r.code)] : titles,
      ...ranked.map((d) => {
        const name = db[teams ? "teams" : "drivers"][d.id].name;
        return byRound
          ? [name, ...races.map((_, i) => roundPoints(d, i))]
          : [
              d.position,
              name,
              teams ? d.car : db.teams[d.team]?.name,
              d.wins,
              d.podiums,
              gap(ranked[0], d),
              d.points,
            ];
      }),
    ]);
  return (
    <section className="cupPanel rankBoard">
      <div className="cupPanelHead">
        <h2>
          {byRound
            ? "Points by round"
            : teams
              ? "Constructor standings"
              : "Driver standings"}
        </h2>
        <button
          onClick={download}
          className="rankDownload"
          aria-label="Download standings CSV"
          title="Download standings CSV"
        >
          <Download size={16} />
          <span>CSV</span>
        </button>
      </div>
      {hasRounds && (
        <div className="cupToggle">
          {["Season totals", "Points by round"].map((name, i) => (
            <button
              key={name}
              aria-pressed={byRound === !!i}
              onClick={() => toggle(!!i)}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <div
        className={"cupScroll" + (byRound ? " roundMatrix" : "")}
        key={String(byRound)}
      >
        <table>
          <thead>
            <tr>
              {byRound ? (
                <>
                  <th>{titles[1]}</th>
                  {races.map((r) => (
                    <th key={r.round}>
                      <Link to={roundLink(r)} title={r.name}>
                        {r.code}
                      </Link>
                    </th>
                  ))}
                </>
              ) : (
                titles.map((t) => <th key={t}>{t}</th>)
              )}
            </tr>
          </thead>
          <tbody>
            {ranked.map((d, i) => (
              <tr key={d.id}>
                {!byRound && (
                  <td>
                    <b>{pad(d.position)}</b>
                  </td>
                )}
                <td>
                  <Entry d={d} teams={teams} year={year} />
                </td>
                {byRound ? (
                  races.map((r, j) => (
                    <td key={r.round}>{format(roundPoints(d, j))}</td>
                  ))
                ) : (
                  <>
                    <td>
                      {teams ? (
                        d.car
                      ) : (
                        <Link className="cupTeam" to={bio(d.team, true, year)}>
                          <i style={{ background: color(d.team) }} />
                          {db.teams[d.team]?.name}
                        </Link>
                      )}
                    </td>
                    <td>{format(d.wins)}</td>
                    <td>{format(d.podiums)}</td>
                    <td>{format(gap(ranked[0], d))}</td>
                    <td>
                      <strong>{format(d.points)}</strong>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="cupFoot">
        {byRound
          ? "Change in recorded championship points, including adjustments."
          : "Gap shows points behind the championship leader."}
      </p>
    </section>
  );
}

function Progress({ top, teams, races }) {
  const { db } = useApp();
  const [selected, choose] = useState(races.length - 1),
    [hover, preview] = useState(null);
  const index = hover ?? selected;
  const series = top.map((d, i) => ({
    name: teams ? db.teams[d.id].name : db.drivers[d.id].surname,
    values: d.progress || [],
    paint: ["#3ce1cb", "#669fff", "#ffb342"][i],
  }));
  const values = series.flatMap((line) => line.values).filter(Number.isFinite);
  if (!values.length) return null;
  const div = values.some((v) => v > 100) ? 100 : 10;
  const high = Math.max(div, Math.ceil(Math.max(...values) / div) * div);
  const x = (i) => 42 + (390 * i) / Math.max(1, races.length - 1),
    y = (n) => 188 - (169 * n) / high;
  function roundAt(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const offset =
      (((event.clientX - rect.left) * 450) / rect.width - 42) / 390;
    return Math.min(
      races.length - 1,
      Math.max(0, Math.round(offset * (races.length - 1))),
    );
  }
  return (
    <section className="cupPanel cupTrend">
      <h2>
        <ChartLine /> Points progression
      </h2>
      <div className="cupPanelHead">
        <Select
          hide
          label="Chart round"
          items={races.map((r, i) => [
            i,
            "R" + pad(r.round) + " · " + r.name.replace("Grand Prix", "GP"),
          ])}
          value={index}
          onChange={(v) => choose(+v)}
        />
        <Link
          to={roundLink(races[index])}
          aria-label="Open selected Grand Prix"
        >
          <ArrowUpRight size={18} />
        </Link>
      </div>
      <svg
        viewBox="0 0 450 225"
        role="img"
        aria-label="Top three by total points after each round"
        onPointerMove={(e) => preview(roundAt(e))}
        onPointerLeave={() => preview(null)}
        onPointerCancel={() => preview(null)}
        onClick={(e) => choose(roundAt(e))}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={"translate(0 " + y((i * high) / 4) + ")"}>
            <text textAnchor="end" x="33" y="4">
              {(i * high) / 4}
            </text>
            <path stroke="#ffffff20" d="M42 0h390" />
          </g>
        ))}
        {races.map(
          (r, i) =>
            i % Math.ceil(races.length / 6) === 0 && (
              <text key={r.round} x={x(i)} y="211" textAnchor="middle">
                {r.code}
              </text>
            ),
        )}
        <path
          d={"M" + x(index) + " 14v174"}
          stroke="#ffffff66"
          strokeDasharray="4 3"
        />
        {series.map(({ name, values, paint }) => (
          <g key={name}>
            <polyline
              points={values
                .map((v, i) => (v == null ? "" : x(i) + "," + y(v)))
                .join(" ")}
              stroke={paint}
              strokeWidth="3"
              fill="none"
              strokeLinejoin="round"
            />
            {values.map(
              (v, i) =>
                Number.isFinite(v) && (
                  <circle
                    key={i}
                    cx={x(i)}
                    cy={y(v)}
                    fill={paint}
                    r={i === index ? 5 : 2.2}
                  />
                ),
            )}
          </g>
        ))}
      </svg>
      <div className="cupLegend">
        {series.map(({ name, values, paint }) => (
          <div key={name}>
            <span>
              <i style={{ background: paint }} />
              {name}
            </span>
            <b>
              {format(values[index])} <small>PTS</small>
            </b>
          </div>
        ))}
      </div>
    </section>
  );
}
function Scoring({ year }) {
  const [scale, note] = score(year).split(" for full-distance races.");
  return (
    <section className="cupPanel cupScoring">
      <h2>
        <Trophy /> Scoring in {year}
      </h2>
      <p>Points for a full-distance Grand Prix</p>
      <ol>
        {scale.split("–").map((n, i) => (
          <li key={i}>
            <small>P{i + 1}</small>
            <b>{n}</b>
          </li>
        ))}
      </ol>
      {note && <p>{note.trim()}</p>}
    </section>
  );
}

function Results({ races, year }) {
  const { db } = useApp();
  const results = races.filter((r) => r.results.length);
  return (
    <section className="cupPanel cupResults">
      <div className="cupPanelHead">
        <h2>Grand Prix results</h2>
        <span>
          {results.length} of {races.length} rounds
        </span>
      </div>
      <div className="resultHeader">
        <span>Round</span>
        <span>Grand Prix</span>
        <span>Circuit</span>
        <span>Winner</span>
        <span>Team</span>
      </div>
      {races.map((r) => {
        const winner = r.results.find((x) => x[2] === 1);
        return (
          <article key={r.round}>
            <b>{pad(r.round)}</b>
            <Link to={roundLink(r)} className="resultGP">
              <Nation code={r.country} />
              <span>
                {r.name}
                <small>{shortDate(r, true)}</small>
              </span>
            </Link>
            <Link className="resultTrack" to={"/circuits/" + r.circuit}>
              {db.circuits[r.circuit]?.short}
            </Link>
            {winner ? (
              <>
                <Entry d={{ id: winner[0], team: winner[1] }} year={year} />
                <Link className="cupTeam" to={bio(winner[1], true, year)}>
                  <i style={{ background: color(winner[1]) }} />
                  {db.teams[winner[1]]?.name}
                </Link>
              </>
            ) : (
              <span className="resultStatus">
                {r.cancelled ? "Cancelled" : "Awaiting result"}
              </span>
            )}
            <Link to={roundLink(r)} aria-label={"Open " + r.name}>
              <ChevronRight size={18} />
            </Link>
          </article>
        );
      })}
    </section>
  );
}
const sections = modes.map(([name]) => name);
export default function Standings() {
  const { db } = useApp(),
    [year, change] = useParam("year", db.standings ? season : last),
    [mode, set] = useParam("view", "Drivers");
  const s = db.seasons[year];
  if (!s) return <Missing />;
  const tab = sections.includes(mode) ? mode : "Drivers",
    teams = tab === "Constructors";
  const ranked = s[teams ? "teams" : "drivers"]
    .filter((d) => d.position != null)
    .sort((a, b) => a.position - b.position);
  const top = ranked.slice(0, 3);
  const published = +year === season && db.standings;
  return (
    <div className="championship">
      <section className="cupHero">
        <div className="wrap">
          <div className="cupEyebrow">
            Formula 1 <i /> {year} season
          </div>
          <h1>
            Championship <span>Standings</span>
          </h1>
          <div className="cupFacts">
            <span>
              <FlagTriangleRight /> {s.races.length} races
            </span>
            <span>
              <Users /> {s.drivers.length} drivers
            </span>
            <span>
              <CarFront /> {s.teams.length} teams
            </span>
          </div>
        </div>
      </section>
      <div className="wrap">
        <div className="cupTools">
          <div>
            {modes.map(([name, Icon]) => (
              <button
                key={name}
                aria-pressed={name === tab}
                onClick={() => set(name)}
              >
                <Icon size={18} />
                {name}
              </button>
            ))}
          </div>
          <Year value={year} onChange={change} />
        </div>
        <div key={year + tab}>
          {tab === "Race results" ? (
            <Results races={s.races} year={year} />
          ) : !top.length ? (
            <section className="cupPanel cupEmpty">
              <Trophy />
              <h2>
                {+year < 1958
                  ? "The constructors’ championship began in 1958."
                  : "No standings have been published for this season."}
              </h2>
              <Link to={"/calendar?year=" + year}>
                View race calendar <ArrowUpRight size={16} />
              </Link>
            </section>
          ) : (
            <>
              <Podium {...{ top, year, teams }} />
              <div className="cupGrid">
                <RankingTable {...{ ranked, year, teams }} races={s.races} />
                <aside>
                  <Progress {...{ top, teams }} races={s.races} />
                  <Scoring year={year} />
                </aside>
              </div>
            </>
          )}
        </div>
        <div className="cupSource">
          <span>
            {published && tab !== "Race results"
              ? "Jolpica · " + new Date(db.standings).toLocaleString()
              : +year === season
                ? "Provisional calendar"
                : "F1DB · 22 Dec 2026"}
          </span>
          <Link to={+year === season ? "/calendar" : "/history/" + year}>
            {year} {+year === season ? "calendar" : "season archive"}{" "}
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
