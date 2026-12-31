import { roleCount } from "../catalog"

export type Operator = {
  id:number; team:number; role:number; female:boolean; skin:number
  shirt:number; pants:number; webbing:number; accent:number; camo:boolean
}

export const operators:Operator[]=[
  {id:0,team:0,role:0,female:false,skin:0xbd8464,shirt:0x263643,pants:0x384855,webbing:0x252b30,accent:0x417fb9,camo:false},
  {id:1,team:0,role:1,female:true,skin:0xe2ad8d,shirt:0x506d84,pants:0x303945,webbing:0x263039,accent:0x479ed2,camo:false},
  {id:2,team:0,role:2,female:false,skin:0x794934,shirt:0x64747c,pants:0x52636c,webbing:0x353f43,accent:0x487fba,camo:true},
  {id:3,team:1,role:0,female:false,skin:0xb37a54,shirt:0x844239,pants:0x806747,webbing:0x4a382b,accent:0xb93422,camo:false},
  {id:4,team:1,role:1,female:true,skin:0xe4af90,shirt:0xa87b50,pants:0x48362e,webbing:0x49382f,accent:0xc44024,camo:false},
  {id:5,team:1,role:2,female:false,skin:0xab704d,shirt:0x947353,pants:0x786449,webbing:0x504333,accent:0xb83723,camo:true}
]

// Both clients and the kill replay can reconstruct the lineup from the same seats.
const defaults=[0,1,2,0,1]
export function operatorFor(team:number,seat:number,role?:number) {
  return operators[team*roleCount+(role ?? defaults[seat%defaults.length])]
}
