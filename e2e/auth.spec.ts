import { test, expect } from '@playwright/test';

const adminCredentials = {
  email: 'admin@stayflow.test',
  password: 'ChangeMe123!',
};

async function signInAsAdmin(page: import('@playwright/test').Page) {
  await page.goto('/admin/login');
  await page.getByLabel('Email address').fill(adminCredentials.email);
  await page.getByLabel('Password').fill(adminCredentials.password);
  await page.getByRole('button', { name: /enter workspace/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test('protected admin routes require staff authentication', async ({ page }) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});

test('staff can sign in through the normal login flow', async ({ page }) => {
  await signInAsAdmin(page);
  await expect(page.getByRole('navigation', { name: 'Desktop admin navigation' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Operations' })).toBeVisible();
});

test('guest navigation is responsive and contains no admin impersonation shortcut', async ({ page }) => {
  for (const width of [320, 375, 767, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('link', { name: /view as admin|switch to admin/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /view as admin|switch to admin/i })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Book Now' })).toHaveCount(width >= 1024 ? 1 : 0);

    if (width < 768) {
      const menu = page.getByRole('button', { name: 'Open navigation menu' });
      await expect(menu).toBeVisible();
      await menu.click();
      await expect(page.getByRole('dialog', { name: 'Guest navigation' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog', { name: 'Guest navigation' })).toHaveCount(0);
    } else {
      await expect(page.getByRole('navigation', { name: 'Guest navigation' })).toBeVisible();
    }

    const guestOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(guestOverflow, `Guest horizontal overflow at ${width}px`).toBe(false);
  }
});

test('admin navigation uses desktop header and mobile drawer', async ({ page }) => {
  for (const width of [320, 375, 767, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await signInAsAdmin(page);

    const adminMenu = page.getByRole('button', { name: 'Open admin navigation' });
    if (width < 768) {
      await expect(adminMenu).toBeVisible();
      await adminMenu.click();
      const drawer = page.getByRole('dialog', { name: 'Admin navigation' });
      await expect(drawer).toBeVisible();
      await expect(drawer.getByRole('link')).toHaveCount(10);
      await page.keyboard.press('Escape');
      await expect(drawer).toHaveCount(0);
    } else {
      await expect(adminMenu).toHaveCount(0);
      await expect(page.getByRole('navigation', { name: 'Desktop admin navigation' })).toBeVisible();
    }

    const adminOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(adminOverflow, `Admin horizontal overflow at ${width}px`).toBe(false);
  }
});
