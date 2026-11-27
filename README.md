# Energy dashboard

Live: https://energy-dashboard-lac.vercel.app

Shows the energy consumption and the day-ahead prices of an industrial plant: four KPIs, a weekday load profile and the consumption by asset, with an asset filter and a time range.
The data is generated.

![The dashboard](docs/screenshot.png)

## Run

Needs Docker and the Node.js version from `.nvmrc`.

```sh
docker compose up -d
npm install
npm run dev
```

Then open http://localhost:5173. The API listens on http://localhost:3000.

For a hosted database, `DATABASE_URL=<connection string> npm run db:setup` runs the migrations and the CSV import once; `npm run dev` does this by itself for the local database.

## API

`GET /api/readings/hourly`

- `range`: `7d`, `28d` or `all`, default `7d`, counted back from the last reading
- `asset`: optional, the name of an asset

Returns the period, the weekday load profile, the summary and the summary of the period before.

`GET /api/readings/by-asset`

- `range`: as above
- `sortBy`: `asset`, `totalEnergyMwh` or `highPriceCostEur`, default `totalEnergyMwh`
- `direction`: `asc` or `desc`, default `desc`

Returns the consumption, the share and the high-price cost of every asset.

Invalid parameters return 400.

## Tests and CI

Tests: `npm test` runs Vitest in both workspaces, the API tests need the database from `docker compose`.

CI: GitHub Actions checks formatting, lint, types and tests and builds the web app on every push.
