# RiVex

**River Water Quality Mapping & Decision Support System**  
Region XII, Philippines · Kematu, Taplan, and Silway Rivers · 2021–2025

RiVex is a web-based decision support system built from the researchers' historical water quality dataset. It combines graph-based spatial mapping, guideline-based violation normalization, station ranking, and minimax correction planning in one responsive interface.

> Historical monitoring data only — not real-time monitoring. A compliant parameter is not proof that a river is safe for human use.

## Features

- **Dashboard** — compliance summary, TSS trend, priority stations, and overview map with river/year/parameter filters.
- **Interactive River Map** — Leaflet + OpenStreetMap with standard, satellite, and graph views; severity-colored station markers; verified Taplan flow connections (T6 → T1); station detail panel and CSV export.
- **Monitoring Stations** — searchable, sortable station registry with recorded values, violations, normalized violations, required corrections, and verified-coordinate status.
- **Historical Trends** — recorded, normalized, and correction series for 2021–2025; multi-station comparison; chart download; missing years left as gaps.
- **Correction Priorities** — stations ranked by normalized violation with a horizontal bar chart and direct map links.
- **Correction Planning Simulator** — minimax water-filling scenarios at 0/25/50/75/100% hypothetical capacity, summary metrics, numerical and normalized result tables, side-by-side historical/simulated maps, saved scenarios, and CSV export.
- **About RiVex** — research title, objectives, workflow, severity classification, data notes, limitations, and acknowledgments.
- **Admin console** — role-gated workspace for importing TSS records, adding or editing river reference coordinates (including new rivers), and managing normal-user accounts.
- **Role-based access** — public viewers can browse the workspace; administrators unlock imports and river/account management.

### Data handling rules

- Missing data is always displayed as **“No Available Data”**, never as zero.
- Severity colors and rankings are based on **normalized violations**, not raw measurements.
- Silway station coordinates are unverified and are **not plotted** — no estimated pins are used.
- Taplan 2024 and Kematu 2025 records are marked provisional.
- Recorded measurements and simulated results are always visually distinguished.

## Tech Stack

- React 19 + TypeScript
- Vite
- Tailwind CSS 4
- Recharts
- Leaflet + OpenStreetMap / Esri World Imagery
- lucide-react
- Firebase Analytics
- Vercel-ready SPA configuration

## Accounts and admin console

This build ships with local demo accounts. Open `/login`, choose an account, and sign in:

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@rivex.local` | `RiVexAdmin2026!` |
| Normal user | `viewer@rivex.local` | `RiVexViewer2026!` |

Administrators can open `/admin` to:

- Import TSS measurements from CSV or JSON (`river, year, station, tss`).
- Add a new river with a name, municipality, description, latitude, and longitude.
- Edit the reference coordinates of the built-in Kematu, Taplan, and Silway rivers.
- Create and remove normal-user accounts.

Accounts, imports, river locations, and saved simulator scenarios are stored in the browser (`localStorage`). This is a self-contained demonstration of role separation, not a production identity system. Before real deployment, replace it with Firebase Authentication and database security rules, and keep the admin role server-verified.

## Local Development

```bash
npm install
npm run dev
```

The dev server runs at `http://localhost:5173`.

### Build

```bash
npm run build
npm run preview
```

### Firebase Analytics

Firebase Analytics is initialized lazily and fails safely. The project configuration for `rivex-ebe89` is included as the default. To override it, copy `.env.example` to `.env.local` and edit the `VITE_FIREBASE_*` values:

```bash
cp .env.example .env.local
```

Firebase web configuration values are public client identifiers. Restrict API key usage in the Google Cloud/Firebase console for production.

## Deploy to Vercel

1. Push this repository to GitHub (`https://github.com/Edge-html/RiVex.git`).
2. In Vercel, choose **Add New → Project** and import the GitHub repository.
3. Vercel detects Vite automatically:
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
4. Optionally add the `VITE_FIREBASE_*` environment variables.
5. Deploy. `vercel.json` rewrites all routes to `index.html` so React Router paths work on refresh.

## Project Structure

```text
src/
  assets/           hero image
  components/
    charts/         Recharts wrappers and tooltips
    layout/         sidebar, header, app shell, search
    map/            Leaflet river map + legend
    station/        station detail panel
    ui/             shared cards, selects, badges, modal, etc.
  data/
    measurements.ts recorded TSS dataset
    stations.ts     station registry and verified coordinates
    parameters.ts   parameter catalog and guidelines
    index.ts        derived observations, summaries, optimization
  hooks/            analytics, outside click
  lib/              Firebase, auth, river registry, import parsing, formatting
  pages/            seven application pages, admin console, login, 404
```

## Research

**RiVex: Graph-Based Spatial Mapping and Minimax Optimization of River Water Quality Correction Targets Using Historical Monitoring Data Across Region XII, Philippines**

Researchers: Shella Faye M. Bernardo, Erakline C. Cardenas, Princess Juris R. Lumactod  
Adviser: Clint Allen M. Reyes  
Institution: Koronadal National Comprehensive High School — Senior High School  
Data source: DENR-EMB Region XII

## Disclaimer

The optimization results are theoretical numerical simulations. The correction capacity is a hypothetical mathematical share — not money, equipment, construction, or an implemented treatment program. Normalized violations describe relative guideline deviation, not direct ecological or human health risk. Always validate decisions with current field monitoring and the appropriate authorities.
