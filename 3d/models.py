"""Build the village meshes with blender -b -P models.py. Coordinates in game metres."""
import bpy, bmesh, struct, random
from math import sin, cos, pi, atan2, hypot
from mathutils import Vector, Matrix
from pathlib import Path

random.seed(12)
rand = random.uniform
pick = random.choice
bpy.ops.wm.read_factory_settings(use_empty=True)
library = {}
palette = {}
cream, red, dark, wood = 'fff1c7','da4031','60372b','b76a34'
white, gold, skin, hair = 'fffbec','ffc526','ffbb88','843f20'

def model(name):
    global bm
    bm = bmesh.new()
    library[name] = bm

def piece(data, color, xyz, size, tilt=0, turn=0):
    verts=data['verts']
    mat=Matrix.Rotation(turn,3,'Y') @ Matrix.Rotation(tilt,3,'Z') @ Matrix.Diagonal(Vector(size))
    for v in verts:
        v.co=mat @ v.co + Vector(xyz)
    # The binary format uses one byte for palette indices.
    if len(palette)>=255 and color not in palette:
        rgb=bytes.fromhex(color)
        color=min(palette,key=lambda c:sum((a-b)**2 for a,b in zip(rgb,bytes.fromhex(c))))
    index=palette.setdefault(color,len(palette))
    for v in verts:
        for f in v.link_faces: f.material_index=index

def box(c,x,y,z,w,h,d,a=0,t=0):
    piece(bmesh.ops.create_cube(bm,size=1),c,(x,y,z),(w,h,d),a,t)

def ball(c,x,y,z,w,h,d,detail=1,tilt=0):
    piece(bmesh.ops.create_icosphere(bm,subdivisions=detail,radius=1),c,(x,y,z),(w,h,d),tilt)

def cone(c,x,y,z,base,top,h,n=10,tilt=0):
    data=bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=n,radius1=base,radius2=top,depth=h)
    for v in data['verts']: v.co=Vector((v.co.x,v.co.z,-v.co.y))
    piece(data,c,(x,y,z),(1,1,1),tilt)

def post(c,x,y,z,x2,y2,z2,r):
    u=Vector((x2-x,y2-y,z2-z))
    data=bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=7,radius1=r,radius2=r*.77,depth=u.length)
    mat=u.to_track_quat('Z','Y').to_matrix()
    for v in data['verts']: v.co=mat @ v.co
    piece(data,c,Vector((x,y,z))+u/2,(1,1,1))

# Little details at the crossroads, the timber yard and the river.
model('well')
cone('8c7664',0,.36,0,.72,.72,.72,12)
cone('44443b',0,.733,0,.6,.6,.018,12)
for s in [-1,1]:
    box(wood,s*.593,1.175,0,.119,1.78,.14)
    box('93452c',s*.432,2.035,0,1.055,.12,1.73,-s*.445)
post('734426',-.75,1.45,0,.75,1.45,0,.088)
post(dark,0,1.45,0,0,1,0,.017)
cone('899da5',0,.96,0,.118,.17,.251)

model('line')
for s in [-1,1]:cone(wood,s*1.92,1,0,.055,.047,2)
post(dark,-1.92,1.92,0,1.92,1.92,0,.013)
for i,c in enumerate(['ff9a80',white,'63b9dc',cream]):
    x=i*.86-1.27
    box(c,x,1.5,0,.72,.83,.03)
    box('bc634a',x,1.19,-.02,.72,.033,.019)
    for s in [-1,1]: box(wood,x+s*.27,1.92,0,.04,.12,.055)
model('garden')
for i in range(3):
    box('8b4a25',i*.85-.85,.077,0,.71,.15,3.15)
    for j in range(5):
        x,z=i*.85-.85,j*.6-1.2
        ball('4e9726',x,.234,z,.29,.244,.27)
        ball('90bc39',x,.38,z,.17,.156,.18)

def ring(c,x,y,z,r,n=16,thick=.027):
    for i in range(n):
        a,b=i*pi*2/n,(i+1)*pi*2/n
        post(c,x+r*cos(a),y+r*sin(a),z,x+r*cos(b),y+r*sin(b),z,thick)
