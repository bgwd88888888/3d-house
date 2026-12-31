import { knifePath, type KnifePose } from "./knifePaths"

// Monotone Hermite tangents carry speed through the strike without overshoot
// or a one-frame pause on the hit. The rest pose is sampled from the live gait.
function tangent(a:number,b:number) {
  return a*b>0 ? 2*a*b/(a+b) : 0
}

export function bladePath(idle:KnifePose,elapsed:number,heavy:boolean,side:number,id=0):KnifePose {
  const {time,poses}=knifePath(id,heavy,side)
  if (elapsed<=0 || elapsed>=time[5]) return idle
  let i=0
  while (elapsed>time[i+1]) i++
  const a=poses[i-2]??idle,b=poses[i-1]??idle,c=poses[i]??idle,d=poses[i+1]??idle
  const dt=time[i+1]-time[i], t=(elapsed-time[i])/dt
  const result:KnifePose=[0,0,0,0,0,0]
  for(let j=0;j<6;j++) {
    const v=(c[j]-b[j])/dt
    const start=i ? tangent((b[j]-a[j])/(time[i]-time[i-1]),v) : 0
    const end=i<4 ? tangent(v,(d[j]-c[j])/(time[i+2]-time[i+1])) : 0
    result[j]=b[j]+(c[j]-b[j])*t*t*(3-2*t)+dt*t*(1-t)*(start*(1-t)-end*t)
  }
  return result
}

const ready:KnifePose[]=[
  [.308,-.227,-.509,-.424,.19,.636],
  [.342,-.26,-.564,-.644,.072,.226],
  [.335,-.224,-.556,-.596,-.102,.035],
  [.344,-.282,-.603,-.915,.014,.233]
]
const block:KnifePose[]=[
  [.18,-.144,-.476,-.153,.026,1.424],
  [.243,-.133,-.528,-.211,.092,1.271],
  [.243,-.147,-.562,-.347,.131,1.468],
  [.267,-.182,-.625,-.278,.145,1.548]
]

export function readyKnife(time:number,sway:number,sprint:number,lower:number,guard:number,id=0):KnifePose {
  const swing=Math.sin(time*13.5)*sway, bob=Math.cos(time*27)*sway
  const lift=Math.sin(time*2.85)*.005
  const brace=guard*guard*(3-2*guard)
  const rest=ready[id]??ready[0],cover=block[id]??block[0]
  const blend=(i:number)=>rest[i]+(cover[i]-rest[i])*brace
  return [
    blend(0)+.024*swing+.023*sprint,
    blend(1)+lift+.011*bob-.021*sprint-.284*lower,
    blend(2)+.035*swing+.038*sprint,
    blend(3)-.269*sprint+.045*bob,
    blend(4)+.066*swing,
    blend(5)+.071*swing+.151*sprint
  ]
}
