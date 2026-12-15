# Darbar Auctions

A complete **frontend-only prototype of an Indian fine-art & collectibles auction house** — public marketplace, bidder dashboard, seller studio and an operations-grade admin console. Built with Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS v4, zustand and recharts.

All data is mock data seeded in the browser and persisted to `localStorage`, so every action (bidding, publishing lots, resolving disputes, editing the CMS, changing settings…) behaves like a real product with **zero backend**.

---

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
# or
npm run build && npm run start
npm run typecheck  # tsc --noEmit
```

## Demo accounts

Password for every account: **`demo1234`**

| Role | Email | Lands on |
| --- | --- | --- |
| Super Admin | `admin@auctiondemo.com` | `/admin` |
| Admin · Operations | `manager@auctiondemo.com` | `/admin` |
| Auction Manager | `curator@auctiondemo.com` | `/admin` |
| Seller | `seller@auctiondemo.com` | `/seller` |
| Registered Bidder | `user@auctiondemo.com` | `/user` |

A floating **demo switcher** lets you hop between identities instantly, and the admin **Settings → Demo & maintenance** panel can reset all data back to the seed.

## What is in the prototype

### Public site (`/`)
- Homepage with CMS-driven hero banners, featured lots, categories, closing-soon strip, most-watched ranking, editorial sections and newsletter signup
- Catalogue `/auctions` with category / status / price filters, search, sort and pagination
- Lot detail `/auction/[id]` — image gallery + zoom, live countdown, bid history, bid panel with increment rules and anti-sniping, seller info, condition & shipping details
- CMS pages `/p/[slug]`, About, FAQ, How it works, Contact (creates real support tickets), Terms, Privacy
- Login / Register (zod-validated forms, one-click demo login)

### Bidder dashboard (`/user`)
Overview with KPIs & activity chart, Active bids, Bid history, Won lots / Lost lots, Watchlist, Payments & escrow orders, Notifications, Profile, Settings.

### Seller studio (`/seller`)
Overview, My lots (full auction form with gallery picker), Requests (submit lots for review, track status), Bids on my lots, Earnings, Commissions, Products (buy-now inventory), Notifications, Profile, Settings.

### Admin console (`/admin`)
- **Overview** — revenue, GMV, active bidders, bids, live/upcoming/pending payments, 12-month trend charts, category mix, recent activity
- **Saleroom** — Auctions, Requests (review/approve/convert to lot), Bids ledger (retract), Categories, Products
- **People** — Users (suspend/reactivate/add), Admins & permissions, Roles (28 permissions, editable matrix), Sellers (verify/reject), Support desk
- **Commerce** — Payments (transactions, refunds, payouts), Orders (fulfilment pipeline), Disputes (notes + verdicts), Commissions (per-seller ledger + CSV)
- **Content** — CMS: home banners, featured lots, homepage section ordering, static pages, FAQs, announcements
- **System** — Reports & analytics (six CSV exports), Audit logs (auto-recorded for every admin action), Notifications, Settings (7 sections: general, branding, locale, auction, notifications, payments, email) + reset demo

### Roles & access
Staff permissions are enforced in the UI: navigation and actions are gated by the 28-permission matrix (`RoleGuard` + `hasPermission`), with Super Admin bypassing all checks.

## Architecture

```
src/
  app/
    (site)/        public marketplace + auth
    user/          bidder dashboard
    seller/        seller studio
    admin/         admin console
  components/
    ui/            design-system primitives (button, dialog, select, tabs, …)
    shared/        SmartImage, Avatar, Countdown, PageHeader, EmptyState, Logo
    layout/        SiteShell, DashboardShell, DemoSwitcher
    dashboards/    MetricCard, Panel, FilterChips, usePaged/Pager, notifications board
    charts/        recharts wrappers (AreaTrendChart, BarsChart, LinesChart, DonutChart)
    forms/         auction form + gallery picker
    auction/       bid panel
    marketplace/   auction card
  hooks/           useCurrentActor, hasPermission, useCurrency, useAuction, …
  lib/
    constants.ts   site config, 28 permissions, demo identities
    mock-data/     6 staff, 13 sellers, users, 10 categories, 53 auction seeds, roles, CMS, audit seeds
    utils.ts       formatMoney / formatDate / CURRENCIES / helpers
  store/useAppStore.ts   zustand + persist store — the whole "backend"
  types/index.ts
public/images/     159 locally generated lot artworks + hero imagery
scripts/gen-art.mjs procedural artwork generator
```

### Design
Deliberately **not** a generic template: a navy-ink + auction-gold + paper palette, Playfair Display for display type with Inter for UI, tabular numerals for prices, editorial rules and generous spacing — evoking a printed saleroom catalogue.

### Artwork
All 159 lot images and hero visuals are generated locally with `scripts/gen-art.mjs` (SVG → JPEG via `@resvg/resvg-js`), so the prototype ships with no remote image dependencies. Regenerate with `node scripts/gen-art.mjs`.

## Notes
- No backend, database or API calls — state lives in `localStorage` under `darbar-auctions-state-v1`.
- Responsive from mobile to wide desktop; respects `prefers-reduced-motion`; custom 404 and error boundaries.
- Currency conversion is display-only, driven by Settings → Locale.
"# auction-demo" 
