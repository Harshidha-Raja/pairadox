# Pairadox

Find compatible student roommates, shared flats, and PG accommodation around SRM IST (Kattankulathur, Potheri, Guduvanchery, and Urapakkam).

**Live site:** https://pairadox-lake.vercel.app

## Problem Statement

Students moving off campus around SRM Kattankulathur face two linked decisions at once: **where to live** and **who to live with** — and current tools handle neither well together.

- **Scattered, unreliable listings:** Flats, shared rooms, and PGs are buried across WhatsApp groups and informal brokers, often missing clear rent per person, deposits, photos, location, or real availability.
- **Roommate mismatch after moving in:** Living together depends on daily habits (sleep, cleanliness, noise, food, guests, study, expenses). Most pairings happen after quick chats or guesswork, so clashes show up only when shifting deposits and moving again is costly and stressful.
- **No single place connects both:** Property sites ignore compatibility, while student group chats offer no structured matching or privacy controls — forcing students to juggle apps and share phone numbers publicly.

**Pairadox** fixes both in one student-only platform: `@srmist.edu.in`-verified accounts, an interactive sticker-fridge lifestyle quiz, explainable match scores, mutual-consent connections (phone numbers stay hidden until both accept), live chat, and centralized room and flat listings.

## Features

- **SRM-Verified Authentication (Supabase Auth):**
  - Sign up with display name, `@srmist.edu.in` email (checked on both frontend and database trigger), and password (min 8 chars).
  - Email confirmation required before login (`signInWithPassword`), friendly errors for wrong domain, wrong password, and unconfirmed email.
  - Persistent sessions (`getSession` + `onAuthStateChange`), logout, and protected routes for the sticker board, matches, and connect requests.
- **Sticker Board Lifestyle Quiz (`#/quiz`):**
  - 15 lifestyle questions with importance levels (`Flexible`, `Important`, `Must-have`) and a 120-character fridge note.
  - Saved directly to Supabase `public.profiles` (`stickers` and `note`) with auto-save (1-second debounce) and status feedback.
  - Blocks phone numbers and `@handles` inside the fridge note to prevent accidental contact leaks.
- **Roommate Matching (`#/matches`):**
  - Compatibility is calculated using shared lifestyle stickers
  and the importance assigned to each preference.
  - Base score = (Shared stickers / Larger sticker count) × 100
  - Flexible differences carry no additional penalty.
  - Important differences deduct 8 points.
  - Must-have differences deduct 35 points.
  - Opposite must-have preferences result in 0% compatibility.
  - The final score cannot fall below zero.
- **Mutual-Consent Connect Requests & Contact Unlock (`#/requests`):**
  - Send a connect request from any match card (`public.connections`).
  - Receivers see pending requests and can **Accept** or **Decline**.
  - Phone numbers live only in `public.contacts` (editable from `#/profile`). Row Level Security ensures a phone number is returned **only** to the owner or an accepted connection — otherwise the UI shows `"Contact hidden until you both agree"`.
- **Additional Demo Features (localStorage / demo data):**
  - Room & PG listings with filters, OpenStreetMap reference map (optional Google Maps live routes/nearby places), expense splitter, compare tray, saved items, and household tools.
- Optional background music with seamless playback across pages.
- Direct messaging with listing owners after mutual connection.
- Automatic campus distance calculation and nearby essentials discovery.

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
   - `supabase/migrations/003_room_feedback.sql` — Student ratings, comments and helpful votes.
   - `supabase/migrations/004_avatars_chat_and_realtime.sql` — Profile pictures, real-time messaging and database subscriptions.
   - `supabase/migrations/005_profile_preferences.sql` — Gender preferences and spoken languages.
   - `supabase/migrations/006_accommodations.sql` — Accommodation listings and management.
   - `supabase/migrations/007_flats_pipeline_fields.sql` — Flat listing submission workflow.
   - `supabase/migrations/008_srm_room_vacancy_fields.sql` — Student room vacancy details.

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

## Maps, Data & Privacy