model('bike')
for x in [-.52,.52]:
    ring('2c312b',x,.36,0,.345)
    for k in range(4):
        a=k*pi/4
        post('deded4',x+.32*cos(a),.36+.32*sin(a),0,x-.32*cos(a),.36-.32*sin(a),0,.009)
for x,y,x2,y2 in [(-.52,.36,0,.31),(0,.31,-.18,.86),(-.18,.86,-.52,.36),(-.18,.77,.4,.77),(.4,.77,0,.31),(.52,.36,.34,.99)]:
    post('dc372a',x,y,0,x2,y2,0,.039)
box(dark,-.18,.9,0,.24,.084,.12)
post(dark,.34,.99,-.2,.34,.99,.2,.027)

model('mushroom')
cone('fff5d9',0,.18,0,.116,.074,.34)
ball('9e451b',0,.36,0,.244,.146,.242,2)
ball(cream,0,.318,0,.236,.06,.239,2)
model('copper')
for i in range(4): ring('df7227',0,.238,i*.066,.206,12,.041)
box('544838',0,.425,.095,.082,.09,.31)
post('d57024',0,.04,0,.434,.067,-.1,.034)
model('marker')
for dx in [-1,1]:
    box('ffcd18',dx*.093,.06,0,.267,.092,.09,dx*.65)
    box('fff6ac',dx*.093,.19,0,.267,.059,.09,dx*.65)
model('tank')
for x in [-1.2,1.2]:
    box('695847',x,.34,0,.3,.68,1.8)
post('a1a8a1',-2.1,1.25,0,2.1,1.25,0,1.08)
for i in range(3):box('995639',0,1+i*.234,-.91,4.02,.121,.16)
cone('66665b',0,2.28,0,.302,.302,.28)
model('wagon')
box('934126',0,1.42,0,5.35,1.86,2.6)
box('524135',0,2.42,0,5.58,.21,2.82)
for s in [-1,1]:
    for i in range(7):box('602e21',i*.87-2.61,1.41,s*1.308,.102,1.88,.08)
    for x in [-1.92,1.92]:ball('2f373b',x,.337,s*1.075,.391,.391,.154,2)
    box('643626',0,1.35,s*1.372,1.53,1.72,.106)
    box('ad7359',0,1.35,s*1.43,1.9,.095,.07,.77)
model('logs')
for i in range(3):
    for k in range(4-i):
        y,z=.224+.369*i,.441*(k-1.5+i*.5)
        post('995128',-1.54,y,z,1.54,y,z,.249)
        for s in [-1,1]:ball('efbf7b',1.543*s,y,z,.035,.193,.192)
model('kiosk')
box('f1ac3c',0,1.21,0,4.3,2.42,2.88)
box('296d5a',0,2.5,0,4.8,.16,3.39)
box('76513d',0,1.295,-1.453,3.33,1.24,.058)
box('9fcec8',0,1.295,-1.5,3.2,1.1,.04)
for i in range(11):
    box(cream if i%2 else red,(i-5)*.392,2.067,-1.79,.395,.19,.79)
    ball(cream if i%2 else red,(i-5)*.392,1.953,-2.13,.211,.16,.073)
    box(pick([red,cream,'31836a']), (i-5)*.28,.929,-1.624,.169,.289,.101)
box(wood,0,.76,-1.63,3.69,.144,.69)
model('desk')
box('347267',0,.424,0,2.55,.862,1.04)
box('86491d',0,.924,0,2.78,.144,1.28)
cone('91a7ae',0,1.16,0,.193,.18,.433)
cone('b2b9ae',0,1.405,0,.221,.511,.105)
model('dog')
ball('ad5b2c',0,.432,0,.25,.277,.48,2)
ball('bd6a39',0,.73,.341,.292,.285,.275,2)
ball(cream,0,.654,.582,.161,.11,.138,2)
ball('2a1c19',0,.69,.699,.067,.05,.044)
for s in [-1,1]:
    ball('372619',s*.109,.776,.58,.032,.039,.031)
    ball('653219',s*.235,.813,.319,.102,.19,.104,2,s*.4)
    for z in [-.212,.235]:cone('a25427',s*.15,.183,z,.067,.081,.368)
