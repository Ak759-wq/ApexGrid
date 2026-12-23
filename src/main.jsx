import React, { useState, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  House,
  CarFront,
  Users,
  Trophy,
  Radio,
  Bell,
  Search,
  X,
  ChevronDown,
  Menu,
  UserRound,
  CalendarDays,
  Settings2,
} from "lucide-react";
import { AppContext, useApp, Loading, Missing, Portrait, Flag } from "./ui";
import { get, refresh, season, norm, when, shortDate } from "./api";
import Home, { Hero } from "./Home";
import "./style.css";
import "./sections.css";
import "./edition.css";
import "./paddock.css";
import "./lineup.css";
import "./drivers.css";
import "./profile.css";
import "./home.css";
const routes = {
  teams: lazy(() => import("./Teams")),
  calendar: lazy(() =>
    import("./Racing").then((m) => ({ default: m.Calendar })),
  ),
  race: lazy(() => import("./Racing").then((m) => ({ default: m.Race }))),
  drivers: lazy(() => import("./Grid").then((m) => ({ default: m.Grid }))),
  profile: lazy(() => import("./Grid").then((m) => ({ default: m.Profile }))),
  compare: lazy(() => import("./Grid").then((m) => ({ default: m.Compare }))),
  standings: lazy(() =>
    import("./Archive").then((m) => ({ default: m.Standings })),
  ),
  champions: lazy(() =>
    import("./Archive").then((m) => ({ default: m.Champions })),
  ),
  history: lazy(() =>
    import("./Archive").then((m) => ({ default: m.History })),
  ),
  records: lazy(() =>
    import("./Archive").then((m) => ({ default: m.Records })),
  ),
  circuits: lazy(() =>
    import("./Racing").then((m) => ({ default: m.Circuits })),
  ),
  garage: lazy(() => import("./Garage")),
  live: lazy(() => import("./Lab").then((m) => ({ default: m.Live }))),
  telemetry: lazy(() => import("./Lab").then((m) => ({ default: m.Lab }))),
  simulators: lazy(() => import("./Sim")),
  profileSettings: lazy(() => import("./Settings")),
};
const nav = {
  Explore: [
    ["Drivers", "drivers", "Meet the grid"],
    ["Teams & drivers", "teams", "Lineups and cars"],
    ["Constructors", "constructors", "Teams and cars"],
    ["3D Garage", "garage", "Inspect the engineering"],
    ["Circuit Explorer", "circuits", "Maps and lap records"],
    ["Driver Comparison", "compare", "Compare two careers"],
  ],
  Live: [
    ["Race Calendar", "calendar", "All rounds and session times"],
    ["Live Race Centre", "live", "Session status and race replays"],
    ["Championship Standings", "standings", "Drivers and constructors"],
  ],
  History: [
    ["Hall of Champions", "champions", "Every title since 1950"],
    ["Time Machine", "history", "Explore a season"],
    ["Records & Statistics", "records", "All-time leaderboards"],
  ],
  Analytics: [
    ["Telemetry Lab", "telemetry", "Compare real lap traces"],
    ["Driver Comparison", "compare", "Teammates and rivalries"],
    ["Records & Statistics", "records", "Rank the field"],
  ],
  Simulators: [
    [
      "Championship Predictor",
      "simulators?mode=Championship",
      "Project the standings",
    ],
    ["Race Strategy", "simulators?mode=Race", "Plan a race"],
    ["Tyre Strategy", "simulators?mode=Tyres", "Model degradation"],
    ["Pit Stop Simulator", "simulators?mode=Pits", "Calculate time loss"],
  ],
};
const Logo = () => (
  <Link to="/" className="logo">
    <img alt="" src="/logo.svg" />
    ApexGrid
  </Link>
);
function Finder({ close }) {
  const { db, prefs, patch } = useApp(),
    go = useNavigate();
  const [q, set] = useState(""),
    [sel, pick] = useState(0);
  const hits = [],
    query = norm(q);
  function group(name, values, limit = 4) {
    let n = 0;
    for (const [label, url, alias] of values)
      if (norm(label + " " + (alias || "")).includes(query) && n++ < limit)
        hits.push({ name, label, url });
  }
  if (!q) group("Recent", prefs.recent || []);
  group(
    "Pages",
    Object.values(nav)
      .flat()
      .map(([a, b]) => [a, "/" + b])
      .filter((a, i, x) => x.findIndex((z) => z[1] === a[1]) === i),
    q ? 6 : 3,
  );
  group(
    "Drivers",
    Object.values(db.drivers)
      .sort((a, b) => b.wins - a.wins)
      .map((d) => [d.name, "/drivers/" + d.id, d.titles ? "Champion" : ""]),
  );
  group(
    "Constructors",
    Object.values(db.teams)
      .sort((a, b) => b.wins - a.wins)
      .map((t) => [t.name, "/constructors/" + t.id]),
  );
  group(
    "Circuits",
    Object.values(db.circuits).map((c) => [
      c.name,
      "/circuits/" + c.id,
      c.place + " " + c.short,
    ]),
  );
  group(
    "Grand Prix",
    db.races
      .slice()
      .reverse()
      .map((r) => [
        r.year + " " + r.name,
        "/calendar/" + r.year + "/" + r.round,
        r.name.replace("Grand Prix", "GP"),
      ]),
  );
  group(
    "Seasons",
    Object.keys(db.seasons)
      .reverse()
      .map((y) => [y + " season", "/history/" + y]),
  );
  if (query)
    group(
      "Cars",
      Object.entries(db.seasons)
        .reverse()
        .flatMap(([y, s]) =>
          s.teams
            .filter((t) => t.car)
            .map((t) => [
              t.car + " · " + y,
              "/constructors/" + t.id + "?year=" + y,
            ]),
        ),
    );
  const take = (hit) => {
    if (!hit) return;
    patch({
      recent: [
        [hit.label, hit.url],
        ...(prefs.recent || []).filter((x) => x[1] !== hit.url),
      ].slice(0, 5),
    });
    go(hit.url);
    close();
  };
  return (
    <div className="overlay" onClick={close}>
      <section
        className="finder panel"
        role="dialog"
        aria-label="Search ApexGrid"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex">
          <Search />
          <input
            autoFocus
            aria-label="Search"
            placeholder="Search drivers, circuits, seasons…"
            value={q}
            onChange={(e) => {
              set(e.target.value);
              pick(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") take(hits[sel]);
              if (e.key.startsWith("Arrow")) {
                e.preventDefault();
                const n =
                  (sel + (e.key === "ArrowUp" ? -1 : 1) + hits.length) %
                  (hits.length || 1);
                pick(n);
                document
                  .getElementById("hit" + n)
                  ?.scrollIntoView({ block: "nearest" });
              }
            }}
          />
          <button className="icon" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        <div className="results">
          {hits.map((h, i) => (
            <React.Fragment key={i}>
              {h.name !== hits[i - 1]?.name && <small>{h.name}</small>}
              <button
                id={"hit" + i}
                onClick={() => take(h)}
                className={sel === i ? "selected" : ""}
              >
                {h.label}
              </button>
            </React.Fragment>
          ))}
          {!hits.length && <p>No matches. Try a driver surname or a year.</p>}
        </div>
      </section>
    </div>
  );
}
const links = [
  ["Home", "/", House],
  ["Calendar", "/calendar", CalendarDays],
  ["Standings", "/standings", Trophy],
  ["Drivers", "/drivers", Users],
  ["Teams", "/teams", CarFront],
  ["Live", "/live", Radio],
];
function Nav() {
  const { db, next, prefs, patch } = useApp();
  const [open, set] = useState(""),
    [mobile, toggle] = useState(false),
    [slim, shrink] = useState(false);
  const loc = useLocation();
  const close = () => {
    set("");
    toggle(false);
  };
  useEffect(() => {
    close();
    window.scrollTo({ top: 0, behavior: "instant" });
    const parts = loc.pathname.split("/");
    const title =
      db.drivers[parts[2]]?.name ||
      db.teams[parts[2]]?.name ||
      db.circuits[parts[2]]?.name ||
      Object.values(nav)
        .flat()
        .find((x) => x[1].split("?")[0] === parts[1])?.[0] ||
      parts[1] ||
      "Beyond the Grid";
    document.title = title + " — ApexGrid";
    document.querySelector("link[rel=canonical]").href =
      location.origin + location.pathname;
    document.querySelector("meta[name=description]").content =
      title + " | Formula 1 schedules, drivers, teams and history on ApexGrid.";
  }, [loc.pathname]);
  useEffect(() => {
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        set("Search");
      }
      if (e.key === "Escape") close();
    };
    const scroll = () => shrink(scrollY > 60);
    window.addEventListener("keydown", key);
    window.addEventListener("scroll", scroll);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  const flip = (k) => set(k === open ? "" : k);
  return (
    <>
      <header
        className={
          (loc.pathname === "/" ? "landingNav " : "") + (slim ? "slim" : "")
        }
      >
        <div className="bar wrap">
          <Logo />
          <nav aria-label="Main" className={mobile ? "show" : ""}>
            {links.map(([name, to]) => (
              <Link
                key={to}
                className="routeLink"
                aria-current={
                  (
                    to === "/"
                      ? loc.pathname === to
                      : loc.pathname.startsWith(to)
                  )
                    ? "page"
                    : undefined
                }
                to={to}
                onClick={close}
              >
                {name}
              </Link>
            ))}
            <button
              className="menuOpen"
              aria-expanded={open === "directory"}
              onClick={() => flip("directory")}
            >
              More <ChevronDown size={15} />
            </button>
            {(open === "directory" || mobile) && (
              <div className="browse">
                {Object.entries(nav).map(([k, v]) => (
                  <div key={k}>
                    {mobile ? (
                      <button
                        onClick={() => flip(k)}
                        aria-expanded={open === k}
                      >
                        {k} <ChevronDown size={16} />
                      </button>
                    ) : (
                      <strong>{k}</strong>
                    )}
                    {(!mobile || open === k) &&
                      v.map(([name, to, desc]) => (
                        <Link key={to} to={"/" + to} onClick={close}>
                          {name}
                          <small>{desc}</small>
                        </Link>
                      ))}
                  </div>
                ))}
              </div>
            )}
          </nav>
          <div className="actions">
            <button
              className="icon"
              aria-label="Search"
              onClick={() => {
                toggle(false);
                flip("Search");
              }}
            >
              <Search />
            </button>
            <div className="sep" />
            <button
              className="icon"
              aria-label="Notifications"
              onClick={() => {
                toggle(false);
                flip("alerts");
                patch({ read: next?.date });
              }}
            >
              <Bell />
              {next && prefs.read !== next.date && prefs.alerts !== false && (
                <b className="dot" />
              )}
            </button>
            <Link
              to="/profile"
              className="avatar"
              aria-label="Your profile"
              onClick={close}
            >
              {prefs.avatar ? (
                <Portrait id={prefs.avatar} />
              ) : (
                <UserRound size={19} />
              )}
              <span>My Grid</span>
            </Link>
            <button
              className="icon mobile"
              aria-label="Navigation menu"
              onClick={() => {
                set("");
                toggle(!mobile);
              }}
            >
              {mobile ? <X /> : <Menu />}
            </button>
          </div>
          {open === "alerts" && (
            <div className="panel dropdown alerts">
              <strong>Upcoming events</strong>
              {prefs.alerts === false ? (
                <p>Notifications are off</p>
              ) : (
                <>
                  {db.testing?.some((x) => when(x) > Date.now()) && (
                    <Link to="/calendar" onClick={close}>
                      Bahrain pre-season testing
                      <small>24–27 February 2027</small>
                    </Link>
                  )}
                  {db.seasons[season].races
                    .filter((r) => !r.cancelled && when(r) > Date.now())
                    .slice(0, 3)
                    .map((r) => (
                      <Link
                        onClick={close}
                        key={r.round}
                        to={"/calendar/" + season + "/" + r.round}
                      >
                        <Flag code={r.country} /> {r.name}
                        <small>{shortDate(r, true)}</small>
                      </Link>
                    ))}
                </>
              )}
              <Link to="/profile" onClick={close}>
                <Settings2 size={16} /> Notification preferences
              </Link>
            </div>
          )}
        </div>
      </header>
      <div className="quickNav" role="navigation" aria-label="Quick links">
        {links.map(([name, to, Icon]) => (
          <Link
            key={to}
            to={to}
            onClick={close}
            aria-current={
              (to === "/" ? loc.pathname === to : loc.pathname.startsWith(to))
                ? "page"
                : undefined
            }
          >
            <Icon />
            {name}
          </Link>
        ))}
      </div>
      {(open || mobile) && open !== "Search" && (
        <div className="shield" onClick={close} />
      )}{" "}
      {open === "Search" && <Finder close={close} />}
    </>
  );
}
function Footer() {
  return (
    <footer>
      <div className="wrap">
        <section>
          <Logo />
          {Object.entries(nav).map(([k, items]) => (
            <div key={k}>
              <b>{k}</b>
              {items.map(([name, url]) => (
                <Link key={url} to={"/" + url}>
                  {name}
                </Link>
              ))}
            </div>
          ))}
        </section>
        <p>
          ApexGrid is an independent, unofficial fan project. It is not
          affiliated with Formula 1, the FIA or any team.
        </p>
        <small>
          Data and tracks adapted from{" "}
          <a href="/data/F1DB.txt">F1DB · CC BY 4.0</a> by Marcel Overdijk,
          Jules Roy and contributors. Timing from OpenF1 and Jolpica.{" "}
          <Link to="/credits">Sources, images & licensing</Link>
        </small>
      </div>
    </footer>
  );
}
function Credits() {
  const { db } = useApp();
  return (
    <div className="page">
      <h1>Sources & credits</h1>
      <p>
        Historical tables and track layouts adapted from{" "}
        <a href="/data/F1DB.txt">F1DB</a> · CC BY 4.0. Archive compiled 22
        December 2026. Entrants and upcoming sessions are provisional.
      </p>
      <p>
        Session schedule and lap data from{" "}
        <a href="https://openf1.org/">OpenF1</a>. Historical replays adapted
        from OpenF1 and <a href="https://api.jolpi.ca/">Jolpica</a> ·{" "}
        <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">
          CC BY-NC-SA 4.0
        </a>
        . Forecasts by Open-Meteo. Headlines from ESPN and Autosport. Flags by
        flag-icons (MIT).
      </p>
      <p>
        The driver directory, team lineups and comparisons use team marks and
        2026 driver and car images hosted by{" "}
        <a href="https://www.formula1.com/en/teams">Formula 1</a>.
      </p>
      <p>
        Photographs from Wikimedia Commons, resized and converted to WebP under
        the original licenses. The hero images, category covers and selected
        page banners, including the driver spotlight cutouts, are AI
        illustrations. The Hamilton portrait adapts supplied reference art. See
        the <a href="/models/credits.txt">3D car credits</a> for models by Dave
        Love (Tyler_Dave), Fongu and Isaint, adapted for the web by Rayman0106
        and contributors.
      </p>
      <div className="credits">
        {Object.entries(db.photos).map(([id, p]) => (
          <div key={id}>
            <img loading="lazy" src={"/photos/" + id + ".webp"} alt={id} />
            <p>
              <a href={p.url}>{id}</a>
              <br />
              {p.author}
              <br />
              <a href={p.licenseUrl}>{p.license}</a>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
export function App() {
  const route = useLocation();
  const [db, update] = useState(),
    [err, fail] = useState(false),
    [now, tick] = useState(Date.now),
    [prefs, set] = useState(() =>
      JSON.parse(localStorage.getItem("grid-prefs") || "{}"),
    );
  useEffect(() => {
    localStorage.setItem("grid-prefs", JSON.stringify(prefs));
  }, [prefs]);
  const patch = (v) => set((p) => ({ ...p, ...v }));
  useEffect(() => {
    let id;
    Promise.all(
      ["archive", "photos", "testing"].map((n) =>
        get("/data/" + n + ".json", 0).then((x) => x.value),
      ),
    )
      .then(([data, photos, testing]) => {
        const base = { ...data, photos, testing };
        update(base);
        const run = () =>
          refresh(base)
            .then(update)
            .catch(() => {});
        run();
        id = setInterval(run, 1800000);
      })
      .catch(() => fail(true));
    const timer = setInterval(() => tick(Date.now()), 15000);
    return () => {
      clearInterval(id);
      clearInterval(timer);
    };
  }, []);
  if (!db && !err && route.pathname === "/")
    return (
      <>
        <header className="landingNav">
          <div className="bar wrap">
            <Logo />
          </div>
        </header>
        <div className="front">
          <Hero />
          <div
            className="raceSkeleton wrap"
            role="status"
            aria-label="Loading race schedule"
          />
        </div>
      </>
    );
  if (!db) return <Loading error={err && "The race archive could not load."} />;
  db.races = Object.values(db.seasons).flatMap((s) => s.races);
  const next = db.seasons[season].races.find(
    (r) => !r.cancelled && when(r) + 7200000 > now,
  );
  return (
    <AppContext.Provider value={{ db, next, now, prefs, patch, setPrefs: set }}>
      <Nav />
      <main data-section={route.pathname.split("/")[1]}>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            {Object.entries(routes).map(([key, Page]) => (
              <Route
                path={
                  {
                    profile: "drivers/:id",
                    profileSettings: "profile",
                    race: "calendar/:year/:round",
                    circuits: "circuits/:id?",
                    history: "history/:year?",
                  }[key] || key
                }
                element={<Page />}
                key={key}
              />
            ))}
            <Route path="constructors" element={<routes.drivers team />} />
            <Route path="constructors/:id" element={<routes.profile team />} />
            <Route path="credits" element={<Credits />} />
            <Route path="*" element={<Missing />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </AppContext.Provider>
  );
}
class Boundary extends React.Component {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <>
        <Loading error="This view could not load." />
        <a className="btn" href="/">
          Return home
        </a>
      </>
    ) : (
      this.props.children
    );
  }
}
if (document.querySelector("#root"))
  createRoot(document.querySelector("#root")).render(
    <Boundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Boundary>,
  );
