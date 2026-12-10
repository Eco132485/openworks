const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");

const previewUrl = process.env.OPENWORKS_PREVIEW_URL || "http://127.0.0.1:4173/";

async function main() {
  const browser = await chromium.launch({ headless: true });
  const errors = [];

  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      isMobile: true,
    });

    // Keep the smoke test isolated: only the local preview is reachable.
    // This prevents accidental calls to live Convex, Clerk, analytics or APIs.
    await page.route("**/*", async (route) => {
      const requestUrl = new URL(route.request().url());
      if (["127.0.0.1", "localhost"].includes(requestUrl.hostname)) {
        return route.continue();
      }
      return route.abort();
    });

    page.on("pageerror", (error) => errors.push(error.message));

    const response = await page.goto(previewUrl, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    assert.ok(response && response.ok(), `Local preview returned ${response?.status() ?? "no response"}`);

    // This waits for React to mount, not merely for Vite to return index.html.
    await page.locator("#root > *").first().waitFor({
      state: "attached",
      timeout: 20000,
    });
    await page.waitForTimeout(1200);

    const result = await page.evaluate(() => ({
      title: document.title,
      rootChildren: document.querySelector("#root")?.children.length ?? 0,
      bodyTextLength: (document.body.innerText || "").trim().length,
      readyState: document.readyState,
      viewport: {
        width: document.documentElement.clientWidth,
        height: document.documentElement.clientHeight,
      },
    }));

    fs.mkdirSync("artifacts/openworks-playwright", { recursive: true });
    await page.screenshot({
      path: "artifacts/openworks-playwright/mobile-home.png",
      fullPage: true,
    });

    const report = {
      result: errors.length === 0 ? "PASS" : "FAIL",
      preview: "local-only",
      externalNetwork: "blocked",
      browser: "Chromium",
      ...result,
      pageErrors: errors,
    };
    fs.writeFileSync(
      "artifacts/openworks-playwright/report.json",
      JSON.stringify(report, null, 2),
    );
    console.log(JSON.stringify(report, null, 2));

    assert.equal(result.title, "Openworks AI", "Unexpected browser app title");
    assert.ok(result.rootChildren > 0, "React did not mount into #root");
    assert.ok(result.bodyTextLength > 0, "The rendered page contains no visible text");
    assert.deepEqual(errors, [], "Browser uncaught errors were detected");
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
