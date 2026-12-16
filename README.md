<div align="center">

# 🎮 Game Vault Hub

**A 100% Markdown-first visual game collection hub for Obsidian**

[![Version](https://img.shields.io/badge/version-1.0.0-e4a47e?style=flat-square)](./manifest.json)
[![Obsidian](https://img.shields.io/badge/Obsidian-1.7.0%2B-7c3aed?style=flat-square)](https://obsidian.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?style=flat-square)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square)](https://react.dev/)
[![Tests](https://img.shields.io/badge/unit%20tests-78%20passing-4ade80?style=flat-square)](#architecture--development)
[![Storage](https://img.shields.io/badge/storage-100%25%20Local%20Markdown-1a9fff?style=flat-square)](#vault-structure--yaml-schema)

**🇺🇸 English** · [🇧🇷 Português (BR)](./README.pt-BR.md)

</div>

> **Bilingual UI & Multi-Currency (`v1.0.0`):** Full native **English** and **Português (BR)** interface with automatic Obsidian language detection (`Auto` / `Português (BR)` / `English`) and selectable display currency (`Auto` / `BRL R$` / `USD $` / `EUR €`). Canonical YAML frontmatter keys remain 100% backward-compatible across vaults (with bilingual reading of English & Portuguese status/media values), and all RAWG genres follow the English standard (`Action`, `RPG`, `Horror`, etc.).

---

**Game Vault Hub** turns your local Obsidian vault into a Steam- and Backloggd-inspired personal game library — without lock-in, external databases, or proprietary formats. Every game, curated list, and annual retrospective is a clean **Markdown `.md` note with YAML frontmatter** that works natively with Obsidian's Graph View, Backlinks, Canvas, and Dataview.

## Table of Contents

- [Core Features](#core-features)
- [Installation & Quick Start](#installation--quick-start)
- [How to Use](#how-to-use)
  - [Command Palette Commands](#command-palette-commands)
  - [Keyboard Shortcuts](#keyboard-shortcuts)
- [External APIs & Integrations](#external-apis--integrations)
  - [API Comparison Overview](#api-comparison-overview)
  - [Setup Guides (RAWG, IGDB, SteamGridDB, Steam Web API)](#setup-guides)
  - [Privacy & Credentials Safety](#privacy--credentials-safety)
- [Vault Structure & YAML Schema](#vault-structure--yaml-schema)
  - [Recommended Folder Layout](#recommended-folder-layout)
  - [Game Note (`type: jogo`) Schema](#game-note-type-jogo-schema)
  - [Curated List (`type: lista`) & Retrospective (`type: retrospectiva`) Notes](#curated-list--retrospective-notes)
  - [Supported Console Families, Platforms & Statuses](#supported-console-families-platforms--statuses)
- [Plugin Settings (6 Tabs)](#plugin-settings-6-tabs)
- [Architecture & Development](#architecture--development)
- [Intentional Non-Goals](#intentional-non-goals)
- [Credits & API Attribution](#credits--api-attribution)

---

## Core Features

### 1. Steam-Style Showcase
- **Interactive Spotlight Hero:** Highlights what you are currently playing (with quick switching between active games), full-bleed hero artwork or automatic backdrop blur, and collection KPIs.
- **Editorial Shelves:**
  - **Playing Now** in 16:9 widescreen capsules.
  - **Most Played** in an asymmetric Top 5 Bento Podium + `#6–#10` strip.
  - **Recently Played** & **Recently Completed** dual editorial panel.
  - **Next from Backlog** (with shuffle picker) + **Explore by Genre** (visual genre tiles).
  - **My Lists & Rankings** (compact mosaic shelf shown automatically once you create your first list).
  - **Hall of Fame** (4×3 Steam Collector-style grid with tabs for Highlights, Favorites, and Platinums).

### 2. Three Library Views, 2-Level Console Dock & Dynamic Platform Theme
- Switch effortlessly between **2:3 Poster Grid (`600×900`)**, **Horizontal Cards**, and **Compact List View**, with configurable card width / fixed columns, gap, border radius, and per-badge toggles.
- **2-Level Console Navigation:** Top family dock (`PC`, `PlayStation`, `Nintendo`, `Xbox`, `Sega`, `Mobile`, `VR`, `Emulator & Retro`, plus dynamic `No Platform`) with expandable sub-consoles below (automatically hiding empty families/consoles when enabled).
- **Dynamic Platform Theme (optional):** Subtly adapts the Hub header, Showcase ambient glow, and Game Detail Modal accents (with automatic WCAG contrast) to each family and iconic console (`PS5`, `PS2`, `GameCube`, `SNES`, `Game Boy`, `Switch`, `Xbox 360`, `Steam Deck`, `GOG`, `Dreamcast`, `VR`, etc.), while keeping your default accent on *All* and *Lists* and preserving semantic Platinum/Favorite colors.
- **Rich Filtering & Sorting:** Instant accent-insensitive search, Era/Decade (`1980s`–`2020s`) & Completion Year popover, 10 statuses with dedicated SVG icons (including **Live Service** `♾️` and **Library**), genres, play mode, physical/digital media, favorites, platinums, **Almost Platinum (`≥ 80%` Steam achievements)**, **Shame Pile (`Purchased 0h`)**, **Duration Buckets (`≤ 10h` / `11–30h` / `> 30h`)**, DLC visibility (`Include DLCs` / `DLCs Only`), franchise, developer, publisher, tags, and collections.

### 3. Animated Steam-Style Platinum Identity
- Perfected / Platinum games display an animated **classic Steam Blue Achievement Ribbon** (`#1A9FFF → #1465CF`) with a masked diagonal glossy shimmer and twinkling 4-point sparkles, paired with cohesive platinum blue borders, top accent strips, and 100% Steam achievement progress bars.
- Built with **zero external images** (pure inline SVG + CSS) and optimized via a shared `IntersectionObserver` (pausing off-screen cards automatically), `React.memo`, and modal-backdrop pause so scrolling 80+ platinum cards stays silky smooth.

### 4. Locked-Read / 5-Tab Edit Game Detail Modal
- Opens in a **clean, read-only Showcase Mode** displaying KPIs (personal rating, playtime, progress), Steam achievements progress bar, timeline dates, editorial review quote, linked DLCs/base game, financial summary, gallery, and sidebar quick-filters.
- Clicking **Edit** unlocks a 5-tab studio editor:
  1. **Overview:** Title, franchise, status, mode, personal rating (`0–10` in `0.5` steps + quick chips from **`1` to `10`**), playtime, dates, replays, and review.
  2. **Platforms & Data:** Multi-platform selector, **Base Game ↔ DLC/Expansion/Episode linker**, RAWG-standard genres, developers, publishers, Metacritic, and estimated duration.
  3. **Collection & Purchase:** Digital/Physical media, original price, price paid, purchase date, and automatic discount/savings calculation.
  4. **Covers (SteamGridDB):** One-click vertical cover (`600×900`) and widescreen hero (`1920×620`) search & local vault download with collision-proof filenames.
  5. **Manual & Gallery:** Drag-and-drop / file picker / `Ctrl+V` clipboard paste for PDF/image manuals, screenshots, and local or external (YouTube/Twitch) videos.

### 5. Classic Game Manuals, Screenshot Gallery & Video Clips
- Attach classic **PDF or scanned-image manuals** (or external links) stored in `assets/manuals/` and open them directly in a native Obsidian PDF tab or built-in reader overlay.
- Build a personal **Memories Gallery** per game (`assets/gallery/<game-slug>/`) with fullscreen Lightbox (`← →`, `Esc`, captions), lazy-captured local MP4/WebM thumbnails (with bounded memory cache), and embedded `youtube-nocookie` playback.

### 6. Living Notebook & Markdown Body Bridge
- Opt-in per game via **`Enable notebook`** (`caderno: true` in YAML) so regular game sheets stay clutter-free.
- Renders the game note's Markdown body natively inside the modal using Obsidian's `MarkdownRenderer.render()` (automatically hiding boilerplate `## About` / `## Sobre` synopses and duplicate `## My Notes` / `## Minhas Observações` blocks), with clickable `[[wikilinks]]`.
- Includes an inline **`+ Session note`** composer (appending timestamped entries under `## Campaign Diary` and optionally updating `ultima_sessao`), 3 idempotent section templates (*Campaign Diary*, *Multiple Playthroughs (Runs)*, *Technical Setup & Mods*), and **`+ Create Canvas`** to generate and link a `.canvas` mind map.

### 7. Franchise / Saga View & Base Game ↔ DLC Hierarchy
- Clicking any franchise opens a contextual **Franchise Banner** at the top of the Library showing completion progress (`X/Y completed · %`), release year span, platinums, total hours, average rating, a 1-click **Chronological Order** toggle, and a quick DLC visibility switch.
- Optional `tipo_entrada` (`dlc`, `expansao`, `episodio`) and `jogo_base: "[[Base Game]]"` link expansions cleanly to their parent game:
  - Base game sheets show an **`EXPANSIONS & DLCS (N)`** panel with instant 1-click switching to each DLC.
  - DLC sheets show a clickable **`DLC of ← Open Base Game`** header bar.
  - Global setting **Hide DLCs from Library** (`hideDlcsFromLibrary`, enabled by default) keeps DLCs neatly tucked inside their base game without inflating main grid counts, stats, or Annual Wrapped.

### 8. Curated Lists, Shelves & GOTY (Backloggd-Style)
- Dedicated **`Lists`** tab (`Showcase | Library | Lists`) powered by clean Markdown notes in `Listas/<Name>.md` (`type: lista`) using ordered `[[wikilinks]]` (`1. [[Game]] — short note` or `- [[Game]] — short note`) that appear natively in Obsidian's Graph View.
- Automatically syncs the optional `colecoes` YAML array on game notes with a **minimal diff** (reordering items or editing comments only updates the list `.md` file — zero noise on game notes).
- Toggle between **Ranked Lists** (`#1` Gold, `#2` Silver, `#3` Bronze podium medals) and **Free Shelves**, reorder via **HTML5 Drag & Drop** or `↑ / ↓`, start from **5 1-click starter templates** (*All-Time Top 10*, *GOTY*, *Short Games to Beat*, *Favorite Platinums*, *Up Next*), and use the **`+ List`** quick popover right from any game sheet.

### 9. Annual Wrapped (Gaming Retrospective)
- Interactive year-by-year (plus **All Years**) editorial modal fed 100% by your existing note dates (`data_fim`, `ultima_sessao`, `data_compra`).
- Features a **Personal GOTY Top 3 Podium**, 5 KPIs, interactive monthly bar chart, alternating **Steam Replay-style dotted timeline**, console/genre breakdowns, **4 Personal Records** (*Longest*, *Quickest Finish*, *Best Value*, *Oldest Classic*), and **`Save .md summary`** exporting to `Retrospectives/Wrapped <YEAR>.md` (or `Retrospectivas/Retrospectiva <YEAR>.md` in PT-BR).

### 10. Analytics v2 (4 Tabs)
- **Overview:** Collection counts, total hours, average rating, missing covers/ratings, and clickable breakdowns by status and console family.
- **Value & Cost:** Weighted average cost-per-hour (`$/h`, `R$/h`, or `€/h`), Top 5 Best Value games, clickable **Shame Pile (`Purchased 0h`)**, and Top 5 most expensive unplayed purchases.
- **Backlog Health:** Total estimated hours left in your backlog (IGDB/RAWG), estimate coverage, 3 clickable duration buckets (*Short ≤10h*, *Medium 11–30h*, *Long >30h*), and *Quick Wins* picks.
- **Completion & Patterns:** Global completion vs. drop rate, clickable genre/family completion bars, and personal rating distribution curve.

### 11. Quick Triage & Bulk Editing
- Hybrid **Flashcard Queue** (`1–9` number keys for your top 9 most-used consoles, `Shift+Click` for multi-console, auto-advance, quick status/rating/flags) + **Bulk Selection Table** (instant search, `Shift+Click` range select, *Add* vs *Replace* modes).
- Ready-made presets (*No Platform*, *Unrated*, *No Status*, *Current Filter*) and full **Undo (`Ctrl+Z`)** stack for single edits or entire batches.

---

## Installation & Quick Start

### Option A — Install via BRAT (Recommended)
1. Install and enable the **BRAT** community plugin in Obsidian.
2. Open **BRAT → Add Beta Plugin**, enter **`Lopezp51/game-vault-hub`**, and click **Add Plugin**.
3. Enable **Game Vault Hub** in **Settings → Community plugins** — future releases update automatically via BRAT.

### Option B — Manual Installation (from GitHub Release)
1. Download `manifest.json`, `main.js`, and `styles.css` from the [latest release](https://github.com/Lopezp51/game-vault-hub/releases/latest).
2. Create the folder `<Your-Vault>/.obsidian/plugins/game-vault-hub/` and copy those 3 files into it.
3. In Obsidian, go to **Settings → Community plugins**, disable Restricted Mode if needed, and enable **Game Vault Hub**.

### Option C — Build from Source
```bash
git clone https://github.com/Lopezp51/game-vault-hub.git
cd game-vault-hub
npm install
npm run build
```
Copy `manifest.json`, `main.js`, and `styles.css` into `<Your-Vault>/.obsidian/plugins/game-vault-hub/` (or clone directly inside `.obsidian/plugins/game-vault-hub/`).

### 5-Minute First-Run Checklist
1. Open the Hub via the **gamepad icon** on the left ribbon or `Ctrl+P` → **`Open Game Vault Hub`**.
2. Click the **gear icon** (Settings) → **General** to confirm your language & currency (`Auto` follows Obsidian automatically), then check **Library** to customize your vault folders (defaults: `Jogos`, `Listas`, `assets/covers`, `assets/heroes`, `assets/manuals`, `assets/gallery`).
3. *(Optional)* Go to **Integrations** and add any free API keys you want (**RAWG**, **IGDB**, **SteamGridDB**, **Steam Web API**). All keys stay strictly local in `data.json`.
4. Click **`+ New Game`** to add your first game with automatic metadata + cover art — or run a **Steam Sync** to import your PC library!

> **Tip for adding screenshots to your fork/repo later:** If you want to showcase your vault in this README, save captures under `docs/screenshots/` and embed them here using standard Markdown (`![Showcase](./docs/screenshots/showcase.png)`).

---

## How to Use

| Workflow | Where to Start | What Happens |
| --- | --- | --- |
| **Add a new game** | **`+ New Game`** button (or `Ctrl+P` → *Add new game*) | Search RAWG → auto-fills metadata, genres, Metacritic & IGDB Time-to-Beat → pick vertical cover from SteamGridDB → creates Markdown note in `<GamesFolder>/<decade>/` (or by family/flat). |
| **Edit a game** | Click card → **`Edit`** | Unlocks all 5 editor tabs; click **`Save`** to update frontmatter cleanly without touching your note body. |
| **Organize platforms fast** | Toolbar checklist icon (or banner in *No Platform*) | Opens **Quick Triage** in Flashcard (`1–9` hotkeys) or Bulk Table mode with `Ctrl+Z` undo. |
| **Create a Top 10 / GOTY list** | **`Lists`** tab → **`+ New List`** or a 1-click template | Creates `<ListsFolder>/<Name>.md`, lets you drag-and-drop reorder and add notes per rank, and syncs `colecoes` only on added/removed games. |
| **Add a game to a list fast** | Open game modal → **`+ List`** button (top right) | Toggle checkboxes in 1 click or create a new list inline without leaving Display Mode. |
| **Link DLCs to a Base Game** | Open DLC → **`Edit`** → **Platforms & Data** | Set *Entry Type* (`DLC`, `Expansion`, `Episode`) and pick the Base Game from the searchable dropdown. |
| **Keep a campaign diary** | Open game → **`Edit`** → toggle **`Enable notebook`** | Enables the Markdown Notebook panel with `+ Session note`, templates, and `.canvas` creation. |
| **View your year in review** | Toolbar sparkle icon **`✨`** (or *Statistics* → *Annual Wrapped*) | Opens **Gaming Wrapped** with GOTY podium, monthly timeline, records, and Markdown export. |

### Command Palette Commands

Command names automatically follow your configured interface language (English names shown below):

| Command ID | Command Name in Obsidian (English) | Action |
| --- | --- | --- |
| `game-vault-hub:open-hub` | `Open Game Vault Hub` | Opens or focuses the Game Vault Hub workspace tab. |
| `game-vault-hub:add-game` | `Add new game` | Opens the Hub and launches the *Add New Game* wizard. |
| `game-vault-hub:sync-steam` | `Sync Steam (playtime & last session)` | Runs a safe Steam playtime & last-session sync with notice feedback. |
| `game-vault-hub:open-quick-triage` | `Quick triage & batch edit` | Opens the Hybrid Quick Triage & Bulk Editor modal. |
| `game-vault-hub:open-annual-wrapped` | `Open Annual Wrapped (Gaming Wrapped)` | Opens the Annual Retrospective modal. |
| `game-vault-hub:open-curated-lists` | `Open Curated Lists / Shelves & GOTY` | Switches straight to the Curated Lists tab. |

### Keyboard Shortcuts

| Context | Shortcut | Action |
| --- | --- | --- |
| **Modals & Overlays** | `Esc` | Exits Edit Mode (or closes lightbox/reader/modal safely). |
| **Gallery Lightbox** | `←` / `→` | Navigate previous / next screenshot or video clip. |
| **Manual & Gallery Tab** | `Ctrl+V` | Paste a screenshot straight from clipboard into `assets/gallery/<game>/`. |
| **Quick Triage (Flashcard)** | `1` – `9` | Assign one of your top 9 most-used consoles (auto-advances when enabled). |
| **Quick Triage (Flashcard)** | `Shift+Click` | Toggle multiple consoles on the same game without auto-advancing. |
| **Quick Triage (Flashcard)** | `←` / `→` / `Enter` | Previous game / Skip / Confirm & next. |
| **Quick Triage (Bulk Table)** | `Shift+Click` | Select a contiguous range of rows. |
| **Quick Triage (Both modes)** | `Ctrl+Z` | Undo the last single change or entire bulk batch. |

---

## External APIs & Integrations

All external integrations are **100% optional** — the plugin works completely offline with manual Markdown notes. Enabling the free APIs below unlocks automatic metadata, cover art, official time-to-beat estimates, and Steam library syncing.

### API Comparison Overview

| Service | Cost | Purpose in Game Vault Hub | Auth Required |
| --- | --- | --- | --- |
| **RAWG** | Free tier | Game search, release dates, Metacritic, RAWG rating, English genres, developers/publishers, fallback duration | API Key |
| **IGDB (Twitch)** | Free | Official 3-tier **Time-to-Beat** (*Hastily*, *Normally*, *Completely*) via `game_time_to_beats` | Client ID + Client Secret (OAuth2) |
| **SteamGridDB** | Free | High-res vertical posters (`600×900`) and widescreen hero banners (`1920×620`) downloaded locally | API Key |
| **Steam Web API** | Free | Sync playtime, 14-day hours, Steam Deck detection, last session, `X/Y` achievements, 100% platinum, community reviews & missing game import | Web API Key + SteamID / Vanity URL |

### Setup Guides

<details>
<summary><strong>1. RAWG Video Games Database (Metadata & Genres)</strong></summary>

1. Create a free account at [rawg.io/apidocs](https://rawg.io/apidocs) and copy your **API Key**.
2. In Obsidian, open **Settings → Game Vault Hub → Integrations → RAWG**.
3. Paste the key and click **Test connection**.
4. **What it fills:** `rawg_id`, `rawg_slug`, `data_lançamento`, `generos` (normalized to English), `dev`, `pub`, `metacritic`, `rawg_rating`, `rawg_ratings_count`, inferred `modo`, and fallback `tempo_estimado_horas`.

</details>

<details>
<summary><strong>2. IGDB API via Twitch Developers (Official 3-Tier Time-to-Beat)</strong></summary>

1. Sign in to the [Twitch Developer Console](https://dev.twitch.tv/console/apps) (requires 2FA enabled on Twitch).
2. Click **Register Your Application**, choose any name (e.g., `Game Vault Hub`), set OAuth Redirect URL to `http://localhost`, and category **Application Integration**.
3. Copy the **Client ID** and generate a **Client Secret**.
4. In Obsidian, open **Settings → Game Vault Hub → Integrations → IGDB** and paste both values. Click **Test connection** — the plugin automatically fetches, caches, and renews the OAuth2 `client_credentials` token.
5. **What it fills:** `igdb_id`, `igdb_slug`, `tempo_estimado_rapido` (*Hastily*), `tempo_estimado_horas` (*Normally*), and `tempo_estimado_100` (*Completely*), with automatic fallback to RAWG when IGDB has no Time-to-Beat record. Also includes a batch updater in **Integrations → Sync**.

</details>

<details>
<summary><strong>3. SteamGridDB (Posters 600×900 & Hero Banners)</strong></summary>

1. Sign in at [steamgriddb.com/profile/preferences/api](https://www.steamgriddb.com/profile/preferences/api) and generate your **API Key**.
2. Paste it in **Settings → Game Vault Hub → Integrations → SteamGridDB**.
3. **How it saves art:** Downloads images locally to `assets/covers/` and `assets/heroes/` using unique, note-stem-aware filenames so different editions of the same game (e.g., `GTA V (PS4).md` vs `GTA V (PC).md`) never overwrite each other's art.

</details>

<details>
<summary><strong>4. Steam Web API (Playtime, Achievements, Reviews & Purchase Importer)</strong></summary>

1. Get a free API Key at [steamcommunity.com/dev/apikey](https://steamcommunity.com/dev/apikey) (any domain name like `localhost` works for personal use).
2. Make sure your Steam Profile → **Privacy Settings** has **My profile** and **Game details** set to **Public** (uncheck *"Always keep my total playtime private"*).
3. In Obsidian, go to **Settings → Game Vault Hub → Integrations → Steam** and enter your **Steam Web API Key** + your **SteamID64**, profile URL, or custom vanity name. Click **Test connection**.
4. **Built-in Safety Guards:**
   - **Never decreases** existing playtime (`tempo_jogado_horas`) or rewinds `ultima_sessao`.
   - **Console Note Protection:** Automatically skips notes that belong exclusively to console platforms (PS4, PS5, Switch, Xbox, etc.) so Steam data never pollutes console playthroughs.
   - **Never invents `data_fim`:** Reaching 100% achievements marks `platinado: true` and backfills empty `data_inicio` from your earliest unlocked achievement timestamp without fabricating a finish date.
   - **2-Click Safe Sync Popover:** Toolbar sync opens a status popover first so you never trigger a full sync by accident.
5. **Steam Purchase History & Receipts Importer (`valor_pago` & `data_compra`):**
   - Available under **Settings → Game Vault Hub → Integrations → Purchases & Receipts** (also accepts generic JSON lists for PSN, Epic, GOG, Nuuvem).
   - Follow the complete step-by-step guide in [**`docs/steam-purchase-history.md`**](./docs/steam-purchase-history.md).

</details>

### Privacy & Credentials Safety
- All API keys and OAuth tokens are stored **exclusively inside your local `.obsidian/plugins/game-vault-hub/data.json`** (gitignored by default).
- When exporting a settings backup JSON in **Settings → Data & Backup**, **all API keys and IGDB OAuth tokens are stripped by default**.
- All API requests run directly from your local Obsidian client using Obsidian's `requestUrl` — no intermediate proxy or telemetry server exists.

---

## Vault Structure & YAML Schema

### Recommended Folder Layout

All folders are customizable in **Settings → Game Vault Hub → Library**:

```text
Your-Obsidian-Vault/
├── Jogos/                       # Game notes (type: jogo), organized by decade, family, or flat
│   ├── 1990s/
│   ├── 2000s/
│   ├── 2010s/
│   └── 2020s/
├── Listas/                      # Curated Lists & Rankings (type: lista)
│   ├── All-Time Top 10.md
│   └── GOTY 2026.md
├── Retrospectives/              # Exported Annual Wrapped summaries (type: retrospectiva)
│   └── Wrapped 2026.md
└── assets/
    ├── covers/                  # Local 2:3 vertical posters (600x900)
    ├── heroes/                  # Optional widescreen hero banners (1920x620)
    ├── manuals/                 # Local PDF / image game manuals
    └── gallery/                 # Per-game screenshots & video clips (<game-slug>/)
```

### Game Note (`type: jogo`) Schema

> **Schema compatibility:** YAML keys remain canonical (`type: jogo`, `status`, `tempo_jogado_horas`, etc.) so existing vaults and Dataview queries never break. When reading notes, the plugin accepts **both English and Portuguese** values for `status` (`Completed` / `Finalizado`, `Playing` / `Jogando`, `Dropped` / `Dropado`, `Library` / `Biblioteca`, etc.) and `midia_jogo` (`Physical` / `Física`, `Digital`).

<details>
<summary><strong>View complete example note & all supported YAML fields</strong></summary>

```markdown
---
type: jogo
title: Elden Ring
franquia: Elden Ring
generos:
  - Action
  - RPG
modo: Singleplayer
status: Finalizado
nota: 9.5
metacritic: 96
tempo_estimado_horas: 58
tempo_estimado_rapido: 46
tempo_estimado_100: 132
igdb_id: 119133
igdb_slug: elden-ring
rawg_id: 326243
rawg_slug: elden-ring
rawg_rating: 4.4
rawg_ratings_count: 4120
steam_appid: 1245620
steam_review_percent: 93
steam_review_desc: Very Positive
steam_review_count: 720000
steam_conquistas_desbloqueadas: 42
steam_conquistas_total: 42
data_lançamento: 2022-02-25
dev: FromSoftware
pub: Bandai Namco
tempo_jogado_horas: 124
data_inicio: 2024-01-10
data_fim: 2024-03-18
data_compra: 2023-12-20
tags:
  - jogo
colecoes:
  - All-Time Top 10
plataforma:
  - PC
  - Steam
favorito: true
platinado: true
caderno: true
ultima_sessao: 2024-03-18
observacoes: Unforgettable open-world exploration and boss design.
valor_jogo: 59.99
valor_pago: 39.99
vezes_que_zerei: 2
midia_jogo: Digital
cover: assets/covers/elden-ring.png
hero: assets/heroes/elden-ring-hero.jpg
manual: assets/manuals/elden-ring-guide.pdf | Collector's Guide
screenshots:
  - assets/gallery/elden-ring/malenia.png | Defeating Malenia
videos:
  - https://youtu.be/E3Huy2cdih0 | Launch Trailer
---

# Elden Ring

## Campaign Diary

- **2024-03-18** · 🏆 All 42 achievements unlocked!
```

| Category | YAML Keys | Notes |
| --- | --- | --- |
| **Core** | `type`, `title`, `franquia`, `generos`, `modo`, `status`, `plataforma`, `tags` | `type: jogo` marks the note for global indexing; `plataforma` accepts string or string array. |
| **Rating & Progress** | `nota`, `tempo_jogado_horas`, `vezes_que_zerei`, `favorito`, `platinado` | `nota` ranges `0–10` (step `0.5`). |
| **Dates** | `data_lançamento`, `data_inicio`, `ultima_sessao`, `data_fim`, `data_compra` | ISO `YYYY-MM-DD`; drives decade, timeline, and Annual Wrapped. |
| **Collection & Finance** | `midia_jogo`, `valor_jogo`, `valor_pago`, `colecoes` | `colecoes` is omitted when empty and auto-synced by Curated Lists. |
| **DLC Hierarchy** | `tipo_entrada`, `jogo_base` | Optional (omitted on normal games). `tipo_entrada`: `dlc` / `expansao` / `episodio`; `jogo_base`: `"[[Base Note]]"`. |
| **Media & Notebook** | `cover`, `hero`, `manual`, `screenshots`, `videos`, `caderno` | Optional keys omitted when empty/false. Supports `path \| Caption` syntax. |
| **External APIs** | `metacritic`, `tempo_estimado_horas`, `tempo_estimado_rapido`, `tempo_estimado_100`, `rawg_*`, `igdb_*`, `steam_*` | Auto-populated when syncing with RAWG, IGDB, or Steam. |

</details>

### Curated List & Retrospective Notes

<details>
<summary><strong>View <code>type: lista</code> and <code>type: retrospectiva</code> Markdown formats</strong></summary>

#### Curated List (`Listas/All-Time Top 10.md`)
```markdown
---
type: lista
title: All-Time Top 10
descricao: The games that left the deepest mark on me.
ranked: true
icone: 👑
destaque: true
updated_at: 2026-12-13
---

# 👑 All-Time Top 10

The games that left the deepest mark on me.

1. [[The Witcher 3 - Wild Hunt]] — Masterpiece storytelling
2. [[Super Metroid]] — Timeless level design
```
- Uses `type: lista` so it is **never** indexed as a game note.
- The ordered `[[wikilinks]]` are the single source of truth — editing them manually in Obsidian or via drag-and-drop in the Hub stays 100% in sync.

#### Annual Retrospective (`Retrospectives/Wrapped 2026.md`)
- Generated via **Save `.md` summary** inside *Annual Wrapped* with `type: retrospectiva`, KPIs, GOTY podium, monthly timeline, and clickable `[[wikilinks]]` to every finished/active game of the year.

</details>

### Supported Console Families, Platforms & Statuses

<details>
<summary><strong>View all 8 console families (44 platforms) & 10 statuses</strong></summary>

#### Console Families & Platforms
| Family | Built-in Platforms (with automatic aliases) |
| --- | --- |
| **PC** | `PC`, `Steam`, `Epic Games`, `GOG`, `Steam Deck` |
| **PlayStation** | `PS1`, `PS2`, `PS3`, `PS4`, `PS5`, `PSP`, `PS Vita` |
| **Nintendo** | `NES`, `SNES`, `Nintendo 64`, `GameCube`, `Wii`, `Wii U`, `Switch`, `Game Boy`, `Game Boy Color`, `Game Boy Advance`, `Nintendo DS`, `Nintendo 3DS` |
| **Xbox** | `Xbox`, `Xbox 360`, `Xbox One`, `Xbox Series`, `Xbox Game Pass` |
| **Sega** | `Sega Master System`, `Sega Mega Drive`, `Sega Saturn`, `Dreamcast` |
| **Mobile** | `Android`, `iOS` |
| **VR** | `Meta Quest`, `Meta Quest 2`, `Meta Quest 3`, `PC VR`, `PSVR`, `PSVR2` |
| **Emulator & Retro** | `Emulador`, `Arcade`, `Atari` |

#### Statuses (10)
`Playing` · `Completed` · `Backlog` · `Library` *(owned/subscription games kept outside your active backlog)* · `Live Service` (`♾️`) · `Replaying` · `Replay` · `Childhood | Incomplete` · `Dropped` · `Wishlist`

</details>

---

## Plugin Settings (6 Tabs)

Accessible via **Obsidian Settings → Game Vault Hub** or the Hub toolbar gear icon (supports both **Tabs** and **Scrollable List** layouts):

1. **General:** **Language & Region** selector (`Auto` / `Português (BR)` / `English` + `Auto` / `BRL R$` / `USD $` / `EUR €` currency), Accent color presets & custom color picker, **Dynamic Platform Theme** toggle with live platform color preview, open in Showcase vs. Library, default view mode, card click action (*Open Modal* vs. *Open `.md` Note*), hide empty platforms/sub-consoles, **hide DLCs from main grid & stats**, and safe reset (optionally preserving API keys).
2. **Cards & Grid:** Live interactive preview using a real game from your vault, responsive **Card Width (px)** or **Fixed Columns** wireframe sizing, grid gap, border radius, individual badge toggles (Status, Rating, Platform, Hours, Favorite, Platinum, Live Service), and Favorite/Platinum card highlights.
3. **Library:** Autocomplete vault folder pickers for Games, Covers, Heroes, Manuals, Gallery, and Curated Lists, plus subfolder rule for new games (*By Decade*, *By Console Family*, or *Flat Folder*) and global `type: jogo` indexing toggle.
4. **Integrations:** Sub-tabs for **Providers** (RAWG, IGDB, SteamGridDB, Steam with live status indicators & connection tests), **Sync** (Steam playtime/achievements preview + missing game importer + IGDB batch Time-to-Beat updater), and **Purchases & Receipts** (assisted purchase price/date importer).
5. **Data & Backup:** Vault health summary, export full collection to **CSV (UTF-8 BOM)** or **JSON**, and export/import plugin settings backup JSON (API keys excluded by default).
6. **About:** Version info, storage architecture, and external API attributions.

---

## Architecture & Development

```mermaid
flowchart LR
    Vault["Local Vault (.md + assets/)"] <--> Services["vaultIndex.ts & gameWriter.ts"]
    Services <--> Engines["Pure Data & i18n Engines (src/data/* & src/i18n/*)<br/>0 Obsidian deps · 78 Node unit tests"]
    Providers["External API Providers (src/providers/*)<br/>RAWG · IGDB · SteamGridDB · Steam"] --> UI["React 18 UI (src/ui/* & src/settings/*)"]
    Engines <--> UI
```

<details>
<summary><strong>Project Directory Structure</strong></summary>

```text
game-vault-hub/
├── .github/workflows/
│   └── release.yml              # Automated typecheck, tests, build & BRAT-ready GitHub Release
├── src/
│   ├── main.ts                  # Plugin lifecycle, ribbon, 6 commands & reactive Vault listeners
│   ├── types/game.ts            # Shared TypeScript interfaces & defaults
│   ├── i18n/                    # Bilingual engine (PT-BR / EN), currency/date formatters & React hook
│   ├── data/                    # Pure domain logic & vault services
│   │   ├── vaultIndex.ts        # MetadataCache indexer & media URL resolver
│   │   ├── gameWriter.ts        # Safe YAML/Markdown/Canvas/List/Asset writer
│   │   ├── frontmatterNormalizer.ts
│   │   ├── consoles.ts          # 8 families, 44 platforms, aliases, 10 statuses & RAWG genres
│   │   ├── platformTheme.ts     # Dynamic platform theme palettes & WCAG contrast engine
│   │   ├── filterAndSort.ts     # Filtering, sorting, facet counts & base stats
│   │   ├── showcase.ts          # Steam-style Showcase data builder
│   │   ├── collectionAnalytics.ts
│   │   ├── annualWrapped.ts
│   │   ├── curatedLists.ts      # type: lista parser/serializer & minimal colecoes sync diff
│   │   ├── franchiseAndDlc.ts   # Saga aggregator & Base Game <-> DLC resolver
│   │   ├── gameMedia.ts         # Manuals, screenshots & YouTube/Twitch/local video classifier
│   │   ├── gameNotebook.ts      # Campaign diary, deduplication, templates & Canvas builder
│   │   ├── quickTriage.ts       # Flashcard queue, top-9 consoles & bulk diff/undo engine
│   │   ├── steamSync.ts & steamSyncService.ts
│   │   ├── purchaseImporter.ts  # Steam history/receipts & generic JSON importer
│   │   └── settingsHelpers.ts
│   ├── providers/               # External API clients (rawg, igdb, steamGridDb, steam)
│   ├── ui/                      # GameHubView, GameHubApp & 18 React components
│   └── settings/                # React 18 PluginSettingTab (6 tabs + live preview)
├── tests/                       # 18 Node test suites (78 unit tests, zero browser required)
├── docs/                        # Extended practical guides (e.g. steam-purchase-history.md)
├── styles.css                   # Theme-aware scoped styles (.gvh-*)
├── manifest.json / versions.json
└── esbuild.config.mjs
```

</details>

### Development Scripts

```bash
npm install          # Install dependencies
npm run dev          # Watch mode (pairs great with the Hot Reload community plugin)
npm run typecheck    # Strict TypeScript check (tsc -noEmit)
npm test             # Run all 78 unit tests via Node's native test runner
npm run build        # Production typecheck + esbuild bundle (outputs main.js)
```

### Branching & Release Convention
- Uses **Gitflow (`main ← develop ← feat/* / fix/*`)**: `main` holds only tagged stable releases; `develop` integrates features and fixes cleanly via `--no-ff`.
- Follows **Obsidian's SemVer tag convention** without a `v` prefix (e.g., `1.0.0`), synchronized across `manifest.json`, `package.json`, and `versions.json`, with automated BRAT-ready release assets built by GitHub Actions.

---

## Intentional Non-Goals

To keep the vault a low-friction hobby rather than a maintenance chore, Game Vault Hub intentionally avoids:
- **Real-time OS process/launcher playtime daemons** (relying on Steam Web API sync + manual updates instead).
- **Per-trophy / global rarity tracking** (better left to PSNProfiles, Exophase, and Steam).
- **Live store price / sale / mega-wishlist scrapers** (better left to SteamDB, IsThereAnyDeal, and DekuDeals).
- **Mandatory lore wikis or forced note templates** (the Living Notebook is strictly opt-in per note).

---

## Credits & API Attribution

- Metadata powered optionally by **[RAWG Video Games Database](https://rawg.io/)**.
- Official Time-to-Beat data powered optionally by **[IGDB](https://www.igdb.com/)** via Twitch Developers.
- Vertical posters and hero artwork powered optionally by **[SteamGridDB](https://www.steamgriddb.com/)**.
- Playtime, achievements, and community review summaries powered optionally by the **[Steam Web API](https://steamcommunity.com/dev)**.
- All game titles, covers, and trademarks belong to their respective owners.
