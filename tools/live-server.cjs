'use strict'
// Optional single-user live preview. Serve only the build and sanitized JSON.
// One collector is shared by all tabs. No requests after two idle minutes.
const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const {collect}=require('./queue-readings.cjs')
const {update}=require('./publish-readings.cjs')
const build=path.join(__dirname,'../dist/index.html')
const html=fs.readFileSync(fs.existsSync(build)?build:path.join(__dirname,'../index.html'))
function liveServer(reader=collect,clock=Date.now){
 let current=null,history=[],pending=null,attempt=-Infinity
 async function refresh(){
  if(!pending&&clock()-attempt>=120000){
   attempt=clock()
   pending=Promise.resolve().then(reader).then(data=>{
    const result=update(data,current,history,clock())
    current=result.current;history=result.history
   }).catch(()=>console.warn('No new district data. Keeping previous timestamps.')).finally(()=>{pending=null})
  }
  await pending
 }
 return http.createServer(async(req,res)=>{
  const send=(status,type,body)=>{res.writeHead(status,{'content-type':type,'cache-control':'no-store','x-content-type-options':'nosniff'});res.end(body)}
  const route=req.url.split('?')[0]
  if(!/^127\.0\.0\.1:\d+$/.test(req.headers.host)||req.method!=='GET')return send(403,'text/plain','Forbidden')
  if(route==='/'||route==='/index.html')return send(200,'text/html; charset=utf-8',html)
  if(route!=='/waits.json'&&route!=='/history.json')return send(404,'text/plain','Missing')
  await refresh()
  if(!current)return send(503,'application/json','{}')
  return send(200,'application/json',JSON.stringify(route==='/waits.json'?current:history))
 })
}
if(require.main===module)liveServer().listen(8765,'127.0.0.1',()=>{
 console.log('Open http://127.0.0.1:8765/ · Ctrl+C to stop')
})
module.exports={liveServer}
