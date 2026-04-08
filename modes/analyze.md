# Mode: analyze — Full Profile Analysis

Read `profile-data/profile.json` and evaluate the LinkedIn profile across all dimensions.

## Scoring Dimensions (rate each 1-10)

| Dimension | Weight | What to evaluate |
|-----------|--------|-----------------|
| **Headline** | 20% | Keyword-rich? Beyond job title? Compelling value prop? |
| **About** | 20% | Storytelling? Keywords? Length (ideal: 1500-2000 chars)? CTA? |
| **Experience** | 25% | Achievement-oriented? Metrics/numbers? Action verbs? STAR format? |
| **Skills** | 10% | Aligned with target roles? Enough skills listed (15-50)? |
| **Education & Certs** | 5% | Complete? Relevant? |
| **Profile Completeness** | 10% | Photo, banner, custom URL, contact info, featured section? |
| **Keyword Density** | 10% | Target role keywords present across sections? |

## Output Format

```markdown
# LinkedIn Profile Analysis: {fullName}

## Overall Score: {X}/10

### Section Scores

| Section | Score | Verdict |
|---------|-------|---------|
| Headline | X/10 | {one-line verdict} |
| About | X/10 | {one-line verdict} |
| Experience | X/10 | {one-line verdict} |
| Skills | X/10 | {one-line verdict} |
| Education & Certs | X/10 | {one-line verdict} |
| Completeness | X/10 | {one-line verdict} |
| Keywords | X/10 | {one-line verdict} |

### 🔥 Top 5 Quick Wins (< 5 minutes each)
1. ...
2. ...

### 🎯 Strategic Improvements
1. ...

### 💡 Headline Suggestions
- Current: "{current headline}"
- Option A: "..."
- Option B: "..."
- Option C: "..."

### 📝 About Section Notes
- What works: ...
- What to improve: ...
- Missing keywords: ...

### 💼 Experience Feedback
For each role, provide:
- Strengths
- Missing metrics/achievements
- Suggested rewrite for weakest bullet

### 🔑 Keyword Gaps
Keywords that should appear but don't, based on common target roles.
```

## Rules

- Be specific and actionable — not "improve your headline" but "add 'AI Engineer' and a metric"
- Reference LinkedIn algorithm behavior (keyword matching, section weights, SSI score)
- If the about section is empty, flag it as the #1 priority
- If experience has no descriptions, flag that as critical
- Compare against what recruiters search for
- Consider ATS compatibility for job applications
- Note: if the user asks for "headline" or "about" only, provide just that section in depth
- Note: if the user asks for "review", provide only the scores table + quick wins (short format)

## Quick Review Mode (when invoked as /linkedin review)

Abbreviated output — just the scores table and top 5 quick wins. No rewrites, no detailed feedback. Fast and punchy.

## Headline-Only Mode (when invoked as /linkedin headline)

Deep dive on headline only:
- Current headline analysis
- 5 alternative headline suggestions with reasoning
- Keyword analysis for headline
- A/B test suggestions

## About-Only Mode (when invoked as /linkedin about)

Deep dive on about section only:
- Current about analysis
- Full rewrite suggestion
- Keyword placement strategy
- Structure recommendations (hook, story, proof, CTA)
