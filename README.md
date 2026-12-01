<p align="center">
  <img src="assets/bloodconnect-banner.png" alt="BloodConnect — Autonomous A2A & MCP Emergency Dispatch" width="720" />
</p>

<h3 align="center">Autonomous Multi-Agent Emergency Blood Matching, Routing & Dispatch Platform</h3>

<p align="center">
  <a href="https://www.python.org/"><img src="https://img.shields.io/badge/Python-3.11%20%7C%203.12-3776AB?logo=python&logoColor=white" alt="Python 3.11 | 3.12" /></a>
  <a href="https://fastapi.tiangolo.com/"><img src="https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white" alt="FastAPI" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React_18-Vite_5-61DAFB?logo=react&logoColor=1B1F3B" alt="React 18 + Vite 5" /></a>
  <a href="https://github.com/SurbhiAgarwal1/Agent-to-Agent-MCP-/tree/Surbhi-Agarwal/app/agents/a2a"><img src="https://img.shields.io/badge/A2A-JSON--RPC_2.0-7C3AED" alt="A2A Protocol" /></a>
  <a href="https://github.com/SurbhiAgarwal1/Agent-to-Agent-MCP-/tree/Surbhi-Agarwal/app/mcp"><img src="https://img.shields.io/badge/MCP-Streamable_HTTP-EA580C" alt="MCP Server" /></a>
  <a href="https://github.com/SurbhiAgarwal1/Agent-to-Agent-MCP-/blob/Surbhi-Agarwal/docker-compose.yml"><img src="https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white" alt="Docker Compose" /></a>
  <a href="https://github.com/SurbhiAgarwal1/Agent-to-Agent-MCP-/blob/Surbhi-Agarwal/LICENSE"><img src="https://img.shields.io/badge/License-MIT-A61B2B" alt="MIT License" /></a>
</p>

