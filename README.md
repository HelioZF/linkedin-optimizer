# LinkedIn Profile Optimizer

Scrape your LinkedIn profile with Playwright, then optimize it with Claude Code — no API key needed.

## How it Works

1. **Scraper** extracts your full LinkedIn profile (headline, about, experience, skills, etc.)
2. **Claude Code skill** (`/linkedin`) analyzes and suggests improvements directly in your terminal

Claude Code itself is the AI — no separate API key required.

## Setup

```bash
npm install
npx playwright install chromium
```

## Usage

### Step 1: Scrape your profile

```bash
npm run scrape
```

A Chromium browser opens. Log in to LinkedIn, and the tool extracts your profile to `profile-data/`.

To scrape a specific profile:
```bash
npx tsx src/index.ts scrape https://www.linkedin.com/in/someone/
```

### Step 2: Analyze with Claude Code

Run any of these commands inside Claude Code:

| Command | What you get |
|---------|-------------|
| `/linkedin analyze` | Full analysis with section-by-section scoring (1-10) |
| `/linkedin rewrite` | Rewritten headline, about, and experience bullets |
| `/linkedin keywords` | Keyword gap analysis for your target roles |
| `/linkedin headline` | 5 headline alternatives with reasoning |
| `/linkedin about` | Complete about section rewrite |
| `/linkedin review` | Quick scores + top 5 fixes |

### Optional: Set target roles

Create `config/target-roles.txt` with your target roles (one per line):
```
AI Engineer
ML Platform Engineer
Backend Engineer
```

This helps the keyword analysis focus on the right terms.

## Project Structure

```
src/
  index.ts          CLI entry point (scrape command)
  scraper.ts        Playwright LinkedIn scraper
  types.ts          TypeScript types
modes/
  analyze.md        Full analysis mode
  rewrite.md        Profile rewrite mode
  keywords.md       Keyword optimization mode
.claude/skills/
  linkedin/SKILL.md Claude Code skill router
profile-data/       Extracted profiles and analyses (gitignored)
```

## Session Persistence

After your first login, the LinkedIn session is saved to `linkedin.session.json` (gitignored). You won't need to log in again until the session expires.
