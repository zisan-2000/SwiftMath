// Requires a disposable assignment and synthetic student accounts on private Blob staging.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { isAbsolute } from "node:path";

const env = process.env;
const stage = new URL(env.HOMEWORK_QA_URL ?? "https://invalid.invalid");
assert(env.HOMEWORK_QA_WRITE === "synthetic-only", "Explicit synthetic staging opt-in required");
assert(stage.protocol === "https:" && stage.hostname === env.HOMEWORK_QA_STAGING_HOST &&
  stage.origin === stage.href.slice(0, -1) &&
  !/(^|\.)abacuslms\.com$/.test(stage.hostname), "Use the authorized staging origin only");
assert(isAbsolute(env.HOMEWORK_QA_PLAYWRIGHT ?? ""), "Set the absolute path to playwright-core");
assert(env.HOMEWORK_QA_PAGE && env.HOMEWORK_QA_PHOTO, "Provide a fresh workbook page and synthetic PNG");

const { chromium } = createRequire(import.meta.url)(env.HOMEWORK_QA_PLAYWRIGHT);
const png = await readFile(env.HOMEWORK_QA_PHOTO);
assert(png.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) && png.length <= 8 * 1024 * 1024);
const browser = await chromium.launch({ executablePath: env.HOMEWORK_QA_CHROME || undefined });
const base = stage.origin;
const uploadPath = /^\/api\/student\/homework\/uploads\/[a-f0-9-]+$/;
let step = "sign-in";

async function signIn(role) {
  const email = env[`HOMEWORK_QA_${role}_EMAIL`];
  const password = env[`HOMEWORK_QA_${role}_PASSWORD`];
  assert(email && password);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 },
    isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await context.addInitScript(() =>
    localStorage.setItem("swiftmath:pwa-install-state", JSON.stringify({ permanent: true })));
  const response = await context.request.post(base + "/api/auth/sign-in/email", {
    headers: { origin: base }, data: { email, password },
  });
  assert.equal(response.status(), 200, role + " staging sign-in failed");
  return context;
}

try {
  const student = await signIn("STUDENT");
  const page = await student.newPage();
  page.setDefaultTimeout(60_000);
  const route = "/student/homework";
  await page.goto(base + route);
  assert.equal(new URL(page.url()).pathname, route);
  const feature = page.locator(".hw-feature");
  const gallery = feature.locator('input[type="file"]:not([capture])');
  const selectPhoto = () => gallery.setInputFiles({ name: "synthetic.png", mimeType: "image/png", buffer: png });
  const isIntent = response => new URL(response.url()).pathname === "/api/student/homework/uploads" &&
    response.request().method() === "POST";
  let submissionId, lostResponse = false;
  await page.route(url => url.origin === base && uploadPath.test(url.pathname), async intercepted => {
    if (intercepted.request().method() !== "POST") { await intercepted.continue(); return; }
    const result = await intercepted.fetch();
    if (step === "final photo" && result.ok() && !lostResponse) {
      lostResponse = true;
      await intercepted.abort();
    } else await intercepted.fulfill({ response: result });
  });
  step = "first photo";
  await feature.getByRole("combobox", { name: "Workbook page" }).fill(env.HOMEWORK_QA_PAGE);
  await selectPhoto();
  const [first] = await Promise.all([
    page.waitForResponse(isIntent), feature.getByRole("button", { name: /Upload first photo/ }).click(),
  ]);
  assert.equal((await first.json()).transport, "blob");
  await feature.getByText("Photograph the finished work on this page.", { exact: true }).waitFor();
  await feature.getByRole("button", { name: "Choose from gallery" }).waitFor();
  step = "final photo";
  await selectPhoto();
  const [final, receipt] = await Promise.all([
    page.waitForResponse(isIntent),
    page.waitForResponse(response => uploadPath.test(new URL(response.url()).pathname) &&
      response.request().method() === "GET" && response.ok()),
    feature.getByRole("button", { name: "Submit final photo" }).click(),
  ]);
  assert.equal((await final.json()).transport, "blob");
  submissionId = (await receipt.json()).completedSubmissionId;
  assert(lostResponse && submissionId, "Official final receipt was not recovered");
  step = "photo authorization";
  for (const kind of ["first", "final"]) {
    const path = base + "/api/homework/photos/" + encodeURIComponent(submissionId) + "/" + kind;
    const own = await student.request.get(path);
    assert.equal(own.status(), 200);
    assert.match(own.headers()["cache-control"], /no-store/);
    for (const role of ["PEER", "OTHER_INSTITUTE"]) {
      if (kind === "first") continue;
      const other = await signIn(role);
      assert.equal((await other.request.get(path)).status(), 404);
      await other.close();
    }
  }
  console.log("PASS: private Blob First and Final Photo, lost final response, cross-account photo isolation");
} catch {
  console.error("FAIL: " + step + ". Inspect sanitized status and route in authorized staging.");
  process.exitCode = 1;
} finally {
  await browser.close();
}
