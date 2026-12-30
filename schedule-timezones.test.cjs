const test=require('node:test');
const assert=require('node:assert/strict');
const Z=require('./schedule-timezones.js');
test('Eastern 9 AM correctly becomes 6 AM Pacific in winter and summer',()=>{
 for(const [instant,abbr] of [['2027-01-10T14:00:00Z','PST'],['2027-07-10T13:00:00Z','PDT']]){
  assert.equal(Z.time(instant,'America/New_York'),'9:00 AM');
  assert.equal(Z.time(instant,'America/Los_Angeles'),'6:00 AM');
  assert.equal(Z.shortName(instant,'America/Los_Angeles'),abbr);
 }
});
test('Arizona and Hawaii do not shift their clocks',()=>{
 assert.equal(Z.time('2027-01-10T14:00:00Z','America/Phoenix'),'7:00 AM');
 assert.equal(Z.time('2027-07-10T13:00:00Z','America/Phoenix'),'6:00 AM');
 assert.equal(Z.time('2027-01-10T14:00:00Z','Pacific/Honolulu'),'4:00 AM');
 assert.equal(Z.time('2027-07-10T13:00:00Z','Pacific/Honolulu'),'3:00 AM');
});
test('group by guest calendar date, including international month boundaries',()=>{
 const r={id:'same-utc-slot',starts_at:'2027-01-31T21:30:00Z',ends_at:'2027-01-31T22:00:00Z'};
 assert.equal(Z.localDay(r.starts_at,'America/New_York'),'2027-01-31');
 assert.equal(Z.localDay(r.starts_at,'Asia/Tokyo'),'2027-02-01');
 assert.deepEqual(Z.rowsForMonth([r],'2027-02-01','Asia/Tokyo'),[r]);
 assert.deepEqual(Z.rowsForMonth([r],'2027-01-01','Asia/Tokyo'),[]);
 const {from,after}=Z.utcMonthWindow('2027-02-01');
 assert.equal(from,'2027-01-31T00:00:00.000Z');
 assert.equal(after,'2027-03-02T00:00:00.000Z');
});
test('same instant shown with matching time-zone label, options have no city names',()=>{
 assert.match(Z.full('2027-01-10T14:00:00Z','America/Los_Angeles'),/6:00 AM PST/);
 const options=Z.optionsFor('America/Los_Angeles','Asia/Kathmandu');
 assert.ok(options.some(x=>x.value==='Asia/Kathmandu'));
 assert.equal(options.find(x=>x.value==='America/Los_Angeles').label,'Pacific Time (PST/PDT)');
 assert.ok(options.every(x=>!x.label.includes('Las Vegas')));
 assert.equal(Z.validZone('not-a-zone'),false);
});
