"""Original aircraft, rigged propellers, control surfaces and flight gear."""
from geometry import *

def nozzle(h,x,y,z,r):
    def ring(a,b,w,col,t=1):
        h.pipe((x,y+a,z),(x,y+b,z),w*r,col,48,w*r*t)
    ring(-.57,.75,.98,'534f4b:2',1.08)
    ring(-.61,-.58,.865,'121317')
    ring(-.63,-.62,.69,'ff792c:5')
    ring(-.65,-.635,.41,'ffde99:5')
    for i in range(28):
        t=tau*i/28
        a,b=cos(t),sin(t)
        h.pipe((x+.973*r*a,y-.54,z+.973*r*b),(x+1.04*r*a,y+.63,z+1.04*r*b),.041,'786e62:2' if i%2 else '423d37:2',6)
        h.pipe((x+.32*r*a,y-.651,z+.32*r*b),(x+.86*r*a,y-.651,z+.86*r*b),.018,FAN,5)
    for offset in (.35,.51,.66): ring(offset,offset+.052,1.075,STEEL+':2')

def canopy(h,y):
    h.loft([(y+a,b,d,e) for a,b,d,e in [(-2.3,.16,.15,.82),(-1.85,.45,.4,.94),(-1.4,.57,.56,1),(-.6,.62,.67,1.04),(.15,.6,.69,1.03),(.82,.57,.62,.96),(1.23,.5,.55,.9),(1.8,.42,.31,.9),(2.22,.21,.09,.82)]],GLASS,n=42)
    for offset,w,d,z in [(-1.45,.58,.56,1),(.84,.58,.63,.96),(1.02,.555,.59,.95)]:
        h.line([(w*cos(t),y+offset-.19*sin(t),z+d*sin(t)) for t in [i*pi/24 for i in range(25)]],.037,SEAM)
    for s in (-1,1):
        h.line([(s*w,y+a,z) for a,w,z in [(-2.3,.18,.86),(-1.4,.6,.94),(0,.636,.97),(1,.57,.89),(2.22,.25,.81)]],.056,SEAM)
        for i in range(9): h.ball((s*.65,y-1.25+i*.27,.94),(.014,.019,.018),PANEL,6)

