# Running every agent in its own Docker container

`docker-compose.yml` starts one container per service, each on its own port:

| Service | Port | | Service | Port |
|---|---|---|---|---|
| coordinator-agent | 8100 | | communication-agent | 8105 |
| requirement-agent | 8101 | | calling-agent | 8106 |
| matching-agent | 8102 | | emergency-priority-agent | 8108 |
| location-agent | 8103 | | mcp (tool server) | 8001 |
| notification-agent | 8104 | | backend (API gateway) | 8000 |
| blood-bank-data-api | 8205 | | donor-data-api | 8206 |
| frontend | 3000 | | | |

Grafana 3001, Jaeger 16686, Prometheus 9090.

All agents use the same image (`blood-donation-app`); the `A2A_AGENT` variable and the start command decide which agent a container is.

## Run it

1. In `.env` set `JWT_SECRET_KEY`, `SERVICE_TO_SERVICE_TOKEN` (both 32+ characters), `GRAFANA_ADMIN_PASSWORD`, and `ADMIN_SIGNUP_KEY` (any secret word; type the same word in the sign-up form to create an Administrator).
2. Stop the local launcher (`python -m scripts.run_distributed`) and `docker compose -f docker-compose.observability.yml down`. They use the same ports.
3. `docker compose up --build`
4. Open http://localhost:3000

First start seeds 100 blood banks and 2000 donors into Docker volumes (jobs `seed-blood-banks`, `seed-donors`). They only seed when the data file is missing.

Check one agent: `curl http://localhost:8102/.well-known/agent-card.json`

## Deploying agents on separate machines (AWS)

Agents find each other through environment variables, so each one can move to its own host: set `A2A_AGENT_URLS` and each `<NAME>AGENT_BASE_URL` to the real addresses, and `MCP_URL` to the MCP server. Every service needs the same `SERVICE_TO_SERVICE_TOKEN`.

Limitation: the agents and the backend currently share one SQLite file (`blood_data` volume), which only works on a single machine. For several machines the database must first move to a shared server database such as PostgreSQL (RDS). That code change has not been made yet.
