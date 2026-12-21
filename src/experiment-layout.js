// Allow only forward walking links. A shortcut cannot skip the steps,
// darshan service or the transition into the return flow.
function walkDestinations(k){
 const out=[]
 while(pathKeys.includes(k)&&!['alt','steps','temple'].includes(k)){
  k=pathEnd(k)
  out.push(k)
  if(k==='hall'||k==='ghat')break
 }
 return out
}
const layoutStarts=ids.filter(k=>walkDestinations(k).length)
function emptyLayout(){return {version:1,stops:{},paths:{},gates:{}}}
function checkedLayout(input){
 const result=emptyLayout()
 function integer(n,min,max){
  if(!Number.isInteger(n)||n<min||n>max)throw Error('A layout value is outside its allowed range.')
  return n
 }
 function entries(section){
  if(!section||typeof section!=='object'||Array.isArray(section))throw Error('Missing layout section.')
  return Object.entries(section)
 }
 if(input?.version!==1)throw Error('Choose version 1 of an exported route design.')
 for(const [k,stop] of entries(input.stops)){
  if(!ids.includes(k))throw Error('Unknown holding area.')
  result.stops[k]={cap:integer(stop.cap,1,200000),area:integer(stop.area,1,500000),limit:integer(stop.limit,0,1000)}
 }
 for(const [k,p] of entries(input.paths)){
  if(!layoutStarts.includes(k)||!walkDestinations(k).includes(p.dest))throw Error('Choose a downstream walking stop on the same route.')
  if(!Array.isArray(p.bends)||p.bends.length>48)throw Error('Each path accepts up to 48 bends.')
  const bends=p.bends.map(pair=>{
   if(!Array.isArray(pair)||pair.length!==2)throw Error('Invalid bend.')
   return [integer(pair[0],0,2000),integer(pair[1],0,1200)]
  })
  result.paths[k]={dest:p.dest,share:integer(p.share,1,100),metres:integer(p.metres,5,50000),
   minutes:integer(p.minutes,1,600),lanes:integer(p.lanes,1,20),bends}
 }
 for(const [k,g] of entries(input.gates)){
  if(!pathKeys.includes(k)&&!(k.startsWith('new_')&&Object.hasOwn(result.paths,k.slice(4))))throw Error('Select an existing path for this gate.')
  result.gates[k]={position:integer(g.position,1,99),rate:integer(g.rate,0,1000)}
 }
 return result
}
function applyLayout(r,input){
 const layout=checkedLayout(input)
 r.detours={}
 for(const [k,stop] of Object.entries(layout.stops))Object.assign(r.cfg.places[k],stop)
 for(const [k,p] of Object.entries(layout.paths)){
  const id='new_'+k
  const leg=makeLeg(id,p,k,p.dest)
  Object.assign(leg,{custom:true,share:p.share,minutes:p.minutes})
  r.paths[id]=leg;r.detours[k]=leg;r.pathOrder.push(id)
  r.places[k].link.push(leg)
 }
 for(const [id,g] of Object.entries(layout.gates)){
  const leg=r.paths[id]
  leg.gate={at:leg.length*g.position/100,rate:g.rate,passed:0,held:0}
 }
 for(const k of ids)updateZone(r,r.places[k])
}
function layoutCounts(r){
 return Object.values(r.paths).filter(p=>p.custom||p.gate).map(p=>({
  id:p.id,from:p.from,dest:p.dest,entered:p.entries-(p.originalEntries||0),crossings:p.gate?.passed??null,
  held:p.gate?.held??null,walking:p.count,stopped:p.stopped
 }))
}
function* compareLayout(a,job){
 const b=copyRun(a)
 applyLayout(b,job.layout)
 for(const p of Object.values(b.paths))p.originalEntries=p.entries
 const left=[],right=[]
 const statsA=yield* measureTrial(a,job.minutes,left,'Original route')
 const statsB=yield* measureTrial(b,job.minutes,right,'Proposed route')
 return {left,right,statsA,statsB,counts:layoutCounts(b)}
}
