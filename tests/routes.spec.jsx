// @vitest-environment jsdom
import React from "react";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  render,
  cleanup,
  screen,
  waitFor,
  fireEvent,
} from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { readFileSync } from "node:fs";
import { App } from "../src/main";
vi.mock("../src/scene", () => ({
  scene: async () => {
    throw Error("No WebGL");
  },
}));
beforeEach(() => {
  vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-22T10:00:00Z"));
  document.head.innerHTML = '<link rel="canonical"/><meta name="description"/>';
  window.scrollTo = () => {};
  global.fetch = vi.fn(async (url) => {
    if (url.startsWith("https")) throw Error("offline");
    return { ok: true, json: () => JSON.parse(readFileSync("public" + url)) };
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});
const open = async (url, label) => {
  history.replaceState({}, "", url);
  render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  );
  await waitFor(
    () => expect(document.querySelector("main")?.textContent).toContain(label),
    { timeout: 5000 },
  );
  expect(document.querySelector("main")?.textContent).not.toMatch(
    /NaN|undefined/,
  );
};
for (const [url, label] of Object.entries({
  "/": "Bahrain Grand Prix",
  "/calendar": "Saudi Arabian Grand Prix",
  "/calendar/2027/1": "Sprint Qualifying",
  "/calendar/2026/1": "George Russell",
  "/drivers": "Max Verstappen",
  "/drivers/ayrton-senna": "Title years",
  "/constructors": "McLaren",
  "/constructors/ferrari": "Wins by season",
  "/compare": "Race starts",
  "/standings": "Kimi Antonelli",
  "/history/1988": "Ayrton Senna",
  "/history/1950": "Farina",
  "/champions": "Michael Schumacher",
  "/records": "Lewis Hamilton",
  "/garage": "WebGL unavailable",
  "/circuits": "Sakhir",
  "/telemetry": "Lap summary",
  "/live": "Session schedule",
  "/live?view=Race+replay": "Lap crossings",
  "/profile": "Preferences",
  "/simulators": "Lap time by strategy",
  "/simulators?mode=Championship": "Projected standings",
  "/simulators?mode=Tyres": "Tyre degradation",
  "/simulators?mode=Pits": "Stationary",
  "/credits": "Sources & credits",
}))
  it(url, async () => await open(url, label));
it("search and navigate", async () => {
  await open("/", "Bahrain");
  fireEvent.click(screen.getByLabelText("Search"));
  const input = screen.getByPlaceholderText(/Search drivers/);
  fireEvent.change(input, { target: { value: "max verstappen" } });
  fireEvent.keyDown(input, { key: "Enter" });
  await screen.findByText("Win rate");
});
it("filter and save a driver", async () => {
  await open("/drivers", "Max Verstappen");
  fireEvent.change(screen.getByPlaceholderText("Find a driver"), {
    target: { value: "Lando" },
  });
  fireEvent.click(screen.getByLabelText("Save Lando Norris"));
  expect(screen.getByLabelText("Remove Lando Norris")).toBeTruthy();
});
it("swap and filter by era", async () => {
  await open("/compare", "Race starts");
  fireEvent.click(screen.getByLabelText("Swap drivers"));
  await waitFor(() =>
    expect(location.search).toContain("a=lewis-hamilton&b=max-verstappen"),
  );
  fireEvent.click(screen.getByText("Same season"));
  await waitFor(
    () =>
      expect(document.querySelector("main")?.textContent).toContain(
        "Points by round",
      ),
    { timeout: 3000 },
  );
});
it("change weekend zone", async () => {
  await open("/calendar/2027/1", "Race countdown");
  fireEvent.change(screen.getByLabelText("Time zone"), {
    target: { value: "Asia/Kolkata" },
  });
  expect(screen.getByText("20:30")).toBeTruthy();
});
it("project championship and prevent duplicates", async () => {
  await open("/simulators?mode=Championship", "Projected standings");
  fireEvent.change(screen.getByLabelText("Position 1"), {
    target: { value: "max-verstappen" },
  });
  await waitFor(() =>
    expect(screen.getByLabelText("Position 2").textContent).not.toContain(
      "Max Verstappen",
    ),
  );
});
it("navigate mobile menu and history", async () => {
  await open("/", "Bahrain");
  fireEvent.click(screen.getByLabelText("Navigation menu"));
  fireEvent.click(screen.getByRole("button", { name: "History" }));
  fireEvent.click(screen.getByText("Explore a season"));
  await screen.findByText("1988 Season", {}, { timeout: 3500 });
  fireEvent.change(screen.getByLabelText("Season"), {
    target: { value: "1950" },
  });
  await screen.findByText(/1950 · Nino Farina/, {}, { timeout: 3000 });
});
it("filter seasons and calendar", async () => {
  await open("/calendar", "Bahrain");
  fireEvent.click(screen.getByText("Completed"));
  expect(screen.getByText(/No completed/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Season"), {
    target: { value: "2026" },
  });
  await waitFor(() =>
    expect(document.querySelector("main").textContent).toContain(
      "Australian Grand Prix",
    ),
  );
});
it("saves a GP and carries its favourite into calendar list view", async () => {
  await open("/calendar", "Bahrain Grand Prix");
  fireEvent.click(screen.getByLabelText("Save Bahrain Grand Prix 2027"));
  fireEvent.click(
    screen.getByText("Favourites", { selector: ".raceFilters button" }),
  );
  expect(document.querySelectorAll(".roundEntry")).toHaveLength(1);
  fireEvent.click(screen.getByLabelText("List view"));
  await waitFor(() =>
    expect(document.querySelector(".listRounds a")?.getAttribute("href")).toBe(
      "/calendar/2027/1",
    ),
  );
  fireEvent.click(screen.getByLabelText("Remove Bahrain Grand Prix 2027"));
  expect(screen.getByText(/No favourites/)).toBeTruthy();
});
it("shows the pre-season schedule and shares the time zone with race weekends", async () => {
  await open("/calendar", "Bahrain Grand Prix");
  fireEvent.click(screen.getByText("Pre-season testing"));
  fireEvent.change(screen.getByLabelText("Time zone"), {
    target: { value: "UTC" },
  });
  expect(document.querySelector(".testDates time").textContent).toBe("04:00");
  expect(document.querySelector(".roundInfo strong").textContent).toContain(
    "15:00",
  );
});
it("changes Race Centre weekends and displays the winner of an archived round", async () => {
  await open("/live", "Session schedule");
  expect(document.querySelectorAll(".slot")).toHaveLength(5);
  expect(document.querySelector(".firstSlot").textContent).toContain(
    "Practice 1",
  );
  fireEvent.change(screen.getByLabelText("Weekend"), {
    target: { value: "2" },
  });
  await waitFor(() =>
    expect(document.querySelector(".hubSummary h2").textContent).toContain(
      "Saudi Arabian Grand Prix",
    ),
  );
  fireEvent.change(screen.getByLabelText("Season"), {
    target: { value: "2026" },
  });
  await waitFor(() =>
    expect(document.querySelector(".nextSession").textContent).toContain(
      "George Russell",
    ),
  );
  expect(document.querySelector(".hubTools a").pathname).toBe(
    "/calendar/2026/1",
  );
  expect(document.querySelector(".firstSlot")).toBeNull();
});
it("switches a lap replay to a different driver and seeks to a pit stop", async () => {
  await open("/live?view=Race+replay", "Lap crossings");
  fireEvent.click(screen.getByText("LEC", { selector: ".crossing button" }));
  expect(document.querySelector(".lapDriver h2").textContent).toContain(
    "Leclerc",
  );
  const pit = document.querySelectorAll(".lapRail button")[1];
  fireEvent.click(pit);
  expect(+screen.getByLabelText("Lap").value + 1).toBe(
    +pit.title.split(" ").at(-1),
  );
  fireEvent.click(screen.getByLabelText("Restart"));
  expect(screen.getByLabelText("Lap").value).toBe("0");
});
it("change historical telemetry inputs", async () => {
  await open("/telemetry", "Lap summary");
  fireEvent.change(screen.getByLabelText("Driver A"), {
    target: { value: "16" },
  });
  await waitFor(
    () => expect(document.querySelector("main").textContent).toContain("LEC"),
    { timeout: 3500 },
  );
});
it("show a different track", async () => {
  await open("/circuits", "Fastest laps");
  fireEvent.click(screen.getByRole("button", { name: /Suzuka/ }));
  await waitFor(() =>
    expect(document.querySelector("h1").textContent).toContain("Suzuka"),
  );
});
it("scrub race replay", async () => {
  await open("/live?view=Race+replay", "Lap crossings");
  fireEvent.change(screen.getByLabelText("Lap"), { target: { value: 12 } });
  expect(screen.getByText("Lap 13 / 57")).toBeTruthy();
});
it("updates the portrait, circuit and profile for each driver", async () => {
  await open("/", "Bahrain Grand Prix");
  for (const [id, circuit, team, model] of [
    ["lewis-hamilton", "silverstone", "ferrari", "SF-26"],
    ["max-verstappen", "zandvoort", "red-bull", "RB22"],
    ["charles-leclerc", "monaco", "ferrari", "SF-26"],
    ["lando-norris", "silverstone", "mclaren", "MCL40"],
  ]) {
    const car = screen.getByLabelText(
      "See the 2026 " + model + " in 3D Garage",
    );
    expect(car.getAttribute("href")).toBe("/garage?team=" + team);
    expect(car.querySelector("img").alt).toBe(model);
    expect(document.querySelector(".profileLink").getAttribute("href")).toBe(
      "/drivers/" + id,
    );
    expect(document.querySelector(".circuitMark").getAttribute("href")).toBe(
      "/circuits/" + circuit,
    );
    expect(document.querySelector(".posterDriver").getAttribute("src")).toBe(
      "/studio/" + id + ".webp",
    );
    fireEvent.click(screen.getByLabelText("Next slide"));
  }
  expect(document.querySelector(".poster h1").textContent).toBe(
    "Lewis Hamilton",
  );
  fireEvent.click(screen.getByLabelText("Previous slide"));
  expect(document.querySelector(".poster h1").textContent).toBe("Lando Norris");
});
it("keeps the team garage available if the spotlight car image fails", async () => {
  await open("/", "Bahrain Grand Prix");
  fireEvent.error(document.querySelector(".spotCar img"));
  expect(document.querySelector(".spotCar img").getAttribute("src")).toBe(
    "/photos/team-ferrari.webp",
  );
  fireEvent.click(screen.getByLabelText("Feature Lando Norris"));
  expect(document.querySelector(".spotCar img").src).toContain(
    "2026mclarencarright",
  );
  fireEvent.click(screen.getByLabelText("See the 2026 MCL40 in 3D Garage"));
  await screen.findByText("Car anatomy", {}, { timeout: 3500 });
  expect(screen.getByLabelText("Livery").value).toBe("mclaren");
});
it("cycles statistics, saves the selected driver and opens their profile", async () => {
  await open("/", "Bahrain Grand Prix");
  fireEvent.click(screen.getByLabelText("Feature Max Verstappen"));
  fireEvent.click(screen.getByText("Career points"));
  expect(document.querySelector(".careerReadout b").textContent).toBe("76");
  fireEvent.click(screen.getByLabelText("Save Max Verstappen"));
  fireEvent.click(screen.getByText("View profile"));
  await screen.findByLabelText("Remove Max Verstappen", {}, { timeout: 3500 });
});
it("opens the first podium entry for the standings year", async () => {
  await open("/standings?year=2026", "Kimi Antonelli");
  const podium = document.querySelectorAll(".podiumLine a");
  expect(podium.length).toBe(3);
  fireEvent.click(podium[0]);
  await screen.findByText("Win rate", {}, { timeout: 3500 });
  expect(screen.getByLabelText("Season").value).toBe("2026");
});
it("inspects a championship round and switches to per-round points", async () => {
  await open("/standings?year=2026", "Kimi Antonelli");
  expect(
    document.querySelector(".cupStage .racePose").getAttribute("src"),
  ).toContain("andant01");
  fireEvent.change(screen.getByLabelText("Chart round"), {
    target: { value: "0" },
  });
  expect(screen.getByLabelText("Open selected Grand Prix").pathname).toBe(
    "/calendar/2026/1",
  );
  expect(document.querySelector(".cupLegend b").textContent).toBe("18 PTS");
  fireEvent.click(screen.getByText("Points by round", { selector: "button" }));
  expect(
    document.querySelector(".roundMatrix tbody tr:first-child td:nth-child(3)")
      .textContent,
  ).toBe("29");
});
it("keeps the season across championship views and handles pre-1958 constructors", async () => {
  await open("/standings?year=2026", "Kimi Antonelli");
  fireEvent.click(
    screen.getByText("Race results", { selector: ".cupTools button" }),
  );
  expect(
    (
      await screen.findByLabelText(
        "Open Australian Grand Prix",
        {},
        { timeout: 3500 },
      )
    ).pathname,
  ).toBe("/calendar/2026/1");
  fireEvent.click(
    screen.getByText("Constructors", { selector: ".cupTools button" }),
  );
  await screen.findByText("Constructor standings");
  expect(document.querySelector(".cupStage img.livery").alt).toContain("W17");
  expect(document.querySelector(".cupCard").getAttribute("href")).toBe(
    "/constructors/mercedes?year=2026",
  );
  fireEvent.change(screen.getByLabelText("Season"), {
    target: { value: "1950" },
  });
  await screen.findByText("The constructors’ championship began in 1958.");
});
it("opens the desktop menu, navigates into telemetry and returns via the phone links", async () => {
  await open("/", "Bahrain");
  fireEvent.click(screen.getByText("More"));
  fireEvent.click(document.querySelector(".browse a[href='/telemetry']"));
  await screen.findByText("Lap summary", {}, { timeout: 3500 });
  fireEvent.click(document.querySelector(".quickNav a[href='/']"));
  await screen.findByText("View profile");
});
it("jumps to the next race schedule and shows all five sessions", async () => {
  await open("/", "Bahrain Grand Prix");
  fireEvent.click(screen.getByText("Race Weekend"));
  await screen.findByText("Sprint Qualifying", {}, { timeout: 3000 });
  expect(document.querySelectorAll(".session").length).toBe(5);
});
it("advances and rewinds upcoming rounds", async () => {
  await open("/", "Bahrain Grand Prix");
  const firstRace = () =>
    document.querySelector(".raceRoll a").getAttribute("href");
  expect(firstRace()).toBe("/calendar/2027/1");
  fireEvent.click(screen.getByLabelText("Later races"));
  expect(firstRace()).toBe("/calendar/2027/4");
  fireEvent.click(screen.getByLabelText("Previous races"));
  expect(firstRace()).toBe("/calendar/2027/1");
});
it("opens driver filters, narrows the grid and resets", async () => {
  await open("/drivers", "Max Verstappen");
  const filters = document.querySelector(".directoryFilters");
  expect(filters.hidden).toBe(true);
  fireEvent.click(screen.getByText("Filters"));
  expect(filters.hidden).toBe(false);
  fireEvent.change(screen.getByLabelText("Team"), {
    target: { value: "ferrari" },
  });
  expect(document.querySelectorAll(".griditem").length).toBe(2);
  fireEvent.click(screen.getByText("Reset filters"));
  expect(document.querySelectorAll(".griditem").length).toBe(22);
});
it("shows the constructors table and its leader", async () => {
  await open("/", "Bahrain Grand Prix");
  fireEvent.click(
    document.querySelector(".seasonBoard .tabs button:last-child"),
  );
  expect(document.querySelector(".leaderImage").getAttribute("href")).toBe(
    "/constructors/mercedes",
  );
});
it("connects studio colour choices to the garage and its photo fallback", async () => {
  await open("/", "Bahrain Grand Prix");
  fireEvent.click(screen.getByLabelText("Toggle 3D car model"));
  await screen.findByText(/WebGL unavailable/, {}, { timeout: 3500 });
  fireEvent.click(screen.getByLabelText("McLaren colours"));
  expect(
    screen.getByAltText("Archive race photograph").getAttribute("src"),
  ).toBe("/photos/team-mclaren.webp");
  fireEvent.click(document.querySelector(".modelCopy .hotLink"));
  await screen.findByText("Car anatomy");
  expect(screen.getByLabelText("Livery").value).toBe("mclaren");
});
it("shows title years and switches between the featured profile and archive photos", async () => {
  await open("/drivers/max-verstappen?year=2027", "Win rate");
  expect(document.querySelector(".profileArt .cutout")).toBeTruthy();
  expect(document.querySelector(".titlePlaque").textContent).toContain(
    "2021 · 2022 · 2023 · 2024",
  );
  expect(document.querySelectorAll(".careerBand dd")).toHaveLength(7);
  fireEvent.change(screen.getByLabelText("Season"), {
    target: { value: "2015" },
  });
  await waitFor(() =>
    expect(document.querySelector(".profileArt img")?.getAttribute("src")).toBe(
      "/photos/max-verstappen.webp",
    ),
  );
  fireEvent.click(screen.getByText("Compare driver"));
  await screen.findByText("Race starts");
});
it("links the profile to the right car, teammate, highlights and season results", async () => {
  await open("/drivers/fernando-alonso?year=2027", "Win rate");
  expect(document.querySelector(".profileArt .racePose").src).toContain(
    "feralo01",
  );
  expect(screen.getByLabelText("Open 2026 AMR26 in 3D Garage").search).toBe(
    "?team=aston-martin",
  );
  expect(screen.getByLabelText("Next driver").pathname).toBe(
    "/drivers/lance-stroll",
  );
  const selectSection = (value) =>
    fireEvent.change(screen.getByLabelText("Profile section"), {
      target: { value },
    });
  selectSection("Teammates");
  expect(screen.getByLabelText("Compare Lance Stroll").search).toBe(
    "?a=lance-stroll&b=fernando-alonso",
  );
  selectSection("Cars");
  expect(
    document.querySelector(".pilotCars a[href='/garage?team=aston-martin']"),
  ).toBeTruthy();
  selectSection("Timeline");
  expect(screen.getByText("First win").closest("a").pathname).toContain(
    "/calendar/2003/",
  );
  selectSection("Achievements");
  expect(
    screen.getByText("Best championship finish").nextElementSibling.textContent,
  ).toBe("P1");
  selectSection("Overview");
  fireEvent.change(screen.getByLabelText("Career metric"), {
    target: { value: "podiums" },
  });
  fireEvent.click(screen.getByLabelText("2023 · 8 podiums"));
  await waitFor(() =>
    expect(screen.getByLabelText("Season").value).toBe("2023"),
  );
  expect(screen.getByLabelText("Profile section").value).toBe("Season results");
  expect(document.querySelectorAll("main tbody tr")).toHaveLength(22);
});
it("uses a featured portrait in Leclerc’s profile and preserves favourites", async () => {
  await open("/drivers/charles-leclerc", "Win rate");
  expect(document.querySelector(".profileArt .portrait").alt).toBe(
    "Charles Leclerc",
  );
  fireEvent.click(screen.getByLabelText("Save Charles Leclerc"));
  fireEvent.click(screen.getByLabelText("Your profile"));
  await screen.findByText("Charles Leclerc", { selector: "a" });
});
it("links every team poster to the provisional drivers and their garage", async () => {
  await open("/teams", "Team summary");
  const archive = JSON.parse(readFileSync("public/data/archive.json"));
  const roster = archive.seasons[2027].drivers;
  expect(document.querySelectorAll(".teamIndex a")).toHaveLength(11);
  for (const team of new Set(roster.map((d) => d.team))) {
    fireEvent.change(screen.getByLabelText("Team"), {
      target: { value: team },
    });
    await waitFor(() =>
      expect(document.querySelector(".carLink").getAttribute("href")).toBe(
        "/garage?team=" + team,
      ),
    );
    const ids = [...document.querySelectorAll(".teamMates a")].map((a) =>
      a.pathname.split("/").pop(),
    );
    expect(screen.getByText("Compare teammates").search).toBe(
      "?a=" + ids[0] + "&b=" + ids[1],
    );
    expect(ids.sort()).toEqual(
      roster
        .filter((d) => d.team === team)
        .map((d) => d.id)
        .sort(),
    );
  }
});
it("opens a pair, filters teammates, then changes one driver from the archive", async () => {
  await open("/teams", "Team summary");
  fireEvent.click(screen.getByLabelText("Next team"));
  await screen.findByLabelText("Aston Martin lineup");
  fireEvent.click(screen.getByText("Compare teammates"));
  await screen.findByText("Race starts");
  fireEvent.click(screen.getByText("Teammates"));
  await screen.findByText("Race points as teammates", {}, { timeout: 3000 });
  fireEvent.click(screen.getByLabelText("Change driver 1"));
  const search = screen.getByLabelText("Find a driver");
  fireEvent.change(search, { target: { value: "lance stroll" } });
  expect(screen.getByText(/No matches/)).toBeTruthy();
  fireEvent.change(search, { target: { value: "ayrton senna" } });
  fireEvent.keyDown(search, { key: "Enter" });
  await screen.findByText("No shared races in this selection.");
  expect(location.search).toContain("a=ayrton-senna&b=lance-stroll");
});
it("keeps lineup photos and links available when the external media fails", async () => {
  await open("/teams", "Team summary");
  fireEvent.error(document.querySelector(".carLink img"));
  expect(document.querySelector(".carLink img").getAttribute("src")).toBe(
    "/photos/team-mclaren.webp",
  );
  fireEvent.error(document.querySelector(".suit0 img"));
  expect(document.querySelector(".suit0 .archivePose")).toBeTruthy();
});
it("keeps driver results and favourites when switching between cards and rows", async () => {
  await open("/drivers", "Lewis Hamilton");
  expect(document.querySelectorAll(".driverTile .racePose")).toHaveLength(22);
  expect(
    document.querySelectorAll(".driverTile .constructorMark"),
  ).toHaveLength(22);
  fireEvent.change(screen.getByLabelText("Find a driver"), {
    target: { value: "alonso" },
  });
  fireEvent.click(screen.getByLabelText("Save Fernando Alonso"));
  fireEvent.click(screen.getByLabelText("List view"));
  await waitFor(() =>
    expect(document.querySelectorAll(".listView .driverTile")).toHaveLength(1),
  );
  expect(
    screen
      .getByLabelText("Remove Fernando Alonso")
      .getAttribute("aria-pressed"),
  ).toBe("true");
  expect(screen.getByLabelText("Compare Fernando Alonso").search).toContain(
    "a=fernando-alonso",
  );
  fireEvent.click(screen.getByLabelText("Grid view"));
  await waitFor(() =>
    expect(document.querySelectorAll(".gridView .driverTile")).toHaveLength(1),
  );
  expect(screen.getByLabelText("Fernando Alonso profile").pathname).toBe(
    "/drivers/fernando-alonso",
  );
});
it("supports mobile group selection and archive portraits", async () => {
  await open("/drivers?view=list", "Lewis Hamilton");
  fireEvent.change(screen.getByLabelText("Driver group"), {
    target: { value: "Champions" },
  });
  await screen.findByLabelText("Ayrton Senna profile", {}, { timeout: 3000 });
  expect(
    screen.getByLabelText("Ayrton Senna profile").querySelector(".archivePose"),
  ).toBeTruthy();
  expect(screen.getByLabelText("List view").getAttribute("aria-pressed")).toBe(
    "true",
  );
});
it("falls back to local portraits and team colours when external images fail", async () => {
  await open("/drivers", "Max Verstappen");
  const card = screen.getByLabelText("Max Verstappen profile");
  fireEvent.error(card.querySelector(".racePose"));
  fireEvent.error(card.querySelector(".constructorMark"));
  expect(card.querySelector(".archivePose img").getAttribute("src")).toBe(
    "/photos/max-verstappen.webp",
  );
  expect(card.querySelector(".constructorColor")).toBeTruthy();
});