post('a95627',0,.5,-.368,0,.772,-.637,.081)
model('fish')
ball('88ced5',0,0,0,.13,.146,.387,2)
ball('db7c29',0,0,-.357,.076,.19,.128)
model('butterfly')
for s in [-1,1]:ball('f99121',s*.086,0,0,.105,.028,.103,1,s*.49)
model('bird')
for s in [-1,1]:box('343a40',s*.2,.055,0,.44,.032,.125,s*.31)
model('tuft')
for i in [-1,0,1]:box('79aa2f',i*.072,.098,0,.045,.239,.019,-i*.45)

model('girl')
# Bodice, flared skirt, white embroidery, and ribbon at the waist.
cone('ffbd14',0,.68,0,.327,.176,.425,20)
cone('ffdb37',0,.986,0,.16,.185,.24,16)
cone(cream,0,.498,0,.323,.316,.028,20)
cone('df7621',0,.867,0,.195,.185,.045,18)
for i in range(14):
    a=2*pi*i/14
    for y,r in [(.573,.297),(.72,.242)]:
        ball(cream,r*sin(a),y,r*cos(a),.016,.017,.016)
for s in (-1,1):
    box('ffdc48',s*.118,1.105,0,.052,.106,.185)
    ball(skin,s*.171,1.066,0,.07,.073,.076,2)
    ball(red,s*.067,.872,-.185,.094,.047,.044,2,s*.32)
cone(skin,0,1.145,0,.077,.083,.14)
for i in range(24):
    a=i*pi/12
    ball(cream,.318*sin(a),.48,.318*cos(a),.034,.022,.034)
model('head')
ball(skin,0,.19,.021,.234,.257,.218,3)
ball('723418',0,.238,-.05,.271,.288,.237,3)
for i in range(15):
    a=(i/14-.5)*3.69
    x,z=.219*sin(a),-.194*cos(a)-.034
    for k in range(4):
        ball(pick(['9a5126','88421c','ab5b27','743219']),x+.024*sin(k*2+i),.25-k*.098+.02*cos(i),z-.023*k,.067,.14,.078,2,.23*sin(k+i))
for i in range(7):
    x=(i-3)*.052
    ball('9c5127',x,.353-.023*abs(i-3),.196-.03*abs(i-3),.064,.096,.048,2,.22)
for s in (-1,1):
    ball(white,s*.09,.191,.216,.047,.057,.024,2)
    ball('52291d',s*.09,.19,.234,.029,.041,.016,2)
    ball(white,s*.084,.207,.249,.009,.011,.006)
    ball('f38b67',s*.141,.123,.19,.041,.016,.014,2)
    ball('873f1e',s*.09,.263,.211,.05,.009,.012,1,-s*.12)
    ball('e32628',s*.102,.317,-.273,.131,.087,.055,2,s*.34)
    box('c72623',s*.06,.218,-.295,.065,.158,.021,s*.32)
ball('ff5140',0,.305,-.318,.056,.056,.048,2)
for s in [-1,1]:
    for k in range(3):
        ball('c87954',s*(.084+.018*k),.134+.009*(k%2),.219-.009*k,.005,.005,.006)
    ball('e8ac56',s*.218,.104,.092,.019,.023,.02,2)
ball('fba779',0,.143,.237,.022,.023,.017,2)
for i in range(-3,4):
    ball('b34a37',.014*i,.083+.0015*i*i,.222-.001*i*i,.011,.008,.009)
model('arm')
cone(skin,0,-.104,0,.044,.06,.215)
ball(skin,0,-.212,0,.05,.05,.05,2)
post(skin,0,-.2,0,0,-.32,.106,.051)
ball(skin,0,-.327,.11,.055,.06,.057,2)
model('leg')
cone(skin,0,-.123,0,.06,.081,.26)
ball(skin,0,-.243,0,.067,.067,.066,2)
model('shin')
cone(skin,0,-.127,0,.045,.06,.25)
cone(white,0,-.213,0,.058,.061,.092)
ball('c12924',0,-.274,.035,.08,.059,.137,2)
box('753526',0,-.31,.04,.136,.03,.208)
box('ff6755',0,-.248,.069,.137,.044,.035)
model('goose')
ball(cream,0,.36,0,.29,.286,.46,2)
for s in (-1,1):
    ball(white,s*.21,.4,-.041,.131,.19,.335,2)
    cone('e37a18',s*.114,.105,0,.025,.028,.21)
    ball('ff9425',s*.12,.034,.061,.09,.036,.14)
    ball('302527',s*.118,.834,.343,.023,.028,.026,2)
    box('67402b',s*.119,.878,.346,.033,.02,.08,-s*.17)
