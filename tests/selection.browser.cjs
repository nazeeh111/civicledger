// Intercept every request. This exercises the interface without live evidence,
// external requests or persistent browser artifacts.
const {chromium}=require('playwright-core');
const axe=require('axe-core');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {readFileSync}=require('node:fs');
const fixture=require('./selection-fixture.cjs');

async function exercise(browser,width,pinned) {
  const page=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce'});
  const id=name=>page.locator('#'+name);
  const data=fixture(pinned);
  const errors=[];
  page.on('pageerror',()=>errors.push('Unhandled exception'));
  await page.route('**/*',route=>{
    const path=new URL(route.request().url()).pathname.slice(1);
    if(Object.hasOwn(data,path))return route.fulfill({json:data[path]});
    if(/^(index\.html|app\.js|styles\.css|favicon\.svg|assets\/fonts\/[a-z0-9-]+\.woff2)$/.test(path)){
      return route.fulfill({path:'app/dist/'+path});
    }
    return route.abort();
  });
  async function download(selector) {
    const [file]=await Promise.all([page.waitForEvent('download'),page.locator(selector).press('Enter')]);
    return JSON.parse(readFileSync(await file.path(),'utf8'));
  }
  async function upload(saved) {
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),id('open-investigation-button').press('Enter')]);
    await chooser.setFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(saved))});
  }
  try {
    await page.goto('https://example.test/index.html#explorer');
    await id('award-search').fill('fixture-primary');
    await page.locator('#view-explorer [data-award]').press('Enter');
    await page.locator('#award-heading:focus').waitFor();
    await id('action-filter').selectOption('negative');
    assert.equal(await page.locator('#action-history li:visible').count(),1);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    await page.evaluate(axe.source);
    const issues=await page.evaluate(async()=>{
      const result=await window.axe.run({runOnly:{
        type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'],
      }});
      return result.violations.map(v=>v.id);
    });
    assert.deepEqual(issues,[]);
    await page.locator('[data-focus-notes]').press('Enter');
    await page.locator('#investigation-notes:focus').waitFor();
    const draft=randomUUID();
    await id('investigation-notes').fill(draft);
    const saved=await download('#export-dossier');
    const shared=await download('[data-selection-dossier]');
    assert.equal(JSON.stringify(shared).includes(draft),false);
    assert.equal(shared.source_records.length,3);
    assert.deepEqual(shared.source_records.map(row=>row.transaction_id).sort(),saved.record_ids);
    await page.reload();
    await id('award-search').waitFor();
    await upload(saved);
    await page.locator('#award-heading:focus').waitFor();
    assert.ok((await id('investigation-notes').inputValue())===draft);
    await upload({...saved,record_ids:[]});
    await id('toast').filter({hasText:'Saved claims differ'}).waitFor();
    assert.ok((await id('investigation-notes').inputValue())===draft);
    await page.locator('[data-clear-award]').first().press('Enter');
    await page.locator('#view-explorer [data-award]:focus').waitFor();
    await id('award-search').fill('unmatched');
    assert.equal((await download('#export-dossier')).record_ids.length,0);
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    for(const width of [320,390,768,1440])await exercise(browser,width,false);
    await exercise(browser,320,true);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
