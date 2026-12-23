import fs from "node:fs";
const base = "https://apexgrid-topaz.vercel.app";
const db = JSON.parse(fs.readFileSync("public/data/archive.json"));
const paths = {
  drivers: "Drivers",
  teams: "Teams & drivers",
  calendar: "Race Calendar",
  constructors: "Constructors",
  standings: "Championship Standings",
  live: "Live Race Centre",
  champions: "Hall of Champions",
  compare: "Driver Comparison",
  history: "F1 Time Machine",
  circuits: "Circuit Explorer",
  telemetry: "Telemetry Lab",
  garage: "3D Garage",
  simulators: "Race Strategy Simulators",
  records: "Records & Statistics",
  profile: "My ApexGrid",
  credits: "Credits",
};
const template = fs.readFileSync("dist/index.html", "utf8");
for (const [year, s] of Object.entries(db.seasons)) {
  paths["history/" + year] = year + " Season";
  for (const race of s.races)
    paths["calendar/" + year + "/" + race.round] = year + " " + race.name;
}
for (const section of ["drivers", "teams", "circuits"])
  for (const [id, data] of Object.entries(db[section]))
    paths[(section === "teams" ? "constructors" : section) + "/" + id] =
      data.name;
for (const [path, name] of Object.entries(paths)) {
  const clean = name
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
  const html = template
    .replaceAll("ApexGrid — Beyond the Grid", clean + " — ApexGrid")
    .replace(base + '/"', base + "/" + path + '"')
    .replace(
      "Explore Formula 1 with",
      clean + " on ApexGrid. Explore Formula 1 with",
    )
    .replace(/<link rel="preload"[^>]+>/g, "");
  fs.mkdirSync("dist/" + path, { recursive: true });
  fs.writeFileSync("dist/" + path + "/index.html", html);
}
fs.writeFileSync(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    ["", ...Object.keys(paths)]
      .map((u) => "<url><loc>" + base + "/" + u + "</loc></url>")
      .join("") +
    "</urlset>",
);
