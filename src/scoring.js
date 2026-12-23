export function score(y) {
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
