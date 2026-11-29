import { openWorkspace } from './workspace.mjs';
import { test, expect } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
test.use({ baseURL: process.env.BASE_URL || 'http://127.0.0.1:4173' });

test('desktop workspace preserves local session and exports safe CSV', async ({ page }) => {
  await openWorkspace(page);
  await expect(page.getByRole('heading', { name: /Better decisions/i })).toBeVisible();
  await expect(page.locator('.event')).toHaveCount(6);
  await page.getByRole('textbox', { name: 'Our team name' }).fill('Blue City FC');
  await page.getByPlaceholder('e.g. Left side exposed during transition...').fill('Opposition overloaded the left flank.');
  await page.getByRole('button', { name: 'Log observation' }).click();
  await expect(page.locator('.event')).toHaveCount(7);
  await page.getByRole('button', { name: 'Save session' }).click();
  await expect(page.getByText(/Saved in this browser tab only/)).toBeVisible();
  await page.getByRole('button', { name: /Delete event at minute/ }).first().click();
  await expect(page.locator('.event')).toHaveCount(6);
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button', { name: 'Restore' }).click();
  await expect(page.locator('.event')).toHaveCount(7);
  await expect(page.getByRole('textbox', { name: 'Our team name' })).toHaveValue('Blue City FC');
  const downloadPromise=page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV' }).click();
  const download=await downloadPromise;
  expect(download.suggestedFilename()).toBe('matchmind-observations.csv');
  const csv=readFileSync(await download.path(),'utf8');
  expect(csv).toContain('Opposition overloaded the left flank.');
});

test('mobile layout avoids horizontal overflow and supports notebook actions', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openWorkspace(page);
  await expect(page.getByRole('heading', { name: /Better decisions/i })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save session' })).toBeVisible();
  const overflow=await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.getByRole('button', { name: 'Export CSV' }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Export CSV' })).toBeEnabled();
  await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: /AI studio/i }).click();
  await expect(page).toHaveURL(/#ai-studio$/);
});

test('dynamic fixture labels and latest recorded event stay accurate', async ({page}) => {
  await openWorkspace(page);
  await expect(page.getByText('LAST RECORDED EVENT · 41′')).toBeVisible();
  await page.getByRole('textbox', {name:'Our team name'}).fill('Scarlet City');
  await expect(page.locator('.team-monogram.blue')).toHaveText('S');
  await page.getByPlaceholder('e.g. Left side exposed during transition...').fill('Observed pressing detail.');
  await page.getByLabel('MIN', {exact:true}).fill('120');
  await page.getByRole('button', {name:'Log observation'}).click();
  await expect(page.getByText('LAST RECORDED EVENT · 120′')).toBeVisible();
});


test('cloud and hybrid inference require informed cloud-transfer consent; local mode does not', async ({ page }) => {
  await openWorkspace(page);
  const studio=page.locator('#ai-studio');
  const generate=studio.getByRole('button', { name: /Generate match intelligence/i });
  const consent=studio.getByRole('checkbox', { name: /I understand that this analysis may use cloud inference/i });
  await studio.getByRole('button', { name: /^Cloud Remote model only$/i }).click();
  await expect(generate).toBeDisabled();
  await expect(consent).toBeVisible();
  await consent.check();
  await expect(generate).toBeEnabled();
  await studio.getByRole('button', { name: /^Hybrid Device first, cloud fallback$/i }).click();
  await expect(consent).toBeChecked();
  await expect(generate).toBeEnabled();
  await studio.getByRole('button', { name: /^On-device Local model only$/i }).click();
  await expect(consent).not.toBeVisible();
  await expect(generate).toBeEnabled();
});


