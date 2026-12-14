// Generate a fictional ledger in memory. Both test drivers use these same bytes.
function fixture(pinned=false,extended=false) {
  const source={snapshot_id:'synthetic',public_csv_sha256:'0'.repeat(64)};
  const meta=pinned?{...source,generation_id:'1'.repeat(32),query_sha256:'2'.repeat(64)}:source;
  const date=new Date(0).toISOString();
  const transactions=['positive','negative','zero','positive'].map((kind,index)=>{
    const other=index===3;
    return {
      transaction_id:'fixture-action-'+index, award_id:other?'fixture-other':'fixture-primary',
      recipient_id:other?'fixture-beta':'fixture-alpha', recipient_name:'Example',
      modification_number:index%2?'fictional-change':'synthetic',
      action_date:date.slice(0,10), fiscal_year:new Date(0).getUTCFullYear(),
      source_last_modified:new Date((index===0?2:index)*1000).toISOString(),
      obligation:kind==='positive'?1:kind==='negative'?-.25:0,
    };
  });
  if(extended){
    for(const row of transactions)row.naics='AAA';
    const other=transactions.at(-1);
    other.naics='BBB';
    other.fiscal_year++;
    for(let index=0;index<17;index++)transactions.push({
      ...other,transaction_id:'example-item-'+index,award_id:'example-group-'+index,
      modification_number:'synthetic',
    });
  }
  return {
    'data.json':{meta,transactions,awards:[]},
    'linkage.json':{source},
    'cases.json':extended?[{id:'illustration',title:'Example',record:{}}]:[],
    'reports.json':{source_snapshot:source.snapshot_id,source_csv_sha256:source.public_csv_sha256,annual:[]},
  };
}
module.exports=fixture;
