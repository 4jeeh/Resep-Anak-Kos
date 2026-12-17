<div align="center">

<img src="public/favicon.svg" width="64" alt="Dorm Chef icon" />

<h1>Dorm Chef (Resep Anak Kos)</h1>

<p>
  Bilingual Indonesian and English student meal planner and AI cooking assistant grounded in 9 regional cost-of-living indexes with a 115-recipe offline fallback.
</p>

<p>
  <a href="package.json"><img src="https://img.shields.io/badge/Version-1.0.0-D2142A?style=flat-square" alt="Version 1.0.0" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19.2-00893A?style=flat-square&logo=react&logoColor=white" alt="React 19.2" /></a>
  <a href="https://vite.dev/"><img src="https://img.shields.io/badge/Vite-8.0-FBCF0A?style=flat-square&logo=vite&logoColor=1E293B" alt="Vite 8.0" /></a>
  <a href="https://aistudio.google.com/"><img src="https://img.shields.io/badge/AI-Gemini_2.5_Flash-4285F4?style=flat-square&logo=google&logoColor=white" alt="Gemini 2.5 Flash" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-1E293B?style=flat-square" alt="License MIT" /></a>
</p>

<p>
  <a href="#features">Features</a> &middot;
  <a href="#architecture">Architecture</a> &middot;
  <a href="#regional-cost-index">Regional Index</a> &middot;
  <a href="#tech-stack">Tech Stack</a> &middot;
  <a href="#quickstart">Quickstart</a> &middot;
  <a href="#project-structure">Project Structure</a> &middot;
  <a href="#license">License</a>
</p>

</div>

Dorm Chef (`Resep Anak Kos`) helps boarding-house (`anak kos`) and college dorm students plan meals around tight end-of-month budgets. Every query uses local street-food and grocery prices across nine student regions, backed by an automatic offline fallback so the app keeps working without an API key or after free-tier quotas run out.

## Features

| Tab | Component | Behavior |
| :--- | :--- | :--- |
| Menu Darurat | `src/components/tabs/MenuDarurat.jsx` | Searchable catalog of 115 bilingual survival recipes with regional filtering and custom user recipes |
| Gacha Saldo | `src/components/tabs/GachaSaldo.jsx` | Regional budget slider returning two options per balance: Buy Ready-to-Eat Nearby (local street-food pricing) and Cook in Your Dorm (itemized retail ingredients and steps) |
| Dukun Dapur | `src/components/tabs/DukunDapur.jsx` | Regionally grounded chat assistant powered by Gemini 2.5 Flash through `/api/chef` with quick prompts |

- `useRegionCookie.js` syncs the active region and Indonesian/English language toggle across `document.cookie` and `localStorage`, paired with a native `<dialog>` regional picker (`RegionModal.jsx`).
- A built-in 3-minute instant noodle timer (`CookingTimer.jsx` and `useAudioTimer.js`) runs directly from the header.
- Users can optionally enter their own Google AI Studio key inside `ApiKeyModal.jsx`; the key stays in the browser's `localStorage` and is never bundled in the build.

## Architecture

Client code never bundles a Gemini API key. Requests go to `/api/chef`, which runs as a Vercel Serverless Function in production (`api/chef.js`) and through a matching local Vite middleware adapter (`vite.config.js`) during `npm run dev` and `npm run preview`.

```mermaid
flowchart TD
    subgraph Browser ["Browser Client (React 19 + Vite 8)"]
        UI["Dorm Chef UI"]
        State["Cookie + localStorage (user_region, user_lang)"]
        UI -->|"POST /api/chef"| Gateway["Serverless Gateway (/api/chef.js)"]
    end

    subgraph Server ["API Gateway (/api/chef.js)"]
        Gateway --> Limit{"IP Rate Limiter (5 req/min/IP)"}
        Limit -->|"Allowed"| Guard["16 KB Body Cap + Prompt Sanitizer"]
        Guard --> Key["process.env.GEMINI_API_KEY"]
        Key --> Gemini["Google Gemini 2.5 Flash"]
        Limit -->|"Rate Limited"| Fallback["115-Recipe Regional Offline Matrix"]
        Gemini -->|"Missing Key / Quota Exhausted"| Fallback
        Gemini -->|"Grounded Response"| Out["Dual-Solution JSON / Chat Reply"]
    end

    Out --> UI
    Fallback --> UI
```

### Security and Cost Controls

1. The client bundle reads no `VITE_*` API key; `GEMINI_API_KEY` remains server-only in `process.env`.
2. `api/chef.js` caps request payloads at `16 KB`, strips control characters, and filters common prompt-injection patterns before assembling the regional prompt.
3. `src/utils/rateLimiter.js` limits public traffic to `5 requests/minute/IP` via `x-forwarded-for`.
4. When `GEMINI_API_KEY` is unset, rate-limited, or over quota, the gateway falls back to `src/data/regionalData.json` and `src/data/defaultRecipes.json` without error popups.

## Regional Cost Index

Baseline prices defined in `src/data/regionalData.json`:

