import { openWorkspace } from './workspace.mjs';
import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import * as commonmark from 'commonmark';
import {readFile} from 'node:fs/promises';

test.use({baseURL:process.env.BASE_URL||'http://127.0.0.1:4173'});

const draft = page => page.getByRole('textbox',{name:'WHAT HAPPENED?',exact:true});
const consent = page => page.getByRole('checkbox',{name:/may use cloud inference/i});
const generate = page => page.getByRole('button',{name:'Generate match intelligence',exact:true});

// Synthetic, deferred SDK boundary for request-state tests ONLY.
// None of these responses is evidence of Firebase, Nano, Cloud, latency or AI quality.
async function deferredAI(page,text='Overview: Synthetic QA fixture.\nInsights:\n- At minute 8 a recovery was logged.\nCoaching adjustments:\n- Review the notes.\nLimitations: This is a UI test fixture.') {
  await page.route('**/src/firebaseAI.ts*',route=>route.fulfill({
    contentType:'application/javascript',
    body:`export const isFirebaseConfigured=()=>true;
      const qaText=${JSON.stringify(text)};
      window.qaRequests=[];
      export function generateAnalysis(prompt,mode,progress,signal) {
        return new Promise((resolve,reject)=>{
          const request={aborted:false,complete:()=>resolve({text:qaText,source:'in_cloud'}),fail:reject};
          window.qaRequests.push(request);
          signal?.addEventListener('abort',()=>{request.aborted=true;reject(signal.reason);},{once:true});
        });
      }`
  }));
  await openWorkspace(page);
  await consent(page).check();
}

test('clearing notes removes logged, saved, editing and unsubmitted private notes',async({page})=>{
  await openWorkspace(page);
  await page.getByRole('button',{name:'Save session',exact:true}).click();
  await draft(page).fill('Private unsubmitted note');
  await page.getByRole('button',{name:'Edit event at minute 8',exact:true}).click();
  await page.getByLabel('Edit observation text at 8').fill('Private edit draft');
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Clear notes',exact:true}).click();
  await expect(draft(page)).toHaveValue('');
  await expect(page.locator('.event')).toHaveCount(0);
  await expect(page.locator('.edit-form')).toHaveCount(0);
  expect(await page.evaluate(()=>sessionStorage.getItem('matchmind-session-v2'))).toBeNull();
});

test('restore asks before replacing current notes and clears the old draft on acceptance',async({page})=>{
  await openWorkspace(page);
  await page.getByRole('button',{name:'Save session',exact:true}).click();
  await draft(page).fill('Current unsaved observation');
  await page.getByRole('button',{name:'Delete event at minute 8',exact:true}).click();
  page.once('dialog',dialog=>dialog.dismiss());
  await page.getByRole('button',{name:'Restore',exact:true}).click();
  await expect(page.locator('.event')).toHaveCount(5);
  await expect(draft(page)).toHaveValue('Current unsaved observation');
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Restore',exact:true}).click();
  await expect(page.locator('.event')).toHaveCount(6);
  await expect(draft(page)).toHaveValue('');
});

test('imported sessions do not inherit a previous match draft or synthetic demo label',async({page})=>{
  await openWorkspace(page);
  await draft(page).fill('Previous match private draft');
  page.once('dialog',dialog=>dialog.accept());
  await page.getByLabel('Choose MatchMind session JSON file').setInputFiles({
    name:'session.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({
      schemaVersion:2,home:'Home',away:'Away',events:[{id:'custom',minute:5,team:'Us',type:'Shot',note:'A logged shot.'}]
    }))
  });
  await expect(draft(page)).toHaveValue('');
  await expect(page.locator('.event')).toHaveCount(1);
  await expect(page.locator('.tag')).toHaveText('EDITED / IMPORTED NOTES');
});

test('blank minute edits are rejected instead of becoming a fabricated minute zero',async({page})=>{
  await openWorkspace(page);
  await page.getByRole('button',{name:'Edit event at minute 8',exact:true}).click();
  await page.getByLabel('Edit minute at 8',{exact:true}).fill('');
  await page.getByRole('button',{name:'Save changes',exact:true}).click();
  await expect(page.getByLabel('Edit minute at 8',{exact:true})).toHaveValue('');
  await expect(page.locator('.ops-heading [role=status]')).toContainText('Could not update');
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(page.locator('.event .minute').first()).toHaveText("8'");
});

test('keyboard edit focus enters the draft and returns after cancel or save',async({page})=>{
  await openWorkspace(page);
  const edit=page.getByRole('button',{name:'Edit event at minute 8',exact:true});
  await edit.click();
  await expect(page.getByLabel('Edit observation text at 8')).toBeFocused();
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(edit).toBeFocused();
  await edit.press('Enter');
  await page.getByLabel('Edit observation text at 8').fill('Updated recovery note');
  await page.getByRole('button',{name:'Save changes',exact:true}).click();
  await expect(edit).toBeFocused();
});

test('navigation location follows links and browser history on desktop and mobile',async({page})=>{
  await openWorkspace(page);
  const desktop=page.getByRole('navigation',{name:'Primary navigation'});
  await desktop.getByRole('link',{name:'Live notebook',exact:true}).click();
  await expect(desktop.getByRole('link',{name:'Live notebook',exact:true})).toHaveAttribute('aria-current','location');
  await desktop.getByRole('link',{name:/AI studio/}).click();
  await page.goBack();
  await expect(desktop.getByRole('link',{name:'Live notebook',exact:true})).toHaveAttribute('aria-current','location');
  await page.setViewportSize({width:390,height:844});
  const mobile=page.getByRole('navigation',{name:'Mobile navigation'});
  await mobile.getByRole('link',{name:'AI studio',exact:true}).click();
  await expect(mobile.getByRole('link',{name:'AI studio',exact:true})).toHaveAttribute('aria-current','location');
});

