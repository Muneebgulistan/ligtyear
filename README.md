<div align="center">

<img src="./og-image.png" alt="Yearlight visual year planner" width="760" />

# Yearlight

**A visual planner for a more intentional 2027.**

See the whole year, place goals where they fit, and track your progress across life areas.

[Visit Yearlight](https://www.yearlight.online/) · [Explore the code](https://github.com/Muneebgulistan/ligtyear)

</div>

---

## Overview

Yearlight brings annual goal planning into a twelve-month visual workspace. The Year Wall helps users see how goals are distributed throughout the year, while the tracker summarizes progress and highlights crowded months.

## Features

- **12-month Year Wall** — Organize goals by month in a visual layout.
- **Goal tracker** — Create goals, mark progress, and view year completion.
- **Life areas** — Group goals across health, career, money, learning, and life.
- **Monthly balance** — Spot months with too many goals.
- **Quarterly check-ins** — Plan recurring moments to review the year.
- **Cloud sync** — Use Supabase-backed accounts and saved plans, with local storage support.
- **Plan upgrades** — The interface includes Solo, Plus, and Crew plan options with PayPal integration.

## Getting started

### Prerequisites

- Node.js and npm
- A Supabase project for account and cloud features
- A Vercel project or compatible environment for the API route

### Run locally

```bash
git clone https://github.com/Muneebgulistan/ligtyear.git
cd ligtyear
npm install
```

The frontend consists of HTML pages. Serve the project through a local development environment that supports the `/api/config` route, such as Vercel's local development environment. Open the site root for the landing page and `/app.html` for the planner.

### Configuration

The API route reads these environment variables from the hosting environment.

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |
| `PAYPAL_CLIENT_ID` | PayPal client ID |
| `PAYPAL_PLAN_PLUS` | PayPal plan identifier for Plus |
| `PAYPAL_PLAN_CREW` | PayPal plan identifier for Crew |

The database migration is in `supabase/migrations/`. Apply it to your Supabase project when preparing the cloud-backed workspace.

## Project structure

```text
.
├── index.html          # Landing page
├── app.html            # Planner and analytics workspace
├── admin-dashboard.html # Local CSV reporting dashboard
├── api/
│   └── config.js       # Runtime configuration endpoint
├── supabase/
│   ├── config.jsonc    # Supabase local configuration
│   └── migrations/     # Database schema migrations
├── privacy.html        # Privacy page
├── terms.html          # Terms page
├── og-image.png        # Social preview image
└── package.json        # Project dependencies
```

## Business reporting

Open `admin-dashboard.html` in a browser to use the local reporting dashboard. Select **Load sample data** for a preview, or import CSV exports from Google Analytics and PayPal.

1. Export daily traffic totals with a date and sessions column. Users and traffic source are optional.
2. Export payment transactions with date, gross amount, and status columns. Currency and plan are optional.
3. Match the columns in the dashboard and select **Import traffic** or **Import payments**.
4. Use the period and currency selectors to review the reports.

Reports are processed in the browser and cleared on refresh. The dashboard does not connect to Google Analytics or PayPal automatically. Gross totals include rows with completed, complete, paid, succeeded, or success status. They exclude fees and do not subtract refunds. User counts summed across rows may include repeat visitors.

## Technology

| Layer | Technology |
| --- | --- |
| Interface | HTML, CSS, JavaScript |
| Accounts and data | Supabase |
| Payments | PayPal |
| Hosting integration | Vercel-style API routes |

## Project status

Yearlight currently focuses on planning for 2027. The repository includes the landing page, planner, configuration endpoint, and Supabase migration.

---

<div align="center">

**Yearlight** · [yearlight.online](https://www.yearlight.online/)

</div>
