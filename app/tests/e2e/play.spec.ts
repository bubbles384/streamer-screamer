import { expect, test, type Page } from '@playwright/test';
import type { GameSession } from '../../src/session/GameSession';

type TestWindow = Window & { __session: GameSession };

const state = (page: Page) => page.evaluate(() => (window as unknown as TestWindow).__session.snapshot());
const fastForward = (page: Page, milliseconds: number) => page.evaluate((total) => {
  for (let time = 0; time < total; time += 250) (window as unknown as TestWindow).__session.advance(250);
}, milliseconds);

async function startNight(page: Page, query = '?seed=3'): Promise<void> {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`/${query}`);
  await page.getByRole('button', { name: 'I understand' }).click();
  await page.getByRole('button', { name: 'Start night' }).click();
  await expect(page.getByText('LIVE', { exact: true })).toBeVisible();
}

/** Plays by the rules with real commands until the Scream is available. */
async function playUntilScreamReady(page: Page): Promise<void> {
  const ready = await page.evaluate(async () => {
    const load = (path: string) => import(/* @vite-ignore */ path);
    const { ABILITY_RULES } = await load('/src/data/abilities.ts');
    const { ROOMS, roomDistance } = await load('/src/data/rooms.ts');
    const session = (window as unknown as TestWindow).__session;
    const hearing = [1, 0.8, 0.6, 0.45];
    const novelty = [1, 0.6, 0.3, 0.1];
    let plan: { ability: string; room: string; target: string; value: number } | null = null;
    let lastUse = -10_000;
    for (let tick = 0; tick < 12_000; tick += 1) {
      const now = session.snapshot();
      if (now.outcome) return false;
      const finishing = now.dread >= 80 && now.objectives.investigateCount >= 3;
      if (finishing) {
        plan = null;
        if (!session.screamFailure()) return true;
        if (!now.drift && now.hushRoom !== 'studio') session.dispatch({ type: 'drift', room: 'studio' });
      } else if (!now.drift) {
        if (!plan && now.clockMs - now.lastPerceivedAtMs >= 5000 && now.clockMs - lastUse >= 5000) {
          for (const [ability, rule] of Object.entries(ABILITY_RULES) as [string, any][]) {
            if (ability === 'scream' || now.presence < rule.presence || now.cooldowns[ability as 'nudge'] > 0 || rule.tier > now.tier) continue;
            for (const room of Object.keys(ROOMS)) {
              const hops = roomDistance(now.wren.room, room);
              if ((now.secured as string[]).includes(`${room}.${rule.target}`)) continue;
              if (rule.target === 'light' && !now.lights[room as 'studio']) continue;
              if (ability === 'apparition' && (hops > 0 || room === 'landing' || now.wren.movement || (room === 'studio' && now.wren.state !== 'STREAMING'))) continue;
              const perception = hops === 0 ? 1 : rule.noise * hearing[hops]!;
              const uses = Math.min(3, now.novelty[`${room}.${ability}` as 'studio.nudge']?.uses ?? 0);
              let value = rule.dread * perception * novelty[uses]! * (ability === now.lastPerceivedAbility ? 1 : 1.3);
              const rooms = now.objectives.investigatedRooms as string[];
              if (rooms.length < 3 && room !== 'studio' && !rooms.includes(room) && rule.lure && perception * [0.5, 0.8, 0.5, 0.2][now.tier]! >= 0.3) value += 8;
              if (value > 2.5 && value > (plan?.value ?? 0)) plan = { ability, room, target: rule.target, value };
            }
          }
        }
        if (plan && now.hushRoom !== plan.room) session.dispatch({ type: 'drift', room: plan.room as 'studio' });
        else if (plan) {
          session.dispatch({ type: 'use', ability: plan.ability, ...(plan.target === 'room' ? {} : { anchor: `${plan.room}.${plan.target}` }) } as never);
          plan = null;
          lastUse = now.clockMs;
        }
      }
      session.advance(50);
    }
    return false;
  });
  expect(ready).toBe(true);
}

test('a full night can be won, with a quiet wind-up before the scream', async ({ page }) => {
  await startNight(page);
  await playUntilScreamReady(page);
  await page.keyboard.press('7');
  await expect(page.getByText('The house falls quiet.')).toBeVisible();
  expect((await state(page)).ending?.phase).toBe('windup');
  await expect(page.getByText('Wren screams, live on camera.')).toBeVisible({ timeout: 8000 });
  expect((await state(page)).ending?.phase).toBe('scream');
  await expect(page.getByRole('heading', { name: /Clipped · Rank [ABC]/ })).toBeVisible({ timeout: 8000 });
});

