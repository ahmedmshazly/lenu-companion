// Navigation suite — desktop nav links, mobile menu (phone), skip link,
// language toggle, workspace link.
// See ~/workspace/lenu/site-upgrade/E2E_PLAN.md §5 (Navigation).
import { test, expect, gotoHome, expectNoConsoleErrors } from './helpers';
import { mockApi } from './mocks';

const NAV_TARGETS = ['demos', 'services', 'work', 'pricing', 'faq'];
const MENU_LINK_TARGETS = [...NAV_TARGETS, 'notes', 'founder'];

test('desktop nav links @smoke — five links scroll to their sections', async ({ page, consoleErrors }) => {
  test.skip(test.info().project.name !== 'desktop', 'desktop nav is hidden below 880px');

  await mockApi(page);
  await gotoHome(page, 'ar');

  const nav = page.locator('header nav');
  await expect(nav).toBeVisible();
  const links = nav.locator('a');
  await expect(links).toHaveCount(5);
  for (let i = 0; i < NAV_TARGETS.length; i++) {
    await expect(links.nth(i)).toHaveAttribute('href', `#${NAV_TARGETS[i]}`);
  }

  // Clicking a link scrolls its section into view and updates the hash.
  await links.nth(3).click(); // pricing
  await expect(page.locator('section#pricing')).toBeInViewport();
  expect(page.url()).toContain('#pricing');
  await links.nth(0).click(); // demos
  await expect(page.locator('section#demos')).toBeInViewport();
  expect(page.url()).toContain('#demos');

  expectNoConsoleErrors(consoleErrors);
});

test('desktop nav hidden and menu button shown below 880px', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const project = test.info().project.name;
  if (project === 'desktop') {
    await expect(page.locator('header nav')).toBeVisible();
    await expect(page.locator('button.menu-button')).toBeHidden();
  } else {
    // Tablet (768px) and phone (390px) are both below the 880px breakpoint.
    await expect(page.locator('header nav')).toBeHidden();
    await expect(page.locator('button.menu-button')).toBeVisible();
  }

  expectNoConsoleErrors(consoleErrors);
});

test('skip link — first Tab stop, Enter moves focus to main', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  // The skip link is the first element rendered inside #root.
  const first = await page.evaluate(() => {
    const root = document.querySelector('#root')?.firstElementChild as HTMLElement | null;
    return root ? { tag: root.tagName, cls: root.className } : null;
  });
  expect(first?.tag).toBe('A');
  expect(first?.cls).toContain('skip');
  await expect(page.locator('a.skip').first()).toHaveAttribute('href', '#main');

  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => {
    const el = document.activeElement;
    return el ? { tag: el.tagName, cls: (el as HTMLElement).className, href: (el as HTMLAnchorElement).href ?? '' } : null;
  });
  expect(focused?.cls).toContain('skip');

  await page.keyboard.press('Enter');
  await expect(page.evaluate(() => document.activeElement?.id)).resolves.toBe('main');

  expectNoConsoleErrors(consoleErrors);
});

test('language toggle — flips ar↔en, dir, localStorage and ?lang=', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const toggle = page.locator('button.ghost');
  await expect(toggle).toHaveAttribute('aria-label', /^Switch to English/);
  await expect(page.evaluate(() => document.documentElement.dir)).resolves.toBe('rtl');

  await toggle.click();
  await expect(page.evaluate(() => document.documentElement.dir)).resolves.toBe('ltr');
  await expect(page.evaluate(() => document.documentElement.lang)).resolves.toBe('en');
  await expect(page.evaluate(() => localStorage.getItem('lenu-lang'))).resolves.toBe('en');
  expect(page.url()).toContain('lang=en');
  await expect(toggle).toHaveAttribute('aria-label', /Switch to Arabic/);
  await expect(page.locator('section#home h1')).toHaveText('Technology on your side.');

  // Persisted across reload.
  await page.reload();
  await expect(page.locator('main#main')).toBeVisible();
  await expect(page.evaluate(() => document.documentElement.lang)).resolves.toBe('en');

  // Flip back.
  await toggle.click();
  await expect(page.evaluate(() => document.documentElement.dir)).resolves.toBe('rtl');
  await expect(page.evaluate(() => localStorage.getItem('lenu-lang'))).resolves.toBe('ar');
  expect(page.url()).toContain('lang=ar');

  expectNoConsoleErrors(consoleErrors);
});

test('fresh load with ?lang=en — pre-paint lang/dir are English', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'en');
  await expect(page.evaluate(() => document.documentElement.lang)).resolves.toBe('en');
  await expect(page.evaluate(() => document.documentElement.dir)).resolves.toBe('ltr');
  await expect(page.locator('section#home h1')).toHaveText('Technology on your side.');

  expectNoConsoleErrors(consoleErrors);
});

