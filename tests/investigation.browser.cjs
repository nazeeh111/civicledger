// Exercise public and verified local snapshots through the actual file picker.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require('playwright-core');
const axe = require('axe-core');
const notes = 'Why did P00050 reduce the commitment?';

async function download(page,selector) {
  const [file] = await Promise.all([page.waitForEvent('download'),page.locator(selector).press('Enter')]);
  return JSON.parse(fs.readFileSync(await file.path(),'utf8'));
}
async function open(page,saved) {
  const [picker] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.locator('#open-investigation-button').press('Enter'),
  ]);
  await picker.setFiles({name:'review.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(saved))});
}
async function audit(page,width) {
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  await page.evaluate(axe.source);
  const issues = await page.evaluate(async()=>{
    const result = await window.axe.run({
      runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},
    });
    return result.violations.map(v=>[v.id,v.nodes.map(n=>[n.target,n.failureSummary])]);
  });
  assert.deepEqual(issues,[]);
}
async function journey(browser,width,local) {
  const page = await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  const byId = id => page.locator('#'+id);
  const root = 'build/screens/'+(local?'generation':'snapshot')+'-'+width;
  const errors = [];
  page.on('pageerror', error=>errors.push(error.message));
  try {
    await page.goto('http://127.0.0.1:'+(local?'8772':'8771')+'/#explorer');
    await byId('award-search').fill('31310018F0052');
    const result = page.locator('#view-explorer [data-award]');
    assert.equal(await result.count(),1);
    await result.press('Enter');
    assert.equal(await page.locator('#award-heading:focus').textContent(),'31310018F0052');
    await byId('action-filter').selectOption('negative');
    assert.equal(await byId('action-count').textContent(),'2 actions shown');
    const reductions = page.locator('#action-history li:visible');
    assert.equal(await reductions.count(),2);
    assert.match(await reductions.last().textContent(),/P00050/);
    assert.equal(await reductions.last().locator('.running-total').textContent(),
      'Balance $35,130,691.72 → $33,795,374.19');
    await byId('balance-title').evaluate(el=>el.scrollIntoView({block:'start'}));
    await page.screenshot({path:root+'-ledger.png'});
    await audit(page,width);
    await page.locator('[data-focus-notes]').press('Enter');
    assert.equal(await page.locator('#investigation-notes:focus').count(),1);
    await byId('investigation-notes').fill(notes);
    const saved = await download(page,'#export-dossier');
    assert.equal(saved.schema,local?'civicledger-investigation-v1':'civicledger-snapshot-v1');
    assert.equal(saved.notes,notes);
    assert.equal(saved.metrics.net,53852868.10);
    assert.equal(saved.record_ids.length,37);
    const dossier = await download(page,'[data-selection-dossier]');
    assert.equal(dossier.notes,notes);
    assert.deepEqual(dossier.source_records.map(r=>r.transaction_id).sort(),saved.record_ids);
    await page.reload();
    await byId('award-search').waitFor();
    await open(page,saved);
    await page.locator('#award-heading:focus').waitFor();
    assert.equal(await byId('investigation-notes').inputValue(),notes);
    assert.equal(await byId('award-search').inputValue(),'31310018F0052');
    assert.equal(await page.locator('#action-history li:visible').count(),37);
    await open(page,{...saved,metrics:{...saved.metrics,net:saved.metrics.net+0.01}});
    await page.locator('#toast').filter({hasText:'Saved claims differ'}).waitFor();
    assert.deepEqual(await download(page,'#export-dossier'),saved);
    await page.locator('[data-clear-award]').first().press('Enter');
    assert.equal(await page.locator('#view-explorer [data-award]:focus').count(),1);
    await byId('award-search').fill('P00050');
    assert.equal(await result.count(),2);
    await page.locator('.scope-summary').evaluate(el=>el.scrollIntoView());
    await page.screenshot({path:root+'-selection.png',fullPage:true});
    await audit(page,width);
    await byId('award-search').fill('not-a-record');
    assert.equal((await download(page,'#export-dossier')).record_ids.length,0);
    assert.deepEqual(errors,[]);
    console.log('Verified',root,'including file roundtrip, stale amount, keyboard and axe.');
  } catch(error) {
    console.error(errors);
    await page.screenshot({path:root+'-failure.png',fullPage:true});
    throw error;
  } finally {await page.close();}
}
(async()=>{
  fs.mkdirSync('build/screens',{recursive:true});
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for(const width of [320,390,768,1440])await journey(browser,width,false);
    for(const width of [320,1440])await journey(browser,width,true);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
