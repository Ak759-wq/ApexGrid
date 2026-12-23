import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  CalendarPlus,
  Check,
  Clock3,
  FlagTriangleRight,
  MapPin,
  Timer,
  Trophy,
  Zap,
} from "lucide-react";
import { Select, useApp } from "./ui";
import { season, shortDate, stamp, when, ics } from "./api";
import "./weekend.css";

export function useCompactControls() {
  const [small, set] = useState(() => window.innerWidth < 570);
  useEffect(() => {
    const query = window.matchMedia?.("(max-width: 569px)");
    if (!query) return;
    const update = () => set(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return small;
}

export function Timezone() {
  const { prefs, patch } = useApp();
  const small = useCompactControls();
  const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <Select
      hide
      label="Time zone"
      value={prefs.tz || ""}
      onChange={(tz) => patch({ tz })}
      items={[
        ["", small ? "Local" : "Local · " + local],
        ["Asia/Kolkata", small ? "IST" : "IST · India"],
        ["UTC", "UTC"],
      ]}
    />
  );
}

export function RaceBanner({ live = false, replay, year, races, children }) {
  return (
    <section className={"raceBanner" + (live ? " onAir" : "")}>
      <div className="wrap">
        <div className="raceLabel">
          {live ? (replay ? "Recorded data" : "Race weekend") : "Formula 1"}{" "}
          <i />
          {year} season
        </div>
        <h1>
          {live ? (
            <>
              Live <span>Race Centre</span>
            </>
          ) : (
            <>
              Race <span>Calendar</span>
            </>
          )}
        </h1>
        {live ? (
          children
        ) : (
          <div className="raceTotals">
            <span>
              <FlagTriangleRight /> {races.length} Grands Prix
            </span>
            <span>
              <MapPin /> {new Set(races.map((r) => r.country)).size} countries
            </span>
            {races.some(hasSprint) && (
              <span>
                <Zap /> {races.filter(hasSprint).length} sprints
              </span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
export const hasSprint = (r) =>
  r.sessions.some((s) => s.name === "Sprint" && !s.cancelled) ||
  !!r.sprint?.length;
export function sessionState(s, now) {
  if (s.cancelled) return "Cancelled";
  const start = when(s),
    end = s.end
      ? Date.parse(s.end)
      : start + (s.name === "Race" ? 7200000 : 3600000);
  if (now >= end || (!s.time && now > start)) return "Ended";
  if (!s.time) return "TBC";
  return now >= start ? "Scheduled now" : "Upcoming";
}
export function weekendState(r, now) {
  if (r.cancelled) return { status: "Cancelled" };
  const active = r.sessions.find(
    (s) => sessionState(s, now) === "Scheduled now",
  );
  const up = r.sessions.find((s) => sessionState(s, now) === "Upcoming");
  return {
    active,
    up,
    status: active
      ? "Scheduled now"
      : up
        ? "Up next"
        : when(r) < now
          ? "Completed"
          : "Time to be confirmed",
  };
}
export function SessionBoard({ r, testing = false }) {
  const { prefs, now } = useApp();
  const { up, active } = weekendState(r, now);
  const future = r.cancelled
    ? []
    : r.sessions.filter((s) => sessionState(s, now) === "Upcoming");
  return (
    <section className="weekPanel runSheet">
      <div className="weekRow">
        <h2>
          <CalendarDays />
          Session schedule
        </h2>
        {!testing && <Timezone />}
      </div>
      <div className="runTimes">
        {r.sessions.map((s, i) => {
          const state = r.cancelled ? "Cancelled" : sessionState(s, now),
            focus = s === (active || up);
          const Icon =
            s.name === "Race"
              ? FlagTriangleRight
              : s.name.startsWith("Sprint")
                ? Zap
                : s.name === "Qualifying"
                  ? Timer
                  : Clock3;
          const day = s.time
            ? stamp(s, prefs.tz, {
                weekday: "short",
                day: "numeric",
                month: "short",
              })
            : shortDate(s);
          return (
            <div
              className={
                "slot" +
                (focus ? " firstSlot" : "") +
                (state === "Cancelled" ? " cancelledSlot" : "")
              }
              key={i}
            >
              <span className="slotIcon">
                <Icon />
              </span>
              <div>
                <strong>{s.name}</strong>
                <small>{day}</small>
              </div>
              {focus && <b>{active ? "Scheduled now" : "Up next"}</b>}
              <time>{s.time ? stamp(s, prefs.tz) : "TBC"}</time>
              {state === "Upcoming" ? (
                <button
                  aria-label={"Add " + s.name + " to calendar"}
                  title={"Add " + s.name + " to calendar"}
                  onClick={() => ics(r, [s])}
                >
                  <CalendarPlus size={18} />
                </button>
              ) : state === "Ended" ? (
                <Check aria-label="Ended" size={17} />
              ) : state === "Cancelled" ? (
                <small>Cancelled</small>
              ) : (
                <span />
              )}
            </div>
          );
        })}
      </div>
      {future.length > 0 && (
        <button className="weekButton" onClick={() => ics(r, future)}>
          <CalendarPlus size={17} />
          Add to calendar
        </button>
      )}
    </section>
  );
}
export function FeedNote({ year, children }) {
  const { db } = useApp();
  return (
    <div className="feedNote">
      <span>
        {+year === season ? (
          <>
            {db.at
              ? "OpenF1 · Updated " + new Date(db.at).toLocaleString()
              : "Saved schedule · 22 Dec 2026 · F1DB & OpenF1"}{" "}
            · Session times are provisional.{" "}
            {!db.at && (
              <button onClick={() => location.reload()}>Retry update</button>
            )}
          </>
        ) : (
          "Season archive · F1DB & OpenF1"
        )}
      </span>
      {children || (
        <Link to={"/standings?year=" + year}>
          <Trophy size={15} />
          {year} standings
        </Link>
      )}
    </div>
  );
}
