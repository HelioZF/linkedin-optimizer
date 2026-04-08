import { chromium, Browser, Page, BrowserContext } from "playwright";
import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";
import type { LinkedInProfile, Experience, Education, Certification, Language } from "./types.js";

dotenv.config();

const DATA_DIR = path.join(process.cwd(), "profile-data");
const SESSION_FILE = path.join(process.cwd(), "linkedin.session.json");

export async function scrapeLinkedInProfile(
  profileUrl?: string
): Promise<LinkedInProfile> {
  const browser = await chromium.launch({
    headless: false,
    slowMo: 50,
  });

  const context = await loadOrCreateContext(browser);
  const page = await context.newPage();

  try {
    // Navigate to LinkedIn
    await page.goto("https://www.linkedin.com", { waitUntil: "domcontentloaded" });
    await handleLogin(page, context);

    // Navigate to profile page first
    const targetUrl = profileUrl || "https://www.linkedin.com/in/me/";
    console.log(`\n📄 Navigating to profile: ${targetUrl}`);
    await page.goto(targetUrl, { waitUntil: "domcontentloaded" });

    // If /in/me/, wait for redirect to real profile URL
    if (!profileUrl) {
      await page.waitForURL((u) => {
        const s = u.toString();
        return s.includes("/in/") && !s.endsWith("/in/me/");
      }, { timeout: 15000 }).catch(() => {});
    }
    await page.waitForTimeout(2000);

    const url = page.url();
    console.log(`📄 Profile URL: ${url}\n`);

    // === Strategy 1: Direct API fetch (most reliable) ===
    console.log("🔌 Fetching profile data via LinkedIn API...");
    let apiData = await directApiFetch(page, url);

    let profile: LinkedInProfile;

    if (apiData) {
      console.log("✅ Got structured data from LinkedIn API");
      profile = parseVoyagerData(apiData, url);
    } else {
      // === Strategy 2: Save to PDF ===
      console.log("⚠️  API fetch failed, trying Save to PDF...");
      await saveToPdf(page);

      // === Strategy 3: Basic text dump ===
      console.log("📋 Extracting text from page...");
      profile = await extractBasicProfile(page, url);
    }

    // Save session for reuse
    await context.storageState({ path: SESSION_FILE });

    // Save extracted data
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

    const jsonPath = path.join(DATA_DIR, "profile.json");
    fs.writeFileSync(jsonPath, JSON.stringify(profile, null, 2), "utf-8");
    console.log(`\n✅ Profile data saved to ${jsonPath}`);

    return profile;
  } finally {
    await browser.close();
  }
}

// ─── Session ────────────────────────────────────────────────

async function loadOrCreateContext(browser: Browser): Promise<BrowserContext> {
  if (fs.existsSync(SESSION_FILE)) {
    console.log("🔑 Reusing saved LinkedIn session...");
    return browser.newContext({ storageState: SESSION_FILE });
  }
  return browser.newContext();
}

// ─── Login ──────────────────────────────────────────────────

async function handleLogin(page: Page, context: BrowserContext): Promise<void> {
  await page.waitForTimeout(2000);

  // Already logged in?
  if (isLoggedInUrl(page.url())) {
    console.log("✅ Already logged in to LinkedIn");
    return;
  }

  // Try auto-login with .env credentials
  const email = process.env.LINKEDIN_EMAIL;
  const password = process.env.LINKEDIN_PASSWORD;

  if (email && password) {
    console.log("🔐 Logging in with saved credentials...");
    try {
      // Wait for the login form
      await page.waitForSelector('input[name="session_key"]', { timeout: 10000 });
      await page.fill('input[name="session_key"]', email);
      await page.fill('input[name="session_password"]', password);
      await page.click('button[type="submit"]');

      // Wait for redirect to logged-in page
      await page.waitForURL(
        (url) => isLoggedInUrl(url.toString()),
        { timeout: 30000 }
      );

      console.log("✅ Auto-login successful!");
      await page.waitForLoadState("domcontentloaded");
      await page.waitForTimeout(2000);

      // Save session immediately after successful login
      await context.storageState({ path: SESSION_FILE });
      console.log("💾 Session saved for next time");
      return;
    } catch (err) {
      console.log("⚠️  Auto-login failed, falling back to manual login...");
    }
  }

  // Manual login fallback
  console.log("\n" + "=".repeat(60));
  console.log("👤 Please log in to LinkedIn in the browser window.");
  console.log("   The script will continue once you're logged in.");
  console.log("");
  console.log("   TIP: Add LINKEDIN_EMAIL and LINKEDIN_PASSWORD to .env");
  console.log("   to skip this step next time.");
  console.log("=".repeat(60) + "\n");

  await page.waitForURL(
    (url) => isLoggedInUrl(url.toString()),
    { timeout: 120000 }
  );

  console.log("✅ Login detected!");
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(3000);

  // Save session immediately
  await context.storageState({ path: SESSION_FILE });
  console.log("💾 Session saved for next time");
}