cone(white,0,.604,.239,.125,.09,.423)
ball(white,0,.821,.289,.153,.144,.175,2)
ball('ff8521',0,.791,.471,.107,.059,.147,2)
ball(white,0,.45,-.382,.143,.143,.24)
model('coin')
for r,c,z in [(.225,'e28a09',0),(.207,'ffdb32',.03),(.169,'ffad07',.041)]:
    for s in [-1,1]:
        data=bmesh.ops.create_cone(bm,segments=20,cap_ends=True,cap_tris=False,radius1=r,radius2=r,depth=.054 if not z else .015)
        piece(data,c,(0,0,z*s),(1,1,1))
for s in [-1,1]:
    for i in range(5):
        a=i*2*pi/5
        ball('fff391',sin(a)*.066,cos(a)*.066,s*.054,.046,.083,.012,1,-a)
model('box')
box('af612e',0,.45,0,.88,.87,.88)
for s in [-1,1]:
    for t in [-1,1]:
        box('e0994f',s*.406,.45,t*.406,.115,.9,.115)
        box('efac5c',0,.45+t*.383,s*.435,.87,.107,.075)
        box('cf7d3c',s*.435,.45+t*.383,0,.075,.107,.87)
    box('dfa055',0,.45,s*.444,1.005,.099,.05,.785)
    box('e69241',0,.895,s*.2,.74,.045,.37)
model('birch')
cone('f9eed5',0,1.97,0,.171,.083,4,9)
for i in range(13):
    a=i*2.4
    r=.16-i*.005
    box('504337',r*sin(a),.27*i+.22,r*cos(a),.145,rand(.045,.1),.042,0,a)
for i in range(6):
    a=i*2.4
    x,z=sin(a),cos(a)
    post('e3dfbd',0,1.9+i*.24,0,x,3.25+i*.32,z,.079)
    ball(pick(['699e24','76ad27','94c633','afce35']),x,3.67+i*.31,z,1.13,1.26,1.13,2)
    ball('9bc937',x*1.28,3.45+i*.31,z*1.25,.68,.91,.76)
ball('abd449',0,5.41,0,1.2,1.43,1.23,2)
model('spruce')
cone(dark,0,.78,0,.17,.11,1.6)
for i,c in enumerate(['23634a','277755','398754','509945']):
    cone(c,0,1.72+i*.94,0,1.34-i*.18,.024,2.34,9)
model('bush')
for i in range(5):
    ball(pick(['699e24','8dbd32','3d852f']),sin(i*2.4)*.47,.3+rand(0,.31),cos(i*2.4)*.4,.54,.58,.56)
model('flowers')
for i in range(7):
    x,z=rand(-.56,.56),rand(-.48,.48)
    y=rand(.13,.4)
    post('5d972a',x,0,z,x,y,z,.011)
    ball(pick([white,white,'ffdc37','fc8295']),x,y,z,.092,.058,.092)
    ball('ffb000',x,y+.038,z,.035,.033,.035)
model('fence')
for h in [.27,.63]: box('ae6d3d',0,h,0,.086,.097,2.03)
for i in range(6):
    box('f6ce8b',0,.441,-.84+i/3,.113,.88,.215)
    cone('ffdb9c',0,.936,-.84+i/3,.131,0,.115,4)
model('board')
box('a65f30',0,-.079,0,3.32,.15,.471)
for x in [-1.42,1.42]:cone('473329',x,.003,0,.034,.034,.016,6)
model('rock')
ball('827a71',0,.213,0,.57,.438,.42)
model('post')
cone('9d5a2b',0,.365,0,.088,.08,.73)
cone(cream,0,.741,0,.094,.094,.06)
model('flag')
cone(wood,0,1.05,0,.052,.044,2.12)
ball(gold,0,2.14,0,.075,.075,.075)
box(red,.34,1.82,0,.69,.454,.035)
box(cream,.34,1.82,-.023,.115,.31,.015)
box(cream,.34,1.82,-.023,.33,.11,.015)
model('train')
box('155942',0,1.215,0,7.35,1.81,2.25)
box('d64231',0,.51,0,7.47,.33,2.31)
box('a0b3b1',0,2.17,0,7.39,.25,2.31)
for s in (-1,1):
    for i in range(8):
        box(cream,-3.02+i*.866,1.57,s*1.128,.708,.674,.032)
        box('71aaba',-3.02+i*.866,1.57,s*1.15,.626,.59,.033)
    for x in (-2.67,2.67):ball('343d46',x,.239,s*.884,.367,.343,.163,2)
    box(gold,0,1.034,s*1.144,7.36,.086,.033)
    box('417780',s*3.69,1.54,0,.049,.63,1.9)
    for i in [-1,1]:ball('ffdb67',s*3.71,.859,i*.73,.072,.113,.113)
