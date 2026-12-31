import { type Kit } from "./kit"
import { center, facet, haft, rivet, silver } from "./meleeForge"

const brass=0xd39a54, jade=0x21b8a2, blue=0x19353f

export function kukri(k:Kit,field:boolean) {
  // The narrow waist opens into a forward-curving belly and a clipped point.
  facet(k,[
    [.004,-.03,.028,.008],[.029,-.03,.03,.008],[.034,-.022,.031,.008],
    [.038,-.023,.031,.008],[.043,-.029,.032,.008],[.08,-.026,.033,.008],
    [.109,-.029,.033,.008],[.135,-.036,.028,.008],[.162,-.05,.018,.0078],
    [.209,-.081,-.005,.0073],[.244,-.098,-.024,.0069],[.267,-.105,-.037,.0064],
    [.289,-.108,-.051,.0057],[.312,-.105,-.065,.0048],[.331,-.099,-.079,.0033],[.347,-.091,-.091,0]
  ],field ? [[0,0,silver],[.31,.84,blue],[.64,1,brass],[.71,.71,blue],[1,0,0]] : [
    [0,0,0xf4fcff],[.042,.22,silver],[.29,.85,0x6a8993],[.34,.95,0x263f48],[.42,1,blue],
    [.6,1,brass],[.62,.89,0x10272f],[.665,.65,jade],[.705,.65,0x09161a],[.76,.87,brass],
    [.78,1,blue],[.94,.95,0x92b0bd],[1,0,0]
  ],field)
  haft(k,field,0x55322a,brass)
  k.box(0,-.005,center,.106,.02,.069,brass,"steel",field?0:.008)
  k.tube(0,.007,center,.033,.012,blue,"steel",undefined,.043)
  k.tube(0,.016,center,.033,.006,brass)
  k.tube(0,-.196,center,.033,.019,brass,"steel",undefined,.042)
  if (field) return
  for (const s of [-1,1]) {
    k.box(s*.044,-.004,center,.024,.028,.052,brass,"steel",.006,[0,0,s*.57])
    rivet(k,s*.036,-.005,.034,.008)
    const z=center+s*.0082
    for(let i=0;i<3;i++) {
      const y=.064+.014*i
      k.box(.003,y,z,.004,.012,.0006,i===1?jade:brass,"steel",0,[0,0,-.47])
    }
    k.box(0,-.004,center+s*.034,.014,.014,.002,blue,"steel",.001,[0,0,.785])
    k.box(0,-.004,center+s*.035,.009,.009,.002,jade,"lacquer",.001,[0,0,.785])
  }
  k.tube(0,.022,center,.029,.007,blue,"steel",undefined,.032)
  k.tube(0,-.207,center,.04,.006,blue,"steel",undefined,.035)
}
