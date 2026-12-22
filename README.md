# Pairadox

Find compatible student roommates, shared flats, and PG accommodation around SRM IST (Kattankulathur, Potheri, Guduvanchery, and Urapakkam).

**Live site:** https://pairadox-lake.vercel.app

## Problem Statement

Finding a compatible roommate as a college student is messy and risky — students rely on random WhatsApp groups, share phone numbers publicly, and discover lifestyle clashes (sleep, noise, cleanliness, groceries) only after moving in.

Pairadox solves this with SRM-verified sign-up, a visual sticker-board lifestyle quiz, transparent compatibility matching, and mutual-consent connect requests that keep phone numbers locked until both students agree.

## Features

- **SRM-Verified Authentication (Supabase Auth):**
  - Sign up with display name, `@srmist.edu.in` email (checked on both frontend and database trigger), and password (min 8 chars).
  - Email confirmation required before login (`signInWithPassword`), friendly errors for wrong domain, wrong password, and unconfirmed email.
  - Persistent sessions (`getSession` + `onAuthStateChange`), logout, and protected routes for the sticker board, matches, and connect requests.
- **Sticker Board Lifestyle Quiz (`#/quiz`):**
  - 13 lifestyle questions with importance levels (`Flexible`, `Important`, `Must-have`) and a 120-character fridge note.
  - Saved directly to Supabase `public.profiles` (`stickers` and `note`) with auto-save (1-second debounce) and status feedback.
  - Blocks phone numbers and `@handles` inside the fridge note to prevent accidental contact leaks.
- **Roommate Matching (`#/matches`):**
  - Ranks other active student profiles using a simple, explainable formula in `src/lib/matching.js`:
    - `score = round((shared stickers / larger sticker count) * 100)`
    - Dealbreaker check scores `0` if both students differ in a dealbreaker section (e.g. `smoking`).
  - Displays `"Why you match"` chips for shared stickers, must-have difference notices, their stickers, and their fridge note.
- **Mutual-Consent Connect Requests & Contact Unlock (`#/requests`):**
  - Send a connect request from any match card (`public.connections`).
  - Receivers see pending requests and can **Accept** or **Decline**.
  - Phone numbers live only in `public.contacts` (editable from `#/profile`). Row Level Security ensures a phone number is returned **only** to the owner or an accepted connection — otherwise the UI shows `"Contact hidden until you both agree"`.
- **Additional Demo Features (localStorage / demo data):**
  - Room & PG listings with filters, OpenStreetMap reference map (optional Google Maps live routes/nearby places), student ratings/comments, expense splitter, compare tray, saved items, and household tools.

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Backend / Database / Auth:** Supabase (PostgreSQL, Row Level Security, Triggers, Auth)
- **Deployment:** Vercel

## Local Setup

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/Harshidha-Raja/pairadox.git
   cd pairadox
   npm install
   ```
   *(On Windows PowerShell if `npm.ps1` is blocked, use `npm.cmd`.)*

2. Copy `.env.example` to `.env` and fill in your Supabase project values (public URL + publishable/anon key only — **never** use a secret or `service_role` key in the frontend):
   ```env
   VITE_SUPABASE_URL=
   VITE_SUPABASE_ANON_KEY=
   ```

3. Optional Google Maps keys (in `.env.local`; the app falls back to OpenStreetMap without them):
   ```env
   VITE_GOOGLE_MAPS_API_KEY=
   VITE_GOOGLE_MAP_ID=
   ```

4. Database setup — run the SQL migrations in your Supabase SQL Editor (in order):
   - `supabase/migrations/001_initial_schema.sql` (`profiles` table, RLS, `handle_new_user()`, `enforce_srm_email()`)
   - `supabase/migrations/002_connections_and_contacts.sql` (`connections` and `contacts` tables with RLS policies)

5. Supabase Authentication settings:
   - Enable **Email** provider with **Confirm email** turned **on**.
   - In **Authentication → URL Configuration**, set your Site URL and add both `http://localhost:5173` and your Vercel URL to Redirect URLs.

6. Start the dev server:
   ```bash
   npm run dev
   ```

## Environment Variable Names

Never commit `.env`, `.env.local`, or secret values. Configure these names in `.env` (local) and **Vercel → Project Settings → Environment Variables** (production/preview):

- `VITE_SUPABASE_URL` *(required)*
- `VITE_SUPABASE_ANON_KEY` *(required — publishable/anon client key only)*
- `VITE_GOOGLE_MAPS_API_KEY` *(optional)*
- `VITE_GOOGLE_MAP_ID` *(optional)*

## Google Maps, Data & Privacy Notes

- Without `VITE_GOOGLE_MAPS_API_KEY`, rooms show an embedded OpenStreetMap reference pin centered on public landmarks (Kattankulathur, Potheri, Guduvanchery, Urapakkam stations, and SRMIST).
- For live routes, hours, and reviews inside Pairadox, enable **Maps JavaScript API**, **Places API (New)**, and **Routes API** with origin-restricted browser keys.
- Sample flats, room ratings, comments, and moderation flags are browser-local demo data. Keep real residential addresses out of listings and comments.
- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

## Screenshots

### Matches & "Why You Match" Chips
Shows real Supabase profiles ranked by shared stickers, with match percentage, shared `"Why you match"` chips, and full sticker lists.

![Matches overview showing ranked student profiles and Why You Match chips](docs/screenshots/matches-overview.png)

### Mutual-Consent Contact Unlock
On an accepted connection (**Connected**), the other student's phone number unlocks from `public.contacts` via Row Level Security. On a pending request (**Request sent**), the contact stays locked behind `"Contact hidden until you both agree"`.

![Accepted connection showing unlocked phone (redacted for privacy) alongside a pending request with contact hidden](docs/screenshots/matches-contact-unlock.png)

*(The phone number in the screenshot above is redacted before publishing to GitHub to protect student privacy.)*

## Demo Login

- Sign up with any `@srmist.edu.in` email address and confirm via email to test the live auth, sticker board, matching, and connect-request flows.
- No passwords or credentials are stored in this repository.

## Team Contributions

- **Harshidha Raja**
  - Supabase project setup, schema migrations (`001_initial_schema.sql`, `002_connections_and_contacts.sql`), RLS policies, and auth triggers (`handle_new_user()`, `enforce_srm_email()`).
  - SRM-verified authentication (`AuthPage`, `AuthContext`, `authHelpers`, `ProtectedRoute`, `ErrorBoundary`, logout flow).
  - Saving sticker board answers, importance levels, and fridge notes (with phone/`@handle` privacy filter) to `public.profiles`.
  - Explainable matching (`src/lib/matching.js`, `MatchesPage`), mutual-consent connect requests & contact unlock (`src/lib/connections.js`, `RequestsPage`, `PrivateContactCard`), Vercel deployment, and README.
- **Sanjay**
  - Core Pairadox frontend architecture, Cherry Cola & Sticky Notes themes, and responsive UI.
  - Interactive sticker-fridge lifestyle quiz (step-by-step progression, flying sticker animations, hover effects).
  - Swipeable roommate discovery deck, smart search, comparison view, dashboard, and living-together UI.
  - Rooms & PG listings, interactive maps (OpenStreetMap + optional Google Maps), full-screen map view, campus commute calculator, nearby amenities, student ratings, and comments.
