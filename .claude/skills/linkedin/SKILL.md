---
name: linkedin
description: LinkedIn profile optimizer -- scrape, analyze, rewrite, and improve your LinkedIn profile
user_invocable: true
args: mode
---

# linkedin -- Router

## Mode Routing

Determine the mode from `{{mode}}`:

| Input | Mode |
|-------|------|
| (empty / no args) | `discovery` -- Show command menu |
| `scrape` | `scrape` |
| `analyze` | `analyze` |
| `rewrite` | `rewrite` |
| `keywords` | `keywords` |
| `review` | `review` |
| `headline` | `headline` |
| `about` | `about` |

If `{{mode}}` is not a known sub-command, show discovery.

---

## Discovery Mode (no arguments)

Show this menu:

```
linkedin -- Profile Optimizer
==============================

Available commands:
  /linkedin scrape     → Launch Playwright to scrape your LinkedIn profile
  /linkedin analyze    → Full profile analysis with section-by-section scoring
  /linkedin rewrite    → Get rewritten versions of your headline + about + experience
  /linkedin keywords   → Keyword optimization for target roles
  /linkedin headline   → Focus on headline optimization only
  /linkedin about      → Focus on about section optimization only
  /linkedin review     → Quick review with top 5 actionable improvements

First time? Run /linkedin scrape to extract your profile data.
```

---

## Context Loading by Mode

After determining the mode, load the necessary files before executing:

### Scrape mode:
Run the scraper via Bash: `npx tsx src/index.ts scrape`
The scraper opens a Chromium browser for the user to log in, extracts profile data, and saves to `profile-data/profile.json` + `profile-data/profile.md`.

### All analysis modes:
1. Check if `profile-data/profile.json` exists. If not, tell the user to run `/linkedin scrape` first.
2. Read `profile-data/profile.json` (structured data) and `profile-data/profile.md` (readable version)
3. Read `modes/analyze.md` for the mode instructions
4. Execute the analysis per the mode file instructions

### Mode file mapping:

| Mode | File |
|------|------|
| `analyze` | `modes/analyze.md` |
| `rewrite` | `modes/rewrite.md` |
| `keywords` | `modes/keywords.md` |
| `headline` | `modes/analyze.md` (headline section only) |
| `about` | `modes/analyze.md` (about section only) |
| `review` | `modes/analyze.md` (quick review mode) |
