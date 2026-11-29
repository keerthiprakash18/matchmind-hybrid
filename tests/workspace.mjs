import {expect} from '@playwright/test';

/** Wait for React and font layout before keyboard or pointer assertions.
 * The navigation load event alone can precede React's first commit in WebKit.
 */
export async function openWorkspace(page) {
  const response=await page.goto('/');
  await expect(page.getByRole('heading',{name:/Better decisions/i})).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  return response;
}
