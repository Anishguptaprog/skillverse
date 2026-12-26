import { expect, test, type Browser, type Page } from "@playwright/test";

// Needs the Go server. Build and start the site with NEXT_PUBLIC_COOP_SERVER_URL set, then:
// COOP_E2E=1 pnpm test:e2e coop
test.skip(!process.env.COOP_E2E, "co-op server not running");
test.use({ baseURL: "http://localhost:3000" });

const PLAY = "/play/production-down";

async function newPlayer(browser: Browser, url: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto(url);
  return page;
}

/** Hosts as the app engineer and returns the invite link the panel builds. */
async function hostRoom(browser: Browser, scenario: string) {
  const host = await newPlayer(browser, `http://localhost:3000${PLAY}?scenario=${scenario}`);
  await host.evaluate(() => {
    navigator.clipboard.writeText = async (text) => void (document.title = text);
  });
  await host.getByRole("button", { name: /host as app engineer/i }).click();
  await host.getByRole("button", { name: /copy invite link/i }).click();
  await expect(host).toHaveTitle(/token=/);
  return { host, invite: await host.title() };
}

const act = (page: Page, name: RegExp) => page.getByRole("button", { name }).click();
const pauseClock = (page: Page) => act(page, /^auto$/i);
const showActions = async (page: Page, project: string) => {
  if (project === "mobile") await act(page, /^actions$/i);
};

test("both players see each other and chat", async ({ browser }) => {
  const { host, invite } = await hostRoom(browser, "black-friday-meltdown");
  await expect(host.getByText("Waiting for Partner")).toBeVisible();
  const guest = await newPlayer(browser, invite);
  await expect(host.getByText("Partner Connected")).toBeVisible();
  await expect(guest.getByText("Partner Connected")).toBeVisible();
  await expect(guest.getByText("Role: Infrastructure Engineer")).toBeVisible();

  await guest.getByPlaceholder(/message your co-op partner/i).fill("checking the database");
  await act(guest, /^send$/i);
  await expect(host.getByText("checking the database")).toBeVisible();

  await guest.close();
  await expect(host.getByText("Waiting for Partner")).toBeVisible();
});

test("a full game stays in sync for both players", async ({ browser }, { project }) => {
  const { host, invite } = await hostRoom(browser, "black-friday-meltdown");
  const guest = await newPlayer(browser, invite);
  await expect(guest.getByText("Partner Connected")).toBeVisible();
  await act(host, /acknowledge alert/i);
  await expect(guest.getByText("Response Actions").or(guest.getByRole("button", { name: /^actions$/i })).first()).toBeVisible();
  for (const p of [host, guest]) await showActions(p, project.name);
  await pauseClock(host);

  // Each engineer can only run their own actions, and both see what happened.
  await expect(guest.getByRole("button", { name: /inspect application logs/i })).toBeDisabled();
  await act(host, /inspect application logs/i);
  for (const p of [host, guest]) await expect(p.getByRole("status")).toContainText(/bypassing cache/i);
  await act(guest, /inspect db slow-query log/i);
  await act(guest, /add index on/i);
  await expect(host.getByText("$850")).toBeVisible();

  // Either player can move the team to the diagnosis.
  await act(guest, /proceed to root cause diagnosis/i);
  await expect(host.getByText(/what caused this incident/i)).toBeVisible();
  await host.getByText(/repeated unindexed sequential-scan/i).click();
  await act(host, /submit diagnosis/i);
  const scores: string[] = [];
  for (const p of [host, guest]) {
    const heading = p.getByRole("heading", { name: /score:/i });
    await expect(heading).toBeVisible();
    await p.waitForTimeout(1200);
    scores.push(await heading.innerText());
  }
  expect(scores[0]).toBe(scores[1]);

  // The team can go straight on to another incident together.
  await act(guest, /next incident/i);
  for (const p of [host, guest]) {
    await expect(p.getByRole("button", { name: /acknowledge alert/i })).toBeVisible();
  }
  const titles = await Promise.all([host, guest].map((p) => p.getByRole("heading", { level: 1 }).innerText()));
  expect(titles[0]).not.toBe("The Black Friday Meltdown");
  expect(titles[0]).toBe(titles[1]);
});

test("a player who joins late or reloads catches up", async ({ browser }, { project }) => {
  const { host, invite } = await hostRoom(browser, "black-friday-meltdown");
  await act(host, /acknowledge alert/i);
  await showActions(host, project.name);
  await pauseClock(host);
  await act(host, /inspect application logs/i);
  await act(host, /enable redis cache for promo/i);
  await expect(host.getByText("$900")).toBeVisible();

  const guest = await newPlayer(browser, invite);
  await expect(guest.getByText("$900")).toBeVisible();
  await guest.reload();
  await expect(guest.getByText("Partner Connected")).toBeVisible();
  await expect(guest.getByText("$900")).toBeVisible();
});

test("a broken invite explains itself", async ({ browser }) => {
  const guest = await newPlayer(
    browser,
    `http://localhost:3000${PLAY}?scenario=black-friday-meltdown&room=nope&token=nope&role=infra`,
  );
  await expect(guest.getByText(/room not found or expired/i)).toBeVisible();
});