> [!IMPORTANT]
> **Active Codebase Branch:** All application source code, Docker configuration, React frontend, test suite, and documentation live on the [**`Surbhi-Agarwal`**](https://github.com/SurbhiAgarwal1/Agent-to-Agent-MCP-/tree/Surbhi-Agarwal) branch. Use `git clone -b Surbhi-Agarwal https://github.com/SurbhiAgarwal1/Agent-to-Agent-MCP-.git` to run or deploy BloodConnect.

---

## Why BloodConnect

During medical emergencies, hospital teams lose critical minutes calling blood banks one by one and manually checking compatibility across fragmented inventories. **BloodConnect** automates multi-source blood matching, road-distance routing, unit reservation, and multi-channel dispatch over **Agent-to-Agent (A2A) JSON-RPC 2.0** and an official **Model Context Protocol (MCP)** Streamable HTTP server.

---

## Core Capabilities

- **8 Autonomous A2A Agents:** Specialized agents publish official A2A Agent Cards (`/.well-known/agent-card.json`) and collaborate over JSON-RPC (`/a2a`), while keeping an in-process bus for compatibility.
- **Official Streamable HTTP MCP Server (`8001/mcp/`):** Built with `FastMCP`, exposing domain, routing, discovery, notification, and synthetic Blood Bank / Donor Data API tools protected by service-to-service authentication.
- **Clinical Compatibility & Safe Allocation:** Enforces ABO/Rh-D compatibility for `packed_red_blood_cells` and `whole_blood`, excludes expired inventory and donors in cooldown, conserves O-negative stock, prioritizes blood bank reserves over 1-unit donors, and applies earliest-expiry-first deduction on completion.
- **Natural-Language Clinical Intake:** Parses free-text emergency requests (`POST /api/v1/nl-request`) with a deterministic mock reasoner by default (`LLM_PROVIDER=mock`) or optional Gemini (`LLM_PROVIDER=gemini` with mock fallback).
- **Distance-Aware Routing & Discovery:** Calculates driving distance and ETA via OpenRouteService (`ROUTING_PROVIDER=ors`) or OSRM (`ROUTING_PROVIDER=real`) with automatic Haversine fallback (`ROUTING_PROVIDER=haversine` default), plus OpenStreetMap (Overpass) and Geoapify facility lookup.
- **Interactive Outreach & Automated Voice IVR:** Manages donor follow-up workflows and outbound IVR voice dispatch (`1` confirm, `2` decline, `3` delay) synchronized back into communication sessions.
- **Role-Based Command Center UI (`frontend/`):** React 18 + Vite 5 web portal for **Hospital Staff**, **Blood Banks**, **Voluntary Donors**, and **Administrators**, backed by JWT auth, bcrypt hashing, RBAC, and audit logs.
- **Full Observability:** OpenTelemetry traces, metrics, and correlated logs wired to Grafana, Prometheus, Jaeger, Loki, and Promtail.

---

## Architecture & Agent Topology

```
Hospital Staff / Blood Bank / Donor / Admin
        │
        ▼  React 18 + Vite 5 SPA (Nginx :3000 / optional Caddy HTTPS)
FastAPI Gateway (:8000)  ──  JWT Auth, RBAC, Audit Logs, NL Intake
        │
        ▼  A2A Discovery & JSON-RPC 2.0 (/.well-known/agent-card.json, /a2a)
┌──────────────────────────────────────────────────────────────────────┐
│ Coordinator Agent (:8100)  ──  Lifecycle State Machine & Holds       │
│  ├── Requirement Agent (:8101)         Request & unit validation     │
│  ├── Emergency Priority Agent (:8108)  Acuity scoring & escalation   │
│  ├── Matching Agent (:8102)            ABO/Rh compatibility & rank   │
│  ├── Location Agent (:8103)            ORS / OSRM / Haversine ETA    │
│  ├── Notification Agent (:8104)        Hospital, bank & donor alerts │
│  ├── Communication Agent (:8105)       RSVP threads & donor followup │
│  └── Calling Agent (:8106)             TTS + DTMF IVR voice calls    │
└──────────────────────────────────────────────────────────────────────┘
        │
        ▼  Official MCP Streamable HTTP (:8001/mcp/)
┌──────────────────────────────────────────────────────────────────────┐
│ Domain Tools (validate, match, route, dispatch)                      │
│ OpenStreetMap Discovery (discover_osm_blood_banks)                   │
│ Blood Bank Data API & Donor Data API (:8205/:8206 local, :8105/:8106 │
│ in Docker Compose)                                                   │
└──────────────────────────────────────────────────────────────────────┘
        │
        ▼  OpenTelemetry
Prometheus (:9090) · Jaeger (:16686) · Grafana (:3001) · Loki (:3100)
```

---

## MCP Tool Surface

The MCP protocol server (`app/mcp/protocol_server.py` on `Surbhi-Agarwal`) exposes typed tools over Streamable HTTP:

| Category | Tools |
| :--- | :--- |
| **Domain Workflow** | `validate_blood_request`, `find_blood_sources`, `calculate_distance`, `calculate_distances_batch`, `dispatch_notifications` |
| **Map Discovery** | `discover_osm_blood_banks` |
| **Blood Bank & Request Data API** | `list_blood_banks`, `get_blood_bank_details`, `search_blood_banks`, `find_nearby_blood_banks`, `get_blood_bank_inventory`, `search_blood_inventory`, `get_available_blood_groups`, `get_inventory_statistics`, `list_hospitals`, `get_hospital_details`, `create_blood_request`, `get_blood_request`, `update_blood_request`, `update_blood_inventory` |
| **Donor Data API** | `search_donors`, `get_donor_details`, `find_nearby_donors`, `get_available_donors`, `get_donors_by_blood_group`, `get_donor_statistics`, `get_donation_history`, `register_donor`, `update_donor`, `update_donor_availability`, `record_donation` |
| **Data-API Notifications & Responses** | `record_donor_notification`, `send_blood_bank_notification`, `list_blood_bank_notifications`, `get_blood_bank_notification`, `respond_to_blood_bank_notification`, `send_donor_notification`, `list_donor_notifications`, `get_donor_notification`, `respond_to_donor_notification` |

---

## Quick Start (from `Surbhi-Agarwal`)

```bash
git clone -b Surbhi-Agarwal https://github.com/SurbhiAgarwal1/Agent-to-Agent-MCP-.git
cd Agent-to-Agent-MCP-
cp .env.example .env
```

Set `JWT_SECRET_KEY`, `SERVICE_TO_SERVICE_TOKEN` (32+ characters each), `GRAFANA_ADMIN_PASSWORD`, and optionally `ADMIN_SIGNUP_KEY` in `.env`.

### Option A: Docker Compose (Full Stack)

```bash
docker compose up --build
```

For HTTPS via Caddy (`deploy/Caddyfile` with `SITE_DOMAIN` in `.env`):

```bash
docker compose --profile https up --build -d
```

- **Command Center UI:** `http://localhost:3000`
- **Backend API & Swagger:** `http://localhost:8000` (`/docs`)
- **MCP Streamable HTTP:** `http://127.0.0.1:8001/mcp/`
- **Grafana / Jaeger / Prometheus:** `http://127.0.0.1:3001`, `http://127.0.0.1:16686`, `http://127.0.0.1:9090`

### Option B: Local Distributed Python + Vite

```bash
python -m venv venv
# Windows: venv\Scripts\activate
# macOS/Linux: source venv/bin/activate
pip install -r requirements-dev.txt
python -m scripts.run_distributed
```

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

*(Optional local observability stack: `docker compose -f docker-compose.observability.yml up -d`.)*

---

## Testing & Repository Resources

Run automated backend and frontend tests from the `Surbhi-Agarwal` branch:

```bash
python -m pytest -v
cd frontend && npm test
```

| Resource | Location on `Surbhi-Agarwal` |
| :--- | :--- |
| **Docker & Multi-Service Guide** | [`docs/DOCKER.md`](https://github.com/SurbhiAgarwal1/Agent-to-Agent-MCP-/blob/Surbhi-Agarwal/docs/DOCKER.md) |
| **Distributed Local Launcher** | [`docs/running-distributed.md`](https://github.com/SurbhiAgarwal1/Agent-to-Agent-MCP-/blob/Surbhi-Agarwal/docs/running-distributed.md) |
| **Observability Setup** | [`docs/observability.md`](https://github.com/SurbhiAgarwal1/Agent-to-Agent-MCP-/blob/Surbhi-Agarwal/docs/observability.md) |
| **Security & RBAC Notes** | [`docs/security.md`](https://github.com/SurbhiAgarwal1/Agent-to-Agent-MCP-/blob/Surbhi-Agarwal/docs/security.md) |
| **Synthetic Data APIs & MCP Catalog** | [`docs/synthetic-data-apis.md`](https://github.com/SurbhiAgarwal1/Agent-to-Agent-MCP-/blob/Surbhi-Agarwal/docs/synthetic-data-apis.md) |

---

## Authors

- **Surbhi Agarwal**
- **Triveni Reddy**

---

## License & Clinical Disclaimer

Licensed under the [**MIT License**](https://github.com/SurbhiAgarwal1/Agent-to-Agent-MCP-/blob/Surbhi-Agarwal/LICENSE) (Copyright © 2026 Surbhi Agarwal).

> [!CAUTION]
> **Prototype Disclaimer:** BloodConnect uses **synthetic data only** for research and demonstration. It is not clinically validated and must not be used for real transfusion, triage, or blood-allocation decisions.
