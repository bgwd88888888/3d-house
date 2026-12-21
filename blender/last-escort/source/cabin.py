"""Flight helmet, pressure mask, flight suit, folding arm and cockpit."""
from geometry import *
from random import Random

def build_pilot(parent):
    olive='404638'
    strap='6c715b'
    rubber='212426'
    gloss='152028:3'
    shell='a3a597:1'
    h=Hull()
    h.box((0,-.18,-.24),(.52,.21,.92),BLACK)
    h.box((0,-.157,.006),(.37,.194,.356),rubber)
    h.ball((0,0,-.392),(.278,.196,.337),olive)
    h.ball((0,.035,-.153),(.12,.133,.111),BLACK)
    for s in (-1,1):
        h.ball((s*.24,0,-.296),(.127,.166,.148),olive)
        h.line([(s*.148,-.191,-.182),(s*.174,.088,-.184),(s*.107,.175,-.387),(s*.079,.21,-.546)],.04,strap,8)
        h.box((s*.134,.164,-.323),(.077,.052,.091),FAN)
        h.box((s*.134,.196,-.323),(.043,.01,.042),STEEL)
    h.pipe((.276,.051,-.3),(.34,.16,-.64),.099,olive,20)
    h.pipe((.34,.16,-.64),(.19,.399,-.49),.089,olive,20,.068)
    h.ball((.166,.416,-.46),(.067,.084,.066),rubber)
    for s in (-1,1):
        # Shoulder pads and pressure-suit webbing.
        for j in range(5):
            h.ball((s*.248,.022,-.326-j*.024),(.125,.143,.042),'374032',18)
        h.line([(s*.175,.009,-.158),(s*.192,.149,-.241),(s*.126,.207,-.463)],.022,'222a28')
        for j in range(12): h.ball((s*(.18-.004*j),.172+.003*j,-.241-j*.012),(.004,.006,.004),'868873',8)
        h.ball((s*.163,.091,-.186),(.029,.045,.024),STEEL)
        h.box((s*.12,.182,-.282),(.088,.042,.092),rubber)
        h.box((s*.12,.21,-.282),(.059,.02,.042),'6f716c:2')
        for j in range(8):
            h.box((s*.197,-.113,.044-j*.026),(.019,.112,.012),SEAM)
    # Visor assembly.
    h.ball((0,.046,.002),(.172,.179,.194),shell,44)
    for s in (-1,1):
        for j in range(2):
            h.line([(s*(.047+.009*j),.046+.174*sin(t),.189*cos(t)) for t in [i/24 for i in range(-24,29)]],.005,SEAM if j==0 else 'aa8241')
        h.line([(s*.148,.092,.111),(s*.158,.045,.097),(s*.159,-.02,.058)],.011,rubber)
    h.ball((0,.117,-.018),(.173,.156,.136),gloss,44)
    for j in (-1,1):
        h.line([(j*.152*cos(t),.056+.153*sin(t),.092+.004*cos(t)) for t in [pi*i/30 for i in range(17)]],.012,rubber)
        h.pipe((j*.138,.061,.002),(j*.183,.061,.002),.073,SEAM,32)
        h.pipe((j*.17,.062,.002),(j*.187,.062,.002),.052,rubber,32)
        for f in range(6):
            a=f*pi/3
            h.ball((j*.188,.062+.043*sin(a),.043*cos(a)),(.003,.005,.005),STEEL,8)
        for z in (-.044,-.085):
            h.line([(j*.162,.09,z),(j*.125,.163,z-.017),(j*.075,.227,z-.024)],.012,strap)
        h.box((j*.182,.068,.064),(.024,.055,.03),SEAM)
    h.ball((0,.208,-.11),(.093,.094,.089),olive,26)
    h.ball((0,.26,-.093),(.074,.037,.061),rubber)
    for j in (-1,1):
        h.ball((j*.064,.246,-.103),(.031,.034,.056),rubber)
        h.pipe((j*.067,.253,-.112),(j*.077,.28,-.109),.023,SEAM,22)
        h.pipe((j*.077,.28,-.109),(j*.079,.286,-.109),.015,BLACK,20)
    h.pipe((0,.25,-.122),(0,.308,-.164),.049,FAN,22)
    for j in range(7): h.box(((j-3)*.011,.298,-.099),(.004,.008,.034),BLACK)
    for j in range(42):
        a,b=j/42,(j+1)/42
        def hose(t): return (.28*t**1.8,.296+.104*sin(4*t),-.158-.393*t)
        h.pipe(hose(a),hose(b),.031 if j%2 else .037,rubber if j%2 else SEAM,14)
    h.create('Falcon | HGU helmet and mask',parent)
    hand=Hull()
    hand.pipe((-.282,0,0),(-.327,.162,-.162),.102,olive,18,.082)
    hand.pipe((-.327,.162,-.162),(-.294,.205,.063),.082,olive,24,.059)
    hand.ball((-.265,.198,.062),(.071,.044,.056),rubber)
    for j in range(4):
        hand.pipe((-.26,.181+j*.012,.046+.017*j),(-.148,.146+j*.012,.063+.017*j),.014,rubber,10,.011)
    hand.pipe((-.243,.23,.052),(-.216,.235,.084),.018,rubber)
    for i in range(6):
        hand.pipe((-.301,.211,-.024-i*.018),(-.305,.21,-.033-i*.018),.074,'31392d',18)
    hand.pipe((-.294,.203,.018),(-.294,.206,.044),.076,rubber,18)
    arm=hand.create('Glove | salute',parent,(-.238,0,-.268))
    # A gesture pivots at the shoulder.
    for v in arm.data.vertices: v.co+=Vector((.238,0,.268))
    return arm

def dashboard(parent):
    h=Hull()
    rand=Random(17)
    for depth in (-.28,.43,.51):
        h.line([(.585*cos(i*pi/40),depth,.65*sin(i*pi/40)-.149) for i in range(41)],.031,BLACK)
    for s in (-1,1):
        h.box((s*.512,0,-.388),(.23,1.76,.47),BLACK)
        for j in range(19):
            h.box((s*.489,.679-.065*j,-.149),(.125,.041,.017),SEAM)
            h.ball((s*.462,.679-.065*j,-.139),(.01,.01,.008),AMBER if j%7==1 else STEEL,6)
    h.box((0,.638,-.448),(1.02,.274,.586),BLACK)
    h.box((0,.619,-.232),(.68,.162,.108),SEAM)
    for i in range(3):
        x=(i-1)*.275
        h.box((x,.497,-.388),(.259,.051,.218),'363937')
        h.box((x,.468,-.388),(.205,.012,.175),'061516')
        for j in range(14):
            h.box((x+rand.uniform(-.065,.065),.46,-.31-j*.012),(.03*rand.random(),.003,.002),DIAL)
            if j%2==0:
                for k in (-1,1): h.box((x+k*.115,.46,-.31-j*.012),(.012,.016,.013),STEEL)
        for j in range(7): h.box((x+.033*(j-3),.51,-.221),(.023,.012,.012),RED if j%3==0 else AMBER)
    h.create('Falcon | canopy bow and instruments',parent)
