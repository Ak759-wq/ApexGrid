import React, { useState, useEffect, useContext, createContext } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Heart,
  Check,
  Share2,
  ChevronDown,
  Bookmark,
  UserRound,
  RefreshCw,
} from "lucide-react";
import { pad, when, season, last, country, color } from "./api";
export const AppContext = createContext();
export const useApp = () => useContext(AppContext);
let pendingParams;
export function useParam(key, fallback) {
  const [params, set] = useSearchParams();
  return [
    params.get(key) || String(fallback),
    (v) => {
      if (!pendingParams) {
        pendingParams = new URLSearchParams(params);
        queueMicrotask(() => {
          const next = pendingParams;
          pendingParams = null;
          set(next, { preventScrollReset: true, replace: true });
        });
      }
      pendingParams.set(key, v);
    },
  ];
}
export function Flag({ code }) {
  return code ? (
    <img className="flag" src={"/flags/" + code + ".svg"} alt={country(code)} />
  ) : null;
}
export const uniform = {
  "lewis-hamilton": "ferrari",
  "charles-leclerc": "ferrari",
  "max-verstappen": "red-bull",
  "lando-norris": "mclaren",
};
export function DriverArt({ id, team }) {
  const { db } = useApp();
  return uniform[id] && (!team || team === uniform[id]) ? (
    <img
      className="portrait cutout"
      src={"/studio/" + id + ".webp"}
      alt={db.drivers[id].name}
    />
  ) : (
    <Portrait id={id} />
  );
}
export function Portrait({ id }) {
  const { db } = useApp();
  return db.photos[id] ? (
    <img
      loading="lazy"
      className="portrait"
      alt={db.drivers[id]?.name}
      src={"/photos/" + id + ".webp"}
    />
  ) : (
    <div className="silhouette">
      <UserRound size={70} />
    </div>
  );
}
export function Track({ r }) {
  const { db } = useApp();
  const l = r?.layout || db.circuits[r?.circuit]?.layout;
  return l ? (
    <img
      className="track"
      alt="Circuit layout"
      src={"/data/tracks/" + l + ".svg"}
    />
  ) : null;
}
export function Save({ to, label, bookmark = false }) {
  const { prefs, patch } = useApp();
  const saved = prefs.saved || {};
  const Icon = bookmark ? Bookmark : Heart;
  return (
    <button
      className={"icon save " + (saved[to] ? "accent" : "")}
      aria-label={(saved[to] ? "Remove " : "Save ") + label}
      aria-pressed={!!saved[to]}
      title={saved[to] ? "Remove from favourites" : "Save to profile"}
      onClick={() => {
        const s = { ...saved };
        if (s[to]) delete s[to];
        else s[to] = label;
        patch({ saved: s });
      }}
    >
      <Icon size={20} fill={saved[to] ? "currentColor" : "none"} />
    </button>
  );
}
export function Share({ label }) {
  const [ok, set] = useState(false);
  return (
    <div className="flex">
      <button
        className="btn sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(location.href);
            set(true);
            setTimeout(() => set(false), 2200);
          } catch {
            prompt("Copy link", location.href);
          }
        }}
      >
        {ok ? <Check /> : <Share2 />}
        {ok ? "Copied" : "Share"}
      </button>
      {label && (
        <Save bookmark to={location.pathname + location.search} label={label} />
      )}
    </div>
  );
}
export function Loading({ error, retry }) {
  return (
    <div className="loader">
      {error ? (
        <>
          <p>{error}</p>
          <button
            className="btn sm"
            onClick={retry || (() => location.reload())}
          >
            <RefreshCw /> Retry
          </button>
        </>
      ) : (
        <div role="status">Loading ApexGrid…</div>
      )}
    </div>
  );
}
export function Head({ tag, title, desc, children, image, technical = false }) {
  return (
    <section
      className={["head", technical ? "tech" : "", image ? "withArt" : ""].join(
        " ",
      )}
    >
      {image && <img className="headingArt" alt="" src={image} />}
      <div className="headline">
        <div className="eyebrow">{tag}</div>
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {children && <div className="headActions">{children}</div>}
    </section>
  );
}
export function Select({ value, onChange, items, label, hide = false }) {
  return (
    <label className="select">
      {!hide && <small>{label}</small>}
      <span>
        <select
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {items.map((v, i) => (
            <option key={i} value={Array.isArray(v) ? v[0] : v}>
              {Array.isArray(v) ? v[1] : v}
            </option>
          ))}
        </select>
        <ChevronDown size={16} />
      </span>
    </label>
  );
}
export function Year({ value, onChange, max = season, min = 1950 }) {
  return (
    <Select
      hide
      label="Season"
      value={value}
      onChange={onChange}
      items={Array.from({ length: max - min + 1 }, (_, i) => [
        max - i,
        max - i + " Season",
      ])}
    />
  );
}
export function Tabs({ items, value, onChange }) {
  return (
    <div className="tabs">
      {items.map((x) => (
        <button
          key={x}
          onClick={() => onChange(x)}
          aria-pressed={value === x}
          className={value === x ? "selected" : ""}
        >
          {x}
        </button>
      ))}
    </div>
  );
}
export function Name({ id, team, photo = false }) {
  const { db } = useApp();
  const d = db[team ? "teams" : "drivers"][id];
  if (!d) return id || "—";
  return (
    <Link className="name" to={(team ? "/constructors/" : "/drivers/") + id}>
      {photo && <Portrait id={id} />}
      {team && <i style={{ background: color(id) }} />}
      {d.name}
    </Link>
  );
}
export function Table({ head, rows, empty = "No matching results" }) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            {head.map((x, i) => (
              <th key={i}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((x, j) => (
                <td key={j}>{x ?? "—"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="empty">{empty}</p>}
    </div>
  );
}
export function Stats({ values }) {
  return (
    <div className="stats">
      {Object.entries(values).map(([k, v]) => (
        <div key={k}>
          <small>{k}</small>
          <strong>{v ?? "—"}</strong>
        </div>
      ))}
    </div>
  );
}
export function Countdown({ race }) {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (!race.time) return "Time to be confirmed";
  const diff = Math.max(0, Math.ceil((when(race) - now) / 1000));
  return (
    <div className="countdown">
      {["Days", "Hrs", "Min", "Sec"].map((x, i) => (
        <React.Fragment key={x}>
          {!!i && <em>:</em>}
          <div>
            {pad(
              Math.floor(diff / [86400, 3600, 60, 1][i]) %
                [Infinity, 24, 60, 60][i],
            )}
            <small>{x}</small>
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}
export function Chart({
  series,
  labels = [],
  unit = "",
  onHover,
  index,
  markers = false,
}) {
  const [hover, setHover] = useState(null);
  const cursor = index ?? hover;
  const all = series.flatMap((s) => s.data).filter(Number.isFinite);
  if (!all.length) return <p>Data unavailable for this selection.</p>;
  const lo = Math.min(...all),
    hi = Math.max(...all),
    span = hi - lo || 1;
  const count = Math.max(...series.map((s) => s.data.length));
  const x = (i) => 52 + (624 * i) / Math.max(1, count - 1),
    y = (v) => 168 - (144 * (v - lo)) / span;
  const move = (i) => {
    setHover(i);
    onHover?.(i);
  };
  return (
    <div className="chart">
      <svg
        viewBox="0 0 700 205"
        role="img"
        aria-label={series.map((s) => s.name).join(" and ") + " " + unit}
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          move(
            Math.min(
              count - 1,
              Math.max(
                0,
                Math.round(
                  ((((e.clientX - b.left) * 700) / b.width - 52) *
                    (count - 1)) /
                    624,
                ),
              ),
            ),
          );
        }}
        onPointerLeave={() => move(null)}
      >
        {[0, 1, 2, 3, 4].map((n) => (
          <g key={n}>
            <path stroke="#ffffff1e" d={"M52 " + (24 + 36 * n) + "h624"} />
            <text x="43" y={28 + 36 * n} textAnchor="end">
              {+(hi - (span * n) / 4).toFixed(2)}
            </text>
          </g>
        ))}
        {series.map((s, j) => (
          <g key={j}>
            <polyline
              points={s.data
                .map((v, i) => (Number.isFinite(v) ? x(i) + "," + y(v) : ""))
                .join(" ")}
              stroke={s.color}
              strokeWidth="2.5"
              fill="none"
            />
            {s.data.map((v, i) =>
              (i === cursor || (markers && count < 30)) &&
              Number.isFinite(v) ? (
                <circle
                  key={i}
                  cx={x(i)}
                  cy={y(v)}
                  r={i === cursor ? 5 : 3}
                  fill={s.color}
                />
              ) : null,
            )}
          </g>
        ))}
        {cursor != null && (
          <path
            d={"M" + x(cursor) + " 16v158"}
            stroke="#eee"
            strokeDasharray="4 3"
          />
        )}
        {Array.from({ length: count }, (_, i) =>
          i % Math.ceil(count / 9) === 0 ? (
            <text key={i} x={x(i)} y="192" textAnchor="middle">
              {labels[i] ?? i + 1}
            </text>
          ) : null,
        )}
      </svg>
      <div className="flex legend">
        {cursor != null && <small>{labels[cursor] ?? cursor + 1}</small>}
        {series.map((s, i) => (
          <span key={i} style={{ color: s.color }}>
            ● {s.name} {cursor != null ? (s.data[cursor] ?? "—") : ""}
          </span>
        ))}{" "}
        {unit}
      </div>
    </div>
  );
}
export const Missing = () => (
  <div className="page">
    <Head
      tag="404"
      title="Off the circuit"
      desc="That page or season is unavailable."
    />
    <Link className="btn" to="/">
      Return home
    </Link>
  </div>
);
