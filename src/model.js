export const compounds = {
  Soft: [-0.55, 1.65],
  Medium: [0, 1],
  Hard: [0.52, 0.55],
  Intermediate: [3, 0.9],
  Wet: [5, 0.75],
};
export function points(i, sprint = false) {
  return (
    (sprint ? [8, 7, 6, 5, 4, 3, 2, 1] : [25, 18, 15, 12, 10, 8, 6, 4, 2, 1])[
      i
    ] || 0
  );
}
export function predict(drivers, picks) {
  return drivers
    .map((d) => {
      let extra = 0;
      for (const [key, order] of Object.entries(picks)) {
        const i = order.indexOf(d.id);
        if (i >= 0) extra += points(i, key.endsWith("s"));
      }
      return { ...d, extra, projected: (d.points || 0) + extra };
    })
    .sort((a, b) => b.projected - a.projected || b.wins - a.wins);
}
export function tyreLoss(tyre, age, rate, rain) {
  const [base, factor] = compounds[tyre];
  return (
    base +
    age * factor * rate +
    (rain && !["Intermediate", "Wet"].includes(tyre) ? 12 : 0)
  );
}
export function strategy({
  laps,
  base,
  rate,
  fuel,
  loss,
  stop,
  stops,
  tyres,
  rain,
  safety,
}) {
  let age = 0,
    stint = 0,
    total = 0,
    pitLoss = 0;
  const times = [];
  for (let lap = 1; lap <= laps; lap++) {
    let t =
      base -
      fuel * (lap - 1) +
      tyreLoss(tyres[stint], age, rate, rain > 0 && lap >= rain);
    age++;
    if (stops.includes(lap)) {
      const cost = stop + loss * (safety === lap ? 0.6 : 1);
      t += cost;
      pitLoss += cost;
      age = 0;
      stint++;
    }
    times.push(+t.toFixed(3));
    total += t;
  }
  return { times, total, pitLoss };
}
