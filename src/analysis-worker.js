// pack.py places this boundary immediately after all DOM-free worker code.
// The exact same model runs in a Blob worker, including from an offline file.
function analysisWorkerMain(){
 self.onmessage=({data})=>{
  try{
   const it=analysisJob(data)
   for(let item=it.next();;item=it.next()){
    if(item.done){self.postMessage({result:item.value});return}
    self.postMessage({progress:item.value})
   }
  }catch(e){self.postMessage({failure:e.message})}
 }
}
// END OF ANALYSIS ENGINE
const inlineAnalysisSource=document.currentScript?.textContent?.split('\n// END OF ANALYSIS ENGINE')[0]
function launchAnalysis(job,progress,complete,failed){
 let worker=null,stopped=false,timer,objectURL
 const stop=()=>{
  stopped=true
  worker?.terminate()
  clearTimeout(timer)
  if(objectURL)URL.revokeObjectURL(objectURL)
  objectURL=null
 }
 function receive(msg){
  if(stopped)return
  if(msg.progress){progress(msg.progress);return}
  stop()
  if(msg.failure)failed(msg.failure)
  else complete(msg.result)
 }
 function fallback(){
  const it=analysisJob(job)
  function next(){
   if(stopped)return
   const start=performance.now()
   try{
    do{
     const item=it.next()
     if(item.done){receive({result:item.value});return}
     receive({progress:item.value})
    }while(!stopped&&performance.now()-start<12)
    if(!stopped)timer=setTimeout(next,5)
   }catch(e){receive({failure:e.message})}
  }
  timer=setTimeout(next,0)
 }
 if(typeof Worker!=='undefined'&&inlineAnalysisSource){
  try{
   objectURL=URL.createObjectURL(new Blob([inlineAnalysisSource,'\nanalysisWorkerMain()'],{type:'text/javascript'}))
   worker=new Worker(objectURL)
   worker.onmessage=e=>receive(e.data)
   worker.onerror=e=>{
    e.preventDefault()
    if(stopped)return
    worker.terminate();worker=null
    fallback()
   }
   worker.postMessage(job)
  }catch{worker?.terminate();fallback()}
 }else fallback()
 return stop
}
