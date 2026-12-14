const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {webcrypto:crypto,randomUUID}=require('node:crypto');
const vm=require('node:vm');
const fixture=require('./selection-fixture.cjs');

async function start(pinned,extended=false) {
  const nodes=new Map(), files=fixture(pinned,extended);
  const document={
    querySelector(selector) {
      if(!nodes.has(selector))nodes.set(selector,{value:'',focus(){},addEventListener(type,fn){this[type]=fn;}});
      return nodes.get(selector);
    },
    querySelectorAll:()=>[],addEventListener(){},
  };
  const window={addEventListener(){}};
  const sandbox={
    document,window,history:{replaceState(){}},location:{href:'https://example.test/',hash:''},
    URL,Intl,Blob,TextDecoder,crypto,structuredClone,clearTimeout,
    setTimeout:(...args)=>setTimeout(...args).unref(),
    fetch:async name=>new Response(JSON.stringify(files[name])),
  };
  await vm.runInNewContext(readFileSync('app/dist/app.js','utf8'),sandbox);
  assert.ok(window.CIVICLEDGER, document.querySelector('#loading').innerHTML);
  return {app:window.CIVICLEDGER,document,field:document.querySelector('#investigation-notes')};
}

for(const pinned of [false,true])test('synthetic scope, balances and restore with pinned mode '+pinned,async()=>{
  const {app,field}=await start(pinned);
  const {state}=app;
  state.search='fixture-primary';
  const draft=randomUUID();
  field.value=draft;
  const save=app.investigation();
  const dossier=app.dossier();
  assert.equal(save.schema,pinned?'civicledger-investigation-v1':'civicledger-snapshot-v1');
  assert.equal(save.record_ids.length,3);
  assert.deepEqual(dossier.source_records.map(row=>row.transaction_id).sort(),save.record_ids);
  assert.equal(JSON.stringify(dossier).includes(draft),false);
  assert.equal('search' in dossier.selection,false);
  const history=app.signedHistory(dossier.source_records);
  assert.equal(history[0].kind,'negative');
  assert.equal(history[0].after,history[1].before);
  assert.equal(history.at(-1).after,save.metrics.net);
  state.search='fictional-change';
  const other=app.investigation();
  assert.equal(other.metrics.awards,2);
  state.search='unmatched';
  assert.equal(app.dossier().source_records.length,0);
  assert.equal(app.investigation().metrics.hhi,null);
  const damaged=structuredClone(save.source);
  if(pinned)damaged.generation_id='9'.repeat(32);
  else damaged.projections['data.json']='9'.repeat(64);
  for(const patch of [{source:damaged},{record_ids:[]},{metrics:other.metrics},{schema:'unknown'}]){
    assert.throws(()=>app.openInvestigation({...save,...patch}));
    assert.equal(state.search,'unmatched');
  }
  field.value='';
  app.openInvestigation(save);
  assert.ok(field.value===draft);
  assert.deepEqual(app.investigation(),save);
  let resolve;
  const file={size:1,text:()=>new Promise(done=>{resolve=done;})};
  const late=app.importInvestigation(file);
  await app.importInvestigation(new Blob([JSON.stringify(other)]));
  resolve(JSON.stringify(save));
  await late;
  assert.equal(state.search,'fictional-change');
  const pending=app.importInvestigation(file);
  const edit=randomUUID();
  field.value=edit;
  resolve(JSON.stringify(save));
  await pending;
  assert.equal(state.search,'fictional-change');
  assert.ok(field.value===edit);
});

for(const pinned of [false,true])test('reopen every peer scope in pinned mode '+pinned,async()=>{
  const {app,document}=await start(pinned,true);
  const chooser=document.querySelector('#fiscal-year');
  const panel=()=>document.querySelector('#view-cases').innerHTML;
  const [first,second]=app.state.data.years.map(String);
  const samples=new Map();
  for(const value of ['all',first,second]){
    chooser.change({target:{value}});
    assert.equal(panel().includes('<td>AAA</td>'),value!==second);
    assert.equal(panel().includes('<td>BBB</td>'),value!==first);
    samples.set(value,{save:app.investigation(),peers:panel()});
  }
  for(const value of [first,second,'all',second,first,'all']){
    const {save,peers}=samples.get(value);
    await app.importInvestigation(new Blob([JSON.stringify(save)]));
    assert.equal(chooser.value,value);
    assert.equal(panel(),peers);
    assert.deepEqual(app.investigation(),save);
    assert.equal(app.dossier().source_records.length,save.record_ids.length);
    assert.equal(app.dossier(app.state.cases[0]).source_records.length,samples.get('all').save.record_ids.length);
  }
});

test('same-day ordering retains microseconds across offsets, breaking true ties by id',async()=>{
  const {app}=await start(false);
  const [increase,decrease,zero]=app.state.data.transactions;
  const day=increase.action_date;
  const rows=[
    {...decrease,transaction_id:'a',source_last_modified:day+'T00:00:00.000002Z'},
    {...increase,transaction_id:'z',source_last_modified:day+'T01:00:00.000001+01:00'},
    {...zero,transaction_id:'b',source_last_modified:day+'T02:00:00.000002+02:00'},
  ];
  for(const input of [rows,rows.slice().reverse()]){
    const ordered=app.signedHistory(input);
    assert.equal(ordered.map(v=>v.row.transaction_id).join(''),'zab');
    assert.equal(ordered[0].after,increase.obligation);
    assert.equal(ordered.at(-1).after,app.stats(rows).net);
  }
  rows[0].source_last_modified=day+'T00:00:00.1Z';
  rows[1].source_last_modified=day+'T00:00:00.099999Z';
  rows[2].source_last_modified=day+'T00:00:01Z';
  assert.equal(app.signedHistory(rows).map(v=>v.row.transaction_id).join(''),'zab');
});
