# Energy Readings

A sortable, paginated table of hourly energy readings from an industrial plant.
The API imports a CSV file into PostgreSQL on startup and serves it over REST, the Vue frontend shows it in a table.

![The readings table](docs/screenshot.png)

## Run

Needs Node.js 26 (see `.nvmrc`) and Docker.

```sh
docker compose up -d
npm install
npm run dev
```

Then open http://localhost:5173. The API listens on http://localhost:3000, for example
`GET /api/readings?page=0&size=10&sortBy=measuredAt&direction=asc`.

## Check

```sh
npm test           # needs the database from docker compose
npm run typecheck
npm run lint
```
