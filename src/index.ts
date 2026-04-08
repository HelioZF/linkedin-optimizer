import * as fs from "fs";
import * as path from "path";
import { scrapeLinkedInProfile } from "./scraper.js";

const HELP = `
LinkedIn Profile Optimizer -- Scraper
======================================

Usage:
  npx tsx src/index.ts scrape [profile-url]

Scrapes your LinkedIn profile and saves structured data to profile-data/profile.json.
Then use /linkedin in Claude Code to get AI-powered optimization.

Examples:
  npx tsx src/index.ts scrape
  npx tsx src/index.ts scrape https://www.linkedin.com/in/someone/
`;

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === "--help" || command === "-h") {
    console.log(HELP);
    process.exit(0);
  }

  if (command === "scrape") {
    const profileUrl = args[1] && !args[1].startsWith("--") ? args[1] : undefined;
    const profile = await scrapeLinkedInProfile(profileUrl);

    // Also generate a markdown version for easy reading
    const mdPath = path.join(process.cwd(), "profile-data", "profile.md");
    fs.writeFileSync(mdPath, profileToMarkdown(profile), "utf-8");
    console.log(`📝 Markdown version saved to ${mdPath}`);
    console.log(`\n💡 Now run /linkedin analyze in Claude Code to get optimization tips!`);
  } else {
    console.error(`Unknown command: ${command}`);
    console.log(HELP);
    process.exit(1);
  }
}

function profileToMarkdown(profile: any): string {
  let md = `# LinkedIn Profile: ${profile.fullName}\n\n`;
  md += `> **Headline:** ${profile.headline}\n`;
  md += `> **Location:** ${profile.location}\n`;
  md += `> **URL:** ${profile.profileUrl}\n`;
  if (profile.connectionCount) md += `> **Connections:** ${profile.connectionCount}\n`;
  md += `\n---\n\n`;

  md += `## About\n\n${profile.about || "_[Empty — no about section]_"}\n\n`;

  md += `## Experience\n\n`;
  if (profile.experience.length === 0) {
    md += "_[No experience entries found]_\n\n";
  } else {
    for (const exp of profile.experience) {
      md += `### ${exp.title} @ ${exp.company}${exp.isCurrent ? " *(Current)*" : ""}\n`;
      md += `- **Duration:** ${exp.duration}\n`;
      if (exp.location) md += `- **Location:** ${exp.location}\n`;
      md += `- **Description:** ${exp.description || "_[No description]_"}\n\n`;
    }
  }

  md += `## Education\n\n`;
  if (profile.education.length === 0) {
    md += "_[No education entries found]_\n\n";
  } else {
    for (const edu of profile.education) {
      md += `- **${edu.school}** — ${edu.degree} ${edu.field || ""} (${edu.duration})\n`;
      if (edu.description) md += `  ${edu.description}\n`;
    }
    md += "\n";
  }

  md += `## Skills\n\n`;
  if (profile.skills.length === 0) {
    md += "_[No skills found]_\n\n";
  } else {
    md += profile.skills.map((s: string) => `- ${s}`).join("\n") + "\n\n";
  }

  md += `## Certifications\n\n`;
  if (profile.certifications.length === 0) {
    md += "_[No certifications found]_\n\n";
  } else {
    for (const cert of profile.certifications) {
      md += `- **${cert.name}** by ${cert.issuer} (${cert.date || "N/A"})\n`;
    }
    md += "\n";
  }

  md += `## Languages\n\n`;
  if (profile.languages.length === 0) {
    md += "_[No languages listed]_\n\n";
  } else {
    for (const lang of profile.languages) {
      md += `- ${lang.name}${lang.proficiency ? ` (${lang.proficiency})` : ""}\n`;
    }
    md += "\n";
  }

  md += `## Featured\n\n`;
  if (profile.featuredItems.length === 0) {
    md += "_[No featured items]_\n\n";
  } else {
    for (const item of profile.featuredItems) {
      md += `- ${item}\n`;
    }
    md += "\n";
  }

  return md;
}

main().catch((err) => {
  console.error("❌ Fatal error:", err.message || err);
  process.exit(1);
});
