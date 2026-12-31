import { shell } from "./armorShape"
import { half, type Kit } from "./kit"
import { center, facet, haft, rivet, rubber, silver } from "./meleeForge"

const enamel=0x556452, rim=0x829178, deep=0x334135, brass=0xdfb969

export function spade(k:Kit,field:boolean) {
  haft(k,field,rubber,brass)
  k.tube(0,.036,center,.024,.108,enamel)
  k.tube(0,.105,center,.035,.067,deep)
  k.tube(0,.137,center,.036,.012,brass)
  k.tube(0,.074,center,.036,.012,rubber)
  k.box(0,.164,center,.076,.057,.051,enamel,"steel",field?0:.009)
  k.tube(0,.165,center,.029,.068,deep,"steel",[0,0,half])
  // The cutting bevel follows the folded outline, the channels flatten into the point.
  facet(k,[
    [.178,-.078,.078,0],[.182,-.098,.098,.003],[.194,-.104,.104,.004],
    [.229,-.104,.104,.005],[.319,-.104,.104,.0046],[.35,-.104,.104,.0039],
    [.368,-.099,.099,.0037],[.39,-.078,.078,.0036],[.418,-.043,.043,.0029],
    [.44,-.012,.012,.0015],[.447,0,0,0]
  ],field ? [[0,0,silver],[.09,1,enamel],[.42,1,rim],[.5,1,deep,2],[.58,1,enamel],[.91,1,silver],[1,0,0]] : [
    [0,0,0xe4ecf2],[.023,.5,silver,.61],[.074,1,deep,1.6],[.1,1,rim,1.85],
    [.143,1,enamel,.52],[.31,1,deep,-.24],[.345,1,rim,-.86],[.374,1,enamel,-.24],
    [.413,1,rim,-.24],[.472,1,0x71806a,2.3],[.528,1,deep,2.3],
    [.587,1,enamel,-.24],[.626,1,deep,-.24],[.655,1,rim,-.86],[.69,1,enamel,-.24],
    [.857,1,deep,.52],[.9,1,rim,1.85],[.926,1,silver,1.92],[.977,.5,0xe4ecf2,2.1],[1,0,0,2.1]
  ],field)
  shell(k,[0,0,center],[[.165,.034,.03],[.194,.028,.028],[.226,.026,.025],[.27,.018,.022],
    [.31,.01,.016],[.323,.006,.009]],enamel,"steel",field?8:12,.8)
  for (const side of [1,-1]) {
    k.box(side*.062,.185,center,.072,.013,.041,deep,"steel",field?0:.005)
    k.tube(0,.165,center+side*.028,.022,.012,brass,"steel",[half,0,0])
  }
  if(field) return
  for(let i=0;i<18;i++) {
    const a=i*Math.PI/9
    k.tube(Math.cos(a)*.035,.105,center+Math.sin(a)*.035,.0025,.05,rubber,"matte",undefined,.0025,5)
  }
  for(let i=0;i<7;i++) {
    const y=.228+i*.015
    facet(k,[[y,.098,.098,.0014],[y+.01,.098,.112,.0014],[y+.012,.098,.112,.0014],[y+.015,.098,.098,.0014]],
      [[0,1,silver,7.4],[.5,.84,0x73818c,7.4],[1,0,0,7.4]],field)
  }
  for(let i=0;i<3;i++) {
    k.tube(0,.021+i*.013,center,.025,.004,i===2?brass:deep)
    k.box(-.06,.245+i*.011,center+.0058,.023,.004,.002,0xe6daba,"steel",0,[0,0,.39])
  }
  rivet(k,0,.165,.034,.016)
  rivet(k,0,.22,.025,.009)
  rivet(k,0,.268,.021,.008)
  k.tube(0,-.214,center,.023,.053,enamel)
  k.tube(0,-.246,center,.03,.014,deep)
}