function isLoggedInUrl(url: string): boolean {
  return (
    url.includes("/feed") ||
    (url.includes("/in/") && !url.includes("/login")) ||
    url.includes("/mynetwork") ||
    url.includes("/messaging") ||
    url.includes("/notifications")
  );
}

// ─── Strategy 1: Direct Voyager API Fetch ───────────────────

async function directApiFetch(page: Page, profileUrl: string): Promise<any | null> {
  const slugMatch = profileUrl.match(/\/in\/([^/?]+)/);
  if (!slugMatch) return null;
  const slug = slugMatch[1];

  // Try multiple API endpoints — LinkedIn changes decoration IDs over time
  const endpoints = [
    // Full profile with all entities (most complete)
    `/voyager/api/identity/dash/profiles?q=memberIdentity&memberIdentity=${slug}&decorationId=com.linkedin.voyager.dash.deco.identity.profile.FullProfileWithEntities-93`,
    // Simpler decoration that's more stable
    `/voyager/api/identity/dash/profiles?q=memberIdentity&memberIdentity=${slug}&decorationId=com.linkedin.voyager.dash.deco.identity.profile.FullProfileWithEntities-88`,
    // WebFullProfile — another common decoration
    `/voyager/api/identity/dash/profiles?q=memberIdentity&memberIdentity=${slug}&decorationId=com.linkedin.voyager.dash.deco.identity.profile.WebFullProfileWithEntities-26`,
    // Basic profile info endpoint
    `/voyager/api/identity/profiles/${slug}/profileView`,
  ];

  for (const endpoint of endpoints) {
    try {
      const result: any = await page.evaluate(`
        (async () => {
          try {
            var csrfToken = document.cookie
              .split('; ')
              .find(function(c) { return c.startsWith('JSESSIONID='); });
            csrfToken = csrfToken ? csrfToken.split('=')[1].replace(/"/g, '') : '';

            var resp = await fetch('https://www.linkedin.com${endpoint}', {
              headers: {
                'csrf-token': csrfToken,
                'x-restli-protocol-version': '2.0.0',
                'accept': 'application/vnd.linkedin.normalized+json+2.1',
              },
              credentials: 'include',
            });

            if (!resp.ok) return { error: resp.status, endpoint: '${endpoint.substring(0, 80)}' };
            return await resp.json();
          } catch (e) {
            return { error: String(e) };
          }
        })()
      `);

      if (result && !result.error) {
        // Check if this response actually has useful data (not just a stub)
        const included = result.included || [];
        const hasProfile = included.some(function(item: any) {
          return item.firstName || item.headline || item.summary;
        });

        if (hasProfile || included.length > 5) {
          console.log(`  ✅ API fetch succeeded! (${included.length} entities)`);
          return result;
        }
        console.log(`  ⚠️  API returned stub (${included.length} entities), trying next...`);
      } else {
        console.log(`  ⚠️  API returned ${result?.error}, trying next endpoint...`);
      }
    } catch (err) {
      console.log(`  ⚠️  API fetch failed: ${err}`);
    }
  }

  return null;
}

// ─── Parse Voyager API Response ─────────────────────────────

