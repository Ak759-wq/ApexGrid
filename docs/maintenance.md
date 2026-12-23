# Maintaining ApexGrid

[Back to the README](../README.md)

## Updating the racing data

The season constants in [src/api.js](../src/api.js) distinguish the current calendar from the last completed season. Runtime refreshes update matched events and entrants. A new season, a new venue or a major schedule change requires a reviewed data update.

1. Review the pinned release, source revision, season constants and entrant mapping in [scripts/archive.py](../scripts/archive.py). Use Python 3 and PyYAML for this step only.
2. Run the script from an empty working directory. It downloads the F1DB CSV and source archives, caches them locally and writes a new `data/` directory. Running it in an existing directory can reuse old downloads.
3. Review the generated dates, entrant IDs and circuit layouts before replacing `public/data/archive.json` and `public/data/tracks/`. Update [attribution](../public/data/F1DB.txt), testing dates and season constants together.
4. Check the featured driver totals and circuit outlines in [spotlight.json](../src/spotlight.json). The loading state includes a copy of Hamilton's figures and the Silverstone outline.
5. Run `npm test` and `npm run build`. Check the first and last rounds, a sprint weekend, a cancelled session and the generated sitemap.

Driver profiles use the final team of a season. Race results use the team at that event. Some historical qualifying results and session times are unavailable. Unranked entrants are excluded from championship tables.

To add a race replay, supply the lap frames and per-driver trace files under [public/timing](../public/timing/). Register the race in both [the recording index](../public/timing/index.json) and [the session list](../src/sessions.json). Check the units, licence, retrieval date and alignment against the [recording notes](../public/timing/CREDITS.txt).

## Optional features

The default build uses browser storage for favourites and preferences. Make a copy of [the environment template](../.env.example) named `.env.local` to configure optional services. Restart Vite after changes. For production, set the same variables in the deployment project before rebuilding.

**Every `VITE_` value ships to the browser.** Keep service-role credentials, private tokens and paid feed credentials out of these variables.

### Supabase account sync

1. Create a Supabase project and apply [migration.sql](../supabase/migration.sql) once. The migration creates the profile table, row-level security policies and the authenticated account deletion function.
2. Enable email authentication and optionally Google. Allow the local and production `/profile` redirect URLs in Supabase.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the project URL and public client key.
4. Check sign-in, preference sync and password recovery with a test account. Profile settings sync on request. The other normalized tables are reserved for future use.

### Custom car model

The [Three.js scene](../src/scene.js) loads one team-specific GLB at a time. [cars.js](../src/cars.js) maps all 11 teams to 2026 models. Nine CC BY files are packaged locally with Meshopt compression and WebP textures. The Alpine and Racing Bulls files stream directly from a pinned upstream release via jsDelivr. See [model attribution](../public/models/credits.txt) for the terms. A failed download or missing WebGL falls back to a team photograph.

Keep the wheel and wing node names if updating these assets. Component markers are approximate. Exploded view detaches the four wheels and any independently modelled wings. Wing decals that share their bodywork with the chassis stay attached.

For a model you have rights to distribute, place an uncompressed GLB at `public/models/car.glb` and set `VITE_MODEL_URL=/models/car.glb`. Use metres, Y up, the nose pointing along negative X and wheels on the ground. Centre the model and adjust the component coordinates in [Garage.jsx](../src/Garage.jsx). Exploded view is available only for the included team models.

## Verification

[Core tests](../tests/core.test.js) cover timing, points, tyre wear, pit costs, feed normalization and archive integrity. [Route tests](../tests/routes.spec.jsx) run in jsdom with offline feeds and a WebGL fallback. Check live provider behaviour, actual 3D rendering and account flows separately.

The [README images](screenshots/) are Chromium screenshots of the production site. Desktop captures use a 1520 × 944 viewport. Mobile captures use 400 × 860 at 2× pixel density. Wait for fonts, data and the 3D scene to finish loading before capturing. Use a fresh profile so screenshots contain no personal favourites or account details.
