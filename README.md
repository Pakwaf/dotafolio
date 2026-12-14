# DotaFolio — Dota 2 Squad Wrapped & Salt-O-Meter

> **Live Demo (GitHub Pages):** [https://pakwaf.github.io/dotafolio/](https://pakwaf.github.io/dotafolio/)

**DotaFolio** is a 100% client-side web application styled after the official Dota 2 Armory & Aegis aesthetic. It generates an instant **Squad Wrapped** profile card and **Salt-O-Meter** all-chat breakdown for any public Dota 2 player directly from the public **OpenDota API** — no login and no API key required.

## Features

- **Instant Player Search & Pro Profiles**:
  - Search by Steam persona name (`/search`) with rich suggestions (avatar, display name, last match activity) or enter a numeric **Steam ID32** directly.
  - 4 **Try a Pro Profile** quick-load buttons fetched dynamically from `/proPlayers`.
- **Dota 2 Armory-Inspired DotaFolio Card**:
  - **Profile Header**: Steam avatar (with forged initials fallback), player name, medal badge converted from `rank_tier` (e.g. `62` → `Ancient II`, `80` → `Immortal`, `null` → `Unranked`), global winrate, total matches, last 10 match pills (`W`/`L`), and current win/loss streak.
  - **Top 3 Signature Heroes**: official 16:9 horizontal hero portraits (Cloudflare + Akamai + CORS-safe fallback chain), localized hero names without awkward truncation, match count, winrate, and performance badges (*Signature Threat*, *Reliable Pick*, *Guilty Pleasure*).
  - **Squad Radar (Peers)**: highlights your **Secret Carry** (highest duo winrate) and **Cursed Duo** (lowest duo winrate) among allies with `5+` matches together (gracefully relaxing to `2+`), or displays a **Lone Wolf** card for solo-queue warriors.
- **Salt-O-Meter & Radio Silence Fallback**:
  - **All-Chat Word Cloud** (`my_word_counts`) filtering out common stopwords while preserving short gaming terms (`gg`, `wp`, `ez`, `ff`, `ty`, `gl`, `hf`, `bg`).
  - **Dota-Style Fair-Play vs Salty Gauge (0–100%)** with automatic temperament rank (*Zen Monk*, *Honorable Player*, *Getting Spicy*, *Certified Salt Mine*) and word counters.
  - **Smart Unparsed Fallback**: if a player has fewer than 3 usable parsed all-chat words, displays **Radio Silence (No Parsed All-Chat)** along with a **Playstyle Archetype** (*Late-Game Grinder*, *Brawler*, *Ghost*, *Playmaker*, *Tempo Crusher*, etc.) derived from recent match KDA, average duration, and average deaths.
- **Uncropped 2× Retina PNG Export (CORS-Safe)**:
  - One-click download (`dotafolio-{player}.png`) captured from a dedicated zero-margin export frame with `pixelRatio: 2` and explicit `scrollWidth × scrollHeight` bounds so no border or text is ever clipped.
  - Pre-inlines each accessible avatar and hero portrait individually into Data URLs before rendering, replacing only truly unreachable images with forged gold/obsidian badges.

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
- **html-to-image** (2× PNG card export)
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
