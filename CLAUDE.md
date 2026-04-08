# LinkedIn Profile Optimizer

## What is this

A LinkedIn profile optimization tool with two parts:
1. **Playwright scraper** (`src/`) — extracts structured profile data from LinkedIn
2. **Claude Code skill** (`.claude/skills/linkedin/`) — analyzes and improves the profile using `/linkedin` commands

## Slash Commands

| Command | What it does |
|---------|-------------|
| `/linkedin` | Show command menu |
| `/linkedin scrape` | Launch browser to scrape LinkedIn profile |
| `/linkedin analyze` | Full profile analysis with scoring |
| `/linkedin rewrite` | Get rewritten headline, about, experience |
| `/linkedin keywords` | Keyword optimization for target roles |
| `/linkedin headline` | Deep dive on headline only |
| `/linkedin about` | Deep dive on about section only |
| `/linkedin review` | Quick review — scores + top 5 fixes |

## Key Files

| File | Purpose |
|------|---------|
| `profile-data/profile.json` | Scraped profile (structured) |
| `profile-data/profile.md` | Scraped profile (readable markdown) |
| `profile-data/analysis.md` | Latest analysis output |
| `modes/analyze.md` | Analysis mode instructions |
| `modes/rewrite.md` | Rewrite mode instructions |
| `modes/keywords.md` | Keyword optimization instructions |
| `config/target-roles.txt` | Optional: explicit target roles |

## Workflow

1. User runs `/linkedin scrape` or `npm run scrape` to extract profile
2. User runs `/linkedin analyze` (or rewrite, keywords, etc.) for AI analysis
3. Claude reads profile-data/ and provides optimization suggestions
4. No API key needed — Claude Code IS the AI engine

## Rules

- NEVER invent experience, metrics, or skills the user doesn't have
- NEVER modify profile-data/profile.json (it's the source of truth from scraping)
- When suggesting metrics, mark inferred ones with [*]
- Save analysis output to profile-data/analysis.md
- Use native tech English for generated text
