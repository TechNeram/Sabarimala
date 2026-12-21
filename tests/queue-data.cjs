'use strict'
const assert=require('node:assert/strict')
const {visibleText}=require('../tools/queue-readings.cjs')
const {parsePortalText,checkQueueData}=require('../src/queue-data.js')
const t=Date.parse('2026-12-15T03:00:00Z')
const sample='<script>Nilakkal Spot Booking Wait 333 Mins</script><div>Nilakkal Spot Booking Wait 0 Mins</div>'+
 '<h2>Queue movement at Sannidhanam Nadappanthal · Updated 8:17 AM</h2>'+
 '<b>11</b>Minutes waiting &middot; Pampa <b>25</b>Minutes waiting · Sannidhanam Queue Segment Flow'
const text=visibleText(sample)
const raw=parsePortalText(text,t)
assert.deepEqual(raw,{nil:0,pamba:11,temple:25,checkedAt:new Date(t).toISOString(),queueClock:'08:17'})
assert.equal(parsePortalText(text.replace('Pampa','Pamba').replace('8:17 AM','12:10 PM'),t).queueClock,'12:10')
assert.equal(parsePortalText(text.replace('8:17 AM','12:05 AM'),t).queueClock,'00:05')
assert.equal(checkQueueData(raw,t).oldClock,false)
assert.equal(checkQueueData(raw,t+45*60000).stale,true)
assert.equal(checkQueueData(raw,t+44*60000).stale,false)
assert.equal(checkQueueData(raw,t+44*60000).oldClock,true)
assert.equal(checkQueueData({...raw,queueClock:'23:58',checkedAt:'2026-12-15T18:31:00.000Z'},Date.parse('2026-12-15T18:31:00Z')).oldClock,false)
for(const bad of ['','other content',text.replace('Pampa',''),text.replace('11','-11'),text.replace('25','2500'),text.replace('8:17 AM','')])assert.throws(()=>parsePortalText(bad,t))
for(const bad of [{queueClock:'88:00'},{pamba:null},{nil:'42'},{temple:'<b>'},{checkedAt:'invalid'}])assert.throws(()=>checkQueueData({...raw,...bad},t))
assert.throws(()=>checkQueueData(raw,t-200000))
console.log('PASS public queue parser, missing values, timestamps, midnight, stale and malformed snapshots')
