/* =============================================================
   1학년 1반 야구 — 3D 화면 (Three.js)
   경기 규칙·물리는 index.html에 있고, 여기서는 그 상태를 3D로 그림.
   좌표: 경기장 (x: 1루쪽 +, y: 홈→중견수 +, z: 높이) → 3D (x, z, -y)  단위 ft
   ============================================================= */
'use strict';
window.R3={ok:false};
R3.init=function(){
  if(!window.THREE) return;
  const canvas=document.getElementById('c3');
  let renderer;
  try{ renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); }catch(e){ return; }
  if(!renderer.getContext()) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(50,1,0.4,3000);
  const V=(x,y,z=0)=>new THREE.Vector3(x,z,-y);
  const TAU=Math.PI*2;

  /* ---------- 재질 ---------- */
  const gradTex=(()=>{ const d=new Uint8Array([110,110,110,255,185,185,185,255,255,255,255,255]); const t=new THREE.DataTexture(d,3,1,THREE.RGBAFormat); t.minFilter=t.magFilter=THREE.NearestFilter; t.needsUpdate=true; return t; })();
  const MC={};
  const toon=(col)=>MC[col]||(MC[col]=new THREE.MeshToonMaterial({color:col,gradientMap:gradTex}));
  const basic=(col,o={})=>new THREE.MeshBasicMaterial(Object.assign({color:col},o));
  const canvasTex=(w,h,fn,o={})=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; fn(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy()); if(o.repeat){ t.wrapS=THREE.RepeatWrapping; } return t; };

  /* ---------- 하늘·빛 ---------- */
  scene.background=canvasTex(4,256,(c,w,h)=>{ const g=c.createLinearGradient(0,0,0,h); g.addColorStop(0,'#3d8fe8'); g.addColorStop(.55,'#8cc8ff'); g.addColorStop(1,'#e6f5ff'); c.fillStyle=g; c.fillRect(0,0,w,h); });
  scene.fog=new THREE.Fog(0xcfe8ff,520,1500);
  const hemi=new THREE.HemisphereLight(0xe4f2ff,0x5a8a46,1.25); scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xfff0d6,2.4); sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-0.0004; sun.shadow.normalBias=0.02;
  scene.add(sun); scene.add(sun.target);
  const SUN_DIR=new THREE.Vector3(-0.45,1,0.35).normalize();
  function shadowFocus(cx,cy,half){
    const c=V(cx,cy); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(SUN_DIR,300);
    const s=sun.shadow.camera; s.left=-half; s.right=half; s.top=half; s.bottom=-half; s.near=50; s.far=600; s.updateProjectionMatrix();
  }

  /* ---------- 잔디 ---------- */
  const OUT=900, OCY=210; // 바깥 잔디판 크기, 중심(y)
  const outTex=canvasTex(1024,1024,(c,w,h)=>{
    const px=w/OUT, toC=(x,y)=>[(x+OUT/2)*px,(OCY+OUT/2-y)*px];
    c.fillStyle='#3d9e45'; c.fillRect(0,0,w,h);
    // 둥근 줄무늬(홈 기준)
    for(let r=300;r>0;r-=18){ const [hx,hy]=toC(0,0); c.beginPath(); c.arc(hx,hy,r*px,0,TAU); c.fillStyle=(r/18|0)%2?'#45ad4d':'#3a9a42'; c.fill(); }
    // 엇갈린 체크 무늬
    c.save(); c.globalAlpha=.07; const [hx,hy]=toC(0,0); c.translate(hx,hy); c.rotate(Math.PI/4);
    for(let k=-40;k<40;k++){ if(k%2) continue; c.fillStyle='#fff'; c.fillRect(k*14*px,-900*px,14*px,1800*px); }
    c.restore();
    // 경고 트랙(펜스 앞 흙길)
    c.beginPath(); for(let a=-46;a<=46;a++){ const th=a*Math.PI/180, R=FENCE(Math.max(-Math.PI/4,Math.min(Math.PI/4,th))); const [x,y]=toC(R*Math.sin(th),R*Math.cos(th)); a===-46?c.moveTo(x,y):c.lineTo(x,y); }
    for(let a=46;a>=-46;a--){ const th=a*Math.PI/180, R=FENCE(Math.max(-Math.PI/4,Math.min(Math.PI/4,th)))-11; const [x,y]=toC(R*Math.sin(th),R*Math.cos(th)); c.lineTo(x,y); }
    c.closePath(); c.fillStyle='#b98a55'; c.fill();
    // 잔디 결
    for(let i=0;i<9000;i++){ c.fillStyle=Math.random()<.5?'rgba(255,255,255,.035)':'rgba(0,40,0,.05)'; c.fillRect(Math.random()*w,Math.random()*h,1.5,1.5); }
  });
  const outPlane=new THREE.Mesh(new THREE.PlaneGeometry(OUT,OUT),new THREE.MeshLambertMaterial({map:outTex}));
  outPlane.rotation.x=-Math.PI/2; outPlane.position.copy(V(0,OCY)); outPlane.receiveShadow=true; scene.add(outPlane);

  /* ---------- 내야 ---------- */
  const IN=210, ICY=68;
  const inTex=canvasTex(2048,2048,(c,w,h)=>{
    const px=w/IN, toC=(x,y)=>[(x+IN/2)*px,(ICY+IN/2-y)*px];
    const dirt='#c8925a';
    c.save(); // 부채꼴 흙
    const [hx,hy]=toC(0,0), [mx,my]=toC(0,60.5);
    c.beginPath(); c.moveTo(hx,hy); c.arc(hx,hy,175*px,-Math.PI/2-0.83,-Math.PI/2+0.83); c.closePath(); c.clip();
    c.beginPath(); c.arc(mx,my,95*px,0,TAU); c.fillStyle=dirt; c.fill();
    c.restore();
    // 안쪽 잔디 다이아몬드
    c.beginPath(); [[0,10],[54,63.6],[0,117],[-54,63.6]].forEach(([x,y],i)=>{ const [a,b]=toC(x,y); i?c.lineTo(a,b):c.moveTo(a,b); }); c.closePath();
    const gg=c.createLinearGradient(0,toC(0,117)[1],0,toC(0,10)[1]); gg.addColorStop(0,'#46ad4f'); gg.addColorStop(1,'#3f9f47'); c.fillStyle=gg; c.fill();
    c.globalAlpha=.08; for(let k=-8;k<8;k++){ if(k%2) continue; c.save(); c.beginPath(); [[0,10],[54,63.6],[0,117],[-54,63.6]].forEach(([x,y],i)=>{ const [a,b]=toC(x,y); i?c.lineTo(a,b):c.moveTo(a,b); }); c.closePath(); c.clip(); const [cx,cy]=toC(0,63.6); c.translate(cx,cy); c.rotate(Math.PI/4); c.fillStyle='#fff'; c.fillRect(k*12*px,-120*px,12*px,240*px); c.restore(); } c.globalAlpha=1;
    // 베이스 주변·홈·주로
    const disc=(x,y,r,col)=>{ const [a,b]=toC(x,y); c.beginPath(); c.arc(a,b,r*px,0,TAU); c.fillStyle=col; c.fill(); };
    const strip=(x1,y1,x2,y2,wd)=>{ const [a,b]=toC(x1,y1),[d,e]=toC(x2,y2); c.strokeStyle=dirt; c.lineWidth=wd*px; c.lineCap='round'; c.beginPath(); c.moveTo(a,b); c.lineTo(d,e); c.stroke(); };
    strip(0,0,63.6,63.6,5); strip(0,0,-63.6,63.6,5);
    disc(63.6,63.6,10,dirt); disc(0,127.3,10,dirt); disc(-63.6,63.6,10,dirt); disc(0,0,14,dirt);
    disc(0,60.5,9.5,'#b56d3c'); disc(0,60.5,9.5*0.55,'#bf7845');
    // 흙 질감
    for(let i=0;i<60000;i++){ const x=Math.random()*w, y=Math.random()*h; c.fillStyle=Math.random()<.5?'rgba(255,240,210,.05)':'rgba(90,50,20,.06)'; c.fillRect(x,y,2,2); }
    // 흰 선
    c.strokeStyle='rgba(255,255,255,.95)'; c.lineWidth=0.35*px; c.lineCap='butt';
    const line=(x1,y1,x2,y2)=>{ const [a,b]=toC(x1,y1),[d,e]=toC(x2,y2); c.beginPath(); c.moveTo(a,b); c.lineTo(d,e); c.stroke(); };
    line(0,0,100,100); line(0,0,-100,100);
    for(const s of [-1,1]){ const r=[[s*2.3,-3],[s*6.3,-3],[s*6.3,3.2],[s*2.3,3.2]]; c.beginPath(); r.forEach(([x,y],i)=>{ const [a,b]=toC(x,y); i?c.lineTo(a,b):c.moveTo(a,b); }); c.closePath(); c.stroke(); }
    c.beginPath(); [[-2.3,-3],[-2.3,-9],[2.3,-9],[2.3,-3]].forEach(([x,y],i)=>{ const [a,b]=toC(x,y); i?c.lineTo(a,b):c.moveTo(a,b); }); c.stroke();
    // 대기 타석 원
    for(const s of [-1,1]){ const [a,b]=toC(s*32,-14); c.beginPath(); c.arc(a,b,2.5*px,0,TAU); c.fillStyle='rgba(255,255,255,.25)'; c.fill(); }
  });
  const inPlane=new THREE.Mesh(new THREE.PlaneGeometry(IN,IN),new THREE.MeshLambertMaterial({map:inTex,transparent:true}));
  inPlane.rotation.x=-Math.PI/2; inPlane.position.copy(V(0,ICY,0.03)); inPlane.receiveShadow=true; scene.add(inPlane);
  // 외야 파울 라인
  for(const s of [-1,1]){ const L=200*Math.SQRT2-100*Math.SQRT2; const m=new THREE.Mesh(new THREE.PlaneGeometry(0.5,L),basic(0xffffff)); m.rotation.x=-Math.PI/2; m.rotation.z=-s*Math.PI/4; const mid=(100+141.4)/2; m.position.copy(V(s*mid,mid,0.05)); scene.add(m); }
  // 베이스·홈·투수판
  for(let i=1;i<4;i++){ const b=new THREE.Mesh(new THREE.BoxGeometry(1.3,0.3,1.3),toon('#ffffff')); b.position.copy(V(BASE[i][0],BASE[i][1],0.15)); b.rotation.y=Math.PI/4; b.castShadow=true; scene.add(b); }
  { const sh=new THREE.Shape(); [[-0.71,0],[0.71,0],[0.71,0.71],[0,1.42],[-0.71,0.71]].forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y)); const g=new THREE.ExtrudeGeometry(sh,{depth:0.08,bevelEnabled:false}); const m=new THREE.Mesh(g,toon('#ffffff')); m.rotation.x=Math.PI/2; m.position.copy(V(0,0.71,0.1)); m.rotation.z=Math.PI; scene.add(m);
    const ru=new THREE.Mesh(new THREE.BoxGeometry(2,0.2,0.5),toon('#ffffff')); ru.position.copy(V(0,60.5,0.5)); scene.add(ru);
    const mound=new THREE.Mesh(new THREE.CylinderGeometry(4,9.5,0.8,32),new THREE.MeshLambertMaterial({color:'#b56d3c'})); mound.position.copy(V(0,60.5,0.12)); mound.receiveShadow=true; scene.add(mound); }

  /* ---------- 펜스·관중석 ---------- */
  function boundary(thDeg){ // 홈 기준 각도별 담장까지 거리
    const a=Math.abs(thDeg);
    if(a<=45) return FENCE(thDeg*Math.PI/180);
    let R=Math.min(200,34/Math.sin(Math.min(a-45,90)*Math.PI/180));
    if(a>115) R=Math.max(R,34+(a-115)/65*24);
    return R;
  }
  const wallH=a=>Math.abs(a)<=45?FENCE_H:Math.abs(a)>140?9:4.5;
  const ribbon=(pts,mat)=>{ const g=new THREE.BufferGeometry(); const pos=[],uv=[],idx=[]; let acc=0;
    pts.forEach((p,i)=>{ if(i) acc+=Math.hypot(p.bx-pts[i-1].bx,p.bz-pts[i-1].bz); pos.push(p.bx,p.by,p.bz,p.tx,p.ty,p.tz); uv.push(acc/p.tile,0,acc/p.tile,1); if(i){ const k=i*2; idx.push(k-2,k-1,k,k-1,k+1,k); } });
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); const m=new THREE.Mesh(g,mat); m.receiveShadow=true; scene.add(m); return m; };
  // 펜스 벽
  { const pts=[]; for(let a=-160;a<=160;a+=1){ const R=boundary(a), th=a*Math.PI/180, x=R*Math.sin(th), y=R*Math.cos(th), h=wallH(a); pts.push({bx:x,by:0,bz:-y,tx:x,ty:h,tz:-y,tile:12}); }
    const padTex=canvasTex(128,64,(c,w,h)=>{ c.fillStyle='#1d5a3a'; c.fillRect(0,0,w,h); c.fillStyle='#174c30'; c.fillRect(0,0,3,h); c.fillStyle='#ffd23f'; c.fillRect(0,0,w,5); },{repeat:true});
    ribbon(pts,new THREE.MeshLambertMaterial({map:padTex,side:THREE.DoubleSide}));
  }
  // 관중
  const crowdTex=canvasTex(512,128,(c,w,h)=>{
    c.fillStyle='#2b3f8f'; c.fillRect(0,0,w,h);
    const shirts=['#ff5c5c','#ffd23f','#5cc8ff','#ffffff','#6ad46a','#ff9a3c','#b77bff','#ff7fb0','#2b5ce6','#e0302c'];
    for(let row=0;row<4;row++){ const y=h-row*32-10;
      c.fillStyle=row%2?'#22357a':'#273c86'; c.fillRect(0,y-22,w,26);
      for(let x=4;x<w;x+=11+Math.random()*3){ if(Math.random()<.12) continue; const yy=y-Math.random()*3; c.fillStyle=shirts[Math.random()*shirts.length|0]; c.fillRect(x-4,yy-10,8,10); c.fillStyle=['#f2c49a','#e0a97a','#c98a5a'][Math.random()*3|0]; c.beginPath(); c.arc(x,yy-14,4,0,TAU); c.fill(); c.fillStyle=['#222','#3a2416','#5a3422','#111'][Math.random()*4|0]; c.beginPath(); c.arc(x,yy-15.5,4,Math.PI,0); c.fill(); }
    }
  },{repeat:true});
  const seatMat=new THREE.MeshLambertMaterial({map:crowdTex,side:THREE.DoubleSide});
  const treadMat=new THREE.MeshLambertMaterial({color:'#5a6b8a',side:THREE.DoubleSide});
  for(let k=0;k<11;k++){
    const pts=[],tr=[];
    for(let a=-150;a<=150;a+=2){ const R=boundary(a)+3+k*5.5, th=a*Math.PI/180, x=R*Math.sin(th), y=R*Math.cos(th), x2=(R+5.5)*Math.sin(th), y2=(R+5.5)*Math.cos(th);
      const b=wallH(a)+1+k*3.4; pts.push({bx:x,by:b,bz:-y,tx:x,ty:b+3.4,tz:-y,tile:40}); tr.push({bx:x,by:b+3.4,bz:-y,tx:x2,ty:b+3.4,tz:-y2,tile:40}); }
    ribbon(pts,seatMat); ribbon(tr,treadMat);
  }
  // 파울 폴
  for(const s of [-1,1]){ const R=200; const m=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,48,8),toon('#ffd23f')); m.position.copy(V(s*R*Math.SQRT1_2,R*Math.SQRT1_2,24)); m.castShadow=true; scene.add(m); }
  // 조명탑
  for(const a of [-70,-30,30,70]){ const R=boundary(a)+70, th=a*Math.PI/180, x=R*Math.sin(th), y=R*Math.cos(th);
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.8,110,8),toon('#9aa4b2')); pole.position.copy(V(x,y,55)); scene.add(pole);
    const bank=new THREE.Mesh(new THREE.BoxGeometry(22,12,3),basic(0xfffbe0)); bank.position.copy(V(x,y,114)); bank.lookAt(V(0,60,0)); scene.add(bank); }
  // 전광판
  const sbCanvas=document.createElement('canvas'); sbCanvas.width=1024; sbCanvas.height=384;
  const sbTex=new THREE.CanvasTexture(sbCanvas); sbTex.colorSpace=THREE.SRGBColorSpace;
  { const R=boundary(0)+70; const g=new THREE.Group();
    const back=new THREE.Mesh(new THREE.BoxGeometry(86,34,3),toon('#1b2238')); g.add(back);
    const face=new THREE.Mesh(new THREE.PlaneGeometry(80,30),new THREE.MeshBasicMaterial({map:sbTex})); face.position.z=1.6; g.add(face);
    for(const s of [-1,1]){ const leg=new THREE.Mesh(new THREE.BoxGeometry(3,40,3),toon('#3a4258')); leg.position.set(s*30,-37,0); g.add(leg); }
    g.position.copy(V(0,R,58)); scene.add(g); }
  let sbKey='';
  function drawBoardTex(){
    const c=sbCanvas.getContext('2d'), w=1024, h=384;
    c.fillStyle='#0b0f1c'; c.fillRect(0,0,w,h);
    c.font='900 44px '+FONT; c.textBaseline='middle';
    const n=9, x0=230, cw=62;
    c.fillStyle='#ffd23f'; c.textAlign='center';
    for(let i=0;i<n;i++) c.fillText(String(i+1),x0+i*cw+cw/2,60); c.fillText('R',x0+n*cw+40,60); c.fillText('H',x0+n*cw+110,60);
    for(let t=0;t<2;t++){ const y=150+t*90; c.fillStyle=TEAM[t].col; c.fillRect(20,y-34,190,68); c.fillStyle='#fff'; c.textAlign='center'; c.fillText(TEAM[t].name,115,y+2);
      if(G){ for(let i=0;i<n;i++){ const v=G.line[t][i]; if(v!=null){ c.fillStyle='#fff'; c.fillText(String(v),x0+i*cw+cw/2,y+2); } } c.fillStyle='#ffd23f'; c.fillText(String(G.runs[t]),x0+n*cw+40,y+2); c.fillStyle='#9fd8ff'; c.fillText(String(G.hits[t]),x0+n*cw+110,y+2); } }
    c.fillStyle='#5cff7a'; c.font='900 34px '+FONT; c.textAlign='left'; c.fillText('SOLAN 1-1',22,350);
    if(G&&G.banner&&T-G.banner.t<4){ c.fillStyle=((T*5|0)%2)?'#ffd23f':'#ff5c5c'; c.font='900 120px '+FONT; c.textAlign='center'; c.fillText('HOME RUN!',w/2,h/2); }
    sbTex.needsUpdate=true;
  }
  // 먼 산·구름
  for(let i=0;i<14;i++){ const a=(-80+i*12)*Math.PI/180, R=900+Math.random()*200; const hgt=80+Math.random()*120; const m=new THREE.Mesh(new THREE.ConeGeometry(160+Math.random()*120,hgt,7),new THREE.MeshLambertMaterial({color:i%2?'#6fae7a':'#7fbd88'})); m.position.copy(V(R*Math.sin(a),R*Math.cos(a),hgt/2-6)); scene.add(m); }
  const cloudTex=canvasTex(256,128,(c,w,h)=>{ for(let i=0;i<9;i++){ const x=40+Math.random()*176, y=60+Math.random()*30, r=24+Math.random()*26; const g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,'rgba(255,255,255,.95)'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.fillRect(0,0,w,h); } });
  for(let i=0;i<10;i++){ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,transparent:true,depthWrite:false,fog:false})); const a=(-70+Math.random()*140)*Math.PI/180, R=1100; s.position.copy(V(R*Math.sin(a),R*Math.cos(a),260+Math.random()*220)); s.scale.set(380,190,1); scene.add(s); }

  /* ---------- 꼬마 선수 ---------- */
  const G_ = {sph:new THREE.SphereGeometry(1,20,14), cyl:new THREE.CylinderGeometry(1,1,1,14), cap:new THREE.SphereGeometry(1,20,10,0,TAU,0,Math.PI/2), box:new THREE.BoxGeometry(1,1,1), tor:new THREE.TorusGeometry(1,0.16,8,20)};
  function part(geo,mat,sx,sy,sz,x,y,z,parent){ const m=new THREE.Mesh(geo,mat); m.scale.set(sx,sy,sz); m.position.set(x,y,z); m.castShadow=true; parent.add(m); return m; }
  function makeKid(o){
    const root=new THREE.Group(), body=new THREE.Group(); root.add(body);
    const skin=toon(o.skin||'#f6cfa8'), shirt=toon(o.shirt||'#ffffff'), team=toon(o.cap), pants=toon(o.pants||'#d5d7e3'), hair=toon(o.hair||'#2a1b14'), dark=toon('#262626');
    // 다리
    const legs=[];
    for(const s of [-1,1]){ const hip=new THREE.Group(); hip.position.set(s*0.27,1.35,0); body.add(hip);
      part(G_.cyl,pants,0.23,1.15,0.23,0,-0.55,0,hip); part(G_.box,dark,0.36,0.24,0.6,0,-1.18,0.1,hip); legs.push(hip); }
    part(G_.cyl,pants,0.52,0.42,0.42,0,1.45,0,body);
    // 몸통
    const torso=new THREE.Group(); torso.position.set(0,1.6,0); body.add(torso);
    part(G_.cyl,shirt,0.5,1.15,0.4,0,0.55,0,torso);
    part(G_.cyl,dark,0.52,0.1,0.42,0,0.02,0,torso);
    part(G_.cyl,team,0.51,0.12,0.41,0,0.9,0,torso);
    if(o.num!=null){ const t=canvasTex(64,64,(c)=>{ c.fillStyle=o.cap; c.font='900 46px '+FONT; c.textAlign='center'; c.textBaseline='middle'; c.fillText(String(o.num),32,36); }); const p=new THREE.Mesh(new THREE.PlaneGeometry(0.6,0.6),new THREE.MeshBasicMaterial({map:t,transparent:true})); p.position.set(0,0.55,-0.42); p.rotation.y=Math.PI; torso.add(p); }
    // 팔
    const arms=[];
    for(const s of [-1,1]){ const sh=new THREE.Group(); sh.position.set(s*0.62,1.05,0); torso.add(sh);
      part(G_.sph,team,0.22,0.22,0.22,0,-0.02,0,sh); part(G_.cyl,skin,0.15,0.85,0.15,0,-0.5,0,sh); part(G_.sph,skin,0.17,0.17,0.17,0,-0.95,0,sh);
      if(o.glove&&s>0) part(G_.sph,toon('#8a5420'),0.32,0.34,0.22,0.02,-1.0,0.08,sh);
      arms.push(sh); }
    // 머리
    const head=new THREE.Group(); head.position.set(0,1.35,0); torso.add(head);
    part(G_.sph,skin,0.95,0.92,0.92,0,0.82,0,head);
    part(G_.sph,skin,0.2,0.24,0.14,-0.93,0.78,0,head); part(G_.sph,skin,0.2,0.24,0.14,0.93,0.78,0,head);
    // 머리카락
    const ht=o.hairType||'short';
    part(G_.sph,hair,0.99,0.96,0.95,0,0.88,-0.1,head);
    if(ht==='long'||ht==='bob'){ part(G_.box,hair,ht==='long'?1.85:1.95,ht==='long'?1.45:0.9,0.55,0,ht==='long'?0.25:0.55,-0.5,head); }
    if(ht==='long'){ part(G_.box,hair,0.28,1.25,0.5,-0.86,0.35,0.05,head); part(G_.box,hair,0.28,1.25,0.5,0.86,0.35,0.05,head); }
    if(ht==='bob'){ part(G_.box,hair,0.3,0.85,0.55,-0.88,0.55,0.12,head); part(G_.box,hair,0.3,0.85,0.55,0.88,0.55,0.12,head); }
    if(ht==='twin'){ for(const s of [-1,1]) part(G_.sph,hair,0.32,0.6,0.32,s*1.12,0.45,-0.15,head); }
    if(ht==='pony'){ const p=part(G_.sph,hair,0.34,0.75,0.34,0,0.55,-1.05,head); p.rotation.x=0.5; }
    if(ht==='short'){ part(G_.box,hair,0.22,0.5,0.6,-0.9,0.72,0,head); part(G_.box,hair,0.22,0.5,0.6,0.9,0.72,0,head); }
    // 앞머리
    part(G_.box,hair,1.55,0.36,0.3,0,1.38,0.68,head);
    // 얼굴
    const eye=toon('#20140e'), wh=basic(0xffffff);
    for(const s of [-1,1]){ part(G_.sph,eye,0.13,0.17,0.08,s*0.33,0.85,0.86,head); part(G_.sph,wh,0.045,0.045,0.03,s*0.33+0.04,0.92,0.93,head); part(G_.sph,basic(0xff9aa8,{transparent:true,opacity:.7}),0.16,0.09,0.03,s*0.55,0.62,0.8,head); }
    part(G_.sph,toon('#c0394e'),0.12,0.05,0.04,0,0.5,0.88,head);
    if(o.glasses){ const gm=toon('#5b3fd1'); for(const s of [-1,1]){ const r=part(G_.tor,gm,0.24,0.24,0.24,s*0.33,0.86,0.93,head); r.castShadow=false; } part(G_.box,gm,0.2,0.04,0.04,0,0.88,0.95,head); }
    // 모자
    if(!o.noCap){ part(G_.cap,team,1.0,0.8,1.0,0,1.18,-0.02,head); const brim=part(G_.cyl,toon(o.capDark||o.cap),0.62,0.06,0.62,0,1.2,0.72,head); brim.scale.z=0.45; }
    else { part(G_.sph,hair,1.0,0.6,0.98,0,1.35,-0.05,head); }
    // 배트
    let bat=null;
    if(o.bat){ bat=new THREE.Group(); const tilt=new THREE.Group(); bat.add(tilt); const m=part(new THREE.CylinderGeometry(0.13,0.06,2.9,10),toon('#e0a050'),1,1,1,1.45,0,0,tilt); m.rotation.z=Math.PI/2; bat.position.set(0.15,0.75,0.55); torso.add(bat); bat.tilt=tilt; }
    root.scale.setScalar(o.scale||1.15);
    root.userData={body,torso,legs,arms,head,bat,phase:Math.random()*10};
    scene.add(root); return root;
  }
  function pose(k,p,t,extra){
    const u=k.userData; const [lL,lR]=u.legs, [aL,aR]=u.arms;
    u.body.position.y=0; u.torso.rotation.set(0,0,0); u.head.rotation.set(0,0,0);
    lL.rotation.set(0,0,0); lR.rotation.set(0,0,0); aL.rotation.set(0,0,0.12); aR.rotation.set(0,0,-0.12);
    const ph=t*1.6+u.phase;
    if(p==='run'){ const s=Math.sin(t*14+u.phase); lL.rotation.x=s*0.9; lR.rotation.x=-s*0.9; aL.rotation.x=-s*1.0; aR.rotation.x=s*1.0; u.body.position.y=Math.abs(Math.cos(t*14+u.phase))*0.25; u.torso.rotation.x=0.18; }
    else if(p==='crouch'){ u.body.position.y=-0.75; lL.rotation.set(-1.25,0,-0.25); lR.rotation.set(-1.25,0,0.25); aR.rotation.x=-1.2; aL.rotation.x=-0.6; u.torso.rotation.x=0.15; }
    else if(p==='catch'){ aR.rotation.x=-2.4; aL.rotation.x=-1.0; u.torso.rotation.x=0.1; }
    else if(p==='throw'){ aL.rotation.x=-1.6; aL.rotation.z=0.4; u.torso.rotation.y=0.5; }
    else if(p==='ready'){ u.body.position.y=-0.2; lL.rotation.x=-0.3; lR.rotation.x=-0.3; aL.rotation.x=-0.7; aR.rotation.x=-0.7; u.torso.rotation.x=0.25; }
    else if(p==='pitch'){ const e=extra||0; // 0: 준비 → 1: 던짐
      if(e<0.5){ const q=e/0.5; lR.rotation.x=-1.3*q; aL.rotation.x=1.6*q+0.2; u.torso.rotation.y=-0.6*q; }
      else { const q=Math.min(1,(e-0.5)/0.5); aL.rotation.x=1.8-3.9*q; u.torso.rotation.y=-0.6+1.1*q; u.torso.rotation.x=0.35*q; lL.rotation.x=0.4*q; } }
    else if(p==='bat'||p==='swing'){ // 오른손 타자(투수 방향 = 왼쪽 어깨)
      const sw=p==='swing'?Math.min(1,extra||0):0;
      aL.rotation.set(-1.2,0,-0.35); aR.rotation.set(-1.1,0,0.45);
      u.torso.rotation.y=-0.35+sw*1.9;
      if(u.bat){ u.bat.rotation.y=Math.PI+0.25+sw*3.6; u.bat.tilt.rotation.z=1.15*(1-Math.min(1,sw*2.2))+0.08; }
      lL.rotation.x=-0.15; lR.rotation.x=0.15;
      if(sw===0) u.body.position.y=Math.sin(ph*2)*0.04; }
    else if(p==='cheer'){ const s=Math.sin(t*10); aL.rotation.x=-2.8; aR.rotation.x=-2.8; aL.rotation.z=0.4+s*0.2; aR.rotation.z=-0.4-s*0.2; u.body.position.y=Math.abs(s)*0.6; }
    else { u.body.position.y=Math.sin(ph)*0.03; aL.rotation.x=Math.sin(ph)*0.05; }
  }
  // 팀별 선수 만들기
  const GENERIC=[{h:'#2a1a12',hair:'short'},{h:'#3b2416',hair:'long'},{h:'#1a120c',hair:'short',skin:'#e7b48a'},{h:'#4a2a18',hair:'pony'},{h:'#151515',hair:'short'}];
  const LOOK_POS={P:0,C:1,SS:2,CF:3};
  const kidsF=[[],[]], kidsB=[[],[]];
  for(let t=0;t<2;t++){
    POS.forEach((p,i)=>{ const li=LOOK_POS[p]; const lk=li!=null?TEAM[t].lineup[li]:GENERIC[i%GENERIC.length];
      kidsF[t].push(makeKid({cap:TEAM[t].cap,capDark:TEAM[t].dark,hair:lk.h,hairType:lk.hair,skin:lk.skin,glasses:lk.gl,glove:true,num:i+1})); });
    TEAM[t].lineup.forEach((lk,i)=>kidsB[t].push(makeKid({cap:TEAM[t].cap,capDark:TEAM[t].dark,hair:lk.h,hairType:lk.hair,skin:lk.skin,glasses:lk.gl,bat:true,num:i+1})));
  }
  const ump=makeKid({cap:'#1a1a1a',capDark:'#000',shirt:'#22252b',pants:'#2e3138',hair:'#2a1a12',hairType:'long',scale:1.2,noCap:false});
  const allKids=[...kidsF[0],...kidsF[1],...kidsB[0],...kidsB[1]];
  const face=(k,dx,dy)=>{ if(Math.abs(dx)+Math.abs(dy)<1e-4) return; const tgt=Math.atan2(dx,-dy); let d=tgt-k.rotation.y; d=Math.atan2(Math.sin(d),Math.cos(d)); k.rotation.y+=d*0.25; };
  const faceNow=(k,dx,dy)=>{ k.rotation.y=Math.atan2(dx,-dy); };

  /* ---------- 공·효과 ---------- */
  const ball=new THREE.Mesh(new THREE.SphereGeometry(0.42,16,12),toon('#ffffff')); ball.castShadow=true; scene.add(ball);
  const seam=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.05,6,24),toon('#e04040')); ball.add(seam);
  const shadowTex=canvasTex(64,64,(c)=>{ const g=c.createRadialGradient(32,32,0,32,32,30); g.addColorStop(0,'rgba(0,0,0,.55)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(0,0,64,64); });
  const bshadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false})); bshadow.rotation.x=-Math.PI/2; scene.add(bshadow);
  const TRAIL=10, trail=[]; for(let i=0;i<TRAIL;i++){ const m=new THREE.Mesh(new THREE.SphereGeometry(0.42,10,8),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.5*(1-i/TRAIL),depthWrite:false})); m.scale.setScalar(1-i/TRAIL*0.6); scene.add(m); trail.push(m); }
  const trailPts=[];
  const glowTex=canvasTex(128,128,(c)=>{ const g=c.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.3,'rgba(255,240,170,.8)'); g.addColorStop(1,'rgba(255,200,80,0)'); c.fillStyle=g; c.fillRect(0,0,128,128); });
  const puffTex=canvasTex(64,64,(c)=>{ const g=c.createRadialGradient(32,32,0,32,32,30); g.addColorStop(0,'rgba(214,170,120,.8)'); g.addColorStop(1,'rgba(214,170,120,0)'); c.fillStyle=g; c.fillRect(0,0,64,64); });
  const fx=[];
  function sprite(tex,pos,size,life,o={}){ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending,color:o.color||0xffffff})); s.position.copy(pos); s.scale.setScalar(size); scene.add(s); fx.push({s,t0:R3.t,life,size,grow:o.grow||1,vel:o.vel||null,grav:o.grav||0}); }
  function burst(pos,n,col,speed,size=2.2){ for(let i=0;i<n;i++){ const v=new THREE.Vector3(Math.random()-.5,Math.random()-.2,Math.random()-.5).normalize().multiplyScalar(speed*(0.5+Math.random()*.7)); sprite(glowTex,pos,size,0.9+Math.random()*.5,{add:true,color:col,vel:v,grav:18,grow:0.4}); } }
  R3.t=0;
  function updateFx(dt){ for(let i=fx.length-1;i>=0;i--){ const f=fx[i], k=(R3.t-f.t0)/f.life; if(k>=1){ scene.remove(f.s); f.s.material.dispose(); fx.splice(i,1); continue; }
    if(f.vel){ f.vel.y-=f.grav*dt; f.s.position.addScaledVector(f.vel,dt); }
    f.s.scale.setScalar(f.size*(1+(f.grow-1)*k)); f.s.material.opacity=1-k; } }
  // 스트라이크 존·조준
  const zone=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(2.3,2.2)),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.55})); zone.position.copy(V(0,0.3,2.7)); scene.add(zone);
  const aim=new THREE.Mesh(new THREE.RingGeometry(0.45,0.62,24),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.9,side:THREE.DoubleSide,depthTest:false})); scene.add(aim);
  const hitPt=new THREE.Mesh(new THREE.RingGeometry(0.55,0.75,32),new THREE.MeshBasicMaterial({color:0x3dff7a,transparent:true,opacity:.9,side:THREE.DoubleSide,depthTest:false})); hitPt.renderOrder=5; scene.add(hitPt);
  const hitDot=new THREE.Mesh(new THREE.CircleGeometry(0.22,20),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthTest:false})); hitDot.renderOrder=6; scene.add(hitDot);

  /* ---------- 카메라 ---------- */
  const camPos=new THREE.Vector3(0,120,200), camLook=new THREE.Vector3(0,0,-100);
  let shake=0, lastState='', lastBallState='', prevHolder=null, hitFxDone=false, hrFx=0, lastFirework=0;
  function setFov(base){ const asp=camera.aspect; const hf=base*Math.PI/180; let vf=2*Math.atan(Math.tan(hf/2)/asp)*180/Math.PI; camera.fov=Math.max(34,Math.min(82,vf)); camera.updateProjectionMatrix(); }

  R3.resize=function(x,y,w,h){ canvas.style.left=x+'px'; canvas.style.top=y+'px'; canvas.style.width=w+'px'; canvas.style.height=h+'px'; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); };
  R3.shake=a=>{ shake=Math.max(shake,a); };

  R3.render=function(rdt){
    R3.t+=rdt;
    const t=R3.t;
    let tPos, tLook, fovBase=52, k=3.2;
    const hide=k=>k.visible=false;
    allKids.forEach(hide); ump.visible=false; ball.visible=false; bshadow.visible=false; trail.forEach(hide); zone.visible=false; aim.visible=false; hitPt.visible=false; hitDot.visible=false;
    if(!G){ // 타이틀: 경기장 돌아보기
      const a=t*0.12; tPos=V(Math.sin(a)*230,90+Math.cos(a)*120,110); tLook=V(0,90,0); k=50; fovBase=60;
      for(let tt=0;tt<1;tt++) kidsF[1].forEach((kd,i)=>{ kd.visible=true; const p=HOME[POS[i]]; kd.position.copy(V(p[0],p[1])); faceNow(kd,-p[0],-p[1]); pose(kd,'ready',t); });
      shadowFocus(0,100,160);
    } else {
      const ft=fldTeam(), bt=batTeam(), b=G.ball;
      // 수비수
      G.fielders.forEach((f,i)=>{ const kd=kidsF[ft][i]; kd.visible=true; kd.position.copy(V(f.x,f.y));
        let p=f.pose||'stand';
        if(f.pos==='P'&&(G.state==='pitch'||G.state==='ready')){ p='pitch'; }
        if(G.state==='live'&&b&&p==='stand') p='ready';
        if(p==='run'){ face(kd,f.tx-f.x,f.ty-f.y); }
        else if(G.state==='live'&&b) face(kd,b.x-f.x,b.y-f.y);
        else if(f.pos==='C') faceNow(kd,0,1); else faceNow(kd,-f.x,-f.y);
        let extra=0; if(p==='pitch'){ extra=G.state==='pitch'?Math.min(1,0.5+(T-(G.ball&&G.ball.t0||T))*4):(G.human[ft]?0.1:Math.max(0,Math.min(0.5,(T-(G.cpuPitchAt||T)+0.6)/1.2))); }
        pose(kd,p,t,extra); });
      // 심판
      ump.visible=true; ump.position.copy(V(1.9,-12.5)); faceNow(ump,0,1); pose(ump,G.state==='pitch'?'crouch':'stand',t);
      // 타자
      if(G.state==='ready'||G.state==='pitch'||(G.state==='wait'&&!G.nextBatter)){
        const li=G.order[bt]%TEAM[bt].lineup.length, kd=kidsB[bt][li]; kd.visible=true; kd.position.copy(V(-3.6+G.batX*1.2,0.3)); faceNow(kd,1,0);
        const sw=G.swingT>0?(T-G.swingT)/0.22:0; pose(kd,sw>0?'swing':'bat',t,sw);
      }
      // 주자
      const used=new Set();
      const show=(who,x,y,run,dx,dy)=>{ const li=TEAM[bt].lineup.indexOf(who); if(li<0||used.has(li)) return; used.add(li); const kd=kidsB[bt][li]; kd.visible=true; kd.position.copy(V(x+1.6,y-1.6)); if(run) face(kd,dx,dy); else faceNow(kd,-x,-y); pose(kd,run?'run':(G.ball&&G.ball.hr?'cheer':'stand'),t); if(kd.userData.bat) kd.userData.bat.visible=false; };
      kidsB[bt].forEach(kd=>{ if(kd.userData.bat) kd.userData.bat.visible=true; });
      if(G.state==='live'&&!(b&&b.foul)){ G.runners.forEach(r=>{ if(r.state==='out'||r.state==='scored') return; const p=runnerPos(r), a=BASE[r.from%4], c=BASE[r.to%4]; show(r.who,p[0],p[1],r.state==='run',c[0]-a[0],c[1]-a[1]); }); }
      else G.bases.forEach((w,i)=>{ if(w) show(w,BASE[i+1][0],BASE[i+1][1],false); });
      // 공
      if(b&&b.state!=='held'){
        ball.visible=true; ball.position.copy(V(b.x,b.y,Math.max(0.42,b.z))); ball.rotation.x+=rdt*30; ball.rotation.y+=rdt*20;
        bshadow.visible=true; bshadow.position.copy(V(b.x,b.y,0.08)); const sc=Math.max(0.6,1.4-b.z*0.01); bshadow.scale.set(sc,sc,1);
        trailPts.unshift(ball.position.clone()); if(trailPts.length>TRAIL*2) trailPts.length=TRAIL*2;
        const fast=b.state==='pitch'||b.state==='air'||b.state==='hr'||b.state==='thrown';
        trail.forEach((m,i)=>{ const p=trailPts[i*2]; if(p&&fast){ m.visible=true; m.position.copy(p); } });
      } else trailPts.length=0;
      // 스트라이크 존·조준(사람이 할 때)
      if((G.state==='ready'||G.state==='pitch')&&G.human[bt]) zone.visible=true;
      if(G.state==='ready'&&G.human[ft]){ aim.visible=true; aim.position.copy(V(G.pitchX,0.3,2.7)); aim.material.opacity=0.6+0.4*Math.sin(t*8); }
      // 타격 도우미: 공이 지나갈 자리에 링, 칠 때가 가까울수록 작아지고 초록색
      { const g=window.hitGuide&&hitGuide(); if(g&&!g.swung){ hitPt.visible=hitDot.visible=true; const p=V(g.px,0.6,2.6); hitPt.position.copy(p); hitDot.position.copy(p);
          const sc=1+Math.max(0,Math.min(2.5,g.tTo*3)); hitPt.scale.setScalar(sc);
          hitPt.material.color.set(!g.strike?0x9fb4d8:!g.reach?0xffd23f:g.now?0x3dff7a:0xffffff); hitPt.material.opacity=g.now?1:0.75; } }
      // 효과: 맞는 순간
      if(G.state==='live'&&lastState==='pitch'&&b&&!hitFxDone){ hitFxDone=true; const p=V(b.x,b.y,b.z); sprite(glowTex,p,9,0.35,{add:true,grow:2.2}); burst(p,14,0xfff2a0,26); R3.shake(b.foul?0.4:1.0); }
      if(G.state!=='live') hitFxDone=false;
      if(b&&b.state==='ground'&&lastBallState==='air') sprite(puffTex,V(b.x,b.y,0.6),5,0.7,{grow:2});
      if(G.ballHolder&&G.ballHolder!==prevHolder&&G.state==='live'){ const f=G.ballHolder; sprite(glowTex,V(f.x,f.y,3.5),3.5,0.25,{add:true,grow:1.8}); }
      prevHolder=G.ballHolder;
      if(b&&b.hr&&!hrFx){ hrFx=t; }
      if(!(b&&b.hr)&&G.state!=='live') hrFx=0;
      if(hrFx&&t-hrFx<4.5&&t-lastFirework>0.28){ lastFirework=t; const a=(-40+Math.random()*80)*Math.PI/180, R=boundary(0)+40+Math.random()*30; const p=V(R*Math.sin(a),R*Math.cos(a),70+Math.random()*60); const cols=[0xff5c7a,0xffd23f,0x5cc8ff,0x7dff8a,0xc58bff]; burst(p,40,cols[Math.random()*cols.length|0],70,7); }
      lastBallState=b?b.state:''; lastState=G.state;

      // 카메라
      if(G.state==='live'&&b){
        const hold=G.ballHolder;
        let fxp=b.state==='held'&&hold?hold.x:b.x, fyp=b.state==='held'&&hold?hold.y:b.y, fz=b.state==='held'?3:Math.min(b.z,60);
        if(b.hr&&(b.dead||b.z<0)){ const br=G.runners.find(r=>r.isBatter&&r.state==='run'); if(br){ const q=runnerPos(br); fxp=q[0]; fyp=q[1]; fz=2; } }
        const d=Math.hypot(fxp,fyp);
        const look=V(fxp*0.85,fyp*0.85,fz*0.55+2);
        const back=new THREE.Vector3(look.x*0.25, 0, look.z+70+d*0.32);
        tPos=new THREE.Vector3(back.x, 34+d*0.2+fz*0.3, back.z);
        tLook=look; k=b.hr?2.2:3.0; fovBase=56;
        shadowFocus(fxp*0.6,Math.max(40,fyp*0.6),Math.min(170,70+d*0.6));
      } else {
        // 투구 시점: 포수 뒤 위쪽
        const z=G.state==='pitch'?(T-(G.ball&&G.ball.t0||T)):0;
        const push=G.state==='pitch'?Math.min(1,z*1.6)*3:0;
        tPos=V(Math.sin(t*0.4)*0.6, -33+push, 15.5); tLook=V(0,30,0.5); k=G.state==='wait'&&G.nextBatter?1.6:4.5; fovBase=50;
        shadowFocus(0,40,70);
      }
    }
    // 부드럽게 따라가기
    const a=1-Math.exp(-rdt*k);
    camPos.lerp(tPos,a); camLook.lerp(tLook,a);
    camera.position.copy(camPos);
    if(shake>0){ camera.position.x+=(Math.random()-.5)*shake; camera.position.y+=(Math.random()-.5)*shake; shake=Math.max(0,shake-rdt*3); }
    camera.lookAt(camLook);
    setFov(fovBase);
    updateFx(rdt);
    const key=G?JSON.stringify([G.runs,G.line,G.hits,G.banner&&((T*5|0)%2)]):'t';
    if(key!==sbKey){ sbKey=key; drawBoardTex(); }
    if(ball.visible){ const dcam=camera.position.distanceTo(ball.position); const s=Math.max(1,dcam/55); ball.scale.setScalar(s); trail.forEach((m,i)=>m.scale.setScalar(s*(1-i/TRAIL*0.6))); }
    renderer.render(scene,camera);
  };
  R3.ok=true;
  canvas.style.display='block';
};
