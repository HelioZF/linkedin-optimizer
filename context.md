# Project Context — LinkedIn Profile Optimizer

> This file contains full project context so a new Claude session can pick up where we left off.
> Last updated: 2026-04-08

---

## Origin

Helio was laid off and started improving his LinkedIn profile to find new jobs. Instead of guessing what to fix, we built a tool that:
1. Scrapes LinkedIn profile data using Playwright (Chromium)
2. Uses Claude Code as the AI engine to analyze and suggest improvements (no API key needed)

The project was built in a single Claude Code session, iterating through several problems and solutions.

## Owner

- **Name:** Helio Zaia Franciscon
- **LinkedIn:** https://www.linkedin.com/in/heliozf/
- **GitHub:** https://github.com/HelioZF
- **Repo:** https://github.com/HelioZF/linkedin-optimizer
- **Related project:** `career-ops` — AI job search pipeline (same GitHub, separate repo). The `/linkedin` skill follows the same pattern as career-ops slash commands.

## Tech Stack

- **Runtime:** Node.js + TypeScript (compiled via `tsx`, not `tsc` at runtime)
- **Browser automation:** Playwright (Chromium, headless: false)
- **AI engine:** Claude Code itself via custom skill (`.claude/skills/linkedin/SKILL.md`)
- **No external API keys needed** — Claude Code reads the scraped data and runs analysis directly

## Architecture

```
src/
  index.ts          CLI entry point — only has the `scrape` command
  scraper.ts        Playwright scraper — login, navigate, API fetch, parse
  types.ts          TypeScript interfaces for profile data
modes/
  analyze.md        Full analysis mode (scoring, quick wins, rewrites)
  rewrite.md        Profile rewrite mode (headline, about, experience)
  keywords.md       Keyword optimization mode (gap analysis)
.claude/skills/
  linkedin/SKILL.md Skill router — maps /linkedin subcommands to modes
config/
  target-roles.example.txt  Example target roles file
profile-data/       (gitignored) Scraped profiles and analyses
```

## How the Scraper Works

The scraper (`src/scraper.ts`) uses three strategies in order:

### Strategy 1: Direct Voyager API Fetch (primary, most reliable)
- After navigating to the profile page, the scraper calls LinkedIn's internal REST API directly from the browser context using `page.evaluate()`
- Uses the browser's existing cookies + CSRF token for authentication
- Tries multiple API decoration IDs (LinkedIn changes them over time):
  - `FullProfileWithEntities-93`
  - `FullProfileWithEntities-88`
  - `WebFullProfileWithEntities-26`
  - `/profileView` endpoint
- Returns structured JSON with all profile entities (experience, education, skills, etc.)
- Raw API response saved to `profile-data/voyager-raw.json` for debugging

### Strategy 2: Save to PDF (fallback)
- Clicks LinkedIn's built-in "More > Save to PDF" button
- Downloads official LinkedIn PDF to `profile-data/linkedin-profile.pdf`

### Strategy 3: Basic DOM text dump (last resort)
- Uses string-based `page.evaluate()` (NOT arrow functions — see known issues)
- Extracts all section text from the page

### Login flow
1. Check if saved session exists (`linkedin.session.json`) → reuse it
2. If not logged in, try auto-login with `.env` credentials (`LINKEDIN_EMAIL`, `LINKEDIN_PASSWORD`)
3. If no credentials, show manual login prompt and wait for URL change to detect login
4. Session is saved immediately after login (not at end of script) to survive crashes

### Profile URL detection
- Navigates to `linkedin.com/in/me/` which redirects to the user's actual profile
- Waits for URL to resolve before proceeding

## Known Issues & Lessons Learned

### 1. tsx + page.evaluate() — `__name is not defined`
`tsx` (esbuild) injects `__name` helper functions into compiled code. When Playwright serializes arrow functions for `page.evaluate()`, it includes the transformed code that references `__name`, which doesn't exist in the browser context.
**Fix:** Always use string-based evaluate (backtick strings), not arrow functions, for `page.evaluate()`.