- Google Maps links are optional for accommodation listings.
- OpenStreetMap and Overpass API provide nearby amenities.
- Photon supports location lookup for named places.
- Distances are calculated using geographical coordinates.
- Google Maps provides external navigation and directions.
- Location results depend on available mapping data.
- Students are encouraged to share nearby public landmarks
  to protect their residential privacy.
- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

## Screenshots

### Matches & "Why You Match" Chips
Shows real Supabase profiles ranked by shared stickers, with match percentage, shared `"Why you match"` chips, and full sticker lists.

![Matches overview showing ranked student profiles and Why You Match chips](docs/screenshots/matches-overview.png)

### Mutual-Consent Contact Unlock
On an accepted connection (**Connected**), the other student's phone number unlocks from `public.contacts` via Row Level Security. On a pending request (**Request sent**), the contact stays locked behind `"Contact hidden until you both agree"`.

![Accepted connection showing unlocked phone (redacted for privacy) alongside a pending request with contact hidden](docs/screenshots/matches-contact-unlock.png)

*(The phone number in the screenshot above is redacted before publishing to GitHub to protect student privacy.)*

## Application Walkthrough

### 1. Interactive Lifestyle Quiz

Finding a compatible roommate begins with understanding everyday
habits. Pairadox turns a traditional questionnaire into an
interactive experience where students answer 15 lifestyle
questions using illustrated stickers that land on a virtual fridge.

Students can specify how important each preference is,
covering sleep schedules, cleanliness, food preferences,
study routines and household expectations.

![Interactive Lifestyle Quiz](docs/screenshots/lifestyle-quiz.webp.png)

### 2. Smart Roommate Discovery

Students can discover potential roommates based on compatibility,
budget, location, accommodation requirements and gender preferences.

Interactive profile cards display shared lifestyle stickers,
compatibility percentages and personal introductions, helping
students make informed decisions before connecting.

![Roommate Discovery](docs/screenshots/roommate-discovery.webp.png)

### 3. Rooms and PG Finder

A centralised accommodation search platform that helps students
explore flats, shared apartments and paying guest accommodations
around their campus.

Students can filter listings by monthly rent, locality, room type,
available beds and amenities such as Wi-Fi, air conditioning
and kitchen access.

![Rooms and PG Finder](docs/screenshots/room-finder.webp.png)

### 4. Interactive Maps and Campus Connectivity

Students can optionally provide a Google Maps link while
posting their accommodation listing.

Pairadox automatically calculates the straight-line distance
from SRM Kattankulathur and identifies nearby essentials
within a 2 km radius.

- Pharmacies and hospitals
- Restaurants and grocery stores
- ATMs and hotels
- Google Maps directions

When a Google Maps link is unavailable, Pairadox clearly
indicates that location information has not been submitted,
preventing misleading distance estimates.

![Maps and Campus Connectivity](docs/screenshots/maps-commute.webp.png)

### 5. Student Reviews and Safety Awareness

Students can independently rate accommodation across three
important categories — food quality, hygiene and safety.

A shared commenting system allows students to exchange
first-hand experiences and practical advice. Emergency and
anti-ragging resources are also accessible within the interface.

![Student Ratings and Reviews](docs/screenshots/room-reviews.webp.png)

### 6. Responsive Mobile Experience

The lifestyle quiz adapts to smaller screens through a compact
sticker fridge that displays all 15 lifestyle choices alongside
touch-friendly controls.

Students can review their selections, undo answers, expand
the fridge and navigate questions individually without
compromising the interactive experience.

<img src="docs/screenshots/mobile-fridge.webp.jpeg" width="320" alt="Mobile Sticker Fridge">

### 7. Personalised Student Profiles

Students can build their profiles through a guided onboarding
process covering personal details, academic information,
accommodation preferences, budget and interests.

Multiple spoken languages can be selected to help students
identify potential roommates with whom they can communicate
comfortably. Contact information remains private until a
connection is mutually accepted.

![Student Profile](docs/screenshots/profile.webp.png)

### 8. Real-Time Communication

Pairadox enables students who have mutually accepted connection
requests to communicate through an integrated real-time
messaging system powered by Supabase.

Students can discuss rent, accommodation availability,
household expectations and move-in arrangements before
making a decision.

![Real-Time Chat](docs/screenshots/live-chat.webp.png)

