// Replay a fixed scenario against dated observations. At each timestamp,
// remember the FIFO tail. Observe its actual departure without injecting
// a person, changing the run or treating an unresolved queue as zero.
function validationQueue(r,k){
 if(k==='nil')return r.spotQ
 if(k==='temple')return r.places.temple.stops.darshan.q
 return r.places[k].ready
}
function validationScore(rows){
 const paired=rows.filter(x=>x.model!==null)
 const errors=paired.map(x=>x.model-x.observed)
 return {pairs:paired.length,missing:rows.length-paired.length,bias:average(errors),
  mae:average(errors.map(Math.abs)),rmse:errors.length?Math.sqrt(average(errors.map(n=>n*n))):null}
}
function* validateHistory(job){
 const r=new Simulation(job.origin)
 const rows=job.rows.map(x=>({...x,model:null})).sort((a,b)=>a.minute-b.minute)
 if(!rows.length||rows[0].minute<0||rows.at(-1).minute>=1440)throw Error('No matching reports for the selected simulation day.')
 const pending=[]
 let idx=0,edit=0
 const end=rows.at(-1).minute+job.maxWait
 for(;;){
  while(job.events[edit]?.t===r.t)replayChange(r,job.events[edit++])
  for(let i=pending.length-1;i>=0;i--){
   const {q,tail,row}=pending[i]
   if(q.out>=tail)row.model=r.t-row.minute
   if(row.model!==null||r.t>=row.minute+job.maxWait)pending.splice(i,1)
  }
  while(rows[idx]?.minute===r.t){
   const row=rows[idx++],q=validationQueue(r,row.k)
   if(!q.n)row.model=0
   else pending.push({row,q,tail:q.out+q.n})
  }
  if(idx===rows.length&&!pending.length||r.t>=end||!r.step())break
  if(r.t%20===0)yield {stage:'Matching reports',count:r.t,total:end}
 }
 return {rows,...validationScore(rows),byStop:[...new Set(rows.map(x=>x.k))].map(k=>({k,...validationScore(rows.filter(x=>x.k===k))}))}
}
