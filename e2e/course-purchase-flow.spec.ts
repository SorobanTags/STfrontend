import { test, expect } from '@playwright/test';

test.describe('course purchase flow', () => {
  test('browse, open detail, and reach checkout with a course in the cart', async ({ page, request }) => {
    for (const route of ['/courses', '/courses/react-fundamentals', '/checkout']) {
      await request.get(route);
    }

    await page.goto('/courses');
    await expect(page.getByRole('heading', { name: /courses/i }).first()).toBeVisible();

    await page.goto('/courses/react-fundamentals');
    await expect(page.getByRole('heading', { name: 'React Fundamentals for Beginners' })).toBeVisible();

    await page.evaluate(() => {
      localStorage.setItem('sorobanlard_cart', JSON.stringify({
        state: {
          items: [{
            courseId: 'course-react-fundamentals',
            course: {
              id: 'course-react-fundamentals',
              title: 'React Fundamentals for Beginners',
              slug: 'react-fundamentals',
              price: 49.99,
              category: 'Web Development',
              instructor: { name: 'Sarah Chen' },
            },
            addedAt: new Date().toISOString(),
          }],
        },
        version: 0,
      }));
    });

    await page.goto('/checkout');
    await expect(page.getByText('Review your order')).toBeVisible();
    await expect(page.getByText('React Fundamentals for Beginners')).toBeVisible();
  });

  test('checkout promo failure does not advance the order', async ({ page }) => {
    await page.goto('/checkout');
    await page.evaluate(() => {
      localStorage.setItem('sorobanlard_cart', JSON.stringify({
        state: {
          items: [{
            courseId: 'course-react-fundamentals',
            course: {
              id: 'course-react-fundamentals',
              title: 'React Fundamentals for Beginners',
              slug: 'react-fundamentals',
              price: 49.99,
              category: 'Web Development',
              instructor: { name: 'Sarah Chen' },
            },
            addedAt: new Date().toISOString(),
          }],
        },
        version: 0,
      }));
    });

    await page.reload();
    await page.getByPlaceholder(/promo code/i).fill('INVALID');
    await page.getByRole('button', { name: /apply/i }).click();
    await expect(page.getByText(/invalid or expired promo code/i)).toBeVisible();
    await expect(page.getByText('Review your order')).toBeVisible();
  });
});
