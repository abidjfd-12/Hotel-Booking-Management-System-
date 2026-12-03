import { test, expect } from '@playwright/test';

test('demo mode opens the admin dashboard without login', async ({ page }) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\\/admin$/);
  await expect(page.getByText('Demo Admin')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Admin navigation' }).getByRole('link', { name: 'Operations' })).toBeVisible();
});

test('/admin/login redirects to the demo dashboard', async ({ page }) => {
  await page.goto('/admin/login');
  await expect(page).toHaveURL(/\\/admin$/);
  await expect(page.getByText('Demo Admin')).toBeVisible();
});

test('guest can switch to admin and admin can return to guest', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'View as Admin' }).click();
  await expect(page).toHaveURL(/\\/admin$/);
  await page.getByRole('button', { name: 'View as Guest' }).first().click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', { name: /stayflow/i }).first()).toBeVisible();
});

test('guest and admin navigation remain usable at required viewport widths', async ({ page }) => {
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Book Now' })).toHaveCount(width >= 1024 ? 1 : 0);
    if (width < 1024) {
      const menu = page.getByRole('button', { name: 'Open navigation menu' });
      await expect(menu).toBeVisible();
      await menu.click();
      await expect(page.getByRole('dialog', { name: 'Guest navigation' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog', { name: 'Guest navigation' })).toHaveCount(0);
    }
    const guestOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(guestOverflow, `Guest horizontal overflow at ${width}px`).toBe(false);

    await page.goto('/admin');
    const adminMenu = page.getByRole('button', { name: 'Open admin navigation' });
    if (width < 1024) {
      await expect(adminMenu).toBeVisible();
      await adminMenu.click();
      const drawer = page.getByRole('dialog', { name: 'Admin navigation' });
      await expect(drawer).toBeVisible();
      await expect(drawer.getByRole('link')).toHaveCount(10);
      await page.keyboard.press('Escape');
      await expect(drawer).toHaveCount(0);
    } else {
      await expect(adminMenu).toHaveCount(0);
    }
    const adminOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(adminOverflow, `Admin horizontal overflow at ${width}px`).toBe(false);
  }
});
