// Only the published simulator should contribute to TechNeram's statistics.
// Keep offline copies, previews and other people's forks self-contained.
function setupAnalytics(){
 const url=window.location
 if(url?.origin!=='https://techneram.github.io'||
    !['/Sabarimala/','/Sabarimala/index.html'].includes(url.pathname))return

 const script=document.createElement('script')
 script.dataset.goatcounter='https://techneram.goatcounter.com/count'
 script.dataset.goatcounterSettings=JSON.stringify({path:'/Sabarimala/'})
 script.async=true
 script.src='https://gc.zgo.at/count.js'
 try{
  document.head.append(script)
 }catch{
  return // An extension or browser policy can block third-party scripts.
 }

 // count.js records the page visit automatically. Record feature use once
 // per page, with a fixed event name and no form fields or results.
 let reported=false
 function report(){
  try{
   window.goatcounter?.count?.({event:true,path:'personal-journey-completed',title:'Personal journey completed'})
  }catch{
   // A blocked or unavailable analytics service must never affect results.
  }
 }
 return ()=>{
  if(reported)return
  reported=true
  if(window.goatcounter?.count)report()
  else script.addEventListener('load',report,{once:true})
 }
}
const countCompletedJourney=setupAnalytics()
