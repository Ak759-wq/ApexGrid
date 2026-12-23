import React, { useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  Trophy,
  FlagTriangleRight,
  ChartNoAxesColumn,
  Timer,
  Gauge,
  TrafficCone,
  Star,
  Box,
  ArrowRightLeft,
  Plus,
  ArrowUpRight,
  SlidersHorizontal,
} from "lucide-react";
import {
  useApp,
  DriverArt,
  uniform,
  useParam,
  Head,
  Flag,
  Portrait,
  Save,
  Name,
  Share,
  Select,
  Tabs,
  Table,
  Chart,
  Missing,
} from "./ui";
import { season, last, color, country, norm } from "./api";
const rate = (n, s) => (s ? +((100 * n) / s).toFixed(1) : null);
const byYear = (db) => Object.keys(db.seasons).reverse();
export function Grid({ team = false }) {
  const { db } = useApp(),
    [year, change] = useParam("year", season),
    [mode, modeTo] = useParam("filter", "Current grid"),
    [q, set] = useState(""),
    [nat, choose] = useState(""),
    [constructor, pick] = useState(""),
    [sort, sortBy] = useState("wins"),
    [limit, more] = useState(24);
  const [refine, expand] = useState(false);
  const key = team ? "teams" : "drivers",
    entries = db[key],
    roster = db.seasons[year]?.[key] || [],
    active = db.seasons[season][key].map((d) => d.id);
  const rows = Object.values(entries)
    .map((x) => ({ ...x, slot: roster.find((v) => x.id === v.id) }))
    .filter((d) => {
      if (
        !norm(d.name + d.fullName).includes(norm(q)) ||
        (nat && nat !== d.country) ||
        (constructor && constructor !== (d.slot?.team || d.team))
      )
        return false;
      if (mode === "Champions") return d.titles > 0;
      if (mode === "Rising stars")
        return active.includes(d.id) && d.first >= 2025;
      if (mode === "Past grid") return !active.includes(d.id);
      return mode === "All time" || d.slot;
    })
    .sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name) : b[sort] - a[sort],
    );
  return (
    <div className="page">
      <Head
        tag={"Formula 1 · " + year}
        title={team ? "Constructors" : "Drivers"}
        image={team ? "/studio/edition-1.webp" : "/studio/edition-0.webp"}
      >
        {!team && (
          <Link to="/compare" className="btn">
            <ArrowRightLeft /> Compare drivers
          </Link>
        )}
      </Head>
      <Tabs
        items={[
          "Current grid",
          "Season",
          "Champions",
          ...(!team ? ["Rising stars"] : []),
          "Past grid",
          "All time",
        ]}
        value={mode}
        onChange={(m) => {
          modeTo(m);
          if (m === "Current grid") change(season);
          more(24);
          pick("");
          choose("");
          set("");
        }}
      />
      <div className="directoryBar">
        <input
          type="search"
          aria-label="Search"
          placeholder={team ? "Find a team" : "Find a driver"}
          value={q}
          onChange={(e) => set(e.target.value)}
        />
        <Select
          hide
          label="Season"
          value={year}
          items={byYear(db).map((y) => [y, y + " Season"])}
          onChange={(y) => {
            change(y);
            modeTo("Season");
            pick("");
          }}
        />
        <button
          className="btn sm refine"
          aria-expanded={refine}
          onClick={() => expand(!refine)}
        >
          <SlidersHorizontal size={17} />
          {refine ? "Close filters" : "Filters"}
          {nat || constructor || sort !== "wins" ? " •" : ""}
        </button>
        <small>
          {rows.length} {team ? "teams" : "drivers"}
        </small>
      </div>
      <div hidden={!refine} className="directoryFilters">
        <Select
          label="Nationality"
          value={nat}
          items={[
            ["", "All nations"],
            ...[...new Set(Object.values(entries).map((x) => x.country))]
              .filter(Boolean)
              .map((c) => [c, country(c)])
              .sort((a, b) => a[1].localeCompare(b[1])),
          ]}
          onChange={choose}
        />
        {!team && (
          <Select
            label="Team"
            value={constructor}
            items={[
              ["", "All teams"],
              ...db.seasons[year].teams.map((t) => [
                t.id,
                db.teams[t.id]?.name,
              ]),
            ]}
            onChange={pick}
          />
        )}
        <Select
          label="Sort by"
          value={sort}
          items={["wins", "titles", "podiums", "points", "starts", "name"].map(
            (x) => [x, "Career · " + x],
          )}
          onChange={sortBy}
        />
        <button
          className="resetFilters"
          onClick={() => {
            pick("");
            choose("");
            sortBy("wins");
            set("");
          }}
        >
          Reset filters
        </button>
      </div>
      {+year === season && (
        <p className="source">
          Provisional 2027 grid · Career totals through 2026
        </p>
      )}
      <div className={team ? "trio" : "gallery"}>
        {rows.slice(0, limit).map((d) => {
          const id = d.id,
            t = team ? id : d.slot?.team || d.team,
            link = (team ? "/constructors/" : "/drivers/") + id;
          return (
            <article
              key={id}
              className="griditem"
              style={{ "--team": color(t) }}
            >
              <Link to={link + "?year=" + year} className="subject">
                {team ? (
                  db.photos["team-" + id] ? (
                    <img
                      className="portrait"
                      src={"/photos/team-" + id + ".webp"}
                      alt={d.name + " in 2026"}
                    />
                  ) : (
                    <div className="silhouette">{d.slot?.car || d.first}</div>
                  )
                ) : (
                  <DriverArt id={id} team={t} />
                )}
                {!team && (d.slot?.number ?? d.number) != null && (
                  <b className="carNumber">{d.slot?.number ?? d.number}</b>
                )}
                <div>
                  <small>
                    <Flag code={d.country} />{" "}
                    {team ? country(d.country) : db.teams[t]?.name}{" "}
                  </small>
                  <h3>{d.name}</h3>
                </div>
              </Link>
              <Save label={d.name} to={link} />
              <div className="spread">
                <small>
                  {d.wins} wins · {d.titles} titles
                </small>
                {team ? (
                  <Link to={link}>
                    Profile <ArrowUpRight size={16} />
                  </Link>
                ) : (
                  <Link
                    to={
                      "/compare?a=" +
                      id +
                      "&b=" +
                      (id === "max-verstappen"
                        ? "lewis-hamilton"
                        : "max-verstappen")
                    }
                  >
                    <Plus size={16} /> Compare
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {!rows.length && (
        <p className="empty">
          No matches. Try another season or clear a filter.
        </p>
      )}
      {limit < rows.length && (
        <button className="btn block" onClick={() => more(limit + 24)}>
          Load more
        </button>
      )}
    </div>
  );
}
const getSeasons = (db, id, team) =>
  Object.entries(db.seasons).flatMap(([year, s]) =>
    s[team ? "teams" : "drivers"]
      .filter((x) => x.id === id)
      .map((x) => ({ ...x, year })),
  );
export function Profile({ team = false }) {
  const { id } = useParams();
  return <Person key={id} id={id} team={team} />;
}
function Person({ team, id }) {
  const { db } = useApp(),
    d = db[team ? "teams" : "drivers"][id],
    dir = team ? "constructors" : "drivers";
  const seasons = getSeasons(db, id, team),
    [tab, set] = useState("Overview"),
    [year, change] = useParam("year", d?.last || last);
  if (!d) return <Missing />;
  const latest = seasons.at(-1),
    s = seasons.find((x) => x.year === year) || latest,
    t = team ? id : s?.team || d.team,
    car = db.seasons[s?.year]?.teams.find((x) => x.id === t),
    lineup =
      db.seasons[s?.year]?.drivers.filter((x) => x.team === t && x.id !== id) ||
      [];
  const results = db.races
    .filter((r) => tab === "Race history" || r.year == s?.year)
    .flatMap((r) =>
      r.results
        .filter((x) => x[team ? 1 : 0] === id)
        .map((x) => [
          <Link to={"/calendar/" + r.year + "/" + r.round}>
            {r.year} {r.name}
          </Link>,
          <Name team={!team} id={x[team ? 0 : 1]} />,
          x[4],
          x[2] || x[6],
          x[5] || x[10],
          x[3],
        ]),
    )
    .reverse();
  const years = seasons.filter((x) => +x.year <= last),
    titles = years.filter((x) => x.position === 1);
  const featured = !team && uniform[id] && uniform[id] === t;
  const number = s?.number ?? d.number;
  const splitName = !team && d.name.endsWith(d.surname) && d.name !== d.surname;
  const career = [
    [Trophy, "Titles", d.titles],
    [FlagTriangleRight, "Wins", d.wins],
    [ChartNoAxesColumn, "Podiums", d.podiums],
    [Timer, "Poles", d.poles],
    [Gauge, "Fastest laps", d.fastest],
    [TrafficCone, "Starts", d.starts],
    [Star, "Points", d.points],
  ];
  return (
    <div className="page dossier" style={{ "--team": color(t) }}>
      <section
        className={
          "profileCover" +
          (featured ? " driverStudio" : team ? " coverTeam" : " coverDriver")
        }
      >
        {!team && number != null && (
          <span className="profileNo" aria-hidden="true">
            {number}
          </span>
        )}
        <div className="profileArt">
          {team ? (
            db.photos["team-" + id] ? (
              <img
                className="portrait"
                alt={d.name}
                src={"/photos/team-" + id + ".webp"}
              />
            ) : (
              <img className="portrait" src="/img/story3.webp" alt="" />
            )
          ) : (
            <DriverArt id={id} team={t} />
          )}
        </div>
        <div className="profileCopy">
          <Link className="backlink" to={"/" + dir}>
            <ArrowLeft size={18} /> All {dir}
          </Link>
          <div className="nation">
            <Flag code={d.country} />
            {country(d.country)}
            {!team && number != null && <b>#{number}</b>}
          </div>
          <h1>
            {splitName ? (
              <>
                {d.name.slice(0, -d.surname.length)}
                <em>{d.surname}</em>
              </>
            ) : (
              d.name
            )}
          </h1>
          <p>
            {team ? d.fullName : <Name id={t} team />} <span /> {d.first}–
            {d.last}
          </p>
          <div className="profileCommands">
            {team ? (
              <Link className="btn primary" to={"/garage?team=" + id}>
                <Box />
                Enter garage
              </Link>
            ) : (
              <Link
                className="btn primary"
                to={
                  "/compare?a=" +
                  id +
                  "&b=" +
                  (id === "max-verstappen"
                    ? "lewis-hamilton"
                    : "max-verstappen")
                }
              >
                <ArrowRightLeft /> Compare driver
              </Link>
            )}
            <Save to={"/" + dir + "/" + id} label={d.name} />
          </div>
        </div>
        {!d.titles && (
          <div className="titlePlaque">
            <Trophy />
            <div>
              <strong>{d.podiums} podiums</strong>
              <small>{d.starts} race starts</small>
            </div>
          </div>
        )}
        {d.titles > 0 && (
          <Link to="/champions" className="titlePlaque">
            <Trophy aria-hidden="true" />
            <div>
              <strong>{d.titles}× World Champion</strong>
              <small>
                {titles.map((y) => y.year).join(" · ") ||
                  (team ? "Constructors" : "Drivers")}
              </small>
            </div>
          </Link>
        )}
      </section>
      <dl className="careerBand" aria-label="Career statistics">
        {career.map(([Icon, label, value]) => (
          <div key={label}>
            <dt>
              <Icon size={17} />
              {label}
            </dt>
            <dd>{value ?? "—"}</dd>
          </div>
        ))}
      </dl>
      <div className="spread profileNav">
        <Tabs
          value={tab}
          onChange={set}
          items={[
            "Overview",
            "Career stats",
            "Season results",
            "Timeline",
            "Achievements",
            team ? "Lineup" : "Teammates",
            "Cars",
            "Race history",
          ]}
        />
        {s && (
          <Select
            hide
            label="Season"
            value={s.year}
            items={seasons.map((x) => [x.year, x.year + " Season"]).reverse()}
            onChange={change}
          />
        )}
      </div>
      {tab === "Overview" && (
        <div className="two">
          <div className="panel">
            <div className="bioName">
              {!team && <Portrait id={id} />}
              <h2>{d.fullName}</h2>
            </div>
            <Table
              head={["Career", "Details"]}
              rows={[
                ...(!team
                  ? [
                      ["Born", d.birth],
                      ["Birthplace", d.place],
                    ]
                  : []),
                ["Nationality", country(d.country)],
                ["First season", d.first],
                ["Best championship finish", d.best],
                ["Win rate", d.starts ? rate(d.wins, d.starts) + "%" : "—"],
                ...(!team
                  ? [
                      [
                        "Podium rate",
                        d.starts ? rate(d.podiums, d.starts) + "%" : "—",
                      ],
                    ]
                  : []),
              ]}
            />
          </div>
          <div className="panel">
            <h2>Wins by season</h2>
            <Chart
              markers
              labels={years.map((x) => x.year)}
              series={[
                {
                  name: d.name,
                  color: color(t),
                  data: years.map((x) => x.wins),
                },
              ]}
            />
            <p>
              {titles.length
                ? "Title years · " + titles.map((x) => x.year).join(", ")
                : "Best championship position · " + (d.best || "Unranked")}
            </p>
          </div>
        </div>
      )}
      {["Career stats", "Achievements", "Timeline", "Cars"].includes(tab) && (
        <div className="panel block">
          <Table
            head={[
              "Year",
              "Constructor",
              "Chassis",
              "Position",
              "Wins",
              "Podiums",
              "Poles",
              "Fastest laps",
              "Points",
            ]}
            rows={(tab === "Achievements"
              ? years.filter((x) => x.wins || x.podiums || x.poles || x.fastest)
              : seasons
            ).map((x) => [
              <Link to={"/history/" + x.year}>{x.year}</Link>,
              <Name team id={team ? id : x.team} />,
              db.seasons[x.year].teams.find(
                (v) => v.id === (team ? id : x.team),
              )?.car,
              x.position,
              x.wins,
              x.podiums,
              x.poles,
              x.fastest,
              x.points,
            ])}
          />
        </div>
      )}
      {["Season results", "Race history"].includes(tab) && (
        <div className="panel block">
          <Table
            head={[
              "Grand Prix",
              team ? "Driver" : "Team",
              "Grid",
              "Finish",
              "Time / status",
              "Points",
            ]}
            rows={results}
            empty="No recorded results for this season."
          />
        </div>
      )}
      {["Lineup", "Teammates"].includes(tab) && (
        <div className="gallery">
          {lineup.map((x) => (
            <Link className="subject" key={x.id} to={"/drivers/" + x.id}>
              <Portrait id={x.id} />
              <h3>{db.drivers[x.id]?.name}</h3>
            </Link>
          ))}
        </div>
      )}
      {car && (
        <div className="panel block spread">
          <div>
            <small>
              {s.year} · {db.teams[t]?.name}
            </small>
            <h2>{car.car}</h2>
            <p>{car.engine}</p>
          </div>
          <Link className="btn" to={"/garage?team=" + t}>
            3D Garage
          </Link>
        </div>
      )}
    </div>
  );
}
function Choice({ id, onChange, label }) {
  const { db } = useApp();
  const [q, set] = useState("");
  const rows = Object.values(db.drivers)
    .filter((x) => norm(x.name).includes(norm(q)))
    .sort((a, b) => b.wins - a.wins);
  return (
    <div className="choice">
      <input
        aria-label={label}
        value={q}
        placeholder={"Search " + label}
        onChange={(e) => set(e.target.value)}
      />
      <Select
        hide
        label={label}
        value={id}
        onChange={(v) => {
          onChange(v);
          set("");
        }}
        items={[
          [id, db.drivers[id].name],
          ...rows.filter((x) => x.id !== id).map((x) => [x.id, x.name]),
        ]}
      />
      {q && (
        <div className="matches">
          {!rows.length
            ? "No driver found"
            : rows.slice(0, 5).map((x) => (
                <button
                  key={x.id}
                  onClick={() => {
                    onChange(x.id);
                    set("");
                  }}
                >
                  {x.name}
                </button>
              ))}
        </div>
      )}
    </div>
  );
}
export function Compare() {
  const { db } = useApp(),
    [a, A] = useParam("a", "max-verstappen"),
    [b, B] = useParam("b", "lewis-hamilton"),
    [year, set] = useParam("season", "Career"),
    [tab, view] = useParam("mode", "Career");
  const drivers = [db.drivers[a], db.drivers[b]];
  if (drivers.some((x) => !x)) return <Missing />;
  const [p, q] = drivers,
    years = byYear(db).filter(
      (y) =>
        +y <= last &&
        [a, b].every((id) => db.seasons[y].drivers.some((x) => x.id === id)),
    ),
    y = years.includes(year) ? year : years[0];
  const races = db.races
    .filter((r) => tab !== "Same season" || r.year == y)
    .map((r) => ({
      r,
      x: r.results.find((v) => v[0] === a),
      z: r.results.find((v) => v[0] === b),
    }))
    .filter((r) => tab !== "Teammates" || (r.x && r.x[1] === r.z?.[1]));
  const pair = races.filter((r) => r.x && r.z),
    data = drivers.map((d, i) => {
      const all = races.map((r) => (i ? r.z : r.x)).filter(Boolean),
        avg = (idx) => {
          const l = all.filter((x) => x[idx]);
          return l.length
            ? +(l.reduce((v, x) => v + x[idx], 0) / l.length).toFixed(2)
            : null;
        };
      const stats =
        tab === "Career"
          ? d
          : tab === "Same season"
            ? db.seasons[y]?.drivers.find((x) => x.id === d.id)
            : {
                starts: all.length,
                wins: all.filter((x) => x[2] === 1).length,
                podiums: all.filter((x) => x[2] && x[2] <= 3).length,
                points: all.reduce((v, x) => v + x[3], 0),
              };
      return {
        ...stats,
        winRate: rate(stats?.wins, stats?.starts),
        podiumRate: rate(stats?.podiums, stats?.starts),
        avg: avg(2),
        qual: avg(8),
        dnf: all.filter((x) => x[6] === "DNF").length,
        h2h: pair.filter(
          ({ x, z }) => x[2] && z[2] && (i ? x[2] > z[2] : x[2] < z[2]),
        ).length,
        q2: pair.filter(
          ({ x, z }) => x[8] && z[8] && (i ? x[8] > z[8] : x[8] < z[8]),
        ).length,
      };
    });
  const palette = [
    color(p.team),
    color(p.team) === color(q.team) ? "#f4c769" : color(q.team),
  ];
  return (
    <div className="page">
      <Head
        tag="Driver comparison"

        title="Head-to-Head"
      >
        <Share label={p.name + " vs " + q.name} />
      </Head>
      <div className="comparison">
        {drivers.map((d, i) => (
          <section className="versus" key={i} style={{ "--team": palette[i] }}>
            <DriverArt id={d.id} />
            <div>
              <Flag code={d.country} />
              <h2>{d.name}</h2>
              <p>
                {d.first}–{d.last}
              </p>
              <Choice
                label={"driver " + (i + 1)}
                id={d.id}
                onChange={i ? B : A}
              />
            </div>
          </section>
        ))}
        <button
          className="round swap"
          aria-label="Swap drivers"
          onClick={() => {
            A(b);
            B(a);
          }}
        >
          <ArrowRightLeft />
        </button>
      </div>
      <div className="tools">
        <Tabs
          items={["Career", "Same season", "Teammates"]}
          value={tab}
          onChange={view}
        />
        {tab === "Same season" && years.length > 0 && (
          <Select hide label="Season" items={years} value={y} onChange={set} />
        )}
      </div>
      {a === b ? (
        <p>Select two different drivers.</p>
      ) : tab !== "Career" && !pair.length ? (
        <p>No shared races in this selection.</p>
      ) : (
        <div className="two">
          <section className="panel">
            <h2>{tab} statistics</h2>
            {Object.entries({
              titles: "Titles",
              starts: "Race starts",
              wins: "Wins",
              podiums: "Podiums",
              poles: "Pole positions",
              fastest: "Fastest laps",
              points: tab === "Teammates" ? "Race points" : "Points",
              winRate: "Win %",
              podiumRate: "Podium %",
              avg: "Average finish",
              qual: "Average qualifying",
              dnf: "DNFs",
              h2h: "Head-to-head races",
              q2: "Head-to-head qualifying",
            })
              .filter(
                ([k]) =>
                  data.some((d) => d[k] != null) &&
                  (!["h2h", "q2"].includes(k) || pair.length),
              )
              .map(([k, name]) => (
                <div className="metric" key={k}>
                  {data.map((d, i) => (
                    <React.Fragment key={i}>
                      {i === 1 && <span>{name}</span>}
                      <b>
                        {d[k] ?? "—"}
                        <i
                          style={{
                            background: palette[i],
                            width:
                              (100 * (d[k] || 0)) /
                                Math.max(1, ...data.map((v) => v[k] || 0)) +
                              "%",
                          }}
                        />
                      </b>
                    </React.Fragment>
                  ))}
                </div>
              ))}
          </section>
          <section className="panel">
            <h2>
              {tab === "Same season"
                ? "Points by round"
                : "Career wins by season"}
            </h2>
            <Chart
              markers
              series={drivers.map((d, i) => ({
                name: d.surname,
                color: palette[i],
                data:
                  tab === "Same season"
                    ? data[i].progress
                    : getSeasons(db, d.id, false)
                        .filter((s) => +s.year <= last)
                        .map((s) => s.wins),
              }))}
            />
            <small>
              {tab === "Same season"
                ? "Championship points after each round"
                : "Season number since debut"}{" "}
              · Scoring systems and race counts vary by era.
            </small>
            <h2 className="block">Shared race finishes</h2>
            <Table
              head={["Race", p.surname, q.surname]}
              rows={pair.reverse().map(({ r, x, z }) => [
                <Link to={"/calendar/" + r.year + "/" + r.round}>
                  {r.year} {r.code}
                </Link>,
                x[2] || x[6],
                z[2] || z[6],
              ])}
              empty="No shared races"
            />
          </section>
        </div>
      )}
      <h2 className="block">Classic rivalries</h2>
      <div className="tools">
        {[
          ["ayrton-senna", "alain-prost", 1988],
          ["james-hunt", "niki-lauda", 1976],
          ["michael-schumacher", "mika-hakkinen", 1998],
          ["lewis-hamilton", "max-verstappen", 2021],
        ].map(([x, z, y]) => (
          <Link
            key={x}
            className="btn sm"
            to={
              "/compare?a=" +
              x +
              "&b=" +
              z +
              "&season=" +
              y +
              "&mode=Same+season"
            }
          >
            {db.drivers[x]?.surname} vs {db.drivers[z]?.surname} · {y}
          </Link>
        ))}
      </div>
    </div>
  );
}