### 9. Side-by-Side Roommate Comparison

Choosing between multiple potential roommates can be difficult.
Pairadox allows students to compare up to three profiles
side by side.

The comparison highlights differences in monthly budgets,
estimated rent, commute, cleanliness, sleep schedules,
study routines and other lifestyle preferences.

This helps students understand where their expectations align
and which differences may require further discussion.

![Roommate Comparison](docs/screenshots/roommate-comparison.webp.png)

### 10. Multilingual Interface and Adaptive Themes

Pairadox supports English and Hindi, allowing students to
navigate the platform in their preferred language.

Two visual themes, Cherry Cola for dark mode and Sticky Notes
for light mode, provide a personalised experience while
maintaining a consistent visual identity.

![Hindi Interface and Light Mode](docs/screenshots/hindi-mode.webp.png)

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
  - Frontend architecture and responsive UI development.
  - Cherry Cola and Sticky Notes visual themes.
  - Interactive sticker-fridge lifestyle quiz and animations.
  - Roommate discovery, filtering and comparison interface.
  - Room listings, campus distance calculation and nearby essentials.
  - Student ratings, reviews and commenting interface.
  - English and Hindi interface support.
  - Background music and interactive sound controls.
  - Listing-to-chat navigation and frontend testing.

## Originality and Acknowledgements

Pairadox addresses student accommodation challenges identified through conversations with students about their experiences finding roommates, flats, and PG accommodation around SRM Kattankulathur.

Most tools treat this as a single-track problem — either a listing directory for rooms or an informal chat group for finding flatmates. Pairadox is neither just a property-listing site nor just a roommate quiz. Its originality lies in connecting those interdependent steps inside one student-focused platform:

- **Centralised accommodation discovery:** Brings student-posted room vacancies and invite-submitted, admin-reviewed flats into one searchable feed with filters, landmark-based map references, and student ratings and comments.
- **Interactive sticker-fridge lifestyle quiz:** Turns 15 everyday living habits (plus `Flexible`, `Important`, and `Must-have` weights) into a visual, tactile fridge board that students actually enjoy completing.
- **Explainable match percentages:** Shows *why* two students align or differ — including shared stickers and must-have conflicts — instead of hiding matching behind an opaque number.
- **Mutual-consent privacy by design:** Restricts student sign-up to `@srmist.edu.in` emails and protects phone numbers in Supabase via Row Level Security so contact details unlock only after both students accept a connection request.
- **Integrated post-match workflow:** Keeps live chat (unlocked upon connection), side-by-side comparison, and accommodation tools together in one place so students can move from discovery to a real decision without juggling scattered apps.

*(Note: Core auth, profiles, sticker storage, matching, connect requests, contact unlock, live chat, room feedback, and accommodation listings run on Supabase; selected helper views such as the expense splitter and household board currently remain local/demo tools.)*

### AI-Assisted Development

- Google Antigravity for frontend scaffolding and prototyping.
- ChatGPT and OpenAI Codex for implementation assistance,
  debugging, interface refinement and testing.
- AI-generated illustrations for selected lifestyle stickers.

### Technologies and External Resources

- React and Vite
- Tailwind CSS
- Lucide React
- Framer Motion
- Supabase
- OpenStreetMap
- Google Maps Platform
- Vercel

### Design Inspiration

Selected screenshots of Matchpod were used as visual
references during the early interface design process.

![MatchPod refrence-1](docs/screenshots/matchpod-ref1.jpeg)

![MatchPod refrence-2](docs/screenshots/matchpod-ref2.jpeg)

![MatchPod refrence-3](docs/screenshots/matchpod-ref3.jpeg)

![MatchPod refrence-4](docs/screenshots/matchpod-ref4.jpeg)

![MatchPod refrence-5](docs/screenshots/matchpod-ref5.jpeg)

![MatchPod refrence-6](docs/screenshots/matchpod-ref6.jpeg)

![MatchPod refrence-7](docs/screenshots/matchpod-ref7.jpeg)

Pairadox was developed around student accommodation
challenges at SRM, with features including the interactive
sticker fridge, roommate comparison, campus connectivity
and student-driven accommodation reviews.
