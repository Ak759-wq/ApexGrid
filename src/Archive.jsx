import React, { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import {
  useApp,
  useParam,
  Head,
  Portrait,
  DriverArt,
  Share,
  Name,
  Year,
  Stats,
  Select,
  Tabs,
  Table,
  Chart,
  Missing,
} from "./ui";
import { season, last, color, country, shortDate, norm, csv } from "./api";
function RaceList({ year }) {
  const { db } = useApp();
  return (
    <Table
      head={["Round", "Grand Prix", "Date", "Circuit", "Winner", "Team"]}
      rows={db.seasons[year].races.map((r) => [
        r.round,
        <Link to={"/calendar/" + year + "/" + r.round}>{r.name}</Link>,
        shortDate(r),
        <Link to={"/circuits/" + r.circuit}>
          {db.circuits[r.circuit]?.short}
        </Link>,
        <Name id={r.results[0]?.[0]} />,
        <Name team id={r.results[0]?.[1]} />,
      ])}
    />
  );
}
function score(y) {
  return (
    (y >= 2010
      ? "25–18–15–12–10–8–6–4–2–1"
      : y >= 2003
        ? "10–8–6–5–4–3–2–1"
        : y >= 1991
          ? "10–6–4–3–2–1"
          : y >= 1961
            ? "9–6–4–3–2–1"
            : y == 1960
              ? "8–6–4–3–2–1"
              : "8–6–4–3–2") +
    " for full-distance races." +
    (y >= 2022
      ? " Sprints award 8 through 1."
      : y == 2021
        ? " Sprints awarded 3–2–1."
        : "") +
    (y <= 1959
      ? " One point for fastest lap, shared in a tie."
      : y >= 2019 && y <= 2024
        ? " One fastest-lap point for a top-ten finisher."
        : "") +
    (y <= 1990
      ? " Dropped scores could affect title totals. The table uses recorded championship points."
      : "") +
    (y == 2014 ? " The finale awarded double points." : "")
  );
}
function Ranking({ year, history = false }) {
  const { db } = useApp(),
    [tab, view] = useParam("view", "Drivers");
  const t = tab === "Constructors",
    key = t ? "teams" : "drivers",
    s = db.seasons[year],
    ranked = s[key]
      .filter((d) => d.position != null)
      .sort((a, b) => a.position - b.position),
    leader = ranked[0];
  return (
    <>
      <div className="tools">
        <Tabs
          items={["Drivers", "Constructors", "Race results"]}
          value={tab}
          onChange={view}
        />
      </div>
      {tab === "Race results" ? (
        <RaceList year={year} />
      ) : !leader ? (
        <div className="panel">
          <p>
            {+year < 1958
              ? "The constructors’ championship began in 1958."
              : "No standings have been published for this season."}
          </p>
          <Link className="textlink" to={"/calendar?year=" + year}>
            View races
          </Link>
        </div>
      ) : (
        <>
          {!history && (
            <div className="podiumLine">
              {ranked.slice(0, 3).map((x) => {
                const info = db[key][x.id],
                  photoId = (t ? "team-" : "") + x.id;
                return (
                  <Link
                    to={
                      (t ? "/constructors/" : "/drivers/") +
                      x.id +
                      "?year=" +
                      year
                    }
                    key={x.id}
                    style={{ "--team": color(t ? x.id : x.team) }}
                  >
                    {db.photos[photoId] &&
                      (t ? (
                        <img
                          className="portrait"
                          src={"/photos/" + photoId + ".webp"}
                          alt=""
                        />
                      ) : (
                        <DriverArt id={x.id} team={x.team} />
                      ))}
                    <small>
                      <i />P{x.position}
                    </small>
                    <strong>{info.name}</strong>
                    <span>
                      {x.points} <b>PTS</b>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
          <div className="rankgrid">
            <section className="panel">
              <h2>
                {tab} · {year}
              </h2>
              <Table
                head={[
                  "Pos",
                  t ? "Constructor" : "Driver",
                  t ? "Chassis" : "Team",
                  "Wins",
                  "Podiums",
                  "Gap",
                  "Pts",
                ]}
                rows={ranked.map((x, i) => [
                  x.position,
                  <Name team={t} id={x.id} photo={!t} />,
                  t ? x.car : <Name team id={x.team} />,
                  x.wins,
                  x.podiums,
                  i ? +(leader.points - x.points).toFixed(3) : "—",
                  <b>{x.points}</b>,
                ])}
              />
            </section>
            <div>
              <section className="panel championLead">
                {db.photos[(t ? "team-" : "") + leader.id] && (
                  <img
                    className="championArt"
                    alt=""
                    src={"/photos/" + (t ? "team-" : "") + leader.id + ".webp"}
                  />
                )}
                <div className="kicker">
                  {+year <= last ? "Champion" : "Leader"}
                </div>
                <h2 className="block">
                  <Name team={t} id={leader.id} />
                </h2>
                <Stats
                  values={{
                    Points: leader.points,
                    Wins: leader.wins,
                    Rounds: s.races.length,
                  }}
                />
              </section>
              <section className="panel block">
                <h2>Championship progression</h2>
                <Chart
                  markers
                  labels={s.races.map((r) => r.code)}
                  series={ranked.slice(0, 3).map((d, i) => ({
                    name: db[key][d.id]?.surname || db[key][d.id]?.name,
                    color: ["#ff991f", "#6cd4ff", "#d2abff"][i],
                    data: d.progress || [],
                  }))}
                />
              </section>
              <section className="panel block">
                <h3>Scoring in {year}</h3>
                <p>{score(year)}</p>
              </section>
            </div>
          </div>
          <details className="panel">
            <summary>Points by round</summary>
            <Table
              head={[tab, ...s.races.map((r) => r.code)]}
              rows={ranked.map((d) => [
                <Name team={t} id={d.id} />,
                ...(d.progress || []).map((v, i) =>
                  v == null ? null : +(v - (d.progress[i - 1] || 0)).toFixed(3),
                ),
              ])}
            />
            <small>
              Change in recorded championship points, including adjustments.
            </small>
          </details>
        </>
      )}
    </>
  );
}
export function Standings() {
  const { db } = useApp(),
    [year, change] = useParam("year", db.standings ? season : last);
  return db.seasons[year] ? (
    <div className="page">
      <Head
        image="/img/story1.webp"
        tag="F1 championship"
        title={
          <>
            Championship <em>Standings</em>
          </>
        }
      >
        <Year value={year} onChange={change} />
      </Head>
      <Ranking year={year} />
      <p className="source">
        {+year === season && db.standings
          ? "Jolpica · " + new Date(db.standings).toLocaleString()
          : "F1DB · 22 Dec 2026"}
      </p>
    </div>
  ) : (
    <Missing />
  );
}
const decades = Array.from({ length: 8 }, (_, i) => 1950 + i * 10);
const winner = (s, k = "drivers") => s[k].find((x) => x.position === 1);
export function Champions() {
  const { db } = useApp(),
    [filter, choose] = useParam("decade", "All eras"),
    [view, set] = useState("Drivers");
  const t = view === "Constructors",
    key = t ? "teams" : "drivers",
    years = Object.keys(db.seasons)
      .filter(
        (y) =>
          y <= last &&
          (filter === "All eras" || filter === y.slice(0, 3) + "0s"),
      )
      .reverse();
  const rows = Object.values(db[key])
    .filter((d) => d.titles > 0)
    .map((d) => ({
      ...d,
      years: years.filter((y) => winner(db.seasons[y], key)?.id === d.id),
    }))
    .filter((d) => d.years.length)
    .sort((a, b) => b.titles - a.titles || b.last - a.last);
  return (
    <div className="page museum">
      <Head
        tag="Hall of Champions"
        image="/studio/edition-3.webp"
        title="Legends of Formula 1"
        desc="Every world champion from the first season in 1950."
      />
      <div className="spread">
        <Tabs
          value={view}
          onChange={set}
          items={["Drivers", "Constructors", "Timeline"]}
        />
        <Select
          label="Era"
          hide
          value={filter}
          onChange={choose}
          items={["All eras", ...decades.map((x) => x + "s")]}
        />
      </div>
      {view === "Timeline" ? (
        <div className="panel block">
          <Table
            head={[
              "Season",
              "Champion",
              "Team",
              "Constructors’ champion",
              "Car",
            ]}
            rows={years.map((y) => {
              const s = db.seasons[y],
                w = winner(s),
                c = winner(s, "teams");
              return [
                <Link to={"/history/" + y}>{y}</Link>,
                <Name id={w?.id} />,
                <Name team id={w?.team} />,
                <Name team id={c?.id} />,
                s.teams.find((x) => x.id === w?.team)?.car,
              ];
            })}
          />
        </div>
      ) : (
        <div className="gallery championsGrid">
          {rows.map((d) => (
            <article className="griditem" key={d.id}>
              <Link
                className="subject"
                to={(t ? "/constructors/" : "/drivers/") + d.id}
              >
                {t ? (
                  db.photos["team-" + d.id] ? (
                    <img
                      className="portrait"
                      alt=""
                      src={"/photos/team-" + d.id + ".webp"}
                    />
                  ) : (
                    <div className="silhouette">{d.titles}</div>
                  )
                ) : (
                  <DriverArt id={d.id} />
                )}
                <div>
                  <small>
                    {country(d.country)} · {d.titles} career{" "}
                    {d.titles === 1 ? "title" : "titles"}
                  </small>
                  <h3>{d.name}</h3>
                </div>
              </Link>
              <div className="flex">
                {d.years.map((y) => (
                  <Link to={"/history/" + y} key={y}>
                    {y}
                  </Link>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
const stories = {
  1950: "Giuseppe Farina won the inaugural championship for Alfa Romeo. The seven-round calendar included the Indianapolis 500.",
  1958: "Vanwall claimed the first constructors’ championship. Mike Hawthorn took the drivers’ title by a single point.",
  1976: "James Hunt overturned Niki Lauda’s lead in the rain at Fuji and won the title by one point.",
  1988: "McLaren won 15 of 16 races. Ayrton Senna beat Alain Prost to his first title under the best-eleven-results rule.",
  1994: "Michael Schumacher won his first world title, one point ahead of Damon Hill.",
  2008: "Lewis Hamilton finished fifth in Brazil, enough to edge Felipe Massa by one point.",
  2021: "Max Verstappen and Lewis Hamilton arrived in Abu Dhabi level on points. Verstappen took the lead on the final lap.",
};
export function History() {
  const { db } = useApp(),
    { year = "1988" } = useParams(),
    go = useNavigate(),
    change = (v) => go("/history/" + v);
  useEffect(() => {
    const key = (e) => {
      if (e.target === document.body) {
        if (e.key === "ArrowRight" && year < season) change(+year + 1);
        if (e.key === "ArrowLeft" && year > 1950) change(+year - 1);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [year]);
  const s = db.seasons[year];
  if (!s) return <Missing />;
  const d = winner(s),
    c = winner(s, "teams"),
    photo =
      year < 1960
        ? "hist-fangio-6"
        : year < 1980
          ? "hist-clark-1"
          : year < 1995
            ? "hist-senna-10"
            : year < 2015
              ? "hist-prix-9"
              : "car-verstappen-16";
  return (
    <div className="page museum">
      <div className="spread">
        <div className="eyebrow">F1 Time Machine</div>
        <div className="flex">
          <button
            className="round"
            aria-label="Previous season"
            disabled={year <= 1950}
            onClick={() => change(year - 1)}
          >
            <ChevronLeft />
          </button>
          <Year value={year} onChange={change} />
          <button
            className="round"
            aria-label="Next season"
            disabled={year >= season}
            onClick={() => change(+year + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="timeline">
        {decades.map((y) => (
          <button
            className={year >= y && year < y + 10 ? "active" : ""}
            key={y}
            onClick={() => change(y)}
          >
            {y}s
          </button>
        ))}
      </div>
      <div key={year}>
        <Head
          tag={d ? "World drivers’ champion" : "Season preview"}
          title={
            <>
              {year} · {db.drivers[d?.id]?.name || "The grid"}
            </>
          }
          desc={
            stories[year] ||
            (d
              ? db.drivers[d.id].surname +
                " scored " +
                d.points +
                " points and won " +
                d.wins +
                " of " +
                s.races.length +
                " races."
              : s.races.length + " Grands Prix on the calendar.")
          }
          image={"/photos/" + photo + ".webp"}
        >
          {d && (
            <Link to={"/drivers/" + d.id + "?year=" + year}>
              <Portrait id={d.id} />
            </Link>
          )}
        </Head>
      </div>
      <Stats
        values={{
          Races: s.races.length,
          Drivers: s.drivers.length,
          "Winning car": s.teams.find((x) => x.id === d?.team)?.car,
          "Constructors’ champion": c ? <Name team id={c.id} /> : null,
        }}
      />
      <Ranking year={year} history />
      <h2 className="block">Race calendar</h2>
      <RaceList year={year} />
    </div>
  );
}
export function Records() {
  const { db } = useApp(),
    [view, set] = useParam("type", "Drivers"),
    [metric, pick] = useParam("metric", "wins"),
    [year, change] = useParam("year", "All time"),
    [q, search] = useParam("q", ""),
    [min, limit] = useParam("min", 1);
  const t = view === "Constructors",
    k = t ? "teams" : "drivers",
    metrics = {
      wins: "Wins",
      titles: "Championships",
      podiums: "Podiums",
      poles: "Pole positions",
      fastest: "Fastest laps",
      starts: "Race starts",
      winRate: "Win %",
      ...(!t ? { podiumRate: "Podium %" } : {}),
    },
    y = db.seasons[year];
  const field = y && metric === "titles" ? "wins" : metric;
  const entries = (y ? y[k] : Object.values(db[k]))
    .filter(
      (d) => d.starts >= +min && norm(db[k][d.id]?.name).includes(norm(q)),
    )
    .map((d) => ({
      ...d,
      winRate: +((d.wins / d.starts) * 100).toFixed(2),
      podiumRate: +((d.podiums / d.starts) * 100).toFixed(2),
    }))
    .sort((a, b) => b[field] - a[field]);
  const max = entries[0]?.[field] || 1;
  const circuits = view === "Circuits",
    seasons = view === "Seasons",
    head = circuits
      ? ["Circuit", "Races", "Race lap", "Qualifying lap", "Layout year"]
      : seasons
        ? ["Year", "Rounds", "Winners", "Title margin", "Drivers"]
        : ["Rank", view, metrics[field], "Starts"];
  const rows = circuits
    ? Object.values(db.circuits)
        .filter((c) => norm(c.name).includes(norm(q)))
        .sort((a, b) => b.races - a.races)
        .map((c) => {
          const list = db.races.filter(
            (r) => r.circuit === c.id && r.results.length,
          );
          const layout = list.at(-1)?.layout;
          const record = (k) =>
            list
              .filter((r) => r.layout === layout && r[k]?.ms)
              .sort((a, b) => a[k].ms - b[k].ms)[0]?.[k].time;
          return [
            c.name,
            c.races,
            record("fastest"),
            record("qualifying"),
            list.at(-1)?.year,
          ];
        })
    : seasons
      ? Object.entries(db.seasons)
          .filter(([y]) => y <= last && y.includes(q))
          .reverse()
          .map(([y, s]) => [
            y,
            s.races.length,
            s.drivers.filter((d) => d.wins).length,
            +(s.drivers[0].points - s.drivers[1].points).toFixed(3),
            s.drivers.length,
          ])
      : entries.map((d, i) => [i + 1, db[k][d.id]?.name, d[field], d.starts]);
  return (
    <div className="page">
      <Head
        technical
        image="/img/story2.webp"
        tag="1950 – 2026"
        title="Records & Statistics"
      >
        <Share />
      </Head>
      <Tabs
        items={["Drivers", "Constructors", "Circuits", "Seasons"]}
        value={view}
        onChange={(v) => {
          set(v);
          pick("wins");
          search("");
        }}
      />
      <div className="tools">
        <input
          aria-label="Search records"
          placeholder="Search records"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        {!circuits && !seasons && (
          <>
            <Select
              label="Period"
              value={year}
              onChange={change}
              items={[
                "All time",
                ...Object.keys(db.seasons).reverse().slice(1),
              ]}
            />
            <Select
              label="Record"
              value={field}
              onChange={pick}
              items={Object.entries(metrics).filter(
                ([m]) => !y || m !== "titles",
              )}
            />
            <Select
              label="Minimum starts"
              value={min}
              onChange={limit}
              items={[1, 10, 25, 50, 100, 200]}
            />
          </>
        )}
        <button
          className="btn sm"
          onClick={() => csv("ApexGrid-records", [head, ...rows])}
        >
          <Download /> CSV
        </button>
      </div>
      <div className="panel">
        <Table
          head={head}
          rows={rows.map((r, i) =>
            seasons
              ? [<Link to={"/history/" + r[0]}>{r[0]}</Link>, ...r.slice(1)]
              : circuits
                ? [
                    <Link
                      to={
                        "/circuits/" +
                        Object.values(db.circuits).find((c) => c.name === r[0])
                          ?.id
                      }
                    >
                      {r[0]}
                    </Link>,
                    ...r.slice(1),
                  ]
                : [
                    r[0],
                    <Name team={t} id={entries[i].id} />,
                    <div className="record">
                      <i style={{ width: (100 * r[2]) / max + "%" }} />
                      {r[2]}
                    </div>,
                    r[3],
                  ],
          )}
        />
      </div>
      <p className="source">
        F1DB · Results through 2026 · Updated 22 December 2026.{" "}
        {circuits
          ? "Best recorded laps on each venue’s last raced layout."
          : ""}
      </p>
    </div>
  );
}
