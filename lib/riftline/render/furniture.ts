import { half, type Kit, type Surface, type Vec } from "./kit"

const black=0x141922, gray=0x404853, metal=0x727b86, axis:Vec=[half,0,0]

function lamp(k:Kit) {
  k.box(-.034,.023,-.392,.039,.052,.128,black,"matte",.006)
  k.box(-.06,.022,-.394,.057,.056,.105,0x514e48,"steel",.013)
  k.tube(-.06,.022,-.46,.027,.048,black,"steel",axis,.026,20)
  k.tube(-.06,.022,-.485,.019,.005,0x73abc3,"glass",axis,.019,20)
  for(let j=0;j<5;j++) k.box(-.088,.022,-.423+j*.012,.008,.036,.006,black,"matte",.002)
  k.box(-.06,.022,-.34,.033,.025,.012,black,"matte",.003)
  k.tube(-.06,.022,-.333,.006,.004,0xfb6620,"lacquer",axis)
  k.box(-.06,.051,-.405,.014,.003,.043,0xd1b66c,"matte")
  for(const s of [-1,1]) k.tube(-.043,.047,-.404+s*.028,.004,.005,metal,"steel",undefined,.004,6)
}

function longRail(k:Kit,accent:number,finish:Surface) {
  k.tube(0,.035,-.36,.02,.399,black,"steel",axis,.02,20)
  k.box(0,.039,-.358,.072,.034,.278,0x49131a,finish,.011)
  for(let i=0;i<6;i++) k.box(0,.028,-.253-i*.041,.076,.014,.026,0x19120f,"matte",.004)
  for(const z of [-.199,-.215,-.517,-.528]) k.box(0,.008,z,.086,.106,.012,0x35373e,"steel",.006)
  k.box(0,.012,-.543,.063,.081,.024,gray,"steel",.009)
  k.box(0,.044,-.568,.049,.029,.031,black,"matte",.005)
  k.tube(-.048,0,-.206,.012,.018,metal,"steel",[0,0,half])
  for (let i=0;i<3;i++) k.box(0,-.021,-.312-i*.017,.081,.023,.006,accent,"lacquer",0,[.32,0,0])
}

function shortRail(k:Kit,accent:number) {
  k.box(0,.014,-.188,.087,.045,.115,black,"matte",.009)
  for(let i=0;i<4;i++) k.box(0,.013,-.154-i*.022,.089,.029,.009,gray,"steel",.002,[-.32,0,0])
  k.tube(0,0,-.351,.039,.142,gray,"steel",axis,.039,24)
  for(let j=0;j<10;j++) k.tube(0,0,-.31-j*.011,.04,.006,black,"matte",axis,.04,24)
  k.tube(0,0,-.294,.04,.011,accent,"lacquer",axis,.04,24)
  k.tube(0,0,-.423,.028,.005,black,"matte",axis,.028,24)
}

function support(k:Kit) {
  for (const s of [-1,1]) {
    k.box(s*.041,-.014,-.531,.017,.061,.078,black,"steel",.008)
    k.tube(s*.051,-.018,-.536,.017,.013,metal,"steel",[0,0,half])
    k.beam([s*.046,-.026,-.539],[s*.065,-.058,-.311],.015,gray,"steel",.011)
    k.beam([s*.065,-.058,-.311],[s*.066,-.059,-.296],.023,black)
  }
}

function pumpRail(k:Kit,accent:number) {
  k.tube(0,-.051,-.339,.024,.491,black,"steel",axis)
  k.tube(0,-.051,-.57,.029,.041,metal,"steel",axis)
  k.box(0,.042,-.368,.021,.014,.37,black,"steel")
  for(let j=0;j<9;j++) k.box(0,.022,-.197-j*.037,.081,.016,.022,black,"matte",.003)
  k.box(0,-.005,-.521,.086,.116,.032,0x222833,"steel",.011)
  k.box(0,.008,-.521,.087,.016,.016,accent,"lacquer")
  for(let j=0;j<3;j++) {
    const z=-.124+j*.023
    k.tube(-.048,-.051,z,.011,.061,0x98241a,"matte")
    k.tube(-.048,-.02,z,.0117,.012,0xc9994c,"steel")
    k.tube(-.048,-.013,z,.005,.003,metal,"steel")
  }
  k.box(-.046,-.056,-.101,.029,.021,.073,black,"matte",.005)
}

export function furniture(k:Kit,index:number,accent:number,finish:Surface) {
  if (index===0) lamp(k)
  else if (index===1) longRail(k,accent,finish)
  else if (index===2) shortRail(k,accent)
  else if (index===3) support(k)
  else pumpRail(k,accent)
}

export function slide(k:Kit) {
  k.box(0,.009,-.037,.067,.056,.28,0x424955,"steel",.011)
  k.box(0,.036,-.047,.049,.005,.089,black,"matte",.002)
  k.box(0,.039,-.048,.042,.004,.079,metal,"steel",.002)
  k.box(0,.041,-.048,.034,.001,.073,gray,"steel")
  for (let i=-1;i<=1;i++) k.box(0,.042,-.03+i*.007,.021,.001,.003,metal,"steel")
  k.box(0,.008,.103,.043,.036,.007,black,"matte",.003)
  for(let i=0;i<5;i++) k.box(0,-.003+i*.005,.108,.033,.002,.002,gray,"steel")
  k.tube(0,.018,.108,.005,.003,0x848d92,"steel",axis)
  k.tube(0,.018,.11,.003,.002,0xed6e2a,"matte",axis)
  for (const s of [-1,1]) {
    k.box(.033*s,.004,-.058,.003,.013,.099,black,"matte",.001)
    for(let j=0;j<3;j++) k.box(.035*s,.004,-.09+j*.011,.001,.01,.005,0xd28142,"steel",0,[.27,0,0])
    k.box(.034*s,.004,-.041,.002,.006,.051,gray,"steel")
    k.box(.031*s,.026,-.128,.005,.006,.056,black,"steel",.001,[0,0,-s*.46])
    k.box(s*.022,.043,.086,.015,.024,.032,black,"steel",.003)
    k.tube(s*.022,.046,.103,.0033,.003,0x9af6a7,"lit",axis)
  }
  k.box(0,.043,-.153,.012,.02,.03,black,"matte",.003)
  k.tube(0,.047,-.138,.0038,.002,0xff6124,"lit",axis)
  for (let i=0;i<8;i++) k.box(0,.008,.013+i*.011,.069,.039,.005,black,"matte",.001,[.24,0,0])
  for (let i=0;i<4;i++) k.box(0,.027,-.099-i*.015,.058,.021,.006,0x181e25,"matte",.002,[.24,0,0])
}