test('workspace link carries ?lang= and points at app.lenu.me', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const headerLink = page.locator('header a.small-button');
  await expect(headerLink).toHaveAttribute('href', 'https://app.lenu.me/?lang=ar');

  await page.locator('button.ghost').click();
  await expect(headerLink).toHaveAttribute('href', 'https://app.lenu.me/?lang=en');

  expectNoConsoleErrors(consoleErrors);
});

test('mobile menu — absent when closed, opens with all links', async ({ page, consoleErrors }) => {
  test.skip(test.info().project.name !== 'phone', 'mobile menu is phone-only (≤880px)');

  await mockApi(page);
  await gotoHome(page, 'ar');

  await expect(page.locator('#mobile-menu')).toHaveCount(0);
  const button = page.locator('button.menu-button');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toHaveAttribute('aria-controls', 'mobile-menu');

  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  const menu = page.locator('#mobile-menu');
  await expect(menu).toBeVisible();
  const links = menu.locator('a');
  await expect(links).toHaveCount(MENU_LINK_TARGETS.length + 1); // + workspace link
  // Every link is rendered as a tappable row, not just present in the DOM.
  await expect(links.first()).toBeVisible();
  await expect(links.last()).toBeVisible();
  for (let i = 0; i < MENU_LINK_TARGETS.length; i++) {
    await expect(links.nth(i)).toHaveAttribute('href', `#${MENU_LINK_TARGETS[i]}`);
  }
  await expect(links.last()).toHaveAttribute('href', 'https://app.lenu.me/?lang=ar');

  expectNoConsoleErrors(consoleErrors);
});

test('mobile menu — focus trapped, Tab wraps both ways', async ({ page, consoleErrors }) => {
  test.skip(test.info().project.name !== 'phone', 'mobile menu is phone-only (≤880px)');

  await mockApi(page);
  await gotoHome(page, 'ar');
  await page.locator('button.menu-button').click();
  const menu = page.locator('#mobile-menu');
  const links = menu.locator('a');
  await expect(links).toHaveCount(MENU_LINK_TARGETS.length + 1);

  // Focus the last link, Tab wraps to the first.
  await links.last().focus();
  await page.keyboard.press('Tab');
  await expect(page.evaluate(() => (document.activeElement as HTMLAnchorElement)?.href)).resolves.toContain('#demos');

  // Shift+Tab on the first link wraps to the last.
  await page.keyboard.press('Shift+Tab');
  await expect(page.evaluate(() => (document.activeElement as HTMLAnchorElement)?.href)).resolves.toContain('app.lenu.me');

  expectNoConsoleErrors(consoleErrors);
});

test('mobile menu — Escape closes and returns focus to the button', async ({ page, consoleErrors }) => {
  test.skip(test.info().project.name !== 'phone', 'mobile menu is phone-only (≤880px)');

  await mockApi(page);
  await gotoHome(page, 'ar');
  const button = page.locator('button.menu-button');
  await button.click();
  await expect(page.locator('#mobile-menu')).toBeVisible();

  // Focus inside the menu, then Escape.
  await page.locator('#mobile-menu a').first().focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('#mobile-menu')).toHaveCount(0);
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(page.evaluate(() => document.activeElement?.className)).resolves.toContain('menu-button');

  expectNoConsoleErrors(consoleErrors);
});

test('mobile menu — closes on resize above 880px', async ({ page, consoleErrors }) => {
  test.skip(test.info().project.name !== 'phone', 'mobile menu is phone-only (≤880px)');

  await mockApi(page);
  await gotoHome(page, 'ar');
  await page.locator('button.menu-button').click();
  await expect(page.locator('#mobile-menu')).toBeVisible();

  await page.setViewportSize({ width: 1000, height: 800 });
  await expect(page.locator('#mobile-menu')).toHaveCount(0);
  await expect(page.locator('button.menu-button')).toBeHidden();
  await expect(page.locator('header nav')).toBeVisible();

  expectNoConsoleErrors(consoleErrors);
});

test('mobile menu — link click focuses the section heading and closes the menu', async ({ page, consoleErrors }) => {
  test.skip(test.info().project.name !== 'phone', 'mobile menu is phone-only (≤880px)');

  await mockApi(page);
  await gotoHome(page, 'ar');
  await page.locator('button.menu-button').click();
  await page.locator('#mobile-menu a[href="#pricing"]').click();

  await expect(page.locator('#mobile-menu')).toHaveCount(0);
  await expect(page.evaluate(() => document.activeElement?.id)).resolves.toBe('pricing-title');
  await expect(page.locator('section#pricing')).toBeInViewport();

  expectNoConsoleErrors(consoleErrors);
});