model('rail')
for z in [-.87,.87]:
    box('6b6361',0,.105,z,6,.12,.106)
for i in range(8):
    box('664633',i*.75-2.625,.041,0,.215,.081,2.68)
model('bank')
box('9a6c38',0,-.36,0,58,.71,.052)
box('75a63d',0,-.048,0,58,.096,.089)
for name,wall,roof in [('house','3e90aa','a43c26'),('cabin','c7823e','285b64')]:
    model(name)
    box('736457',0,.225,0,5.55,.45,4.9)
    box(wall,0,1.76,0,5.46,2.72,4.85)
    for i in range(10):
        box(wall,0,3.14+i*.155,0,5.53-i*.55,.162,4.84)
    for s in (-1,1):
        for i in range(12):
            box(wall,0,.55+i*.217,s*2.43,5.52,.192,.061)
        box(roof,s*1.51,3.814,0,3.67,.217,5.91,-s*.508)
        for j in range(14):box(roof,s*1.48,3.915,-2.81+j*.432,3.65,.094,.09,-s*.508)
        for t in (-1,1):
            box(cream,s*1.5,3.797,t*2.96,3.72,.165,.138,-s*.508)
            box(cream,s*2.672,1.71,t*2.438,.154,2.72,.137)
            x,z=1.62*s,t*2.512
            box(cream,x,1.772,z,1.126,1.35,.142)
            box('356183',x,1.771,z+t*.079,.895,1.123,.063)
            box('8cd1e3',x,1.578,z+t*.112,.878,.622,.021)
            box(cream,x,1.77,z+t*.129,.074,1.145,.036)
            box(cream,x,1.925,z+t*.13,.9,.074,.036)
            for y in [1.09,2.49]:box(cream,x,y,z,1.348,.112,.287)
            for u in (-1,1):
                box(cream,x+u*.258,2.624,z,.65,.092,.153,-u*.259)
            box('854027',x,.916,z,1.267,.207,.427)
            for j in range(6):
                ball(pick(['fe5151','f594ae',white]),x-.515+j*.203,1.067,z+t*.24,.124,.116,.161)
            box(cream,2.75*s,1.726,t*1.21,.13,1.32,1.148)
            box('447897',2.82*s,1.722,t*1.21,.05,1.12,.948)
            box(cream,2.86*s,1.721,t*1.21,.048,1.197,.086)
        box(cream,0,1.428,s*2.49,1.1,2.18,.153)
        box(dark,0,1.398,s*2.6,.935,2.025,.165)
        box('88bbc4',0,1.87,s*2.699,.617,.673,.041)
        box(wood,0,.216,s*2.891,1.84,.41,.863)
        box(wood,0,.104,s*3.408,2.07,.195,.39)
        box(cream,0,3.608,s*2.498,.743,.742,.104)
        box('487184',0,3.608,s*2.574,.568,.568,.084)
    box('ad5440',1.652,4.175,.822,.515,1.724,.578)
    box(cream,1.652,5.055,.822,.623,.143,.684)

# The pale station house, stripe and tulip bed are based on the Zelyony station photos.
model('station')
box('757986',0,.29,0,8.48,.58,4.87)
box('c7362a',0,.603,0,8.52,.08,4.9)
box('c6bbaa',0,1.99,0,8.44,2.71,4.84)
for j in range(14):
    y=.745+j*.19
    for k in range(19):
        x=(k-9)*.44+(.105 if j%2 else -.105)
        if abs(x)<.65 or (y<2.48 and y>1.17 and any(abs(abs(x)-w)<.54 for w in [1.62,3.27])):continue
        box(['e9dcc8','ded4c8','e5dccc'][(k+j*j)%3],x,y,-2.438,.429,.178,.067)
