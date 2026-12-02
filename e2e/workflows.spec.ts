import { test, expect } from '@playwright/test';

const apiBase = process.env.VITE_API_BASE_URL || 'http://127.0.0.1:4000/api';
const adminCredentials = { email: 'admin@stayflow.test', password: 'ChangeMe123!' };

test('guest books a room and receives an invoice after staff checkout', async ({ page, request }) => {
  const email = `guest-${Date.now()}@example.test`;
  await page.goto('/reserve/room-40?checkIn=2027-06-10&checkOut=2027-06-12&adults=2&children=0');

  await expect(page.getByText('Your stay details')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Full name').fill('Playwright Guest');
  await page.getByLabel('email', { exact: true }).fill(email);
  await page.getByLabel('phone', { exact: true }).fill('+923001234567');
  await page.getByLabel('Create password').fill('PlaywrightPass123!');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Payment at the hotel')).toBeVisible();

  const bookingResponsePromise = page.waitForResponse((response) =>
    response.url().endsWith('/guest/bookings') &&
    response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: /confirm reservation/i }).click();
  const bookingResponse = await bookingResponsePromise;
  expect(bookingResponse.status()).toBe(201);
  const booking = await bookingResponse.json();
  await expect(page.getByText('Reservation request received')).toBeVisible();
  await expect(page.getByText(booking.reference, { exact: true })).toBeVisible();

  const guestSession = await page.evaluate(() => JSON.parse(sessionStorage.getItem('stayflow.tokens') || 'null'));
  expect(guestSession?.accessToken).toBeTruthy();

  const adminLogin = await request.post(`${apiBase}/auth/login`, { data: adminCredentials });
  expect(adminLogin.ok()).toBeTruthy();
  const adminToken = (await adminLogin.json()).accessToken;
  const headers = { Authorization: `Bearer ${adminToken}` };
  const confirm = await request.post(`${apiBase}/bookings/${booking.id}/confirm`, { headers });
  expect(confirm.status()).toBe(200);
  const payment = await request.post(`${apiBase}/bookings/${booking.id}/payments`, {
    headers,
    data: { amount: 1000, type: 'advance', method: 'cash' },
  });
  expect(payment.status()).toBe(201);
  const checkIn = await request.post(`${apiBase}/bookings/${booking.id}/check-in`, { headers, data: {} });
  expect(checkIn.status()).toBe(200);
  const checkOut = await request.post(`${apiBase}/bookings/${booking.id}/check-out`, { headers, data: {} });
  expect(checkOut.status()).toBe(200);
  expect(checkOut.headers()['content-type']).toContain('application/json');

  const invoice = await request.get(`${apiBase}/bookings/${booking.id}/invoice`, { headers });
  expect(invoice.status()).toBe(200);
  expect((await invoice.json()).bookingId).toBe(booking.id);
  const guestInvoices = await request.get(`${apiBase}/guest/invoices`, {
    headers: { Authorization: `Bearer ${guestSession.accessToken}` },
  });
  expect(guestInvoices.status()).toBe(200);
  expect((await guestInvoices.json()).data.some((row: { bookingId: string }) => row.bookingId === booking.id)).toBe(true);
});

