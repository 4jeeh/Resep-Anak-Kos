# 🍜 Dorm Chef (Resep Anak Kos) — v1.0.0

[![Version](https://img.shields.io/badge/version-1.0.0-D2142A?style=for-the-badge)](https://github.com/4jeeh/Resep-Anak-Kos)
[![React 19](https://img.shields.io/badge/React-19.2-00893A?style=for-the-badge&logo=react)](https://react.dev)
[![Vite 8](https://img.shields.io/badge/Vite-8.0-FBCF0A?style=for-the-badge&logo=vite&logoColor=1E293B)](https://vite.dev)
[![Gemini 2.5 Flash](https://img.shields.io/badge/AI-Gemini_2.5_Flash-4285F4?style=for-the-badge&logo=google)](https://aistudio.google.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-1E293B?style=for-the-badge)](./LICENSE)

> **Survive the End of the Month with Real Flavor & Real Regional Prices.**  
> **Dorm Chef (`Resep Anak Kos`)** is a bilingual (Indonesian & English), regionally grounded survival meal planner and AI cooking assistant designed for boarding-house (`anak kos`) and college dorm students worldwide.

---

## ✨ Why Dorm Chef? (What We Solved)

Most AI recipe bots fail college students because they lack **real-world regional cost-of-living grounding**. When a student in Yogyakarta or Jakarta enters a remaining budget of `Rp 10.000`, generic LLMs hallucinate or reply with unhelpful jokes like *"just eat yesterday's leftover rice with soy sauce."*

**Dorm Chef solves this with three core innovations:**
1. **📍 Regional Price Index Grounding (`Cookie + localStorage`):** Select from 9 Indonesian and Global student regions (`Jogja/Solo`, `Jabodetabek`, `Bandung`, `Surabaya/Malang`, `Medan`, `Makassar/Bali`, `US/North America`, `UK/Europe`, `Asia/Global`). Every recommendation is calibrated to actual local street-food stalls (`Warmindo/Burjo`, `Warteg`, `Angkringan`, `Nasi Jinggo`) and neighborhood grocery (`warung`) prices.
2. **🍱 Dual-Solution Output (Zero Hallucination):** Every budget query returns two actionable choices:
   - **Option A — Buy Ready-to-Eat Nearby (`Beli Jadi`):** Real street/campus meals available at that exact budget with itemized prices.
   - **Option B — Cook in Your Dorm (`Masak Sendiri`):** Retail ingredient cost breakdown (`1 egg + 1 noodle pack + greens`) plus quick cooking steps.
3. **🔒 Bulletproof Zero-Cost & Zero-Leak Architecture:** No `VITE_GEMINI_API_KEY` is ever bundled into the browser. All AI requests pass through a rate-limited Vercel Serverless Function (`/api/chef`) backed by an automatic **115+ Regional Recipe Offline Matrix** when free-tier quotas are reached.

---

## 🏗️ Serverless & Zero-Cost Architecture

```mermaid
flowchart TD
    subgraph Browser ["Browser Client (React 19 + Vite 8)"]
        UI["Dorm Chef UI (Indomie Retro-Pop)"]
        CK["Cookie & localStorage: user_region, user_lang"]
        UI -->|"POST /api/chef (Zero API Key in Bundle)"| Proxy["Vercel Serverless Function (/api/chef.js)"]
    end

    subgraph Edge ["Serverless Gateway (/api/chef.js)"]
        Proxy --> RL{"IP Rate Limiter (5 req/min/IP)"}
        RL -->|"Valid Request"| Guard["Sanitizer & Regional Grounding Prompt Builder"]
        Guard --> EnvKey["Server-Only process.env.GEMINI_API_KEY"]
        EnvKey --> Gemini["Google Gemini 2.5 Flash (Free Tier)"]
        RL -->|"Rate Limited"| Matrix["115+ Regional Recipe Offline Matrix"]
        Gemini -->|"Quota Reached / Offline"| Matrix
        Gemini -->|"Grounded Response"| Out["Dual-Solution JSON / Chat Reply"]
    end

    Out --> UI
    Matrix --> UI
```

### 5 Layers of Security & Cost Protection
1. **No Client-Side Secret Leakage:** `import.meta.env.VITE_GEMINI_API_KEY` has been completely eradicated. The browser never sees your API key.
2. **Serverless Gateway (`api/chef.js`):** Uses server-only `process.env.GEMINI_API_KEY` on Vercel Node.js Fluid Compute.
3. **In-Memory IP Rate Limiting (`src/utils/rateLimiter.js`):** Caps public usage at **5 requests per minute per IP** via `x-forwarded-for` to stop bots from draining your quota.
4. **Zero-Downtime 115+ Recipe Offline Fallback:** If `GEMINI_API_KEY` is omitted or free-tier limits are reached, the system automatically serves grounded regional responses from `src/data/regionalData.json` and `src/data/defaultRecipes.json` with **0 error popups** and **Rp 0 / $0 cost**.
5. **Optional BYOK (Bring Your Own Key):** Power users can plug in their own free Google AI Studio key via the in-app **API Key Modal**, saved strictly in their browser's `localStorage`.

---

## 📊 Regional Cost-of-Living Index

| Region ID | City / Region | Currency | Min Street Meal | Noodle Pack | Single Egg | Local Student Staples |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `jogja_solo` | 🇮🇩 Jogja / Solo / Jateng | IDR | Rp 7.000 | Rp 3.500 | Rp 2.000 | Warmindo Magelangan, Angkringan, Ayam Geprek Kampus |
| `jabodetabek` | 🇮🇩 Jabodetabek (Jakarta, Depok) | IDR | Rp 10.000 | Rp 3.500 | Rp 2.500 | Warteg Bahari Paket Hemat, Nasi Uduk Tenda |
| `bandung` | 🇮🇩 Bandung / Jatinangor / Jabar | IDR | Rp 8.000 | Rp 3.500 | Rp 2.500 | Warung Nasi Sunda (Free Lalapan), Seblak Prasmanan |
| `surabaya_malang` | 🇮🇩 Surabaya / Malang / Jatim | IDR | Rp 8.000 | Rp 3.500 | Rp 2.500 | Nasi Pecel Pincuk, Penyetan Sambal Korek, Tahu Telur |
| `medan` | 🇮🇩 Medan / Padang / Sumatera | IDR | Rp 9.000 | Rp 3.500 | Rp 2.500 | Mie Balap Kwitiau/Bihun, Nasi Ampera, Telur Dadar Padang |
| `makassar_bali` | 🇮🇩 Makassar / Bali / Luar Jawa | IDR | Rp 6.000 | Rp 3.500 | Rp 2.500 | Nasi Jinggo Bali, Nasi Kuning, Sambal Matah |
| `us_na` | 🇺🇸 US / North America | USD | $3.50 | $0.50 | $0.35 | Microwave Mug Meals, PB Ramen Upgrade, Value Menu Hacks |
| `uk_eu` | 🇬🇧 UK / Europe (Uni Halls) | GBP | £3.50 | £0.55 | £0.30 | Cheesy Beans & Egg on Toast, Supermarket Meal Deals |
| `asia_global` | 🌏 Asia / Global Dorm | USD | $2.00 | $0.60 | $0.25 | 7-Eleven / FamilyMart Hacks, Kujirai Skillet Ramyun |

---

## 📁 Modular Project Structure

```text
Resep-Anak-Kos/
├── api/
│   └── chef.js                      # Vercel Serverless Function (Gemini 2.5 Flash + Rate Limiter + Fallback)
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── Header.jsx           # Brand Pill, Regional Selector, Language Toggle, Live 3m Timer
│   │   │   ├── TabNav.jsx           # Segmented control navigation
│   │   │   └── Footer.jsx           # Privacy & Regional Grounding status badge
│   │   ├── tabs/
│   │   │   ├── MenuDarurat.jsx      # 115+ Survival Recipes with search, region filter & custom recipes
│   │   │   ├── GachaSaldo.jsx       # Regional budget slider with Dual-Solution Output (Option A & B)
│   │   │   └── DukunDapur.jsx       # Regionally grounded AI chat interface with quick prompts
│   │   └── modals/
│   │       ├── RegionModal.jsx      # Native <dialog closedby="any"> regional picker
│   │       ├── CookingTimer.jsx     # 3-min retro instant noodle timer (Web Audio API synth bleeps)
│   │       └── ApiKeyModal.jsx      # Optional BYOK Gemini API key configuration
│   ├── data/
│   │   ├── regionalData.json        # Regional price benchmarks & street/cook tiers for 9 regions
│   │   └── defaultRecipes.json      # 115 curated bilingual regional survival recipes
│   ├── hooks/
│   │   ├── useRegionCookie.js       # Syncs region & language to document.cookie & localStorage
│   │   ├── useChefChat.js           # Serverless client hook with automatic offline fallback
│   │   └── useAudioTimer.js         # Web Audio API oscillator timer hook
│   ├── utils/
│   │   └── rateLimiter.js           # IP rate limiter & deterministic regional grounding engine
│   ├── App.jsx                      # Root application container
│   └── index.css                    # Indomie Retro-Pop design tokens & native dialog rules
├── vercel.json                      # Vercel Serverless & SPA routing config
├── LICENSE                          # MIT License (c) 2026 Jiddan Ibnu Ali
└── package.json                     # "dorm-chef" v1.0.0
```

---

## 🚀 Quick Start & Local Development

1. **Clone the repository & install dependencies:**
   ```bash
   git clone https://github.com/4jeeh/Resep-Anak-Kos.git
   cd Resep-Anak-Kos
   npm install
   ```

2. **Configure environment variables (Optional — works offline out of the box!):**
   ```bash
   cp .env.example .env
   ```
   Add your server-side Gemini API key in `.env`:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

3. **Run the development server (includes local `/api/chef` serverless adapter):**
   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   npm run preview
   ```

---

## ☁️ Deploying to Vercel

1. Import `4jeeh/Resep-Anak-Kos` into [Vercel](https://vercel.com/new).
2. In **Settings → Environment Variables**, add `GEMINI_API_KEY` (Type: **Secret**).
3. Click **Deploy**. `vercel.json` automatically routes `/api/chef` to the Node.js Serverless Function and serves the React SPA.

---

## 📄 License

Released under the [MIT License](./LICENSE). Copyright © 2026 **Jiddan Ibnu Ali (@4jeeh)**.
