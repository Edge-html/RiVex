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
- **Role-based access** — the site opens on a sign-in/sign-up landing page; administrators unlock imports and river/account management.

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
- Firebase Authentication + Cloud Firestore
- Firebase Analytics
- Vercel-ready SPA configuration

## Accounts, Firestore, and the admin console

The site opens on a landing page containing the sign-in and registration forms. Workspace routes are protected; signed-out visitors are returned to the landing page.

Accounts use **Firebase Authentication** (email/password) and profiles are stored in **Cloud Firestore** at `users/{uid}`:

```text
users/{uid}
  name: string
  email: string
  role: "admin" | "viewer"
  disabled: boolean
  createdAt: timestamp
  updatedAt: timestamp
```

A fixed administrator account is provisioned in Firebase Authentication with the username `admin` (mapped to `admin@rivex.local`). Sign in with `admin` or the full email address. New self-service sign-ups and accounts created from the admin console receive normal-user (viewer) access. An administrator can create additional viewer accounts from `/admin`.

Administrators can open `/admin` to:

- Import TSS measurements from CSV or JSON (`river, year, station, tss`).
- Add a new river with a name, municipality, description, latitude, and longitude.
- Edit the reference coordinates of the built-in Kematu, Taplan, and Silway rivers.
- Create and remove viewer accounts.

### Firebase setup

1. In the Firebase console for `rivex-ebe89`, open **Authentication → Sign-in method** and enable **Email/Password**.
2. Open **Firestore Database** and create the default database if it does not exist.
3. Deploy the included security rules. On Windows PowerShell, use `firebase.cmd`:

   ```powershell
   firebase.cmd deploy --only firestore:rules --project rivex-ebe89
   ```

   Alternatively, paste `firestore.rules` into **Firestore → Rules** in the console and publish.
4. Provision the administrator account:
   - In **Authentication → Users**, create the user `admin@rivex.local` with the administrator password.
   - Copy the new user's UID and create `users/{uid}` in Firestore with `role: "admin"`, `disabled: false`, and the matching `name` and `email`.
   - Create `rivex_meta/bootstrap` with the field `adminUid` set to that UID. This document is immutable and prevents client-side creation of additional admin profiles.
5. Optionally override the default Firebase web configuration with `VITE_FIREBASE_*` environment variables (see below).

The rules in `firestore.rules`:

- Allow signed-in users to read their own profile.
- Allow administrators to read all profiles and delete viewer profiles.
- Prevent users from changing their own `role` or `disabled` flags.
- Lock the provisioned administrator through the immutable `rivex_meta/bootstrap` document, which blocks client-side creation of additional admin profiles.

Removing a viewer deletes their Firestore access profile immediately. The underlying Firebase Authentication identity remains and must be deleted in the Firebase console (or with the Admin SDK) to free the email address.

Imports, river-location overrides, and saved simulator scenarios still use browser storage because they are project data rather than account data. Account identity, roles, and access control are handled by Firebase.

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
  pages/            landing page, seven application pages, admin console, 404
```

## Research

**RiVex: Graph-Based Spatial Mapping and Minimax Optimization of River Water Quality Correction Targets Using Historical Monitoring Data Across Region XII, Philippines**

Researchers: Shella Faye M. Bernardo, Erakline C. Cardenas, Princess Juris R. Lumactod  
Adviser: Clint Allen M. Reyes  
Institution: Koronadal National Comprehensive High School — Senior High School  
Data source: DENR-EMB Region XII

## Disclaimer

The optimization results are theoretical numerical simulations. The correction capacity is a hypothetical mathematical share — not money, equipment, construction, or an implemented treatment program. Normalized violations describe relative guideline deviation, not direct ecological or human health risk. Always validate decisions with current field monitoring and the appropriate authorities.
