# DotaFolio — Dota 2 Squad Wrapped & Salt-O-Meter

> **Live Demo (GitHub Pages):** [https://pakwaf.github.io/dotafolio/](https://pakwaf.github.io/dotafolio/)

**DotaFolio** is a 100% client-side web application styled after the official Dota 2 Armory & Aegis aesthetic. It generates an instant **Squad Wrapped** profile card and **True Salt-O-Meter** all-chat breakdown for any public Dota 2 player directly from the public **OpenDota API** — no login and no API key required.

## Features

- **Instant Player Search & Pro Profiles**:
  - Search by Steam persona name (`/search`) with rich suggestions (avatar, display name, last match activity) or enter a numeric **Steam ID32** directly.
  - 4 **Try a Pro Profile** quick-load buttons fetched dynamically from `/proPlayers`.
- **Dota 2 Armory Card & Identity Analytics**:
  - **Profile Header**: Steam avatar, player name, engraved two-part **Dota Archetype** stamp (combining match volume, pool concentration, dominant role/attribute, and salt temperament), custom SVG **Rank Medal Crest** converted from `rank_tier`, subtle Aegis watermark, global winrate, total matches, chronological last 10 match pills (`Latest` highlighted), and active streak.
  - **Hero Pool DNA**: weighted dominant attribute badge (`STR`, `AGI`, `INT`, `UNI`) and pool concentration profile (*Hero Spammer*, *Focused Pool*, *Versatile Pool*, *Oceanic Pool*) integrated directly inside the matches KPI.
  - **Top 3 Signature Heroes**: official 16:9 horizontal hero portraits with automatic CDN/CORS fallback, full localized hero names, and 5 color-matched performance tiers (*Guilty Pleasure*, *Coinflip Pick*, *Battle-Tested*, *Pocket Weapon*, *Signature Threat*).
  - **Adaptive Bayesian Squad Radar**: dynamically scales the minimum duo match threshold (`max(5, min(20, floor(totalMatches * 0.005)))`, falling back cleanly to `5` or `2`) and ranks **Secret Carry** vs **Cursed Duo** using Bayesian-smoothed winrates `(with_win + 2.5) / (with_games + 5)` while displaying true raw duo winrates — plus a **Lone Wolf** fallback for solo players.
- **True Salt-O-Meter & Radio Silence Fallback**:
  - **Reflexive GG Exclusion**: strips reflexive `gg` / `ggwp` from the Fair-Play score (displaying the excluded count as a wink stat) and uses refined Fair-Play vs Salty/Passive-Aggressive dictionaries with 5 temperament ranks (*Zen Monk*, *Honorable Player*, *Getting Spicy*, *Tilted Veteran*, *Certified Salt Mine*) plus a dedicated *Silent GG-Only* state.
  - **Personality-Filtered Word Cloud**: removes generic Dota/English chatter so the top 15 words genuinely reflect player personality.
  - **Smart Unparsed Fallback**: displays **Radio Silence (No Parsed All-Chat)** with a **Playstyle Archetype** derived from recent match KDA, duration, and deaths when fewer than 3 usable parsed words exist.
- **Faction Themes & 1-Click Share (Copy Image + PNG Export)**:
  - **Faction Theme Switcher** (*Dire*, *Radiant*, *Aegis*) outside the card that live-updates card borders, glow, watermark, and exported PNGs.
  - **Copy Image for Discord** (`toBlob` + `navigator.clipboard.write`) alongside **Download DotaFolio (PNG)** (`toPng`, `pixelRatio: 2`, uncropped zero-margin frame, individual image Data-URL pre-inlining).

## OpenDota Caching & Rate Limit Handling

The public OpenDota API allows roughly 60 requests/minute without an API key. To stay well within quota and keep navigation fast:

- **`localStorage` TTL Caching**:
  - **24 hours** for static reference endpoints (`/heroStats`, `/proPlayers`).
  - **15 minutes** per `account_id` for player bundles (`/players/{id}`, `/wl`, `/heroes`, `/peers`, `/recentMatches`, `/wordcloud`).
- **Refresh Data Button**: bypasses the local 15-minute cache (`forceRefresh`) to fetch fresh data on demand.
- **Graceful Error States**:
  - Dedicated **HTTP 429** rate-limit banner prompting the user to wait briefly.
  - Automatic detection of private/empty profiles with instructions to enable **"Expose Public Match Data"** in Dota 2 (*Settings → Social*).

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Lucide React** (icons)
- **html-to-image** (2× PNG download & clipboard copy)
- **Typography**: `Cinzel` (epic Dota-inspired display headings) + `Barlow` / `Inter` (tabular-nums stats & UI)

## Local Development

```bash
git clone https://github.com/Pakwaf/dotafolio.git
cd dotafolio
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```