for s in [-1,1]:
    box('546779',0,3.64,s*1.34,8.97,.176,2.89,0)
    # A shallow pitched roof.
    for v in list(bm.verts)[-8:]:
        v.co.y+=.245*(1.34-abs(v.co.z))
    box('f4eded',0,3.28,s*2.725,8.89,.12,.116)
    for x in [-3.27,-1.62,1.62,3.27]:
        box(white,x,1.82,s*2.49,1.23,1.48,.074)
        box('5891ad',x,1.82,s*2.535,1.084,1.33,.049)
        box(white,x,2.21,s*2.567,1.15,.041,.045)
        for off in [-.29,0,.29]:
            box('f5f2df',x+off,1.815,s*2.574,.028,1.352,.038)
        for a in [-1,1]:box(white,x+.235*a,1.521,s*2.599,.026,.69,.036,-a*.77)
    box(white,0,1.423,s*2.5,1.27,2.14,.132)
    box('5e7784',0,1.421,s*2.585,1.11,2.045,.07)
    box('9cd3e3',0,1.89,s*2.636,.906,.771,.04)
    box('3a4354',0,2.931,s*2.636,4.34,.649,.184)
    box('df3430',0,2.638,s*2.736,4.343,.067,.033)
    box('aaa293',0,.212,s*2.791,2.01,.424,.848)
    box('c8c3b3',0,.12,s*3.367,2.13,.238,.43)
    for z in [-1.34,0,1.34]:
        box(white,4.25*s,1.82,z,.072,1.47,1.05)
        box('5c93ab',4.31*s,1.82,z,.065,1.34,.906)
        box(white,4.356*s,1.82,z,.04,1.34,.044)
model('tulips')
box('754829',0,.073,0,3,.14,.68)
for i in range(10):
    x,z=i*.301-1.35,.123*(-1)**i
    h=.48+.081*sin(2*i)
    cone('518529',x,.27,z,.015,.013,.54)
    ball('729d33',x+.06,.264,z,.058,.19,.075,1,-.43)
    ball('477b28',x-.046,.234,z,.072,.185,.054,1,.38)
    cone('e32a26',x,h+.08,z,.072,.109,.169,8)
    for a in [-1,1]:ball('fb4435',x+.055*a,h+.154,z,.061,.074,.097)
model('pole')
cone('776254',0,2.88,0,.103,.07,5.76)
box('52493d',0,5.47,0,.097,.091,2.81)
for s in [-1,1]:
    cone('bccfd1',0,5.596,s*1.15,.11,.124,.184)
    post('514539',-4,5.71,s*1.15,4,5.71,s*1.15,.014)
model('rod')
post('94632e',0,0,0,0,1.02,1.59,.032)
post('dde3d8',0,1.02,1.59,0,-1.13,1.94,.0065)
ball('ff4f1a',0,-1.071,1.94,.055,.094,.055)

# Convert the station name to triangles once so it stays on the sign when the camera turns.
font=bpy.data.curves.new('Name','FONT')
font.body='ЗЕЛЁНЫЙ'
font.align_x='CENTER'
font.align_y='CENTER'
font.font=bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
font.resolution_u=3
label=bpy.data.objects.new('Label',font)
bpy.context.collection.objects.link(label)
bpy.context.view_layer.update()
source=label.to_mesh()
source.calc_loop_triangles()
verts=[bm.verts.new((v.co.x*.66,2.92+v.co.y*.66,-2.749)) for v in source.vertices]
for tri in source.loop_triangles:
    face=bm.faces.new([verts[n] for n in tri.vertices])
    face.material_index=palette[cream]
label.to_mesh_clear()

def board(name,caption):
    model(name)
    box('176448',0,2.39,0,3.27,.586,.102)
    for x in [-1.46,1.46]:
        box(wood,x,1.19,.071,.083,2.38,.092)
    font.body=caption
    bpy.context.view_layer.update()
    data=label.to_mesh()
    data.calc_loop_triangles()
    scale=min(.417,2.98/label.dimensions.x)
    verts=[bm.verts.new((v.co.x*scale,2.36+v.co.y*scale,-.06)) for v in data.vertices]
    for tri in data.loop_triangles:
        face=bm.faces.new([verts[n] for n in tri.vertices])
        face.material_index=palette[cream]
    label.to_mesh_clear()
