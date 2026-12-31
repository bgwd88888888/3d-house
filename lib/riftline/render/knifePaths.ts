import { Euler, Vector3 } from "three"
import { knifeTiming } from "../battle/melee"
import { axe, kukri, shovel } from "../meleeCatalog"
import { handleCenter } from "./knifeSteel"
import { meleeEdge } from "./meleeSteel"
import type { Vec } from "./kit"

// The palm is the local origin of every stroke. Compute the wrist position
// from the active cutting edge, so the visible contact stays on the reticle.
export type KnifePose=[x:number,y:number,z:number,pitch:number,yaw:number,roll:number]
function stroke(id:number,heavy:boolean,lead:number,follow:number,load:KnifePose,depth:number,
  angles:Vec,pass:KnifePose,returning:KnifePose) {
  const {windup:w,recovery:r}=knifeTiming(heavy,id)
  const {tip,edge}=meleeEdge(id)
  const offset=new Vector3(...handleCenter).sub(new Vector3(...(heavy ? tip : edge)))
  offset.applyEuler(new Euler(...angles,"YXZ"))
  const hit:KnifePose=[offset.x,offset.y,offset.z-depth,...angles]
  return {time:[0,w*lead,w,w+r*follow,w+r*.64,w+r],poses:[load,hit,pass,returning]}
}

const tactical=[
  stroke(0,false,.27,.28,
    [.361,-.181,-.47,-.32,.28,.43],.785,[-.57,.17,.64],
    [-.116,-.229,-.628,-.53,.1,1.27],[.084,-.329,-.502,-.76,.21,1.13]),
  stroke(0,false,.48,.28,
    [.039,-.194,-.509,-.28,-.19,1.23],.794,[-.61,-.31,.107],
    [.365,-.163,-.629,-.39,-.31,-.201],[.395,-.262,-.504,-.31,.02,.184]),
  stroke(0,true,.54,.09,
    [.358,-.102,-.415,-1.055,.294,.16],1.091,[-1.102,.179,.14],
    [.098,-.167,-.841,-1.152,.153,.145],[.302,-.237,-.574,-.888,.33,.373])
]

// Broad level cuts followed by a shoulder-led diagonal sweep.
const sweeps=[
  stroke(kukri,false,.35,.32,
    [.442,-.144,-.484,-.64,-.265,-.185],.889,[-.85,.14,.31],
    [-.19,-.207,-.569,-.66,.63,.938],[.014,-.327,-.56,-.79,.4,.836]),
  stroke(kukri,false,.48,.32,
    [-.106,-.174,-.5,-.57,.38,.92],.916,[-1.04,-.32,.05],
    [.443,-.183,-.572,-.755,-.48,-.288],[.386,-.283,-.56,-.576,-.26,-.082]),
  stroke(kukri,true,.55,.23,
    [.404,.078,-.531,-.464,-.376,-.211],1.012,[-.995,.066,.35],
    [-.161,-.311,-.583,-1.054,.525,.946],[.087,-.354,-.487,-1.175,.24,.641])
]

// Lead with the beard of the axe. The heavy chop turns the edge down.
const chops=[
  stroke(axe,false,.4,.21,
    [.354,.093,-.478,-.45,-.27,.016],.98,[-.94,-.62,.745],
    [.015,-.263,-.542,-1.32,-.483,.843],[.245,-.304,-.504,-1.155,-.19,.367]),
  stroke(axe,false,.43,.22,
    [.076,.052,-.483,-.593,.17,.672],.954,[-1.116,-.536,.185],
    [.336,-.294,-.582,-1.474,-.582,-.245],[.38,-.265,-.546,-1.11,-.326,-.182]),
  stroke(axe,true,.6,.17,
    [.256,.175,-.482,-.056,-.587,.296],1.031,[-.39,-1.25,1.108],
    [.057,-.262,-.603,-.852,-1.33,1.707],[.236,-.317,-.501,-1.253,-.51,.737])
]

// The spade travels out on a long lever, with a straight, held extension.
const bashes=[
  stroke(shovel,false,.45,.24,
    [.41,-.076,-.481,-.69,-.44,-.076],1.052,[-1.21,.08,.21],
    [-.04,-.225,-.619,-1.145,.383,.641],[.146,-.341,-.553,-1.24,.136,.577]),
  stroke(shovel,false,.49,.26,
    [.024,-.121,-.497,-.658,.25,.73],1.112,[-1.26,-.37,.064],
    [.401,-.232,-.625,-1.15,-.52,-.144],[.38,-.341,-.539,-1.214,-.235,.091]),
  stroke(shovel,true,.54,.1,
    [.373,-.145,-.37,-1.142,.21,.47],1.295,[-1.27,.172,.056],
    [.102,-.136,-.877,-1.293,.142,.05],[.27,-.276,-.596,-1.22,.233,.214])
]

const patterns=[tactical,sweeps,chops,bashes]
export function knifePath(id:number,heavy:boolean,side:number) {
  return (patterns[id]??tactical)[heavy ? 2 : side<0 ? 1 : 0]
}