def jet(parent,blue):
    h=Hull()
    paint='849db0:4' if blue else '737e87:1'
    trim='516f8a:4' if blue else '505962:1'
    tip='b3c1c3' if blue else '4c575f'
    y=4.95 if blue else 4.66
    nose=11.4 if blue else 9.84
    h.loft([(-8,.51,.24,.06),(-7.2,1.25,.58,.06),(-5,2,.75,.06),(-1,2.1,.85,.03),(1.4,1.92,.77,.07),(2.6,1.34,.73,.14),(3.8,.92,.87,.17),(5,.79,.8,.17),(6.3,.68,.69,.14),(7.05,.6,.58,.08)],paint,power=.82)
    h.loft([(7.04,.615,.594,.08),(7.4,.579,.57,.06),(nose-.95,.279,.29,-.06),(nose-.29,.115,.12,-.105),(nose,.013,.012,-.14)],tip)
    h.pipe((0,nose-.03,-.14),(0,nose+(.81 if blue else .32),-.14),.023,STEEL,10,.006)
    h.loft([(-6,.45,.2,.57),(-4,.75,.38,.64),(.9,.82,.47,.71),(3.2,.64,.46,.75),(4,.48,.22,.78)],trim,power=.83)
    if blue:
        h.loft([(-10.25,.09,.12,.15),(-9,.25,.24,.1),(-6.8,.46,.48,.09),(-3,.6,.38,.16)],paint)
    canopy(h,y)
    for s in (-1,1):
        # Access panels, vents, long formation lights and cockpit warning placards.
        h.box((s*.747,5.75,.22),(.031,.73,.047),'b29b62')
        for i in range(12):
            h.box((s*(.789+i*.0038),5.11-i*.072,.558),(.019,.037,.12),SEAM)
        for i in range(5):
            h.box((s*.838,4.66,.168-.022*i),(.014,.16+.04*(i%2),.009),SEAM)
        for i in range(14):
            h.box((s*2.052,-1.4-.211*i,.346),(.164,.135,.021),SEAM)
        h.pipe((s*.88,1.655,.812),(s*1.126,-4.21,.791),.138,trim,16,.106)
        h.box((s*(1.97 if blue else 1.81),-3.62,.642),(.163,1.1,.077),trim)
        for i in range(5):h.box((s*1.69,-2.52-i*.219,.724),(.349,.094,.02),SEAM)
    for s in (-1,1):
        x=s*(1.39 if blue else 1.13)
        z=-.31 if blue else -.16
        back=-8.19 if blue else -8.02
        intake=1.56 if blue else 3.1
        h.loft([(back,.72,.72,z),(back+1.8,.84,.83,z),(-4,.93,.95,z),(-2,.94,.93,z),(intake-.72,.84,.89,z),(intake,.79,.77,z)],paint,x,36,.6 if blue else .48)
        h.loft([(intake-.01,.755,.716,z),(intake+.075,.755,.715,z)],BLACK,x,24,.32)
        h.slab([(x+i*.83,intake+j,z+.78+k) for i,j,k in [(-1,-1,.1),(1,-1,.1),(1,.76,-.05),(-1,.76,-.05)]],(0,0,.085),trim)
        for a in (-1,1): h.slab([(x+a*.77,intake-.25,z-.77),(x+a*.77,intake+.055,z-.7),(x+a*.77,intake+.76,z+.7),(x+a*.77,intake-.2,z+.76)],(.09,0,0),paint)
        if blue: h.aero((s*.72,5.6,.36,7,.12),(s*3.3,.5,.23,2.6,.07),trim)
        for i in range(13):
            h.box((x,intake-.36-i*.083,z+.91),(.96,.045,.02),SEAM)
        h.loft([(back-.04,.738,.74,z),(back+.6,.81,.807,z),(back+1.98,.87,.88,z)],'66635d:2',x,40)
        nozzle(h,x,back-.31,z,.7)
        span=7.15 if blue else 6.42
        h.aero((s*1.59,2.21 if blue else 2.47,.27,7.94,.235),(s*span,-3.09 if blue else -2.04,.14 if blue else .24,1.66,.064),paint)
        h.aero((s*1.5,-5.32,.05,3.22,.105),(s*4.73,-7.18,-.23,1.82,.054),trim)
        if blue: h.pipe((s*span,-4.91,.15),(s*span,-2.05,.15),.087,tip)
        h.ball((s*span,-3.25,.226),(.055,.172,.039),RED if s<0 else GREEN,10)
        h.ball((x,-5.33,.68),(.052,.085,.09),AMBER,10)
        # Fin and high-visibility tip, squadron chevrons.
        a=1.98 if blue else 1.83
        b=a+(.55 if blue else .12)
        h.aero((s*a,-3.2,.46,4.52,.175),(s*b,-6,3.96,1.81,.062),paint)
        h.aero((s*b,-6,3.95,1.81,.065),(s*(b+.023),-6.12,4.19,1.73,.057),'9e3022' if blue else 'bc8a3f')
        h.pipe((s*b,-7.75,4.17),(s*b,-5.95,4.17),.079,SEAM)
        for sign in (-1,1):
            for dy in (0,.48):
                line=[(s*(a+(b-a)*(t-.46)/3.5)+sign*.129,-5.8-dy-k,t) for k,t in ((.52,2.19),(0,2.59),(.52,3.08))]
                h.line(line,.064,IVORY if blue else SEAM)
        for j in (0,1):
            w=s*(3.26+1.46*j)
            k=-1.95-.82*j
            h.box((w,k,-.19),(.118,2.38,.61),trim)
            h.pipe((w,k-1.6,-.56),(w,k+1.47,-.56),.126,'a9afaa',14)
            h.pipe((w,k+1.47,-.56),(w,k+2,-.56),.125,tip,12,.022)
            for q in (-1,1):
                h.slab([(w,k-.93,-.56),(w+.35*q,k-1.62,-.56),(w,k-1.56,-.56)],(0,0,.045),SEAM)
                h.slab([(w,k-.93,-.56),(w,k-1.62,-.56+.33*q),(w,k-1.56,-.56)],(.04,0,0),SEAM)
        for i in range(12): h.box((x+s*.05,-3+i*.12,.781),(.6,.057,.038),SEAM)
        # Rescue flash and identification stripe.
        h.box((s*.83,4.71,.29),(.035,.51,.09),'d4a84d')
        for k in range(4): h.box((s*.83,5+k*.13,.38),(.036,.091,.124),SEAM)
    h.ball((0,-3.62,1.096),(.09,.14,.076),RED,12)
    h.slab([(0,.87,1),(0,.49,1.53),(0,.24,1.53),(0,.33,1)],(.08,0,0),SEAM)
    return h.create('Pursuer | 90' if blue else 'Escort | 47',parent)