for name,caption in [('storeSign','МАГАЗИН'),('millSign','ЛЕСОПУНКТ'),('metalSign','ПРИЁМКА'),('forestSign','ЛЕСНАЯ'),('townSign','СОВЕТСКАЯ'),('railSign','ЖЕЛЕЗНОДОРОЖНАЯ'),('greenSign','ЗЕЛЁНАЯ'),('octSign','ОКТЯБРЬСКАЯ'),('westSign','ПРОЛЕТАРСКАЯ')]:
    board(name,caption)
# Close-up sets for the river and the old timber yard.
model('pad')
for x,z,r in [(0,0,.52),(.45,.53,.33),(-.54,.29,.24)]:
    cone('26654d',x,0,z,r,r,.035,13)
    cone('74ad36',x,.026,z,r,r,.032,13)
    for i in range(7):
        a=i*.86
        post('a9cf49',x,.05,z,x+.8*r*sin(a),.05,z+.8*r*cos(a),.013)
for i in range(10):
    a=i*.6283
    ball('fff5e4' if i%2 else 'ffacc0',.121*sin(a),.113,.121*cos(a),.076,.088,.078,2)
ball(gold,0,.163,0,.091,.086,.096,2)
model('rush')
for i in range(15):
    x,z=rand(-.51,.51),rand(-.42,.42)
    h=rand(.63,1.56)
    end=x+rand(-.32,.32)
    post(pick(['61942d','b0cc29','427a26']),x,-.21,z,end,h,z,.044)
    if i%4==0:post('88472c',end,h,z,end+.04,h+.36,z,.081)
model('float')
post('363235',0,-.2,0,0,.56,0,.027)
ball('fff9d8',0,.11,0,.147,.216,.147,2)
ball('ff4221',0,.239,0,.136,.178,.136,2)
cone('ffcf27',0,.504,0,.049,.052,.235)
cone('fffbee',0,.64,0,.045,.044,.071)
model('ripple')
for i in range(42):
    a,b=i*pi/21,(i+1)*pi/21
    if i%14<12:post('d3ffff',sin(a),0,cos(a),sin(b),0,cos(b),.018)
model('lineThread')
post('fff6dd',0,0,0,0,0,1,.003)
model('drop')
ball('92efff',0,0,0,.046,.086,.047,2)
# Length, girth, body height and markings vary by species.
for name,back,belly,fin,w,h,l in [
    ('perch','478949','f7df73','ff642b',.24,.31,.65),
    ('crucian','b57b31','ffcf55','cc5d1e',.25,.38,.59),
    ('jack','376755','cbd69e','f08b39',.181,.191,.83),
    ('ruff','806a39','eed787','baa268',.21,.25,.62),
    ('roach','618489','f5f1cc','f36a30',.21,.245,.66),
    ('bream','857254','ebbb71','736459',.181,.411,.663),
    ('ide','617062','e3d09c','ea6531',.223,.28,.7),
    ('zander','647954','e7d782','8a9260',.201,.237,.783),
    ('bleak','4091a9','ebf9ff','94a8ae',.148,.174,.653),
    ('vendace','416b85','d5f5fc','6c8698',.173,.198,.707),
    ('whitefish','446178','e9eeea','718998',.197,.239,.74),
    ('burbot','634929','dec77a','9a712f',.19,.177,.84)]:
    model(name)
    ball(back,0,.015,0,w,h,l,2)
    ball(belly,0,-.17*h,.034,w*1.019,.86*h,.93*l,2)
    ball(back,0,.17*h,0,w*.98,h*.88,l*.96,2)
    if name=='jack':ball(back,0,0,.88*l,.16,.111,.264,2)
    if name=='burbot':
        ball(back,0,0,.56,.225,.151,.292,2)
        post(belly,0,-.08,.797,0,-.226,.85,.014)
    for i in range(7 if name in ['ruff','perch','zander'] else 4):
        post(fin,0,h*.75,.131-i*.071,0,h*(1.58-i*.068),-.077-i*.071,.053)
    for s in [-1,1]:
        ball(fin,s*w,-.04,-.093,.137,.041,.097,2)
        ball(fin,s*w*.41,-.9*h,-.23,.04,.084,.135,2)
        ball(cream,s*.626*w,.34*h,.654*l,.067,.07,.082,2)
        ball('232531',s*(.626*w+.029),.34*h+.018,.654*l+.02,.049,.049,.054,2)
        ball(white,s*(.626*w+.061),.34*h+.04,.654*l+.027,.014,.014,.014)
        if name in ['perch','zander']:
            for j in range(5):
                z=l*(-.56+j*.23)
                ball('254437',s*w*(1-(z/l)**2)**.5,.33*h,z,.023,h*.56,.031)
        if name in ['jack','burbot','ruff']:
            for j in range(9):
                z=l*(-.6+j*.127)
                ball('fde48b' if name!='ruff' else '493924',s*w*(1-(z/l)**2)**.5,h*(.28 if j%2 else -.04),z,.026,.034,.034)
    model(name+'Tail')
    for s in [-1,1]:
        post(fin,0,0,-l*.786,0,s*.194,-l-.228,.069)
        ball(fin,0,s*.067,-l-.09,.05,.102,.134,2)
    for mesh in [library[name],bm]:
        for v in mesh.verts: v.co=Matrix.Rotation(-1.08,3,'Z') @ v.co
