// A time series is a sorted list of [minute, value] pairs. Observations
// use absolute UTC minutes shifted to IST, simulations use elapsed minutes.
// Features at i read only that observation and its past.
function forecastFeatures(points,i,offset){
 const [t,v]=points[i]
 let j=i
 while(j>0&&t-points[j-1][0]<=20)j--
 const age=t-points[j][0],slope=age?(v-points[j][1])/age:0
 const recent=i>0&&points[i-1][0]>=t-20?(v-points[i-1][1])/(t-points[i-1][0]):0
 const angle=2*Math.PI*((t+offset)%1440)/1440
 return [v,slope,recent,Math.sin(angle),Math.cos(angle)]
}
function forecastSamples(points,horizon,offset){
 const samples=[],tolerance=Math.min(5,Math.floor(horizon/3))
 for(let i=0,j=1;i<points.length-1;i++){
  const [t,v]=points[i],target=t+horizon
  // A truncated final window would bias changes towards zero.
  if(target>points.at(-1)[0])break
  j=Math.max(j,i+1)
  while(j+1<points.length&&Math.abs(points[j+1][0]-target)<Math.abs(points[j][0]-target))j++
  if(Math.abs(points[j][0]-target)>tolerance)continue
  samples.push({t,end:points[j][0],v,change:points[j][1]-v,features:forecastFeatures(points,i,offset)})
 }
 return samples
}
// Fit scales on the training subset only. Neighbours vote on change
// instead of level, so a locally flat series predicts its latest value.
function fitNeighbours(train){
 const scales=[0,1,2,3,4].map(k=>{
  const mean=train.reduce((n,s)=>n+s.features[k],0)/train.length
  const spread=Math.sqrt(train.reduce((n,s)=>n+(s.features[k]-mean)**2,0)/train.length)
  return Math.max(k===0?1:k<3?.05:1,spread)
 })
 const k=Math.min(12,Math.max(3,Math.round(Math.sqrt(train.length))))
 return function predict(f){
  const neighbours=train.map(s=>{
   let d=0
   for(let i=0;i<5;i++)d+=((s.features[i]-f[i])/scales[i])**2
   return {d,delta:s.change}
  }).sort((a,b)=>a.d-b.d).slice(0,k)
  let sum=0,total=0
  for(const n of neighbours){
   const weight=1/(.05+Math.sqrt(n.d))
   sum+=weight*n.delta;total+=weight
  }
  return Math.max(0,f[0]+sum/total)
 }
}
function learnSeries(past,current,horizon,offset=0){
 if(!current.length)throw Error('No readings for this stop. Choose another stop or import a queue history CSV.')
 const examples=forecastSamples(current,horizon,offset)
 const prior=past.flatMap(points=>forecastSamples(points,horizon,offset))
 // Leave a gap between training labels and validation origins. Historical
 // simulation days are independent runs and never form one continuous series.
 const split=Math.floor(.75*examples.length)
 const boundary=examples[split]?.t
 const fit=prior.concat(examples.filter(s=>s.end<boundary))
 const validation=examples.slice(split)
 if(fit.length<12||validation.length<4)throw Error('Too few dated pairs. Choose a shorter lead time, a different stop or more history.')
 const model=fitNeighbours(fit)
 const errors=[],flat=[]
 for(const sample of validation){
  const actual=sample.v+sample.change
  errors.push(Math.abs(model(sample.features)-actual))
  flat.push(Math.abs(sample.change))
 }
 const mean=a=>a.reduce((n,x)=>n+x,0)/a.length
 const predict=fitNeighbours(prior.concat(examples))
 const f=forecastFeatures(current,current.length-1,offset)
 const estimate=predict(f),error=quantile(errors,.90)
 return {estimate,error,mae:mean(errors),baseline:mean(flat),training:fit.length,validation:validation.length,
  latest:current.at(-1),horizon,points:current.slice(-180),cut:boundary,trainEnd:examples.filter(s=>s.end<boundary).at(-1)?.end}
}
function* trainForecast(job){
 const {points,horizon,offset}=job
 if(job.source==='observed'||points.length>=Math.max(150,horizon*3+30)){
  return {...learnSeries([],points.slice(-1500),horizon,offset),basis:job.source}
 }
 // A short run has no validation window yet. Replay four different daily
 // demand totals under the scenario assumptions, train on the first three
 // and test on the last. Current points only supply the query.
 const prior=[]
 for(const [index,count] of job.counts.entries()){
  const config=clone(job.config)
  config.demand=count
  config.seed=1+((config.seed+101*index)%99999)
  const r=new Simulation(config),series=[[0,r.places[job.k].here]]
  for(let i=0;i<240;i++){
   if(!r.step())break
   series.push([r.t,r.places[job.k].here])
   if(i%30===29)yield {stage:'Simulating reference days',count:index*240+i+1,total:job.counts.length*240}
  }
  prior.push(series)
 }
 const days=prior.map(s=>forecastSamples(s,horizon,offset))
 const test=days.pop(),train=days.flat()
 if(!points.length||train.length<12||test.length<4)throw Error('Insufficient simulation history.')
 const model=fitNeighbours(train)
 const errors=test.map(s=>Math.abs(model(s.features)-s.v-s.change))
 const avg=a=>a.reduce((total,v)=>total+v,0)/a.length
 const f=forecastFeatures(points,points.length-1,offset)
 const estimate=fitNeighbours(train.concat(test))(f)
 return {estimate,error:quantile(errors,.90),mae:avg(errors),baseline:avg(test.map(s=>Math.abs(s.change))),
  training:train.length,validation:test.length,latest:points.at(-1),horizon,points:points.slice(-180),basis:'reference'}
}
