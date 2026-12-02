# AI Usage Intelligence – Personal AI Monitoring & Analytics Platform

A high-performance, privacy-first, personal AI usage monitoring, token analytics, cost intelligence, and productivity tracking platform built with **Python 3.12, FastAPI, MongoDB 9.0, Pandas, APScheduler, React 18, Tailwind CSS, and Recharts**.

---

## 1. System Highlights

- **Multi-Provider AI Adapters**: Built-in support for Anthropic Claude (API + Claude Code logs), OpenAI (Usage API + ChatGPT exports), Google Gemini (AI Studio Developer API), Google Antigravity (Local transcript JSONL parser), Cursor (Usage export), GitHub Copilot (Metrics API / Activity logs), and Custom LLMs (Ollama, vLLM, DeepSeek).
- **Zero Data Fabrication**: Strictly differentiates `ACTUAL`, `IMPORTED`, and `ESTIMATED` metrics without inventing token counts or violating security boundaries.
- **Dynamic Pricing Engine**: Fully configurable model pricing database with effective dates (`effective_from`, `effective_to`), tiered input, output, and cache creation/read rates. Never hardcoded.
- **Project-Wise Tracking**: Tag and monitor usage across distinct engineering efforts like *DOD Inspection System*, *CementVision*, *Python Automation*, and *Personal Projects*.
- **Session Intelligence**: Measure duration, request frequency, and token intensity per development session.
- **Usage Alerts & Budgets**: Daily, weekly, and monthly spending & token velocity limits with automated in-app warnings.
- **Multi-Format Reports**: Instant export to streaming CSV, stylized multi-sheet Excel workbooks (`openpyxl`), and PDF summaries (`reportlab`).
- **Encrypted Credential Vault**: User API keys are encrypted at rest using AES-256 (Fernet) before storing in MongoDB.

---

## 2. AI Provider Integration Feasibility Matrix

| AI Provider | Primary Integration Method | Supported Data Sources | Authenticity Classification |
| :--- | :--- | :--- | :--- |
| **Anthropic Claude** | Official API & Local Logs | Admin API (`/v1/organizations/{id}/usage`), Messages API, Console CSV, Claude Code CLI logs | `ACTUAL` (API & CLI logs), `IMPORTED` (CSV) |
| **OpenAI** | Official API & Export Ingestion | OpenAI Usage API (`/v1/organization/usage/*`), Chat completions metadata, ChatGPT conversations export | `ACTUAL` (API), `IMPORTED` (CSV/JSON), `ESTIMATED` (ChatGPT Web) |
| **Google Gemini** | Official API & Studio Export | Gemini Developer API (`usageMetadata`), Cloud Billing exports | `ACTUAL` (API), `IMPORTED` (JSON/CSV) |
| **Google Antigravity** | Documented Local Telemetry | Antigravity transcript scanner (`transcript.jsonl` in `.gemini/antigravity/brain/*/logs/`) | `ACTUAL` (Session transcripts) |
| **Cursor** | Local State & Dashboard Export | Cursor settings usage export (CSV/JSON), user state logs | `IMPORTED` (CSV/JSON), `PARTIALLY_SUPPORTED` |
| **GitHub Copilot** | Enterprise Metrics & Seat Tracking | Copilot Metrics API (`/orgs/{org}/copilot/usage`), VS Code telemetry logs, flat seat cost | `ACTUAL` (Org API), `ESTIMATED` (Activity logs) |
| **Custom / Local AI** | OpenAI-compatible Endpoints | Ollama, vLLM, LM Studio, OpenRouter, Manual usage entry | `ACTUAL` (Endpoints), `MANUAL` |

---

## 3. Technology Stack

### Backend
- **Python 3.12+**
- **FastAPI**: Asynchronous REST framework
- **MongoDB 9.0 (Async Motor)**: High-speed document database with compound query indexing
- **Pandas**: Vectorized analytics, time-series aggregation, and timeline grouping
- **APScheduler**: Async background jobs for budget threshold evaluation and periodic sync
- **PyJWT & Bcrypt**: Secure token-based authentication and salted password hashing
- **Cryptography (Fernet)**: AES-256 symmetric encryption for provider API keys
- **OpenPyXL & ReportLab**: Native Excel spreadsheet and PDF report generation

### Frontend
- **React 18** (Vite build tool)
- **Tailwind CSS**: Modern responsive styling with Dark/Light mode support
- **Recharts**: Interactive area charts, grouped bar charts, and donut visualizations
- **Lucide React**: Clean icons
- **Axios**: HTTP client with automatic JWT bearer token interceptors

---

## 4. Folder Structure