def raven(parent):
    h=Hull()
    skin='788385:7'
    belly='586568:7'
    h.loft([(-14.9,.3,.35,2.19),(-12.1,1.08,1.22,1.88),(-9.2,1.68,1.85,.98),(-6.3,2.03,2.26,.28),(-3,2.24,2.28,.11),(6.65,2.23,2.28,.11),(9.75,2.12,2.19,.09),(11.1,1.96,1.86,-.14),(12.55,1.51,1.38,-.48),(13.5,.9,.88,-.68),(13.94,.045,.115,-.8)],skin,power=.81)
    h.loft([(12.53,1.55,1.413,-.479),(13.53,.91,.9,-.67),(14.02,.045,.1,-.81)],'343c3f')
    h.aero((0,-6.55,1.44,7.82,.48),(0,-12.86,8.94,2.89,.152),skin)
    h.aero((0,-12.79,8.85,3.02,.159),(0,-13.17,9.38,2.54,.117),'c49449')
    h.ball((0,-14,9.38),(.1,.14,.12),RED,12)
    h.loft([(-5.6,1,.2,2),(-3.1,2.4,.42,2.21),(2,2.56,.49,2.26),(4.6,1.56,.29,2)],skin)
    props=[]
    for s in (-1,1):
        h.aero((s*1,3.88,2.16,6.37,.54),(s*9.8,3.65,2.34,6.04,.43),skin)
        h.aero((s*9.75,3.65,2.34,6.04,.433),(s*20.29,2.11,2.77,2.43,.126),skin)
        h.aero((s*.11,-9.62,2.26,4.89,.32),(s*8.12,-11.48,2.61,2.45,.143),skin)
        h.ball((s*20.25,1.59,2.89),(.12,.179,.082),RED if s<0 else GREEN,12)
        h.loft([(-6.85,.13,.19,-1.1),(-5.6,.67,.81,-1.09),(-2,.72,.82,-1.08),(1.7,.66,.7,-1.05),(3.6,.08,.12,-.94)],belly,s*2.05)
        for j in range(7): h.pipe((s*2.19,-5+j*2.15,.48),(s*2.265,-5+j*2.15,.48),.17,GLASS,20)
        h.slab([(s*2.115,9.52,.21),(s*2.154,8.37,.21),(s*1.975,8.37,1.16),(s*1.94,9.55,1.16)],(s*.125,0,0),GLASS)
        for i in range(7):
            a,b=[(i+j)*1.46/7 for j in (.05,.94)]
            h.slab([(s*(2.23*sin(t)),9.38+cos(t)*(3.84-z*1.14),z) for t,z in ((a,.43),(b,.43),(b,1.35),(a,1.35))],(s*.08,.12,.06),GLASS)
        h.box((s*2.22,2.33,.01),(.076,2,.18),'b99248')
        for i in range(2):
            x=s*(4.75+i*4.92)
            z=1.69+i*.14
            h.loft([(-1.76,.16,.17,z),(.12,.71,.8,z),(2.41,.83,1.02,z),(5.03,.8,1,z),(5.68,.66,.8,z)],belly,x,28,.76)
            h.pipe((x,5.69,z-.16),(x,5.72,z-.16),.627,BLACK,28)
            h.pipe((x,5.69,z),(x,6.35,z),.37,STEEL,28,.266)
            h.ball((x,6.35,z),(.268,.327,.266),SEAM)
            p=Hull()
            for k in range(4):
                d=k*pi/2
                a,b=Vector((cos(d),0,sin(d))),Vector((-sin(d),0,cos(d)))
                for lo,hi,c in ((.21,1.97,BLACK),(1.97,2.08,'dba658')):
                    p.slab([a*r+b*w for r,w in ((lo,-.108),(hi,-.118),(hi,.12),(lo,.185))],(0,.075,0),c)
            props.append(p.create('Propeller',parent,(x,6.15,z)))
    h.create('Raven | airlift',parent)
    return props

def flaps(parent,blue):
    parts=[]
    for side in (-1,1):
        root=Vector((2.37*side,-5.12,.231))
        width=3.98 if blue else 3.34
        end=Vector((width*side,.37 if blue else 1.39,-.075 if blue else .016))
        h=Hull()
        h.slab([(0,0,0),end,end+Vector((0,-.38,0)),(.26*side,-.77,0)],(0,0,.082),'546f84:4' if blue else '515d62:1')
        for i in range(3):
            p=end*(.19+i*.31)
            h.pipe(p,p+Vector((0,-.56,0)),.054,'464846',10,.029)
        parts.append(h.create('Outboard flaperon',parent,root))
    return parts