test('spamming one scare ends in a Walkout, and playing again resets the night', async ({ page }) => {
  await startNight(page);
  for (let attempt = 0; attempt < 60 && !(await state(page)).outcome; attempt += 1) {
    await page.keyboard.press('1');
    await page.keyboard.press('1');
    await fastForward(page, 6000);
  }
  await expect(page.getByRole('heading', { name: 'Wren walked out' })).toBeVisible();
  await page.getByRole('button', { name: 'Play again' }).click();
  const fresh = await state(page);
  expect(fresh.outcome).toBeNull();
  expect(fresh.suspicion).toBe(0);
  expect(fresh.clockMs).toBeLessThan(5000);
});

test('doing nothing ends in a Sign-off', async ({ page }) => {
  await startNight(page);
  await fastForward(page, 601_000);
  await expect(page.getByRole('heading', { name: 'Wren signed off' })).toBeVisible();
});

test('plays by keyboard, and the browser keeps its own shortcuts', async ({ page }) => {
  await startNight(page);
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await state(page)).hushRoom).toBe('landing');
  await page.keyboard.press('3');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await state(page)).cooldowns.knock).toBeGreaterThan(0);
  await expect(page.getByTestId('meter-reason')).toContainText('Suspicion +');
  await page.keyboard.press('Control+4');
  expect((await state(page)).cooldowns.whisper).toBe(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Take a breath' })).toBeVisible();
});

test('clicking a target clears the chosen ability, and right-click only cancels', async ({ page }) => {
  await startNight(page);
  const nudge = page.getByRole('button', { name: /Nudge/ });
  await nudge.click();
  await page.locator('canvas').click({ position: { x: 1200, y: 700 }, button: 'right' });
  await expect(nudge).toHaveAttribute('aria-pressed', 'false');
  expect((await state(page)).drift).toBeNull();
  await nudge.click();
  await page.locator('canvas').click({ position: { x: 540, y: 190 } });
  await expect.poll(async () => (await state(page)).cooldowns.nudge).toBeGreaterThan(0);
  await expect(nudge).toHaveAttribute('aria-pressed', 'false');
});

test('shows a ready combo and explains it', async ({ page }) => {
  await startNight(page);
  await page.keyboard.press('2');
  await page.keyboard.press('2');
  await expect(page.getByRole('button', { name: /Nudge.*COMBO READY/ })).toBeVisible({ timeout: 4000 });
  await page.keyboard.press('1');
  await page.keyboard.press('1');
  await expect(page.getByTestId('meter-reason')).toContainText('COMBO Trick of the Light!');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('list', { name: 'Combos' })).toContainText('Lights Out');
});

test('explains why Suspicion rose', async ({ page }) => {
  await startNight(page);
  await page.keyboard.press('4');
  await page.waitForTimeout(300);
  await page.keyboard.press('1');
  await page.keyboard.press('1');
  await expect(page.getByTestId('meter-reason')).toContainText('too soon');
  await expect(page.getByTestId('meter-reason')).toContainText('she saw it move');
});

test('time stands still behind menus and in a window that is too small', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/');
  await page.waitForTimeout(600);
  expect((await state(page)).clockMs).toBe(0);
  await page.getByRole('button', { name: 'I understand' }).click();
  await page.getByRole('button', { name: 'Start night' }).click();
  await page.setViewportSize({ width: 1000, height: 700 });
  await expect(page.getByRole('heading', { name: 'Window too small' })).toBeVisible();
  const before = (await state(page)).clockMs;
  await page.waitForTimeout(600);
  expect((await state(page)).clockMs).toBe(before);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await expect(page.getByRole('button', { name: 'Resume night' })).toBeVisible();
});

test('each night differs unless a seed is given', async ({ page }) => {
  await startNight(page, '');
  const first = (await state(page)).seed;
  await startNight(page, '');
  expect((await state(page)).seed).not.toBe(first);
  await startNight(page, '?seed=42');
  expect((await state(page)).seed).toBe(42);
});

test('text is at least 20 px on the stage and the panels do not overflow', async ({ page }) => {
  await startNight(page);
  await page.keyboard.press('1');
  const layout = await page.evaluate(() => ({
    small: [...document.querySelectorAll('.react-stage *')]
      .filter((element) => [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent?.trim()))
      .filter((element) => parseFloat(getComputedStyle(element).fontSize) < 20 && !element.classList.contains('visually-hidden'))
      .map((element) => element.textContent),
    overflowing: [...document.querySelectorAll('.stream-bar, .chat-panel, .objective-panel, .ability-panel, .ability-button, .meters-panel')]
      .filter((element) => element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1)
      .map((element) => `${element.className}: ${element.textContent}`),
  }));
  expect(layout).toEqual({ small: [], overflowing: [] });
});
