<h1 align="center"><img src="public/logo.svg" width="48" alt=""> ApexGrid</h1>

<p align="center">
  An independent Formula 1 fan site for planning race weekends, comparing laps and exploring every season since 1950.
</p>
<p align="center">
  <strong><a href="https://apexgrid-topaz.vercel.app/">Open ApexGrid</a></strong> ·
  <a href="https://apexgrid-topaz.vercel.app/calendar">Race calendar</a> ·
  <a href="https://apexgrid-topaz.vercel.app/teams">Teams &amp; drivers</a> ·
  <a href="#a-lap-around-bahrain">Try the telemetry</a> ·
  <a href="#run-locally">Run locally</a>
</p>

[![Lewis Hamilton and the Ferrari SF-26 under the floodlights, with the next race and calendar](docs/screenshots/home.png)](https://apexgrid-topaz.vercel.app/)

Choose a portrait on the homepage to switch drivers. Select the car to open its team in the **3D Garage**, the circuit to see its layout and records, or **Race Weekend** for the next session times. The car images show the team’s 2026 livery and may carry the other driver’s number.

## Plan a race weekend

| [Race Calendar](https://apexgrid-topaz.vercel.app/calendar) | [Live Race Centre](https://apexgrid-topaz.vercel.app/live) |
| :--- | :--- |
| [![Illustrated race weekends with dates, local start times and circuit layouts](docs/screenshots/calendar.png)](https://apexgrid-topaz.vercel.app/calendar) | [![The next Bahrain session, weekend schedule, countdown and circuit details](docs/screenshots/live.png)](https://apexgrid-topaz.vercel.app/live) |
| Switch to the [compact list](https://apexgrid-topaz.vercel.app/calendar?layout=List), save races with the heart or check the sprint weekends. | Pick a weekend, set your time zone and download reminders for one session or all remaining sessions. |

## A lap around Bahrain

[Open the 2024 Bahrain Grand Prix in Telemetry Lab](https://apexgrid-topaz.vercel.app/telemetry?session=9472&a=1&b=4&lapA=39&lapB=35). Max Verstappen's lap 39 took **1:32.608** on soft tyres. Lando Norris's lap 35 took **1:34.476** on hards. Where did the 1.868 seconds come from?

![Speed traces for Verstappen and Norris and their sector splits at Bahrain](docs/screenshots/telemetry.png)

Start with **Sector 2**. Verstappen gained 0.922 seconds there, nearly half the gap. Switch from **Speed** to **Brake** and **Throttle** to compare how the two drivers approached the corners. The laps came from different stints on different compounds, so the gap alone can't tell you how much came from driving technique.

[Replay the race](https://apexgrid-topaz.vercel.app/live?view=Race%20replay&session=9472) to see the running order at each lap crossing, pit stops and race control messages.

[![Recorded Bahrain lap crossings, pit stop markers and sector times](docs/screenshots/replay.png)](https://apexgrid-topaz.vercel.app/live?view=Race%20replay&session=9472)

## Meet the teams

[![Oscar Piastri and Lando Norris with the McLaren MCL40, individual career totals and team records](docs/screenshots/teams.png)](https://apexgrid-topaz.vercel.app/teams?team=mclaren)

Browse all **11 teams** or jump straight to [Aston Martin](https://apexgrid-topaz.vercel.app/teams?team=aston-martin). Select a driver to open their profile, the car to inspect it in 3D, or **Compare teammates** to see who finished ahead more often. The provisional 2027 pairings use 2026 imagery and career totals through 2026.

### Find a driver

| [Driver cards](https://apexgrid-topaz.vercel.app/drivers) | [Compact list](https://apexgrid-topaz.vercel.app/drivers?view=list) |
| :--- | :--- |
| ![Team-coloured driver cards with portraits, racing numbers and career records](docs/screenshots/drivers.png) | ![Compact driver rows with wins, podiums and titles in aligned columns](docs/screenshots/drivers-list.png) |

Search by name or filter by team and nationality. Switch views to scan the same results, use the heart to save a favourite or select **Compare** to open Head-to-Head.

### Follow a driver’s career

[![Max Verstappen’s profile showing the RB22, career statistics and wins by season](docs/screenshots/driver-profile.png)](https://apexgrid-topaz.vercel.app/drivers/max-verstappen)

Select a bar under **Career form** to open that year’s race results. Gold marks championship seasons. **Timeline** links each milestone to the race or season, and **Teammates** lets you compare the pairing from the selected year. On current profiles, select the team car to open it in the 3D Garage.

### Championship standings

[![The 2026 drivers’ podium, season totals and points progression](docs/screenshots/standings.png)](https://apexgrid-topaz.vercel.app/standings)

Select a season to see the drivers’ or constructors’ standings. Pick a round on the chart to compare the top three at that point in the season, then open the Grand Prix results. Download season totals or points by round as a CSV.

## Explore the archive

| [Compare drivers](https://apexgrid-topaz.vercel.app/compare) | [Explore a circuit](https://apexgrid-topaz.vercel.app/circuits/bahrain) |
| :--- | :--- |
| ![Max Verstappen and Lewis Hamilton in the head-to-head view](docs/screenshots/compare.png) | ![Bahrain circuit outline and lap records](docs/screenshots/circuits.png) |
| Swap drivers or search the archive. Compare careers, a shared season or races as teammates. | Inspect the track layout, fastest laps and past winners. |
| **[Revisit the 1988 season](https://apexgrid-topaz.vercel.app/history/1988)** | **[Explore the Ferrari SF-26 in 3D](https://apexgrid-topaz.vercel.app/garage?team=ferrari)** |
| ![Ayrton Senna's 1988 championship in the season archive](docs/screenshots/history-1988.png) | [![Ferrari SF-26 in the 3D garage with zoom, camera and exploded-view controls](docs/screenshots/garage-sf26.png)](https://apexgrid-topaz.vercel.app/garage?team=ferrari) |
| Follow Senna's first title through the results and standings. | Rotate the SF-26, zoom in on the cockpit or switch to another team on the 2026 grid. |

For a what-if scenario, open the [race strategy simulator](https://apexgrid-topaz.vercel.app/simulators?mode=Race). Change the pit lap, tyre wear or rain onset and compare the projected race times. The [model](src/model.js) exposes the assumptions behind each estimate.

## Race weekends on mobile

| [Drivers](https://apexgrid-topaz.vercel.app/drivers) | [Driver profile](https://apexgrid-topaz.vercel.app/drivers/lewis-hamilton) | [Calendar](https://apexgrid-topaz.vercel.app/calendar) |
| :---: | :---: | :---: |
| ![Mobile driver directory with team colours and favourites](docs/screenshots/drivers-mobile.png) | ![Mobile Hamilton profile with titles and career statistics](docs/screenshots/drivers-lewis-hamilton-mobile.png) | ![Mobile race calendar in local time with the opening rounds](docs/screenshots/calendar-mobile.png) |

Choose a Grand Prix to see sessions in your time zone. **Add to calendar** downloads an `.ics` file with a 15-minute reminder. Save drivers and races to **My Grid** without creating an account. Preferences stay in the current browser unless you configure account sync.

Screenshots show the [web app](https://apexgrid-topaz.vercel.app/) at desktop and mobile sizes. Dates, standings and countdowns reflect the time of capture.

## Run locally

Use **Node.js 22.12+ or 24** with npm. The repository includes the archive, circuit maps, photos and replay data. No API keys are required for the public pages.

```bash
git clone https://github.com/Ak759-wq/ApexGrid.git
cd ApexGrid
npm ci
npm run dev
```

Open the local URL printed by Vite, usually [localhost:5173](http://localhost:5173).

| Command | Purpose |
| --- | --- |
| `npm test` | Run Node tests for data and calculations, then Vitest tests for routes and interactions. |
| `npm run build` | Bundle the app and generate page metadata and a sitemap in `dist/`. |
| `npm run preview` | Serve the production build locally after building. |

**Deployment** · Import the repo into Vercel with the Vite preset, `npm run build` and output directory `dist`. For a different domain, update the origin in [index.html](index.html), [robots.txt](public/robots.txt) and [pages.mjs](scripts/pages.mjs) before building. [vercel.json](vercel.json) handles deep links.

## How the data works

| Feature | Source and coverage |
| --- | --- |
| 2027 calendar | 24 Grands Prix plus pre-season testing. [OpenF1](https://openf1.org/docs/) session times refresh on load with an hourly cache. The bundled schedule remains available if requests fail. |
| Standings and results | [Jolpica](https://github.com/jolpica/jolpica-f1) standings refresh every 30 minutes while the app is open. Completed race results load on demand. |
| Career records | [F1DB](public/data/F1DB.txt) supplies historical results and career totals through 2026, plus circuit artwork. |
| Race replay and telemetry | Five [recorded races](public/timing/index.json) cover Bahrain, Britain and Italy in 2024, Japan in 2025 and Australia in 2026. Traces cover selected drivers and laps. |
| Weather and news | [Open-Meteo](https://open-meteo.com/) supplies near-term forecasts. Headlines come from ESPN with dated Autosport links as a fallback. |

The Race Centre shows scheduled session status. Replays use historical lap crossings and approximate telemetry alignment. There is no live video or GPS feed. Confirm late calendar changes with the official schedule.

## Inside the project

React and React Router handle navigation. Vite builds the static site, SVG draws the charts and maps, and Three.js renders the garage on demand.

- [Home.jsx](src/Home.jsx) and [spotlight.json](src/spotlight.json) power the driver spotlight.
- [api.js](src/api.js) handles feed refreshes, time zones and calendar exports.
- [Weekend.jsx](src/Weekend.jsx) shares session status and schedule controls between the calendar and Race Centre.
- [Lab.jsx](src/Lab.jsx) aligns sampled telemetry and runs the race replay.
- [Garage.jsx](src/Garage.jsx) and [scene.js](src/scene.js) control the interactive car.
- [Maintenance guide](docs/maintenance.md) covers archive updates, optional Supabase accounts, custom car models and testing.

## Credits and reuse

ApexGrid is an independent, noncommercial fan project unaffiliated with Formula 1, the FIA or any team. Third-party data and images retain their own licences.

- [Historical data and circuit credits](public/data/F1DB.txt) · F1DB contributors and Jules Roy, CC BY 4.0.
- [Replay and telemetry methodology](public/timing/CREDITS.txt) · OpenF1 and Jolpica extracts, CC BY-NC-SA 4.0.
- [3D car credits](public/models/credits.txt) · Nine models by Dave Love (Tyler_Dave), CC BY 4.0. Alpine and Racing Bulls by Fongu and Isaint are streamed from the original public distribution.
- The [driver directory](src/Grid.jsx), [driver profiles](src/DriverProfile.jsx), [team posters](src/Teams.jsx) and [driver comparisons](src/Duel.jsx) use 2026 imagery hosted by [Formula 1](https://www.formula1.com/en/teams). The [lineup component](src/Lineup.jsx) falls back to local archive photos where available. Team and championship marks belong to their respective owners.
- [Photo credits](https://apexgrid-topaz.vercel.app/credits) · Wikimedia Commons authors and individual licences are listed in the [photo catalogue](public/data/photos.json). The race banners, destination illustrations, championship trophy, floodlit circuit backdrop, four spotlight portraits, covers and selected banners use AI-assisted artwork. Hamilton's cutout adapts a supplied design reference.
