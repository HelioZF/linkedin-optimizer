# Mode: keywords — Keyword Optimization

Read `profile-data/profile.json` and perform keyword analysis against target roles.

## Process

### 1. Detect Target Roles
From the profile headline, experience, and skills, infer what roles this person targets.
If `config/target-roles.txt` exists, read it for explicit targets.

### 2. Research Keywords
For each target role, identify the top keywords recruiters search for:

**Hard skills keywords** — specific technologies, tools, methodologies
**Soft skills keywords** — leadership, communication patterns
**Title keywords** — variations of the role title recruiters use
**Industry keywords** — domain-specific terms

### 3. Keyword Audit

Map where each important keyword appears (or doesn't) in the profile:

```markdown
# Keyword Optimization Report

## Target Roles Detected
- {role 1}
- {role 2}

## Keyword Coverage Matrix

| Keyword | Headline | About | Experience | Skills | Present? |
|---------|----------|-------|------------|--------|----------|
| {kw1}   | ✅       | ✅    | ✅         | ❌     | Partial  |
| {kw2}   | ❌       | ❌    | ❌         | ❌     | Missing  |
| ...     |          |       |            |        |          |

## Critical Missing Keywords
These keywords are essential for your target roles but appear nowhere:
1. {keyword} — Add to: headline + about + skills
2. ...

## Keyword Placement Strategy
For each missing keyword, suggest exactly where and how to add it naturally.

## LinkedIn SEO Tips
- Keywords in headline get 3x weight in recruiter search
- About section is fully indexed — use all 2600 chars
- Skills section directly maps to recruiter filters
- Job title in experience must match what recruiters search
```

## Rules
- Base keyword recommendations on actual recruiter search behavior
- Don't keyword-stuff — every placement must read naturally
- Prioritize: Headline > Skills > About > Experience titles > Experience descriptions
- Note: LinkedIn search matches exact phrases, so "Machine Learning Engineer" and "ML Engineer" are different searches