test('admin creates a real walk-in stay from the front desk screen', async ({ page, request }) => {
  await page.goto('/admin/login');
  await page.getByLabel('Email address').fill(adminCredentials.email);
  await page.getByLabel('Password').fill(adminCredentials.password);
  await page.getByRole('button', { name: /enter workspace/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.getByRole('link', { name: 'Front desk' }).click();
  await expect(page.getByText('Check-in & check-out')).toBeVisible();
  await page.getByRole('button', { name: /walk-in guest/i }).click();
  await expect(page.getByLabel('Guest').locator('option[value="guest-1"]')).toBeAttached();
  await page.locator('select').filter({ has: page.locator('option[value="guest-1"]') }).selectOption('guest-1');
  await expect(page.getByLabel('Room').locator('option[value="room-38"]')).toBeAttached();
  await page.locator('select').filter({ has: page.locator('option[value="room-38"]') }).selectOption('room-38');
  await page.getByLabel('Check-in').fill('2027-07-01');
  await page.getByLabel('Check-out').fill('2027-07-02');
  await page.getByLabel('Adults').fill('1');
  await page.getByLabel('Guest identity document checked and verified').check();

  const walkInResponsePromise = page.waitForResponse((response) =>
    response.url().endsWith('/check-in/walk-in') &&
    response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: /create walk-in reservation & check in/i }).click();
  const walkInResponse = await walkInResponsePromise;
  expect(walkInResponse.status()).toBe(201);
  const walkIn = await walkInResponse.json();
  expect(walkIn.status).toBe('Checked-in');

  const session = await page.evaluate(() => JSON.parse(sessionStorage.getItem('stayflow.tokens') || 'null'));
  const headers = { Authorization: `Bearer ${session.accessToken}` };
  const checkout = await request.post(`${apiBase}/bookings/${walkIn.id}/check-out`, { headers, data: {} });
  expect(checkout.status()).toBe(200);
  const invoice = await request.get(`${apiBase}/bookings/${walkIn.id}/invoice`, { headers });
  expect(invoice.status()).toBe(200);
  expect((await invoice.json()).bookingId).toBe(walkIn.id);
});

test('guest can modify and cancel only their own reservation from My Stays', async ({ page, request }) => {
  const email = `manage-${Date.now()}@example.test`;
  const signup = await request.post(`${apiBase}/auth/signup`, {
    data: { name: 'Manage Guest', email, password: 'ManageGuestPass123!', phone: '+923009876543' },
  });
  expect(signup.status()).toBe(201);
  const session = await signup.json();
  const created = await request.post(`${apiBase}/guest/bookings`, {
    headers: { Authorization: `Bearer ${session.accessToken}` },
    data: { roomId: 'room-39', checkIn: '2027-08-01', checkOut: '2027-08-03', adults: 2, children: 0 },
  });
  expect(created.status()).toBe(201);

  await page.addInitScript(({ tokens, user }) => {
    sessionStorage.setItem('stayflow.tokens', JSON.stringify(tokens));
    sessionStorage.setItem('stayflow.user', JSON.stringify(user));
  }, {
    tokens: { accessToken: session.accessToken, refreshToken: session.refreshToken },
    user: session.user,
  });
  await page.goto('/guest/stays');
  await expect(page.getByText('Your stays.')).toBeVisible();
  await page.getByRole('button', { name: 'Manage stay' }).click();
  const dateInputs = page.locator('input[type="date"]');
  await dateInputs.nth(0).fill('2027-08-02');
  await dateInputs.nth(1).fill('2027-08-04');
  await page.getByRole('button', { name: 'Save date changes' }).click();
  await expect(page.getByText('2027-08-02 → 2027-08-04')).toBeVisible();

  await page.getByRole('button', { name: 'Manage stay' }).click();
  await page.getByLabel('Cancellation reason').fill('Travel plans changed');
  await page.getByRole('button', { name: 'Cancel reservation' }).click();
  await expect(page.getByText('cancelled', { exact: false })).toBeVisible();
});

test('operations canvas moves a confirmed reservation by drag and drop', async ({ page, request }) => {
  const adminLogin = await request.post(`${apiBase}/auth/login`, { data: adminCredentials });
  expect(adminLogin.ok()).toBeTruthy();
  const adminToken = (await adminLogin.json()).accessToken;
  const headers = { Authorization: `Bearer ${adminToken}` };
  const created = await request.post(`${apiBase}/bookings`, {
    headers,
    data: { guestId: 'guest-9', roomId: 'room-35', checkIn: '2027-09-10', checkOut: '2027-09-12', adults: 2 },
  });
  expect(created.status()).toBe(201);
  const booking = await created.json();
  const confirmed = await request.post(`${apiBase}/bookings/${booking.id}/confirm`, { headers });
  expect(confirmed.status()).toBe(200);

  await page.goto('/admin/login');
  await page.getByLabel('Email address').fill(adminCredentials.email);
  await page.getByLabel('Password').fill(adminCredentials.password);
  await page.getByRole('button', { name: /enter workspace/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
  const sourceRoom = page.getByText('135', { exact: true }).locator('xpath=ancestor::button[1]');
  const targetRoom = page.getByText('136', { exact: true }).locator('xpath=ancestor::button[1]');
  await expect(sourceRoom).toBeVisible();
  await expect(targetRoom).toBeVisible();
  const moveResponsePromise = page.waitForResponse((response) =>
    response.url().endsWith(`/bookings/${booking.id}`) &&
    response.request().method() === 'PATCH',
  );
  await sourceRoom.dragTo(targetRoom);
  const moveResponse = await moveResponsePromise;
  expect(moveResponse.status()).toBe(200);
  const moved = await request.get(`${apiBase}/bookings?search=${booking.reference}`, { headers });
  expect(moved.status()).toBe(200);
  expect((await moved.json()).data[0].roomIds).toContain('room-36');
});