function parseVoyagerData(data: any, profileUrl: string): LinkedInProfile {
  // Voyager responses contain "included" array with all entities
  const included: any[] = data.included || data.elements || [];
  const dataObj = Array.isArray(data) ? {} : data;

  // Collect all entity items from various response shapes
  const allItems = [
    ...included,
    ...(dataObj.data?.identityDashProfilesByMemberIdentity?.elements || []),
    ...(dataObj.elements || []),
  ];

  // Find the main profile entity
  const profileEntity = allItems.find(
    (item: any) =>
      item.$type === "com.linkedin.voyager.dash.identity.profile.Profile" ||
      item.$type === "com.linkedin.voyager.identity.shared.MiniProfile" ||
      item.$type === "com.linkedin.voyager.identity.profile.Profile" ||
      (item.firstName && item.lastName && item.headline)
  );

  // Extract experiences
  const experiences = allItems
    .filter(
      (item: any) =>
        item.$type === "com.linkedin.voyager.dash.identity.profile.Position" ||
        item.$type === "com.linkedin.voyager.identity.profile.Position" ||
        (item.companyName && item.title && !item.schoolName)
    )
    .map((pos: any): Experience => ({
      title: pos.title || "",
      company: pos.companyName || pos.company?.name || "",
      companyUrl: pos.companyUrn || "",
      duration: formatDateRange(pos.dateRange || pos.timePeriod),
      location: pos.locationName || pos.location || "",
      description: pos.description || "",
      isCurrent: !pos.dateRange?.end && !pos.timePeriod?.endDate,
    }));

  // Extract education
  const education = allItems
    .filter(
      (item: any) =>
        item.$type === "com.linkedin.voyager.dash.identity.profile.Education" ||
        item.$type === "com.linkedin.voyager.identity.profile.Education" ||
        (item.schoolName && !item.companyName)
    )
    .map((edu: any): Education => ({
      school: edu.schoolName || edu.school?.name || "",
      degree: edu.degreeName || edu.degree || "",
      field: edu.fieldOfStudy || "",
      duration: formatDateRange(edu.dateRange || edu.timePeriod),
      description: edu.description || "",
    }));

  // Extract skills
  const skills = allItems
    .filter(
      (item: any) =>
        item.$type === "com.linkedin.voyager.dash.identity.profile.Skill" ||
        item.$type === "com.linkedin.voyager.identity.profile.Skill" ||
        (item.name && item.$type?.includes?.("Skill"))
    )
    .map((s: any) => s.name || "")
    .filter(Boolean);

  // Extract certifications
  const certifications = allItems
    .filter(
      (item: any) =>
        item.$type?.includes?.("Certification") ||
        (item.name && item.authority)
    )
    .map((c: any): Certification => ({
      name: c.name || "",
      issuer: c.authority || "",
      date: c.displaySource || "",
    }));

  // Extract languages
  const languages = allItems
    .filter((item: any) => item.$type?.includes?.("Language"))
    .map((l: any): Language => ({
      name: l.name || "",
      proficiency: l.proficiency || "",
    }));

  const profile: LinkedInProfile = {
    fullName: profileEntity
      ? `${profileEntity.firstName || ""} ${profileEntity.lastName || ""}`.trim()
      : "",
    headline: profileEntity?.headline || "",
    location:
      profileEntity?.locationName ||
      profileEntity?.geoLocationName ||
      profileEntity?.location?.basicLocation?.countryCode ||
      "",
    about: profileEntity?.summary || findSummary(allItems) || "",
    profileUrl,
    connectionCount: profileEntity?.connectionCount?.toString() || "",
    experience: experiences,
    education,
    skills,
    certifications,
    languages,
    recommendations: [],
    featuredItems: [],
    rawSections: { _voyagerItemCount: allItems.length.toString() },
  };

  // Save raw API data for debugging
  const rawPath = path.join(DATA_DIR, "voyager-raw.json");
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(rawPath, JSON.stringify(data, null, 2), "utf-8");
  console.log(`  💾 Raw API data saved to ${rawPath}`);

  return profile;
}

function findSummary(items: any[]): string {
  for (const item of items) {
    if (item.summary && typeof item.summary === "string" && item.summary.length > 30) {
      return item.summary;
    }
  }
  return "";
}

function formatDateRange(dateRange: any): string {
  if (!dateRange) return "";

  const start = dateRange.start || dateRange.startDate;
  const end = dateRange.end || dateRange.endDate;

  const fmt = (d: any) => {
    if (!d) return "Present";
    const month = d.month ? String(d.month).padStart(2, "0") : "01";
    return `${month}/${d.year || ""}`;
  };

  return `${fmt(start)} - ${fmt(end)}`;
}

// ─── Strategy 2: Save to PDF ────────────────────────────────

async function saveToPdf(page: Page): Promise<void> {
  try {
    const moreButton = await page.$('button:has-text("More"), button[aria-label*="More"]');
    if (!moreButton) {
      console.log("  ℹ️  'More' button not found, skipping PDF save");
      return;
    }

    await moreButton.click();
    await page.waitForTimeout(1000);

    const saveBtn = await page.$(
      '[aria-label*="Save to PDF"], [data-control-name*="save_to_pdf"], :text("Save to PDF")'
    );
    if (saveBtn) {
      const downloadPromise = page.waitForEvent("download", { timeout: 15000 });
      await saveBtn.click();

      const download = await downloadPromise;
      const pdfPath = path.join(DATA_DIR, "linkedin-profile.pdf");
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      await download.saveAs(pdfPath);
      console.log(`  📄 LinkedIn PDF saved to ${pdfPath}`);
    } else {
      console.log("  ℹ️  'Save to PDF' option not found in menu");
      await page.keyboard.press("Escape");
    }
  } catch (err) {
    console.log(`  ℹ️  PDF save failed: ${err}`);
  }
}

// ─── Strategy 3: Basic text dump (last resort) ──────────────

async function extractBasicProfile(page: Page, profileUrl: string): Promise<LinkedInProfile> {
  // Use string-based evaluate to avoid tsx __name injection issue
  const pageData: any = await page.evaluate(`
    (() => {
      var result = { h1: '', sections: {}, title: document.title };

      var h1 = document.querySelector('h1');
      if (h1) result.h1 = h1.textContent.trim();

      var sections = document.querySelectorAll('section');
      for (var i = 0; i < sections.length; i++) {
        var section = sections[i];
        var heading = section.querySelector('h2, [id]');
        var id = (heading && (heading.id || heading.textContent.trim())) || ('section-' + i);
        result.sections[id] = section.textContent.trim();
      }

      return result;
    })()
  `);

  return {
    fullName: pageData.h1 || "",
    headline: "",
    location: "",
    about: "",
    profileUrl,
    experience: [],
    education: [],
    skills: [],
    certifications: [],
    languages: [],
    recommendations: [],
    featuredItems: [],
    rawSections: pageData.sections || {},
  };
}