| Region ID | Area | Currency | Min Street Meal | Noodle Pack | Single Egg |
| :--- | :--- | :---: | :---: | :---: | :---: |
| `jogja_solo` | Jogja / Solo / Jateng | IDR | Rp 7,000 | Rp 3,500 | Rp 2,000 |
| `jabodetabek` | Jabodetabek (Jakarta, Depok, Tangsel, Bekasi, Bogor) | IDR | Rp 10,000 | Rp 3,500 | Rp 2,500 |
| `bandung` | Bandung / Jatinangor / Jabar | IDR | Rp 8,000 | Rp 3,500 | Rp 2,500 |
| `surabaya_malang` | Surabaya / Malang / Jatim | IDR | Rp 8,000 | Rp 3,500 | Rp 2,500 |
| `medan` | Medan / Padang / Sumatera | IDR | Rp 9,000 | Rp 3,500 | Rp 2,500 |
| `makassar_bali` | Makassar / Bali / Luar Jawa | IDR | Rp 6,000 | Rp 3,500 | Rp 2,500 |
| `us_na` | US / North America (College Dorm) | USD | $3.50 | $0.50 | $0.35 |
| `uk_eu` | UK / Europe (Uni Halls) | GBP | £3.50 | £0.55 | £0.30 |
| `asia_global` | Asia / Global International Dorm | USD | $2.00 | $0.60 | $0.25 |

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Frontend | React `19.2.5`, Vite `8.0.10`, Tailwind CSS `3.4.19`, `lucide-react` `1.14.0` |
| AI & Serverless API | `@google/generative-ai` `0.24.1` (`gemini-2.5-flash`), Vercel Serverless Function (`api/chef.js`), local Vite API adapter |
| Deployment & Containers | Vercel (`vercel.json`) and multi-stage `Dockerfile` (`node:20-alpine` + `nginx:alpine` on port `8080`) |
| Quality & Load Testing | ESLint `10.2.1`, `k6` load/stress/spike script (`k6-test.js`) |

## Quickstart

### Local Development

```bash
# 1. Clone and install dependencies
git clone https://github.com/4jeeh/Resep-Anak-Kos.git
cd Resep-Anak-Kos
npm install

# 2. Optional: configure server-side Gemini API key (offline mode works without it)
cp .env.example .env
# Edit .env and set GEMINI_API_KEY=...

# 3. Start the dev server (includes the local /api/chef middleware)
npm run dev

# 4. Lint and build for production
npm run lint
npm run build
npm run preview
```

### Docker (Static Build via Nginx)

```bash
docker build -t dorm-chef .
docker run -p 8080:8080 dorm-chef
```

### Vercel Deployment

Import `4jeeh/Resep-Anak-Kos` in Vercel, add `GEMINI_API_KEY` as a server-side Secret under **Settings > Environment Variables**, and deploy. `vercel.json` routes `/api/chef` to the serverless function and serves the React SPA.

### Load Testing (`k6`)

A `k6` script (`k6-test.js`) is included for load, stress, and spike testing (`p(99) < 250ms`, error rate `< 1%`). Update the target URL inside `k6-test.js` to point at your local `npm run preview` instance before running `k6 run k6-test.js`.

## Project Structure

```text
Resep-Anak-Kos/
├── api/
│   └── chef.js                      # Serverless gateway (Gemini 2.5 Flash, rate limit, fallback)
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── Header.jsx           # Region switcher, language toggle, timer trigger
│   │   │   ├── TabNav.jsx           # Tab navigation bar
│   │   │   └── Footer.jsx           # Privacy and regional status footer
│   │   ├── tabs/
│   │   │   ├── MenuDarurat.jsx      # 115-recipe catalog and custom recipe form
│   │   │   ├── GachaSaldo.jsx       # Budget slider with dual-solution output
│   │   │   └── DukunDapur.jsx       # Regionally grounded AI chat interface
│   │   └── modals/
│   │       ├── RegionModal.jsx      # Native <dialog> regional selector
│   │       ├── CookingTimer.jsx     # 3-minute cooking timer modal
│   │       └── ApiKeyModal.jsx      # Optional BYOK Gemini API key dialog
│   ├── data/
│   │   ├── regionalData.json        # 9 regional price benchmarks and meal tiers
│   │   └── defaultRecipes.json      # 115 curated bilingual survival recipes
│   ├── hooks/
│   │   ├── useRegionCookie.js       # Cookie and localStorage persistence
│   │   ├── useChefChat.js           # /api/chef client hook with offline fallback
│   │   └── useAudioTimer.js         # Web Audio timer hook
│   ├── utils/
│   │   └── rateLimiter.js           # IP rate limiter and offline response builder
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example                     # Server-side GEMINI_API_KEY template
├── Dockerfile                       # Multi-stage Node 20 + Nginx build (port 8080)
├── nginx.conf                       # Nginx SPA configuration
├── k6-test.js                       # Load, stress, and spike test script
├── vercel.json                      # Vercel serverless and SPA routing config
├── vite.config.js                   # Vite config with local /api/chef adapter
├── package.json
├── LICENSE                          # MIT License
└── README.md
```

## License

Released under the [MIT License](LICENSE).
