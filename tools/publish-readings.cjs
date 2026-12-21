'use strict'
// Validate the unprivileged browser job's result again before committing it.
// Only allow the numeric snapshot, known enums and canonical timestamps.
const fs=require('node:fs')
const {checkQueueData}=require('../src/queue-data.js')
const {readDistrict,districtSample,readObservations,reportView}=require('../src/live-data.js')
function sanitize(raw,now){
 const parsed=readDistrict(raw,now)
 const data=parsed.schema===2?parsed:{}
 if(raw.queueClock!==undefined){
  const {nil,pamba,temple,queueClock,checkedAt}=checkQueueData(raw,now)
  Object.assign(data,{nil,pamba,temple,queueClock,checkedAt})
 }
 return data
}
function update(raw,prior,rows,now=Date.now()){
 let current=sanitize(raw,now)
 const next=readDistrict(current,now)
 if(prior){
  try{
   const old=readDistrict(prior,now)
   if(old.schema===2&&!reportView(old,now).expired&&
     (next.schema!==2||next.sourceAt<old.sourceAt||next.sourceAt===old.sourceAt&&Object.keys(next.points).length<Object.keys(old.points).length)){
    current=sanitize(prior,now)
   }
  }catch{}
 }
 const sample=districtSample(current)
 const history=readObservations(rows,now)
 if(sample)history.push(sample)
 return {current,history:readObservations(history,now)}
}
if(require.main===module){
 const load=(name,empty)=>{try{return JSON.parse(fs.readFileSync(name,'utf8'))}catch{return empty}}
 const {current,history}=update(JSON.parse(process.env.SNAPSHOT),load('previous.json',null),load('previous-history.json',[]))
 fs.writeFileSync('waits.json',JSON.stringify(current)+'\n')
 fs.writeFileSync('history.json',JSON.stringify(history)+'\n')
 console.log('Route cards:',Object.keys(current.points||{}).length,'History samples:',history.length)
}
module.exports={update}