test('revoking consent aborts a pending request and prevents its result from appearing',async({page})=>{
  await deferredAI(page);
  await generate(page).click();
  await expect(page.getByRole('button',{name:'Stop waiting',exact:true})).toBeVisible();
  await consent(page).uncheck();
  expect(await page.evaluate(()=>window.qaRequests[0].aborted)).toBe(true);
  await page.evaluate(()=>window.qaRequests[0].complete());
  await expect(page.locator('.ai-result')).toHaveCount(0);
  await expect(generate(page)).toBeDisabled();
});

test('changing evidence aborts pending inference and late results cannot restore cleared notes',async({page})=>{
  await deferredAI(page);
  await generate(page).click();
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Clear notes',exact:true}).click();
  expect(await page.evaluate(()=>window.qaRequests[0].aborted)).toBe(true);
  await page.evaluate(()=>window.qaRequests[0].complete());
  await expect(page.locator('.event')).toHaveCount(0);
  await expect(page.locator('.ai-result')).toHaveCount(0);
  await expect(page.locator('.route-comparison')).toHaveCount(0);
});

test('stopped analysis recovers and a later request can complete with accessible report controls',async({page})=>{
  await deferredAI(page);
  await generate(page).click();
  await page.getByRole('button',{name:'Stop waiting',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Analysis stopped');
  await generate(page).click();
  expect(await page.evaluate(()=>window.qaRequests.length)).toBe(2);
  await page.evaluate(()=>window.qaRequests[1].complete());
  await expect(page.locator('.ai-result')).toContainText('Synthetic QA fixture');
  const scan=await new AxeBuilder({page}).include('#ai-studio').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(scan.violations.map(v=>v.id)).toEqual([]);
});

test('stalled inference times out and offers recovery without reloading the notebook',async({page})=>{
  await page.clock.install();
  await deferredAI(page);
  await generate(page).click();
  await page.clock.fastForward(180_001);
  await expect(page.getByRole('alert')).toContainText('Analysis timed out');
  expect(await page.evaluate(()=>window.qaRequests[0].aborted)).toBe(true);
  await expect(generate(page)).toBeEnabled();
  await expect(page.locator('.event')).toHaveCount(6);
});

test('mobile controls and an expanded edit form remain usable without sideways scrolling',async({page})=>{
  await page.setViewportSize({width:320,height:760});
  await openWorkspace(page);
  await page.getByRole('button',{name:'Edit event at minute 8',exact:true}).click();
  const sizes=await page.locator('.edit-form :is(input,select,textarea)').evaluateAll(nodes=>nodes.map(n=>({width:n.getBoundingClientRect().width,font:parseFloat(getComputedStyle(n).fontSize)})));
  expect(sizes.every(s=>s.width>=60&&s.font>=16)).toBe(true);
  const scan=await new AxeBuilder({page}).include('#notebook').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(scan.violations.map(v=>v.id)).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

test('portable briefing preserves warnings and counts distinct minutes without activating embedded markup',async({page})=>{
  await deferredAI(page,'Overview: Synthetic QA fixture.\nInsights:\n- Recovery at minute 8.\n- Review an unlogged reference at minute 99.\nCoaching adjustments:\n- ![Tracker](https://invalid.example/pixel)\nLimitations: <img src="https://invalid.example/other">');
  const notes=[
    {id:'a',minute:8,team:'Us',type:'Ball recovery',note:'Recovery on the right.'},
    {id:'b',minute:8,team:'Opponent',type:'Shot',note:'Another observation at the same minute.'},
    {id:'c',minute:21,team:'Us',type:'Shot',note:'![Private note](https://invalid.example/private)'}
  ];
  page.once('dialog',dialog=>dialog.accept());
  await page.getByLabel('Choose MatchMind session JSON file').setInputFiles({name:'qa.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({schemaVersion:2,home:'QA home',away:'QA away',events:notes}))});
  await expect(page.locator('.event')).toHaveCount(3);
  await expect(page.locator('.ops-heading [role=status]')).toContainText('Imported 3 validated observations');
  await consent(page).check();
  await generate(page).click();
  await page.evaluate(()=>window.qaRequests[0].complete());
  const metric=page.locator('.evidence-metrics > div').last();
  await expect(metric).toContainText('MINUTES MATCHED');
  await expect(metric.locator('strong')).toHaveText('1/2');
  await expect(page.locator('.evidence-warning')).toContainText('99′');
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download briefing',exact:true}).click();
  const brief=await readFile(await (await download).path(),'utf8');
  expect(brief).toContain('Warning: Unlogged time references: 99′');
  expect(brief).toContain('Matched logged minutes: 1/2');
  expect(brief).toContain('Requested mode: Hybrid');
  const html=new commonmark.HtmlRenderer().render(new commonmark.Parser().parse(brief));
  expect(html).not.toMatch(/<(?:img|a|script)\b/i);
  expect(html).toContain('Synthetic QA fixture.');
});

test('a stalled capability check recovers without blocking the notebook or choosing an AI route',async({page})=>{
  await page.clock.install();
  await page.addInitScript(()=>Object.defineProperty(globalThis,'LanguageModel',{
    configurable:true,value:{availability:()=>new Promise(()=>{})}
  }));
  await openWorkspace(page);
  await page.clock.fastForward(10_000);
  await expect(page.locator('.device-readiness')).toContainText('Local model support could not be checked');
  await expect(page.getByRole('button',{name:'Log observation',exact:true})).toBeEnabled();
  await expect(page.locator('.ai-result')).toHaveCount(0);
  await expect(page.locator('.route-comparison')).toHaveCount(0);
});