test('capture clean desktop and mobile visual review screenshots', async ({ page },testInfo) => {
  mkdirSync('artifacts', { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await openWorkspace(page);
  await page.screenshot({ path: 'artifacts/matchmind-'+testInfo.project.name+'-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.screenshot({ path: 'artifacts/matchmind-'+testInfo.project.name+'-mobile.png', fullPage: true });
});


test('tactical signals are derived from observations and clear with the notebook', async ({ page }) => {
  await openWorkspace(page);
  await expect(page.getByRole('heading', { name: 'Signals worth reviewing' })).toBeVisible();
  await expect(page.locator('.signal-card').first()).toContainText('21′');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Clear notes' }).click();
  await expect(page.locator('.signal-card')).toHaveCount(0);
  await expect(page.getByText(/No tactical findings are inferred from an empty notebook/i)).toBeVisible();
});


test('judges can use the demo without registration, and start a blank match safely', async ({page}) => {
  await openWorkspace(page);
  await expect(page.getByText('No login required · Fictional data ready to try')).toBeVisible();
  await expect(page.getByRole('button',{name:'Explore the demo'})).toBeVisible();
  await page.getByRole('button',{name:'Explore the demo'}).click();
  await expect(page.locator('#ai-studio')).toBeVisible();
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Start blank match'}).click();
  await expect(page.locator('.event')).toHaveCount(0);
  await expect(page.getByRole('textbox',{name:'Our team name'})).toHaveValue('Our team');
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Load demo match'}).click();
  await expect(page.locator('.event')).toHaveCount(6);
  await expect(page.getByRole('textbox',{name:'Our team name'})).toHaveValue('Eastport FC');
});


test('cloud consent is revoked when the evidence changes', async ({ page }) => {
  await openWorkspace(page);
  const studio=page.locator('#ai-studio');
  await studio.getByRole('button', { name: /^Cloud Remote model only$/i }).click();
  const consent=studio.getByRole('checkbox', { name: /I understand that this analysis may use cloud inference/i });
  await consent.check();
  await expect(consent).toBeChecked();
  await page.getByPlaceholder('e.g. Left side exposed during transition...').fill('An additional recovery was logged.');
  await page.getByRole('button', { name: 'Log observation' }).click();
  await expect(consent).not.toBeChecked();
  await expect(studio.getByRole('button', { name: /Generate match intelligence/i })).toBeDisabled();
});

test('keyboard users can skip directly to the workspace', async ({ page }) => {
  await openWorkspace(page);
  await expect(page.getByRole('link', {name:'Skip to match workspace'})).toBeAttached();
  await page.keyboard.press('Tab');
  const link=page.getByRole('link', {name:'Skip to match workspace'});
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main-content$/);
});


test('coach can correct an observation without deleting it, and undo accidental removal', async ({page}) => {
  await openWorkspace(page);
  await page.getByRole('button',{name:'Edit event at minute 8'}).click();
  await page.getByRole('textbox',{name:'Edit observation text at 8'}).fill('Recovery on the left in the 8th minute.');
  await page.getByRole('button',{name:'Save changes'}).click();
  await expect(page.getByText('Recovery on the left in the 8th minute.')).toBeVisible();
  await expect(page.locator('.event')).toHaveCount(6);
  await page.getByRole('button',{name:'Delete event at minute 8'}).click();
  await expect(page.locator('.event')).toHaveCount(5);
  await page.getByRole('button',{name:'Undo deletion'}).click();
  await expect(page.locator('.event')).toHaveCount(6);
  await expect(page.getByText('Recovery on the left in the 8th minute.')).toBeVisible();
});

test('filters find evidence without modifying AI summary or event counts', async ({page}) => {
  await openWorkspace(page);
  const notes=page.locator('#notebook');
  await notes.getByLabel('Filter by team').selectOption('Opponent');
  await expect(notes.locator('.event')).toHaveCount(2);
  await expect(page.getByText('Showing 2 of 6 logged observations.')).toBeVisible();
  await expect(page.getByText('From 6 logged observations').first()).toBeVisible();
  await notes.getByLabel('Filter by event').selectOption('Wide overload');
  await expect(notes.locator('.event')).toHaveCount(1);
  await notes.getByLabel('Search notes').fill('no matching observations');
  await expect(notes.locator('.event')).toHaveCount(0);
  await expect(page.getByText(/Your original notes have not changed/)).toBeVisible();
  await notes.getByLabel('Search notes').fill('');
  await notes.getByLabel('Filter by team').selectOption('All');
  await notes.getByLabel('Filter by event').selectOption('All');
  await expect(notes.locator('.event')).toHaveCount(6);
});

test('portable JSON export and import works locally with confirmation and rejects invalid data', async ({page}) => {
  await openWorkspace(page);
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export session'}).click();
  const sessionDownload=await download;
  expect(sessionDownload.suggestedFilename()).toBe('matchmind-session.json');
  const raw=readFileSync(await sessionDownload.path(),'utf8');
  const json=JSON.parse(raw);
  expect(json.events).toHaveLength(6);
  expect(json).not.toHaveProperty('output');
  page.once('dialog', dialog=>dialog.accept());
  await page.getByRole('button',{name:'Clear notes'}).click();
  await expect(page.locator('.event')).toHaveCount(0);
  page.once('dialog',dialog=>dialog.accept());
  await page.getByLabel('Choose MatchMind session JSON file').setInputFiles({
    name:'matchmind-session.json',mimeType:'application/json',buffer:Buffer.from(raw)
  });
  await expect(page.locator('.event')).toHaveCount(6);
  const before=await page.locator('.event').count();
  await page.getByLabel('Choose MatchMind session JSON file').setInputFiles({
    name:'invalid-session.json',mimeType:'application/json',buffer:Buffer.from('{"schemaVersion":2,"events":[{"id":"../../"}]}')
  });
  await expect(page.getByText(/Import rejected/)).toBeVisible();
  await expect(page.locator('.event')).toHaveCount(before);
});

test('320px and 200 percent equivalent narrow viewport has no horizontal page overflow', async ({page}) => {
  await page.setViewportSize({width:320,height:760});
  await openWorkspace(page);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await expect(page.getByRole('button',{name:'Import session'})).toBeVisible();
});
