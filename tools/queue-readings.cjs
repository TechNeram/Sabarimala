'use strict'
// GitHub Actions helper. Only a small, validated numeric snapshot is published.
const {districtPortal,parsePortalText}=require('../src/queue-data.js')
function visibleText(html){
 return html.replace(/<!--[\s\S]*?-->/g,' ')
  .replace(/<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
  .replace(/<[^>]*>/g,' ').replace(/&(nbsp|#160|#xa0);/gi,' ')
  .replace(/&(middot|#183|#xb7|bull|#8226);/gi,'·')
}
async function summary(){
 const response=await fetch(districtPortal,{signal:AbortSignal.timeout(20000),redirect:'error',
  headers:{accept:'text/html','user-agent':'SabarimalaSimulator/1.0 (+https://github.com/TechNeram/Sabarimala)'}})
 if(!response.ok||!response.headers.get('content-type')?.includes('text/html'))throw Error('Portal unavailable')
 const parts=[]
 let bytes=0
 for await(const part of response.body){
  bytes+=part.length
  if(bytes>4000000)throw Error('Unexpected portal size')
  parts.push(part)
 }
 return parsePortalText(visibleText(Buffer.concat(parts).toString('utf8')))
}
async function collect(){
 try{
  return await require('./district-route.cjs').collectRoute()
 }catch(err){
  console.error('Detailed route unavailable ('+err.name+'). Trying the district summary.')
  return summary()
 }
}
if(require.main===module)collect().then(snapshot=>{
 process.stdout.write(JSON.stringify(snapshot)+'\n')
}).catch(e=>{console.error(e.message);process.exitCode=1})
module.exports={visibleText,collect}
