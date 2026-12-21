"""Camera choreography. Coordinates relative to each cut's moving formation."""
from math import sin,cos,radians
from mathutils import Vector,Euler,Quaternion
from valley import river
from bisect import bisect_right

def unit(a):
    return max(0,min(a,1))

def ease(a):
    a=unit(a)
    return a*a*(3-2*a)

V=Vector
def turn(pitch=0,bank=0,yaw=0):
    return Euler(tuple(map(radians,(pitch,bank,yaw))),'YXZ').to_quaternion()

def pose(frame,plan):
    cuts=plan['shots']
    idx=bisect_right([c[0] for c in cuts],frame)-1
    start,name=cuts[idx]
    stop=cuts[idx+1][0] if idx+1<len(cuts) else plan['frames']
    u=(frame-start)/(stop-start)
    t=frame/plan['fps']
    a=ease(u)
    n=sin(t*3.2)
    q=sin(t*2.1)
    # Formation leaders are laid out in the valley's coordinate system.
    if frame<480:
        y=-1990+97*t
        base=V((river(y)-5,y,181+6*sin(t*.55)))
    elif frame<768:
        y=176+(t-20)*212
        base=V((river(y),y,76+19*cos(2*t)))
    elif frame<984:
        y=2690+(t-32)*153
        base=V((river(y),y,95+(t-32)*105))
    else:
        y=1500+(t-41)*113
        base=V((river(y),y,1250+38*sin(.24*t)))
    X=V((1,0,0))
    Z=V((0,0,1))
    absent=V((0,0,-3600))
    F=B=R=absent
    rf=turn(2,-5*q)
    rb=turn(1,7*q)
    rr=turn(2,2*q)
    roll=0
    cabin=False
    vibration=.0016
    if idx==0:
        eye=V((21-12*u,-1995+102*u,41+52*u))
        look=eye+V((-13,162,1+16*u))
        R=eye+V((-8,-170+305*u,14+2*u))
        fov=72-14*u
        roll=-4+3*u
    elif idx==1:
        R=base
        eye=R+V((-61+21*u,46-103*u,12+5*u))
        look=R+V((3,1,-1))
        fov=53+4*sin(u*3.14)
        roll=-6+9*u
    elif idx==2:
        R=base
        eye=base+V((-14,-7,3))
        B=base+V((-21-9*u,-253+195*u,27-21*u))
        rb=turn(-7,-29+54*a)
        look=eye+V((6-23*a,-83,5))
        fov=36-14*a
    elif idx==3:
        B=base+V((-12,0,13-9*u))
        eye=B+V((29-18*u,21+15*u,6-5*u))
        look=B+V((-1,2,.3))
        rb=turn(-2,-33+42*a)
        roll=-14+14*u
        fov=41-9*u
    elif idx==4:
        B=base
        R=B+V((-13+6*u,134-39*u,5-2*u))
        eye=B+V((6+4*u,-23-3*u,4.3+u))
        look=B+V((1,9,2.36))
        fov=51-9*u
        rb=turn(2,-8+17*u)
    elif idx==5:
        R=base
        eye=R+V((-19-u*6,-16-6*u,4+7*u))
        look=R+V((-6,2,1))
        fov=51+9*u
        rr=turn(2,-12*a)
        roll=5*n
        vibration=.006
    elif idx==6:
        R=base
        B=R+V((10,-94+29*u,3))
        F=R+V((47-115*u,-64+22*u,-6+10*u))
        eye=R+V((-12,-19,1.5))
        look=R+V((0,-74,0))
        fov=61
        rf=turn(8,-56+20*u,63)
    elif idx in (7,16,18,27):
        cabin=True
        F=base
        rf=turn(7,17*n if idx!=27 else -4)
        head=F+rf@V((0,4.67,1.27))
        if idx==16:
            eye=head+rf@V((.023,-.164,.061))
            look=eye+rf@V((.012*n,1,-.322+.038*q))
            fov=101
        else:
            eye=head+rf@V(((.29 if idx==7 else -.228)+.084*u,.852-.049*u,.024-.054*u))
            look=head+rf@V((-.038 if idx==27 else 0,.032,-.071))
            fov=84 if idx!=18 else 74
            vibration=.0035 if idx!=18 else .009
        roll=n*4
    elif idx==8:
        F=base
        eye=F+V((1.2+u*3,-12.1-9*u,.14+u*1.8))
        look=F+V((0,-7,.12))
        fov=52
        rf=turn(0,2+13*u)
        vibration=.0038
    elif idx==9:
        F=base+Z*(28-u*63)
        B=F+V((-6-31*a,121-u*29,-24))
        rf=turn(-12,-63*a)
        rb=turn(-17,-56,21)
        eye=F+V((10-13*u,-32+6*u,14-6*u))
        look=F+V((-2,4,-1))
        roll=-27*a
        fov=50
    elif idx==10:
        F=base+V((-8,0,-16*u))
        B=base+V((22*cos(u*4),86+21*u,8*q))
        eye=F+V((-8+9*u,-31-3*u,5))
        look=F+V((0,8,2.84))
        rb=turn(2,-36+70*a)
        rf=turn(-2,42*cos(u*4))
        roll=18*cos(u*4)
        fov=57-10*u
    elif idx==11:
        eye=V((river(1090)+72,1090,67))
        B=V((river(1090)+21,1110+(u-.48)*546,73+10*u))
        F=B+V((23,-98,6))
        rb=turn(1,38)
        rf=turn(2,32)
        look=B.lerp(F,.58)
        roll=-9+21*u
        fov=31+64*sin(u*3.1416)**4
        vibration=.0027
    elif idx==12:
        F=base
        B=F+V((-14+26*u,77+16*u,14-20*u))
        rf=turn(3,-44+71*a)
        rb=turn(2,28+21*n)
        eye=F+rf@V((-6.23,-3.74,.775))
        look=F+rf@V((.32,10,1.21))
        roll=42-68*a
        fov=79
        vibration=.0035
    elif idx==13:
        F=base
        B=base+V((18*n,76-15*u,9))
        eye=F+V((-47+82*u,19,218-36*u))
        look=F+V((0,34,0))
        roll=-13+23*u
        fov=61
        rf=turn(2,35*n)
        rb=turn(2,36*q)
    elif idx==14:
        F=base
        B=F+V((9-18*u,76-14*u,7+11*a))
        rf=turn(5,17-38*u)
        rb=turn(9,23-78*u)
        eye=F+V((4,-26,4.3))
        look=F+V((.92,9,3.9))
        fov=57-4*u
        roll=12-20*u
    elif idx==15:
        F=base
        B=F+V((4,66,41+15*u))
        rf=turn(26+15*u,-26*a)
        rb=turn(42,36*a)
        eye=F+V((-23+20*u,-26+6*u,-11-4*u))
        look=F+V((1,3,3))
        fov=56
        roll=12*a
    elif idx==17:
        F=base
        B=F+V((10,146-294*u,11-13*u))
        rb=turn(-2,62,180)
        rf=turn(2,-9-54*ease((u-.35)*2))
        eye=F+V((-4,-16,3.1))
        look=F+V((3.91,6,1.2))
        fov=74
        roll=-29*a
        vibration=.004
    elif idx==19:
        F=base
        B=F+V((-19+14*u,85,-3))
        R=F+V((-57,227,14))
        rf=turn(-6,-63+74*a)
        rb=turn(1,-25+19*a)
        eye=F+V((15+9*u,-28,9-4*u))
        look=F+V((-2,3,1.1))
        fov=53
        roll=-19+17*u
    elif idx==20:
        F=base
        B=F+V((13-9*u,85-25*u,-4))
        R=F+V((-23,185,-7))
        rf=turn(-4,29-34*u)
        eye=F+V((2,-24,4.57))
        look=F+V((2,9,1.82))
        fov=46
    elif idx==21:
        F=base
        B=F+V((4-5*u,60-9*u,.61+2*q))
        R=F+V((-33,214,-7))
        eye=F+V((3.1,2,1.77))
        look=B+V((0,0,-1.1))
        fov=31-3*u
        rb=turn(1,-9-21*a)
        vibration=.004
    elif idx==22:
        B=base+V((0,0,-7*u*u))
        rb=turn(-5-9*u,-29+82*a)
        eye=B+V((-28-8*u,-25,7+3*u))
        look=B+V((1,1,1+2*a))
        fov=42+13*a
        roll=3-u*11
    elif idx==23:
        B=base+V((0,0,-13-29*u*u))
        rb=turn(-18-35*u,61+157*u)
        eye=B+V((45+30*u,-47-12*u,16+13*u))
        look=B+V((-2,0,1))
        fov=42+12*u
        roll=9-11*u
    elif idx==24:
        F=base
        B=F+V((21,-49-104*u,-10-15*u))
        rf=turn(12,-47+19*u)
        eye=F+V((-9+5*u,26+7*u,5))
        look=F+V((1,-2,.4))
        fov=51
        roll=-12+8*u
    elif idx in (25,26):
        v=(frame-1224)/126
        R=base
        F=R+V((-37+7*v,12+3*v,-22+22.0*ease((v-.372)/.484)))
        rf=turn(7-6*ease(v),5*q)
        eye=R+V((-2.92,10.28,1.18))
        look=eye+V((-22,1+3*ease(v),.73-3.66*sin(v*3.14)))
        fov=62-9*v
        vibration=.0007
    else:
        R=base
        F=R+V((-32,-7,1.2))
        eye=R+V((-38-20*u,-97-58*u,14+7*u))
        look=R+V((-13,1,9))
        fov=46+9*u
        roll=-3+2*u
        vibration=.00045
    cam=(look-eye).to_track_quat('-Z','Y')
    cam=cam@turn((sin(41*t)+q)*vibration*47,(cos(57*t)+n)*vibration*45,roll+.19*sin(16*t))
    return idx,eye,cam,fov,[(F,rf),(B,rb),(R,rr)],cabin