### 2. LinkedIn DOM selectors are unstable
We initially tried CSS selector-based scraping (scrolling, clicking "see more", extracting by class names). This broke constantly because LinkedIn changes their DOM.
**Fix:** Switched to Voyager API interception/fetching — returns clean JSON, no DOM dependency.

### 3. `waitUntil: "networkidle"` times out on LinkedIn
LinkedIn never stops making requests (tracking, ads, websockets).
**Fix:** Use `waitUntil: "domcontentloaded"` everywhere.

### 4. API interception timing
The initial approach set up the response listener AFTER navigating to `/in/me/` (which triggers the API calls). The listener missed the responses.
**Fix:** We switched from interception to direct `fetch()` calls after the page loads — more reliable.

### 5. GraphQL vs REST API responses
LinkedIn's GraphQL endpoint (`/voyager/api/graphql`) returns a minimal stub (just the profile URN). The full data comes from the REST endpoints (`/voyager/api/identity/dash/profiles`).
**Fix:** The direct fetch approach calls the REST API with decoration IDs that return the full profile.

### 6. `/linkedin` skill not recognized
The Claude Code skill (`.claude/skills/linkedin/SKILL.md`) was not detected. Likely needs a Claude Code restart or the skill path may not match what Claude Code expects.
**Current workaround:** Run analysis manually — read `profile-data/profile.json` + `modes/analyze.md` and apply the analysis. This works perfectly, just doesn't use the `/linkedin` shortcut.
**TODO:** Debug why the skill isn't loading. Compare with career-ops skill structure.

## Development Workflow

### Scrape → Analyze → Improve → Repeat

1. `npm run scrape` — opens Chromium, logs in, fetches profile via API, saves to `profile-data/`
2. In Claude Code, read `profile-data/profile.json` and apply `modes/analyze.md` instructions
3. Claude provides scoring (1-10 per section), quick wins, rewrite suggestions, keyword gaps
4. User updates their LinkedIn profile based on suggestions
5. Re-scrape and re-analyze to track improvement

### Helio's profile progress (tracked across the session)

| Version | Score | Key changes |
|---------|-------|-------------|
| v1 (initial) | 3.2/10 | "Desenvolvedor Pleno" headline, 2-line Portuguese about, 1 empty role, irrelevant skills |
| v2 | 5.8/10 | New headline with keywords, full English about section, experience bullets (had placeholder brackets) |
| v3 | 7.2/10 | Clean bullets, skills overhauled (Python, Git, ETL, REST added), education translated, custom URL |

### Remaining profile improvements (not yet done)
- Add location "São Paulo, Brazil" (still empty)
- Fix "ingles" → "English" and upgrade proficiency to PROFESSIONAL_WORKING
- Add line breaks to About section (displays as wall of text)
- Add Featured section (GitHub repo link)
- Get certifications (AWS Cloud Practitioner, Google Data Analytics, etc.)

## Future Development Ideas

- **Fix `/linkedin` skill** so commands work as slash commands
- **Automated rewrite generation** — generate copy-paste text for all sections
- **Keyword tracking over time** — diff between scans to show progress
- **Multi-language support** — analyze profiles in Portuguese, Spanish, etc.
- **Comparison mode** — compare your profile against a job description
- **Integration with career-ops** — share profile data between projects
- **Batch mode** — scrape and analyze multiple profiles (for team leads, recruiters)

## Environment Notes

- **Platform:** Windows 11
- **Node.js:** Located at `/c/Program Files/nodejs/` (needs PATH export in bash)
- **Shell:** Git Bash (Unix syntax, forward slashes)
- **Playwright Chromium:** Installed via `npx playwright install chromium`
- **Credentials:** `.env` file with `LINKEDIN_EMAIL` and `LINKEDIN_PASSWORD` (gitignored)
- **Session:** `linkedin.session.json` persists login across runs (gitignored)
