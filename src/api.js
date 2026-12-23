export const season = 2027,
  last = 2026;
export const pad = (n) => String(n).padStart(2, "0");
export const norm = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
export const when = (s) =>
  Date.parse(s.date + "T" + (s.time || "23:59:59") + "Z");
export const stamp = (
  s,
  tz,
  options = { hour: "2-digit", minute: "2-digit" },
) =>
  new Intl.DateTimeFormat("en-GB", {
    ...options,
    timeZone: tz || undefined,
  }).format(when(s));
export const shortDate = (s, y = false) =>
  stamp(s, "UTC", {
    day: "numeric",
    month: "short",
    ...(y ? { year: "numeric" } : {}),
  });
export function weekend(r) {
  const a = r.sessions[0] || r;
  return (
    (a.date === r.date
      ? ""
      : (a.date.slice(5, 7) === r.date.slice(5, 7)
          ? +a.date.slice(-2)
          : shortDate(a)) + "–") + shortDate(r, true)
  );
}
export const colors = {
  mercedes: "#27dfc6",
  ferrari: "#ff414d",
  mclaren: "#ff8800",
  "red-bull": "#4479f5",
  "red-bull-racing": "#4479f5",
  williams: "#40a0ff",
  "aston-martin": "#0fb694",
  alpine: "#ef80bf",
  "racing-bulls": "#90aaff",
  audi: "#ec493d",
  cadillac: "#b4b5c1",
  haas: "#dedfe9",
  lotus: "#c0b167",
};
export const color = (id) => colors[id] || "#95aec8";
export const cars = {
  "red-bull": "car-verstappen-17",
  mclaren: "car-norris-15",
  ferrari: "car-leclerc-15",
  mercedes: "car-russell-13",
};
export const country = (c) =>
  c ? new Intl.DisplayNames("en", { type: "region" }).of(c.toUpperCase()) : "—";
export function exportFile(name, str, mime = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([str], { type: mime }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function csv(name, rows) {
  exportFile(
    name + ".csv",
    rows
      .map((row) =>
        row
          .map((x) => '"' + String(x ?? "").replaceAll('"', '""') + '"')
          .join(","),
      )
      .join("\r\n"),
    "text/csv",
  );
}
export function ics(r, sessions) {
  const iso = (n) =>
    new Date(n).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  exportFile(
    r.name + ".ics",
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//ApexGrid//Race schedule//EN",
      ...sessions
        .filter((s) => s.time && !s.cancelled)
        .flatMap((s) => [
          "BEGIN:VEVENT",
          "UID:" + r.year + "-" + r.round + "-" + norm(s.name) + "@apexgrid",
          "SUMMARY:" + r.name + " – " + s.name,
          "DTSTAMP:" + iso(Date.now()),
          "DTSTART:" + iso(when(s)),
          "DTEND:" +
            iso(
              s.end
                ? Date.parse(s.end)
                : when(s) + (s.name === "Race" ? 7200000 : 3600000),
            ),
          "BEGIN:VALARM",
          "TRIGGER:-PT15M",
          "ACTION:DISPLAY",
          "DESCRIPTION:" + s.name,
          "END:VALARM",
          "END:VEVENT",
        ]),
      "END:VCALENDAR",
      "",
    ].join("\r\n"),
    "text/calendar",
  );
}
const pending = new Map();
export async function get(url, ttl = 1800000) {
  const key = "ag:" + url;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.at + ttl > Date.now()) return saved;
  } catch {}
  if (!pending.has(url))
    pending.set(
      url,
      fetch(url, { signal: AbortSignal.timeout(9000) })
        .then(async (r) => {
          if (!r.ok) throw Error("Feed unavailable");
          const res = { value: await r.json(), at: Date.now() };
          if (ttl)
            try {
              localStorage.setItem(key, JSON.stringify(res));
            } catch {}
          return res;
        })
        .finally(() => pending.delete(url)),
    );
  return pending.get(url);
}
export function normalizeSessions(rows) {
  return rows
    .filter((x) => x.session_name && Date.parse(x.date_start))
    .map((x) => ({
      date: x.date_start.slice(0, 10),
      time: x.date_start.slice(11, 19),
      name: x.session_name,
      end: x.date_end,
      key: x.session_key,
      meeting: x.meeting_key,
      cancelled: !!x.is_cancelled,
    }))
    .sort((a, b) => when(a) - when(b));
}
export async function refresh(db) {
  const year = season;
  const base = "https://api.jolpi.ca/ergast/f1/" + year + "/";
  const data = structuredClone(db.seasons[year]);
  const updates = {};
  const sources = await Promise.allSettled([
    get("https://api.openf1.org/v1/sessions?year=" + year, 3600000),
    get(base + "driverstandings/"),
    get(base + "constructorstandings/"),
  ]);
  const sessions = normalizeSessions(sources[0].value?.value || []);
  if (sessions.length) {
    updates.at = sources[0].value.at;
    for (const r of data.races) {
      const match =
        sessions.find(
          (s) => s.name === "Race" && r.meeting && s.meeting === r.meeting,
        ) ||
        sessions.find(
          (s) =>
            s.name === "Race" && Math.abs(when(s) - when(r)) < 3 * 86400000,
        );
      if (match) {
        r.date = match.date;
        r.time = match.time;
        r.cancelled = match.cancelled;
        r.sessions = sessions.filter((s) => s.meeting === match.meeting);
      }
    }
    data.races.sort((a, b) => when(a) - when(b));
    updates.testing = sessions.filter((s) => s.name.startsWith("Day "));
  }
  for (const [i, key] of ["drivers", "teams"].entries()) {
    const pack = sources[i + 1].value;
    const results =
      pack?.value?.MRData?.StandingsTable?.StandingsLists?.[0]?.[
        i ? "ConstructorStandings" : "DriverStandings"
      ];
    if (!results?.length) continue;
    const mapped = results
      .map((x) => {
        const id =
          data[key].find(
            (v) =>
              norm(v.id) ===
                norm(
                  i
                    ? x.Constructor.constructorId
                    : x.Driver.givenName + x.Driver.familyName,
                ) ||
              (i && norm(db.teams[v.id]?.name) === norm(x.Constructor.name)),
          )?.id ||
          data[key].find((z) => !i && db.drivers[z.id]?.code === x.Driver.code)
            ?.id;
        return id
          ? {
              ...data[key].find((z) => z.id === id),
              id,
              points: +x.points,
              wins: +x.wins,
              position: +x.position,
              podiums: null,
            }
          : null;
      })
      .filter(Boolean);
    if (mapped.length === results.length) {
      data[key] = mapped;
      updates.standings = pack.at;
    }
  }
  return { ...db, seasons: { ...db.seasons, [year]: data }, ...updates };
}
export async function fetchResults(db, r) {
  const response = await get(
    "https://api.jolpi.ca/ergast/f1/" + r.year + "/" + r.round + "/results/",
  );
  return (response.value.MRData.RaceTable.Races[0]?.Results || []).map((x) => [
    Object.keys(db.drivers).find(
      (id) => norm(id) === norm(x.Driver.givenName + x.Driver.familyName),
    ) ||
      db.seasons[r.year].drivers.find(
        (d) => db.drivers[d.id]?.code === x.Driver.code,
      )?.id ||
      x.Driver.familyName,
    x.Constructor.constructorId.replaceAll("_", "-"),
    Number(x.position),
    +x.points,
    +x.grid,
    x.Time?.time,
    x.status,
    x.laps,
  ]);
}
