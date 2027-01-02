import cv2,numpy as np,json,math,base64,glob
from scipy import ndimage as nd
T=glob.glob('/tmp/claude-tool-results/*/mcp-remote-browser-blob-1798888327413-m9ngkq*')[0].rsplit('mcp-remote',1)[0]+'mcp-remote-browser-blob-'
A,B_,C_=126.44,126.59803,126.75596
shots=[('1798888327413-m9ngkq',37.365,A),('1798888327413-0lb0xh',37.36501,B_),('1798888327413-feqp4n',37.36501,C_),('1798888327413-lg6pcw',37.4205,A),('1798888327414-wplw7q',37.42052,B_),('1798888327414-h0o0fv',37.42052,C_),('1798888344542-dca94h',37.476,A),('1798888344542-efw0xm',37.47598,B_),('1798888344560-c048dj',37.47598,C_),('1798888344561-wtrkgu',37.5315,A),('1798888344561-rmqmad',37.53148,B_),('1798888344561-lh3xem',37.53148,C_),('1798888351198-tegmb5',37.587,C_),('1798888364306-0foazv',37.587,B_)]
S=1527/1920; OLAT,OLON=37.485586,126.750852
def wp(lat,lon):
    n=256*2**14; return ((lon+180)/360*n*S,(1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*n*S)
ox,oy=wp(OLAT,OLON); MPP=156543.03*math.cos(math.radians(37.49))/2**14/S
P=[(f,)+tuple(np.array(wp(a,b))-(ox,oy)) for f,a,b in shots]
x0=min(p[1] for p in P)-763; x1=max(p[1] for p in P)+729; y0=min(p[2] for p in P)-330; y1=max(p[2] for p in P)+335
W,H=int(x1-x0),int(y1-y0); cx,cy=-x0,-y0; M=np.full((H,W,3),(223,211,170),np.uint8); fl=np.zeros((H,W),bool)
for f,dx,dy in P:
    im=cv2.imread(glob.glob(T+f+'*')[0]); X0=round(dx+cx-763.5); Y0=round(dy+cy-416.3)
    for y in range(86,752):
        Y=y+Y0
        if 0<=Y<H:
            a=max(0,X0); b=min(W,X0+1492); M[Y,a:b]=im[y,a-X0:b-X0]; fl[Y,a:b]=1
print(W,H,'m/px',MPP,'holes',(~fl).sum()/fl.size)
cv2.imwrite('mosaicw.png',M)
L=M[:,:,::-1].astype(np.int32)
pal={'land':(242,239,233),'resi':(224,223,223),'bld':(217,208,201),'road':(255,255,255),'prim':(252,214,164),'sec':(247,250,191),'mot':(232,146,162),'trunk':(249,178,156),'rail':(112,112,112),'park':(200,250,204),'pitch':(136,224,190),'golf':(222,246,192),'wood':(173,209,158),'grass':(205,235,176),'water':(170,211,223),'school':(255,255,229),'comm':(242,218,217),'retail':(255,214,209),'ind':(235,219,232),'farm':(238,240,213),'brown':(199,199,180),'brown2':(182,182,144),'scrub':(200,215,171),'heath':(214,217,159),'apron':(218,218,224),'rwy':(187,187,204),'mil':(243,227,221),'mud':(190,201,196),'beach':(255,241,186),'text':(60,60,60),'blue':(0,146,218),'red':(191,0,0),'dash':(90,150,255)}
names=list(pal); Q=np.array([pal[n] for n in names]); d=np.empty((H,W,len(Q)),np.int32)
for i,q in enumerate(Q): d[:,:,i]=((L-q)**2).sum(-1)
C=d.argmin(-1); dm=d.min(-1); ix={n:i for i,n in enumerate(names)}
amb=(dm>=520)|np.isin(C,[ix['text'],ix['blue'],ix['red'],ix['dash']])
ii=nd.distance_transform_edt(amb,return_distances=False,return_indices=True); C=C[ii[0],ii[1]]
mm=lambda *a:np.isin(C,[ix[n] for n in a]).astype(np.uint8); K=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def small(m,a):
    n,l,s,_=cv2.connectedComponentsWithStats(m); k=s[:,4]>=a; k[0]=0; return k[l].astype(np.uint8)
water=small(cv2.morphologyEx(cv2.medianBlur(mm('water','mud'),7),cv2.MORPH_CLOSE,K(7)),60); water=1-small(1-water,240)
road=small(mm('road','prim','sec','mot','trunk'),40); road=cv2.morphologyEx(road,cv2.MORPH_CLOSE,K(3)); major=small(cv2.morphologyEx(mm('prim','sec','mot','trunk'),cv2.MORPH_CLOSE,K(3)),60)
bridge=(major>0)&(cv2.morphologyEx(water,cv2.MORPH_CLOSE,K(15))>0)
wood=cv2.medianBlur(mm('wood'),7); green=cv2.medianBlur(mm('wood','park','golf','grass','scrub','pitch'),5)
urb=mm('resi','bld','school','comm','retail'); urb=cv2.morphologyEx(urb,cv2.MORPH_CLOSE,K(5)); gray=cv2.blur(mm('resi').astype(np.float32),(13,13))
ind=cv2.medianBlur(mm('ind'),5); apz=cv2.morphologyEx(cv2.medianBlur(mm('apron','rwy'),5),cv2.MORPH_CLOSE,K(61)); apz=small(apz,9000); urb[apz>0]=0
farm=cv2.medianBlur(mm('farm'),5); air=cv2.medianBlur(mm('apron','rwy'),3)
core=json.load(open('city.json')); 
def incore(x,z,m=0): return core['x0']-m<x<core['x0']+core['w']+m and core['z0']-m<z<core['z0']+core['h']+m
def xy(y,x): return (x-cx)*MPP,(y-cy)*MPP
def sdf(m,r): 
    a=cv2.distanceTransform(m,cv2.DIST_L2,5); b=cv2.distanceTransform(1-m,cv2.DIST_L2,5); return np.clip(128+(a-b)*MPP/r*127,0,255).astype(np.uint8)
tw=2900; th=round(H*tw/W); rs=lambda a:cv2.resize(a,(tw,th),interpolation=cv2.INTER_AREA)
cv2.imwrite('w1.webp',cv2.merge([rs(sdf(green,60)),rs(sdf((water>0).astype(np.uint8)&(1-bridge.astype(np.uint8)),60)),rs(sdf(road,60))]),[cv2.IMWRITE_WEBP_QUALITY,72])
def samp(mask,step,seed,pred=None):
    r=np.random.default_rng(seed); p=np.argwhere(mask); r.shuffle(p); g={}; o=[]
    for y,x in p:
        wx,wz=xy(y+r.random()-.5,x+r.random()-.5)
        if pred and not pred(wx,wz): continue
        k=(int(wx//step),int(wz//step))
        if any((a-wx)**2+(b-wz)**2<step*step for i in(-1,0,1) for j in(-1,0,1) for a,b in g.get((k[0]+i,k[1]+j),[])): continue
        g.setdefault(k,[]).append((wx,wz)); o.append((wx,wz,y,x))
    return o
off=lambda m,t:cv2.distanceTransform((1-np.clip(road+water,0,1)).astype(np.uint8),cv2.DIST_L2,5)*MPP>t
sm=cv2.GaussianBlur(cv2.distanceTransform(1-road,cv2.DIST_L2,5),(0,0),2); gy,gx=np.gradient(sm)
def orient(y,x):
    w=road[max(0,y-5):y+6,max(0,x-5):x+6]; q=np.argwhere(w).astype(float)
    if len(q)<3: return 0
    q-=q.mean(0); u,s,v=np.linalg.svd(q.T@q); return math.atan2(u[1,0],u[0,0])
out=[]; far=lambda x,z:not incore(x,z,750); ring=lambda x,z:incore(x,z,750) and not incore(x,z,12)
def add(t,pts,ang):
    for a in pts: out.append((t,a[0],a[1],ang(a)))
    print(t,len(pts))
na=lambda a:math.atan2(gy[a[2],a[3]],gx[a[2],a[3]])
add(0,samp((urb>0)&off(0,7),27,1,ring),na)           # 빌라·가게
add(1,samp((urb>0)&(gray<.42)&off(0,14),112,2,far),na)  # 동네 묶음
add(2,samp((urb>0)&(gray>=.42)&off(0,14),135,3,far),na) # 아파트 단지
add(3,samp((ind>0)&off(0,14),125,4,lambda x,z:not incore(x,z,20)),na) # 공장
add(4,samp((wood>0),165,5,lambda x,z:not incore(x,z,20)),lambda a:0) # 숲
add(5,samp((road>0)&(water==0),62,6,lambda x,z:incore(x,z,2200) and not incore(x,z,12)),lambda a:orient(a[2],a[3])) # 차
add(5,samp((road>0)&(water==0),260,7,lambda x,z:not incore(x,z,2200)),lambda a:orient(a[2],a[3]))
add(6,samp((cv2.erode(water,K(41))>0),900,8),lambda a:0) # 배
add(7,samp((air>0)&(cv2.erode(air,K(5))>0),230,9),lambda a:0) # 비행기
add(8,samp((farm>0),200,10,lambda x,z:not incore(x,z,20)),lambda a:0) # 논밭
dtw=cv2.distanceTransform(wood,cv2.DIST_L2,5)*MPP; hs=[]
for y,x in sorted(np.argwhere(dtw>170),key=lambda q:-dtw[q[0],q[1]])[::7]:
    wx,wz=xy(y,x)
    if incore(wx,wz,60) or any(math.hypot(wx-a,wz-b)<1.5*(c+dtw[y,x])*.75 for a,b,c in hs): continue
    hs.append((wx,wz,float(dtw[y,x])))
print('hills',len(hs),[round(h[2]) for h in hs][:12])
add(9,samp(bridge,95,11),lambda a:orient(a[2],a[3])) # 다리
buf=np.zeros(len(out),dtype=[('x','<i2'),('z','<i2'),('t','u1'),('a','i1')])
for i,(t,x,z,a) in enumerate(out): buf[i]=(round(x/1.5),round(z/1.5),t,round(((a+math.pi)%(2*math.pi)-math.pi)/math.pi*127))
open('wide.json','w').write(json.dumps({'x0':x0*MPP,'z0':y0*MPP,'w':W*MPP,'h':H*MPP,'n':len(out),'hills':[[round(v) for v in h] for h in hs],'p':base64.b64encode(np.concatenate([buf['x'].tobytes() and np.frombuffer(buf['x'].tobytes(),np.uint8),np.frombuffer(buf['z'].tobytes(),np.uint8),np.frombuffer(buf['t'].tobytes(),np.uint8),np.frombuffer(buf['a'].tobytes(),np.uint8)]).tobytes()).decode()},separators=(',',':')))
print(len(out),{k:round(v) for k,v in dict(x0=x0*MPP,z0=y0*MPP,w=W*MPP,h=H*MPP).items()})
D=np.full((H,W,3),(250,245,240),np.uint8); D[green>0]=(190,230,190); D[wood>0]=(150,200,150); D[urb>0]=(215,215,225); D[ind>0]=(230,205,225); D[water>0]=(230,190,130); D[road>0]=(140,140,140); D[bridge]=(0,0,255)
cv2.imwrite('dbgw.png',cv2.resize(D,(1500,int(1500*H/W)),interpolation=cv2.INTER_AREA))
