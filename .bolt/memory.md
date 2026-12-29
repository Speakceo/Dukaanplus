# Project memory

## Product intent & audience

- Multi-tenant customer loyalty, digital wallet, and engagement ecosystem (brand: DUKAAN+ / Dukaan+)
- Core features: Apple/Google Wallet integration, geofencing, AI automation, merchant dashboards
- Audiences: end customers (wallet holders), merchants/businesses (dashboards, campaigns), partners (integrations)
- Public marketing pages: Home, HowItWorks, ForCustomers, ForBusinesses, Industries, Partners, Pricing, Contact, Help, Legal
- App/dashboard pages: merchant campaigns, wallet scan, notifications

## Brand personality & voice

- Professional, production-grade, polished — "beautiful, not cookie cutter"
- Trust-oriented (loyalty/payments context); avoid fabricated social proof or invented stats
- Brand name is consistently uppercase "DUKAAN+" everywhere, including the wordmark (no lowercase logo text)
- Trial-focused CTA wording, softened/frictionless tone

## Visual design & UX direction

- **Brand mark (unified)**: mint gradient tile with navy "D+", identical on light and dark across marketing site, customer wallet, and merchant dashboard; favicon matches the same tile (installed app icon consistency)
- **Wordmark**: uppercase "Dukaan+" with mint plus accent
- **Header patterns**: nav highlights the current section (active state); customer wallet header uses a round avatar chip with the customer's initial opening an account menu — not a generic hamburger/menu icon
- **Homepage hero (established pattern)**: product-led, not photo-led — live interactive-style customer wallet preview (phone presentation with scan + reward feedback) in the first viewport; compact wallet preview variant on mobile, full presentation on desktop; explicit dual audience paths (customer vs merchant) with clear "start free" primary CTA and visible trust details
- **Spacing rhythm system** in CSS: `section-hero` (most generous), `section-pad` (standard), `section-tight` (dense content)
- **Card density**: `p-5` small grid items, `p-6` feature cards, `p-7` hero-level cards; `card-hover` transitions shadow + border with exponential ease-out
- **Content grouping**: `heading-gap` tightens headings to content; feature lists `space-y-2.5`; icon-to-heading `mb-3`/`mb-4`; grids `gap-4`/`gap-5`
- **Subpage heroes**: `py-16 lg:py-24`; heading-to-paragraph `mt-3`/`mt-4`
- **Reading measure**: `container-narrow` (`max-w-4xl`) for long-form pages (HowItWorks, ForBusinesses, Help)
- **Responsive stats bar**: `gap-6` mobile / `gap-8` desktop
- Palette: mint (accent) + navy (primary dark) as core brand colors
- Stack: Vite + React + Tailwind CSS + Lucide React icons; `@/` path alias → `src/` (global authoring rules live in `.bolt/prompt`)
- Quality gate: `impeccable` design detector (github.com/pbakaus/impeccable) — target zero findings

## Decisions, constraints & rationale

- No UI theme/icon packages beyond Lucide React unless explicitly requested
- Logo tile must be visually identical in all contexts (light/dark backgrounds) to avoid brand inconsistency
- Browser tab icon (favicon) kept in sync with app logo for install-icon continuity
- No decorative "trusted by" logos or fabricated proof in the hero — replace with product promises to keep messaging trustworthy
- Apostrophes in JSX text content: leave unescaped; in single-quoted JS string literals: use double quotes to avoid escaping
- Build must pass cleanly before considering work complete
- Run impeccable detector after visual changes; fix all findings
- If screenshot validation is unavailable, verify responsive markup directly by review
- No active design-tool restrictions currently in effect (previous restriction cleared via reset)

## Open questions & assumptions

- Multi-tenancy architecture (data isolation, tenant onboarding) not yet detailed
- Specific AI automation features and geofencing use cases undefined
- Auth/authz approach (merchant vs customer vs partner) unspecified; authentication credentials belong only in secure storage, never in memory
- Backend/API layer and wallet pass generation pipeline not yet discussed
- Partner integration model unclear
- Definitive brand color tokens (exact mint/navy hex values) not yet codified as design tokens