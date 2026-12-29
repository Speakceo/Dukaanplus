# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary user: **shop owners** at neighbourhood businesses (cafés, salons, clinics, gyms, retail) standing at a physical counter. Job: turn a walk-in into a returning customer without an app download, hardware kit, or loyalty consultant.

Secondary: **customers** who scan a counter QR with the phone camera, keep stamps/points/memberships in one wallet, and redeem at the counter.

Tertiary: **partners/resellers** who onboard merchants; **platform admins** who operate the multi-tenant system.

## Product Purpose

DUKAAN+ is a multi-tenant loyalty, digital wallet, and engagement platform. A merchant prints or displays one QR; a customer scans once; every later visit earns and redeems in the same wallet. Success for this redesign: a shop owner understands in the first five seconds that **scan at the counter → customers come back**, and can start a live programme in about ten minutes.

## Positioning

One phone-camera scan at the counter is the whole join. No customer app store install. One customer wallet across every participating business. Merchant SaaS (loyalty rules, campaigns, geofencing, AI win-back, billing) sits behind that same scan. Neighbouring punch-card or points apps cannot truthfully claim “camera scan, no download, one wallet, every shop” as a single motion.

## Operating Context

- Counter: printed QR, tablet QR, or DUKAAN+ counter scan of the customer’s wallet QR.
- Customer: browser PWA; optional home-screen install; optional Apple/Google Wallet passes.
- Merchant: desktop dashboard plus counter mode; onboarding wizard; WhatsApp/email/push campaigns.
- Auth: phone-first (India); roles merchant_owner, customer, partner, admin.
- Routing: hash routes in a Vite SPA (`#/`, `#/app/merchant`, `#/app/wallet`).
- Scene: bright shop interiors, busy counters, Hindi/English mixed speech; India-first (Bengaluru legal entity in current copy).

## Capabilities and Constraints

Confirmed in the running product:

- Public marketing site, customer wallet PWA, merchant dashboard, partner portal, super admin.
- Loyalty programmes, stamp cards, points ledger, rewards, redemptions, QR join/verify, campaigns, geofences, branches, staff, subscriptions, partner commissions.
- Supabase Postgres with RLS; edge functions `loyalty-webhook`, `qr-verify`, `wallet-pass`.
- Working behaviour, data model, and routes must keep functioning.

User-confirmed (2026-12-28 redesign):

- Primary story is merchant: scan → return visit.
- Visual identity, narrative, and motion may all change (full takeover). Product behaviour stays.
- Third “wrong feel” option was answered as Other with no extra text — treated as unspecified; do not invent extra bans.

Open / must not fabricate:

- Live customer counts, revenue, retention percentages, named logos, and testimonials in the current homepage are **not verified evidence**. Do not present them as facts unless replaced with labeled synthetic demo or removed.
- WhatsApp Business API and Apple/Google Wallet are product capabilities in copy; do not invent partner logos or certification marks.

## Brand Commitments

- Product name in the running app: **DUKAAN+** (wordmark currently “Dukaan+” with plus accent). Legal: DUKAAN+ Technologies Pvt. Ltd.
- User authorized a full visual + narrative takeover; mint/navy and Plus Jakarta are **not** pinned.
- Craft bar (2026-12-28): [druto.in](https://druto.in/) — cream paper marketing, editorial serif display, shop-floor photography, QR stand overlapping a physical loyalty card, industry ticker, merchant-first scan story. Craft and UX pace only; do not copy Druto’s burgundy identity, stamp-only product, photos, or claims.
- Voice: trustworthy, shop-floor, India-first; no invented social proof.
- Stack stays: React 18 + TypeScript + Vite + Tailwind + lucide-react + Supabase. No extra UI kits unless required.

## Evidence on Hand

- Live interactive demo route `#/qr-demo` and `PhoneShowcase` (synthetic Brew & Co card).
- Product photos in `public/` (hero café scan, salon owner, counter QR) — real-looking assets, not third-party case studies.
- No verified customer logos, quotes, or metrics on hand.

## Product Principles

1. **The counter is the product.** Every surface should make the scan-and-return loop obvious.
2. **No download is the differentiator.** Never bury it; never pretend there is a store app.
3. **Merchant first, customer as proof.** Marketing converts shop owners; the wallet is the demonstration.
4. **Do not invent proof.** Demo data is labeled; commercial claims stay uninventable.
5. **Operate as well as persuade.** Pretty marketing that slows the dashboard or wallet is a failure.

## Accessibility & Inclusion

Web, WCAG AA as the floor. Touch targets for counter and wallet (thumbs, bright shops). Respect `prefers-reduced-motion`. Phone-first auth must remain usable. English UI today; India numbering (`en-IN`) where amounts appear.
