'use strict'
// Exercise the loader without sending test traffic to the real dashboard.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const source=fs.readFileSync('src/analytics.js','utf8')
const init=new Function('window','document',source+'\nreturn countCompletedJourney')
const published='https://techneram.github.io/Sabarimala/'
function load(url,blocked=false){
 const window={location:new URL(url)},scripts=[],events=[]
 const document={
  createElement(tag){
   assert.equal(tag,'script')
   return {dataset:{},addEventListener(key,fn){this[key]=fn}}
  },
  head:{append(script){
   if(blocked)throw Error('Third-party script blocked')
   scripts.push(script)
  }}
 }
 const complete=init(window,document)
 function ready(){
  window.goatcounter={count:data=>events.push(data)}
  scripts[0].load?.()
 }
 return {scripts,events,complete,ready,window}
}
for(const url of ['file:///tmp/index.html','http://localhost:8080/Sabarimala/',
 'https://example.org/Sabarimala/','https://techneram.github.io/other/']){
 assert.equal(load(url).scripts.length,0)
}
console.log('PASS local copies, forks and other sites skip analytics')
for(const suffix of ['','index.html?test=yes#sample']){
 const page=load(published+suffix)
 assert.equal(page.scripts.length,1)
 const [script]=page.scripts
 assert.equal(script.async,true)
 assert.equal(script.src,'https://gc.zgo.at/count.js')
 assert.equal(script.dataset.goatcounter,'https://techneram.goatcounter.com/count')
 assert.deepEqual(JSON.parse(script.dataset.goatcounterSettings),{path:'/Sabarimala/'})
 assert.deepEqual(page.events,[])
 if(suffix)page.complete() // Journey finished before count.js loaded.
 page.ready()
 page.complete()
 page.complete()
 assert.deepEqual(page.events,[{event:true,path:'personal-journey-completed',title:'Personal journey completed'}])
}
console.log('PASS one async loader and one fixed completion event per page, including delayed loads')
assert.equal(load(published,true).complete,undefined)
const failed=load(published)
failed.window.goatcounter={count(){throw Error('Unavailable')}}
assert.doesNotThrow(failed.complete)
console.log('PASS blocked script and unavailable analytics do not interrupt the simulator')
