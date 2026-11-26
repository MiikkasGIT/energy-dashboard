# Energy Readings

A dashboard of hourly energy readings from an industrial plant.
The API imports a CSV file into PostgreSQL on startup and serves it over REST, the Vue frontend shows key figures, a weekday load profile and the consumption by asset.

![The dashboard](docs/screenshot.png)

## Run

Needs Node.js 26 (see `.nvmrc`) and Docker.

```sh
docker compose up -d
npm install
npm run dev
```

Then open http://localhost:5173. The API listens on http://localhost:3000, for example
`GET /api/readings/by-asset?range=7d&sortBy=totalEnergyKwh&direction=desc`.

## Check

```sh
npm test           # needs the database from docker compose
npm run typecheck
npm run lint
```