model('soil')
cone('724123',0,.028,0,.554,.49,.166,8)
ball('bb7138',0,.113,0,.523,.19,.515,2)
for i in range(11):
    a=i*.57
    ball(pick(['8f4d28','a65b2f','d88a46','bc6e35']),.354*sin(a),.172,.349*cos(a),.135,.109,.139)
for i in range(6):ball('edb160',rand(-.21,.21),.277,rand(-.21,.21),.032,.034,.041)
model('hole')
cone('874b27',0,0,0,.57,.498,.094,12)
cone('492b21',0,.053,0,.43,.44,.044,12)
model('wire')
for i in [-1,0,1]:
    post('bd451a',i*.079,.17,0,i*.079,.17,1,.058)
    post('ff9c3a',i*.079,.216,0,i*.079,.216,1,.041)
    post('ffe8a7',i*.079,.251,0,i*.079,.251,1,.019)
for z in [.13,.76]:box('543a39',0,.196,z,.31,.177,.104)
model('spade')
box('576473',0,.034,.123,.372,.08,.412)
ball('8aa8b1',0,.046,.29,.191,.056,.134,2)
box('c1e0df',0,.073,.15,.316,.039,.31)
post('90502c',0,.07,.05,0,.343,-.903,.052)
for s in [-1,1]:post('e54623',0,.343,-.903,s*.148,.39,-1.114,.044)
post('994126',-.148,.39,-1.114,.148,.39,-1.114,.048)
model('clod')
ball('b4672d',0,0,0,.065,.063,.071)
model('trail')
for i in range(8):
    a,b=i*pi/4,(i+1)*pi/4
    post('ffdb51',.55*sin(a),.018,.55*cos(a),.55*sin(b),.018,.55*cos(b),.033)
model('buttercup')
for i in range(16):
    x,z=rand(-.64,.64),rand(-.36,.36)
    h=rand(.19,.42)
    post('407b26',x,0,z,x+.06,h,z,.016)
    for j in range(5):ball(cream,x+.06+.065*sin(j*1.26),h,z+.065*cos(j*1.26),.047,.037,.047)
    ball('ffac00',x+.06,h+.022,z,.057,.046,.057)

# Compact indexed triangle library. XYZ millimetres and one palette index per triangle.
with Path(__file__).with_name('village.bin').open('wb') as out:
    out.write(bytes([len(palette)]))
    for color in palette: out.write(bytes.fromhex(color))
    for name,mesh in library.items():
        bmesh.ops.triangulate(mesh, faces=list(mesh.faces))
        mesh.verts.index_update()
        out.write(bytes([len(name)])+name.encode()+struct.pack('<HH',len(mesh.verts),len(mesh.faces)))
        for v in mesh.verts: out.write(struct.pack('<hhh',*(round(k*1000) for k in v.co)))
        for f in mesh.faces: out.write(struct.pack('<HHHB',*[v.index for v in f.verts],f.material_index))
        mesh.free()
