// Only read the public queue card. The separate header has a different
// timestamp, so a Nilakkal spot-booking wait never inherits the queue time.
const districtPortal='https://sabariportaldcpta.in/'
const queueFeed='https://raw.githubusercontent.com/TechNeram/Sabarimala/queue-readings/waits.json'
const queueLimit=45
function checkQueueData(raw,now=Date.now()){
 const {pamba,temple,nil,checkedAt,queueClock}=raw
 if(![pamba,temple,...(nil===null?[]:[nil])].every(n=>Number.isInteger(n)&&n>=0&&n<=1440))throw Error('Invalid wait')
 if(typeof queueClock!=='string'||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(queueClock))throw Error('Invalid clock')
 const time=Date.parse(checkedAt)
 if(!Number.isFinite(time)||new Date(time).toISOString()!==checkedAt||time>now+120000)throw Error('Invalid collection time')
 const [h,m]=queueClock.split(':').map(Number)
 const clockAge=(Math.floor(time/60000)+330-h*60-m+1440)%1440
 const elapsed=Math.max(0,Math.floor((now-time)/60000))
 return {pamba,temple,nil,checkedAt,queueClock,elapsed,stale:elapsed>=queueLimit,
  oldClock:clockAge+elapsed>=queueLimit}
}
function parsePortalText(text,now=Date.now()){
 const plain=text.replace(/\s+/g,' ').trim()
 const start=plain.search(/Queue movement at Sannidhanam/i)
 if(start<0)throw Error('Queue card missing')
 const card=plain.slice(start,start+550).split(/Queue Segment Flow|Monitoring Checkpoint|Safety & Help/i)[0]
 const clock=/Updated\s*(0?[1-9]|1[0-2]):([0-5]\d)\s*([AP])\.?M\.?/i.exec(card)
 const entry=/(?:^|[\s·])(\d{1,4})\s*Min(?:ute)?s?\s*waiting\s*[·•-]?\s*Pam[bp]a\b/i.exec(card)
 const temple=/(?:^|[\s·])(\d{1,4})\s*Min(?:ute)?s?\s*waiting\s*[·•-]?\s*Sannidhanam\b/i.exec(card)
 const nil=/Nilakkal Spot Booking Wait\s*(\d{1,4})\s*Min(?:ute)?s?/i.exec(plain)
 if(!clock||!entry||!temple)throw Error('Incomplete queue card')
 const hour=Number(clock[1])%12+(clock[3].toLowerCase()==='p'?12:0)
 const data={pamba:Number(entry[1]),temple:Number(temple[1]),nil:nil?Number(nil[1]):null,
  checkedAt:new Date(now).toISOString(),queueClock:String(hour).padStart(2,'0')+':'+clock[2]}
 checkQueueData(data,now)
 return data
}
if(typeof module!=='undefined'&&module.exports)module.exports={districtPortal,parsePortalText,checkQueueData}
