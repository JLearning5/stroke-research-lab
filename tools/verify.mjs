import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const [base = "http://127.0.0.1:4321/", output = "qa"] = process.argv.slice(2);
const runFrom = process.env.STROKELAB_QA_MODULES || process.cwd();
const require = createRequire(resolve(runFrom, "package.json"));
const { chromium } = require("playwright");
const browser = await chromium.launch({ headless: true, channel: process.env.STROKELAB_BROWSER_CHANNEL });
const failures = [];
const origin = new URL(base).origin;
await mkdir(output, { recursive: true });

const sizes = {
  desktop: { width: 1440, height: 1000 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 },
};
const routes = [
  ["overview", "", "A closer look at stroke prediction."],
  ["lab", "lab.html", "Model lab"],
  ["results", "results.html", "Study results"],
  ["dataset", "dataset.html", "Dataset"],
  ["methodology", "methodology.html", "Methodology"],
];

async function open(page, path) {
  const response = await page.goto(new URL(path, base).href);
  assert.ok(response?.ok(), `Page response ${response?.status()} for ${path}`);
  await page.evaluate(() => document.fonts.ready);
}

async function waitForScore(page) {
  const output = page.locator("#output-content[data-score]");
  await output.waitFor({ timeout: 28000 });
  return Number(await output.getAttribute("data-score"));
}

try {
  for (const [device, viewport] of Object.entries(sizes)) {
    const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
    page.setDefaultTimeout(9000);
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    page.on("console", message => {
      if (message.type() === "error") pageErrors.push(message.text());
    });
    page.on("request", request => {
      const url = new URL(request.url());
      if (url.origin !== origin || request.method() !== "GET") failures.push(`Unexpected request ${request.method()} ${url.href}`);
    });
    for (const [route, path, heading] of routes) {
      await open(page, path);
      assert.match((await page.locator("h1").innerText()).replace(/\s+/g, " "), new RegExp(heading.replace(".", "\\.")));
      await page.locator(".brand [data-icon] svg").waitFor();
      if (route === "results") await page.locator("#metrics-table tr").first().waitFor();
      if (route === "overview") {
        const colored = await page.locator("#signal-canvas").evaluate(canvas =>
          canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data.some((value, index) => index % 4 === 3 && value > 120));
        assert.ok(colored, "Overview visualization is blank");
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(overflow <= 1, `${device} ${route} has ${overflow}px page overflow`);
      await page.screenshot({ path: resolve(output, `${device}-${route}.png`), fullPage: true, animations: "disabled" });
    }
    console.log(`${device}: page layout and overflow checks complete`);
    if (device === "mobile") {
      const menu = page.getByRole("button", { name: "Menu" });
      await menu.focus();
      await menu.press("Enter");
      assert.equal(await menu.getAttribute("aria-expanded"), "true");
      await page.keyboard.press("Escape");
      assert.equal(await menu.getAttribute("aria-expanded"), "false");
      assert.ok(await menu.evaluate(element => document.activeElement === element));
      await menu.click();
      await page.getByRole("link", { name: "Dataset", exact: true }).click();
      await page.getByRole("heading", { name: "Dataset", exact: true }).waitFor();
    }
    await open(page, "lab.html");
    const run = page.getByRole("button", { name: "Run model" });
    await run.click();
    assert.ok(await page.locator("#lab-form").evaluate(form => !form.checkValidity()));
    await page.getByRole("button", { name: "Younger adult" }).click();
    assert.equal(await page.locator("input[name=age]").inputValue(), "29");
    await run.click();
    const low = await waitForScore(page);
    console.log(`${device}: Random Forest score ${low.toFixed(4)}`);
    assert.ok(low >= 0 && low < .1);
    await page.getByRole("button", { name: "Older adult" }).click();
    assert.equal(await page.locator("[data-score]").count(), 0);
    await run.click();
    const raised = await waitForScore(page);
    assert.ok(raised > low && raised <= 1);
    await page.getByLabel("Classifier", { exact: true }).selectOption("lightgbm");
    await run.click();
    const alternate = await waitForScore(page);
    console.log(`${device}: LightGBM score ${alternate.toFixed(4)}`);
    assert.ok(alternate >= 0 && alternate <= 1 && alternate !== raised);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: resolve(output, `${device}-lab-result.png`), fullPage: true, animations: "disabled" });
    await page.getByRole("button", { name: "Reset" }).click();
    await page.getByText("Awaiting a profile").waitFor();
    assert.equal(await page.locator("input[name=age]").inputValue(), "");

    await open(page, "results.html");
    await page.locator("#metric-picker").selectOption("val_f1_at_thr");
    assert.match(await page.locator(".bar-row").first().innerText(), /Logistic Regression/);
    await page.locator("#matrix-picker").selectOption("svm");
    await page.getByText("37 of 37 stroke cases missed").waitFor();
    await page.locator("#figure-picker").selectOption("recall_confidence_curve");
    await page.locator("#study-figure").scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector("#study-figure").naturalWidth > 0);
    assert.match(await page.locator("#figure-link").getAttribute("href"), /recall_confidence/);

    await open(page, "dataset.html");
    const search = page.getByRole("searchbox");
    await search.fill("glucose");
    assert.equal(await page.locator("#field-table tr:visible").count(), 1);
    await search.fill("none of the fields");
    await page.getByText("No matching fields.").waitFor();
    await search.fill("");
    assert.equal(await page.locator("#field-table tr:visible").count(), 12);

    assert.deepEqual(pageErrors, [], `${device} browser errors`);
    console.log(`${device}: 5 pages, both models, metric and figure controls, dictionary search`);
    await page.close();
  }

  const retry = await browser.newPage();
  retry.setDefaultTimeout(9000);
  await retry.route("**/data/random-forest.json", route => route.fulfill({ status: 503, body: "retry" }), { times: 1 });
  await open(retry, "lab.html");
  await retry.getByRole("button", { name: "Older adult" }).click();
  await retry.getByRole("button", { name: "Run model" }).click();
  await retry.getByText("Model could not finish").waitFor();
  await retry.getByRole("button", { name: "Run model" }).click();
  assert.ok(Number.isFinite(await waitForScore(retry)));
  assert.deepEqual(failures, []);
  console.log("Model-download retry recovered. Observed only same-origin GET requests.");
} finally {
  await browser.close();
}
