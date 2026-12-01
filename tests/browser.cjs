/* npm install --no-save --package-lock=false playwright @sparticuz/chromium @axe-core/playwright
 * Start a static server on port 3000, then: node tests/browser.cjs
 * Optional: SITE_URL, CHROMIUM_PATH, LD_LIBRARY_PATH for your environment.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const { chromium } = require("playwright");
const Chromium = require("@sparticuz/chromium").default;
const { AxeBuilder } = require("@axe-core/playwright");
const url = process.env.SITE_URL || "http://127.0.0.1:3000";
(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH || (await Chromium.executablePath()),
    args: Chromium.args,
    headless: true,
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const errors = [],
    violations = [],
    outbound = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.exposeFunction("recordViolation", (value) =>
    violations.push(value),
  );
  await page.addInitScript(() =>
    document.addEventListener("securitypolicyviolation", (event) =>
      window.recordViolation(event.violatedDirective),
    ),
  );
  page.on("request", (request) => {
    if (!request.url().startsWith(new URL(url).origin))
      outbound.push(request.url());
  });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator(".product-card:visible").count(), 4);
  await page.locator("#show-more").click();
  assert.equal(await page.locator(".product-card:visible").count(), 6);
  await page.locator("#sort").selectOption("price-asc");
  assert.equal(
    await page
      .locator(".product-card:visible")
      .first()
      .getAttribute("data-product"),
    "lavande",
  );
  await page.locator("#sort").selectOption("price-desc");
  assert.equal(
    await page
      .locator(".product-card:visible")
      .first()
      .getAttribute("data-product"),
    "olivier",
  );
  await page.locator("#sort").selectOption("featured");
  await page.locator('[data-detail="eden"]').click();
  assert.equal(await page.locator("#product-dialog").isVisible(), true);
  await page.locator("#detail-add").click();
  assert.equal(await page.locator("#cart-count").textContent(), "1");
  await page.locator(".cart-toggle").click();
  assert.equal(await page.locator("main").getAttribute("inert"), "");
  await page.locator('[data-delta="1"]').click();
  assert.match(await page.locator("#cart-total").textContent(), /7\s*000 DA/);
  await page.locator("#checkout").click();
  await page.locator('[name="name"]').fill("<img src=x onerror=alert(1)>");
  await page.locator('[name="phone"]').fill("0550123456");
  await page.locator('[name="address"]').fill("Alger, Bab Ezzouar");
  const promise = page.waitForEvent("download");
  await page.locator('#checkout-form [type="submit"]').click();
  const download = await promise;
  assert.equal(download.suggestedFilename(), "maison-flora-recapitulatif.txt");
  const summary = await fs.readFile(await download.path(), "utf8");
  assert.match(summary, /<img src=x onerror=alert\(1\)>/);
  assert.equal(await page.locator('img[src="x"]').count(), 0);
  assert.equal(await page.locator('[name="name"]').inputValue(), "");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#cart-drawer").isVisible(), false);
  assert.equal(await page.locator("main").getAttribute("inert"), null);
  await page.reload();
  assert.equal(await page.locator("#cart-count").textContent(), "2");
  await page.locator('[data-favorite="eden"]').click();
  await page.locator('[data-filter="favorites"]').click();
  assert.equal(await page.locator(".product-card:visible").count(), 1);
  await page.locator('[data-filter="plantes"]').click();
  assert.equal(await page.locator(".product-card:visible").count(), 3);
  await page.locator("#search-toggle").click();
  await page.locator("#search").fill("mediterraneen");
  assert.equal(await page.locator(".product-card:visible").count(), 1);
  await page.locator("#search").fill("<img src=x onerror=alert(1)>");
  assert.equal(await page.locator("#empty-state").isVisible(), true);
  assert.equal(await page.locator('img[src="x"]').count(), 0);
  await page.locator("#search").fill("' OR 1=1; DROP TABLE products;--");
  assert.equal(await page.locator("#empty-state").isVisible(), true);
  await page.keyboard.press("Escape");
  await page.locator("#reset-filters").click();
  await page.locator("#privacy-info").click();
  await page.locator("#clear-local-data").click();
  assert.deepEqual(
    await page.evaluate(() => [
      localStorage.getItem("flora-cart"),
      localStorage.getItem("flora-favorites"),
    ]),
    [null, null],
  );
  await page.keyboard.press("Escape");
  // Hostile storage: malformed values, unexpected keys and prototype pollution attempts.
  await page.evaluate(() => {
    localStorage.setItem(
      "flora-cart",
      '{"eden":2,"olivier":999,"lavande":-1,"iceberg":"3","__proto__":{"polluted":true},"<img src=x onerror=alert(1)>":1}',
    );
    localStorage.setItem(
      "flora-favorites",
      '["eden","eden","<svg onload=alert(1)>","__proto__"]',
    );
  });
  await page.reload();
  assert.deepEqual(
    await page.evaluate(() => JSON.parse(localStorage.getItem("flora-cart"))),
    { eden: 2 },
  );
  assert.deepEqual(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem("flora-favorites")),
    ),
    ["eden"],
  );
  assert.equal(await page.evaluate(() => ({}).polluted), undefined);
  await page.evaluate(() => {
    localStorage.setItem("flora-cart", "{broken json");
    localStorage.setItem("flora-favorites", "null");
  });
  await page.reload();
  assert.equal(await page.locator("#cart-count").textContent(), "0");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      `overflow at ${width}px`,
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".menu-toggle").click();
  assert.equal(await page.locator(".mobile-nav").isVisible(), true);
  await page.keyboard.press("Escape");
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    console.log(
      `Accessibility (${width}px):`,
      JSON.stringify(
        accessibility.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => ({
            target: n.target,
            summary: n.failureSummary,
          })),
        })),
        null,
        2,
      ),
    );
    assert.equal(accessibility.violations.length, 0);
  }
  const badImages = await page
    .locator("img[src]")
    .evaluateAll((images) =>
      images
        .filter((img) => img.complete && img.naturalWidth === 0)
        .map((img) => img.src),
    );
  assert.deepEqual(badImages, []);
  assert.deepEqual(errors, []);
  assert.deepEqual(violations, [], "No CSP violations during normal use");
  assert.deepEqual(outbound, [], "No requests to third-party origins");
  // An inline script inserted into the DOM must be blocked by CSP.
  await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "window.__cspProbe = true";
    document.body.append(script);
  });
  assert.equal(await page.evaluate(() => window.__cspProbe), undefined);
  const noJS = await browser.newPage({ javaScriptEnabled: false });
  await noJS.goto(url);
  assert.equal(await noJS.locator(".product-card:visible").count(), 6);
  assert.equal(await noJS.locator(".header-actions").isVisible(), false);
  assert.equal(await noJS.locator("noscript").isVisible(), true);
  const restricted = await browser.newPage();
  await restricted.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Storage unavailable", "SecurityError");
      },
    }),
  );
  await restricted.goto(url);
  assert.equal(await restricted.locator(".product-card:visible").count(), 4);
  await restricted.locator('[data-add="eden"]').click();
  assert.equal(await restricted.locator("#cart-count").textContent(), "1");
  console.log(
    "PASS: catalogue, sort, details, cart, download, storage, search/XSS payloads, CSP, no-JS, restricted storage, mobile and accessibility.",
  );
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