```
├── backend/
│   ├── app/
│   │   ├── adapters/          # Provider adapters (Anthropic, OpenAI, Gemini, Antigravity, Cursor, Copilot, Custom)
│   │   ├── auth/              # JWT token generation, bcrypt, and Fernet security
│   │   ├── models/            # Pydantic entity schemas and request/response models
│   │   ├── routers/           # REST API endpoints (auth, dashboard, providers, analytics, cost, comparison, projects, sessions, imports, reports, alerts, pricing)
│   │   ├── services/          # AnalyticsEngine (Pandas), CostCalculator, ComparisonEngine, AlertService, ReportGenerator, SchedulerService
│   │   ├── utils/             # Deduplication hash calculation, database seed script
│   │   ├── config.py          # App settings
│   │   ├── database.py        # Async Motor client & indexes
│   │   └── main.py            # FastAPI initialization & CORS
│   ├── tests/                 # Full test suite (adapters, auth, pricing, REST endpoints)
│   ├── requirements.txt
│   ├── .env.example
│   └── run_server.py
│
├── frontend/
│   ├── src/
│   │   ├── components/common/ # Sidebar, Navbar, Modal
│   │   ├── context/           # AuthContext, ThemeContext
│   │   ├── pages/             # 10 Dedicated Pages:
│   │   │                      #  - Dashboard
│   │   │                      #  - Providers
│   │   │                      #  - TokenAnalytics
│   │   │                      #  - CostAnalytics
│   │   │                      #  - Comparison
│   │   │                      #  - ProjectTracking
│   │   │                      #  - SessionHistory
│   │   │                      #  - Reports
│   │   │                      #  - Alerts
│   │   │                      #  - Settings
│   │   ├── services/          # Axios API service layer
│   │   ├── App.jsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
│
├── scripts/
│   ├── run_all_tests.py       # Automated test runner
│   ├── seed_database.py       # Standalone database initialization script
│   ├── start_backend.bat      # Windows batch starter for backend
│   └── start_frontend.bat     # Windows batch starter for frontend
└── README.md
```

---

## 5. Quickstart Guide

### Prerequisites
- Python 3.11+
- Node.js 18+ & npm
- MongoDB running locally on `localhost:27017`

### Backend Setup
1. Open a terminal in `backend/`:
   ```bash
   pip install -r requirements.txt
   ```
2. Configure `.env` (optional, defaults provided):
   ```bash
   cp .env.example .env
   ```
3. Run the backend server:
   ```bash
   python run_server.py
   ```
   *The backend will automatically connect to MongoDB, ensure compound indexes, seed default providers and pricing models, and launch the APScheduler background worker on `http://127.0.0.1:8000`.*

### Frontend Setup
1. Open a terminal in `frontend/`:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
   *The UI will open on `http://localhost:3000` with hot module replacement and automatic API proxying.*

### Default Admin Login
- **Username**: `admin`
- **Password**: `admin123`
*(Auto-login is supported on first launch for immediate exploration)*

---

## 6. Running Tests

Run the comprehensive integration and unit test suite:
```bash
python scripts/run_all_tests.py
```
Or directly with pytest:
```bash
pytest backend/tests -v
```

---

## 7. Key REST API Endpoints

| Domain | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/register` | Register a new user |
| | `POST` | `/api/auth/login` | Login and receive JWT access token |
| | `GET` | `/api/auth/me` | Fetch authenticated user profile |
| **Dashboard** | `GET` | `/api/dashboard/summary` | Fetch executive KPI cards data |
| | `GET` | `/api/dashboard/usage-chart` | Time-series token timeline |
| | `GET` | `/api/dashboard/cost-chart` | Share of spending by provider |
| **Providers** | `GET` | `/api/providers` | List all providers and connection status |
| | `PUT` | `/api/providers/{id}` | Store encrypted API keys / update status |
| **Token Analytics**| `GET` | `/api/analytics/tokens` | Granular token metrics with filters |
| | `GET` | `/api/analytics/daily` | Daily token timeline |
| | `GET` | `/api/analytics/monthly` | Monthly token timeline |
| **Cost** | `GET` | `/api/cost/summary` | Total estimated cost, daily avg, projection |
| | `POST` | `/api/cost/estimate` | Simulate cost for custom token workloads |
| **Comparison** | `GET` | `/api/comparison` | Head-to-head metrics & provider benchmark |
| **Projects** | `GET` | `/api/projects` | List projects (DOD, CementVision, etc.) |
| | `POST` | `/api/projects` | Create a new project with budget cap |
| **Sessions** | `GET` | `/api/sessions` | List AI work sessions with duration & tokens |
| | `POST` | `/api/sessions` | Manually log a session |
| **Data Import** | `POST` | `/api/import/csv` | Ingest and deduplicate CSV exports |
| | `POST` | `/api/import/json` | Ingest and deduplicate JSON exports |
| | `POST` | `/api/import/scan-logs` | Parse local Antigravity transcripts or Claude logs |
| **Reports** | `GET` | `/api/reports/monthly` | Monthly aggregated report |
| | `GET` | `/api/reports/export` | Download CSV, Excel (.xlsx), or PDF |
| **Alerts & Budgets**| `GET` | `/api/alerts` | In-app alerts feed with severity |
| | `GET` | `/api/budgets` | Active spending & token limits |
| | `POST` | `/api/budgets` | Create a new budget threshold |
| **Pricing** | `GET` | `/api/pricing` | Configurable dynamic pricing catalog |
| | `POST` | `/api/pricing` | Add or update effective model pricing rates |
