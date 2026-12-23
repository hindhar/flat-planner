// Measured against the listing photos on 22 Dec 2026: see ../blender/GEOMETRY.md for the evidence behind each number.
// The building: its measurements, and the walls, doors, windows, kitchen, bathrooms and balcony made from them.
// planner.js uses the exported lists for walking, fitting furniture and lighting, so a change to WALLS, DOORS, TALL,
// BASE, UPPER or LAMPS moves the solid flat as well as the picture of it.
import * as THREE from "three";
import{Reflector}from"three/addons/objects/Reflector.js";
import{M,Kit}from"./models.js";

/* ---------- The flat, traced from the agent's plan. 71.3 plan pixels = 1 metre ---------- */
export const PX=71.3,CX=692,CY=379,H=2.5,LOW=1.15,DOOR=2.08,X=p=>(p-CX)/PX,Z=p=>(p-CY)/PX;
// The two pointed bays: near side, point and far side of each opening, sill and head height
const BAY=[[291.6,325.2,358.8],[483.8,518.4,553.3]],SILL=.885,HEAD=2.335;
// HB: ceiling of the bathroom and the shower room
export const HB=2.34;
export const WALLS=[[169,160,815,181],[602.4,181,657,236.4],[790,160,815,253.2],[657,181,666,203],[666,181,790,203],[815,160,1215,203],[791,460,815,471.7],[810.4,253.2,815,381],[169,577,588,598],[643,577,1215,598],[588,577,643,598,DOOR,H],[169,181,190,BAY[0][0]],[169,BAY[0][2],190,BAY[1][0]],[169,BAY[1][2],190,577],...BAY.flatMap(b=>[[169,b[0],190,b[2],0,SILL],[169,b[0],190,b[2],HEAD,H]]),[190,373,527,381],[577,373,680,381],[730,373,815,381],[527,373,577,381,DOOR,H],[680,373,730,381,DOOR,H],[449,181,455,216.5],[449,294.6,455,313],[449,216.5,455,294.6,DOOR,H],[455,306,541,313],[591,306,658,313],[541,306,591,313,DOOR,H],[501,181,509,306],[658,181,666,373],[604,313,610,324],[604,369,610,373],[604,324,610,369,DOOR,H],[509,434,515,577],[509,381,515,386],[509,386,515,434,DOOR,H],[515,453,575,460],[671,453,815,460],[569,460,575,485],[569,548,575,577],[569,485,575,548,DOOR,H],[671,460,677,485],[671,548,677,577],[671,485,677,548,DOOR,H],[769,460,791,577],[808,381,815,390],[808,450,815,453],[808,390,815,450,DOOR,H],[1194,203,1215,244.3],[1194,493.8,1215,577],[1194,244.3,1215,493.8,2.245,H]].map(w=>({x1:X(w[0]),z1:Z(w[1]),x2:X(w[2]),z2:Z(w[3]),b:w[4]||0,t:w[5]||H}));
export const GLASS_LINE={x1:X(1194),z1:Z(244.3),x2:X(1215),z2:Z(493.8),b:0,t:2.245};
// HD: underside of the dropped ceiling over the kitchen, which stops at XD and at the end of the tall units
export const HD=2.41,XD=5.945,ZD=.055;
export const TALL={x1:X(815),z1:Z(203),x2:X(859),z2:.06,b:0,t:HD},BASE={x1:X(859),z1:Z(203),x2:5.99,z2:-1.8,b:0,t:.906},UPPER={x1:X(859),z1:Z(203),x2:5.985,z2:-2.115,b:1.515,t:2.315};
// Doors. h: hinge, a: which way the closed leaf runs, o: which way it opens, r: leaf length (plan pixels)
export const DOORS=[{id:"front",n:"front door",h:[643,585],a:[-1,0],o:[0,-1],r:55},{id:"bed1",n:"Bedroom One door",h:[577,377],a:[-1,0],o:[0,-1],r:50,open:1},{id:"bed2",n:"Bedroom Two door",h:[512,386],a:[0,1],o:[-1,0],r:48,open:1},{id:"bath",n:"bathroom door",h:[730,377],a:[-1,0],o:[0,1],r:50},{id:"living",n:"living room door",h:[811,390],a:[0,1],o:[1,0],r:60,open:1},{id:"shower",n:"shower room door",h:[591,317],a:[-1,0],o:[-1,0],r:50,slide:1},
 {id:"w1",pair:"w2",n:"wardrobe",h:[452,216.5],a:[0,1],o:[-1,0],r:39.05,cup:1},{id:"w2",pair:"w1",n:"wardrobe",h:[452,294.6],a:[0,-1],o:[-1,0],r:39.05,cup:1},{id:"l1",pair:"l2",n:"hall cupboard",h:[572,485],a:[0,1],o:[1,0],r:31.4,cup:1},{id:"l2",pair:"l1",n:"hall cupboard",h:[572,548],a:[0,-1],o:[1,0],r:31.4,cup:1},{id:"r1",pair:"r2",n:"hall cupboard",h:[674,485],a:[0,1],o:[-1,0],r:31.4,cup:1},{id:"r2",pair:"r1",n:"hall cupboard",h:[674,548],a:[0,-1],o:[-1,0],r:31.4,cup:1},{id:"small",n:"small cupboard",h:[607,324],a:[0,1],o:[-1,0],r:45,cup:1}];
export const CLOSED=[[449,216.5,455,294.6],[569,485,575,548],[671,485,677,548],[588,581,643,589],[604,324,610,369]].map(w=>({x1:X(w[0]),z1:Z(w[1]),x2:X(w[2]),z2:Z(w[3]),b:0,t:DOOR}));
DOORS.forEach(d=>{const hx=X(d.h[0]),hz=Z(d.h[1]),r=d.r/PX;d.x=hx;d.z=hz;d.len=r;d.k=d.to=d.open?1:0;d.sign=d.o[0]===d.a[1]&&d.o[1]===-d.a[0]?1:-1;d.cx=hx+d.a[0]*r/2;d.cz=hz+d.a[1]*r/2;d.poly=[[hx,hz]];if(!d.slide)for(let i=0;i<=8;i++){const t=i/8*Math.PI/2;d.poly.push([hx+r*(d.a[0]*Math.cos(t)+d.o[0]*Math.sin(t)),hz+r*(d.a[1]*Math.cos(t)+d.o[1]*Math.sin(t))])}});
export const ROOMS=[["Living room and kitchen","5.66 × 5.24 m",1010,330],["Bedroom One","4.37 × 2.71 m",320,340],["Bedroom Two","4.45 × 2.76 m",250,430],["Bathroom","",728,318],["Shower","",552,250],["Hall","",640,415],["Balcony","4.98 × 1.64 m",1272,380]];
export const AREAS=[{n:"living",x1:X(791),z1:Z(203),x2:X(1194),z2:Z(577)},{n:"bed1",x1:X(190),z1:Z(181),x2:X(449),z2:Z(373)},{n:"bed2",x1:X(190),z1:Z(381),x2:X(509),z2:Z(577)}];
export const rectPoly=r=>[[r.x1,r.z1],[r.x2,r.z1],[r.x2,r.z2],[r.x1,r.z2]];
export const SOLIDS=[...WALLS.filter(w=>w.b===0),GLASS_LINE,TALL,BASE,...CLOSED].map(r=>({...r,poly:rectPoly(r)}));

/* ---------- Shared with planner.js ---------- */
// wallMeshes: cut down in the model view (userData.r = {b,t}). caps: dark tops of cut walls. swings: door arcs.
// noAO: left out of contact shading and depth work. hideInPhoto: left out of photos.
export const wallMeshes=[],caps=[],swings=[],noAO=[],hideInPhoto=[];
export const GHOST=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide});// casts shadow, never seen
export const mGlass=new THREE.MeshPhysicalMaterial({color:0xdfeeee,transparent:true,opacity:.1,roughness:.02,metalness:0,depthWrite:false,side:THREE.DoubleSide});
export const inside=new THREE.Group();// only shown when walking: ceiling, lights and the view outside
export const LAMPS=[[880,309.1],[1063.5,309.1],[880,481.3],[1063.5,481.3],[640,417],[320,277],[357.6,477.2],[734,239],[552,245]].map((p,i)=>[X(p[0]),(i>6?HB:H)-.03,Z(p[1]),1]),NOWIN=[4,7,8];
// Downlights as fitted: two rows of four in the living room. LAMPS above are the ones that cast light at night.
export const FITTINGS=[2.64,3.92,5.21,6.5].flatMap(x=>[[x,x>XD?H:HD,-.98],[x,H,1.435]]);
export const mTerr=new THREE.MeshStandardMaterial({color:0,emissive:0xffffff,roughness:1}),mHedge=new THREE.MeshStandardMaterial({color:0,emissive:0xffffff,roughness:1,alphaTest:.5});
export const poseDoor=d=>{const e=d.k*d.k*(3-2*d.k);if(d.slide)d.g.position.set(d.x+d.o[0]*d.len*.96*e,0,d.z);else{d.g.position.set(d.x,0,d.z);d.g.rotation.y=d.sign*e*Math.PI/2}};
// Boxes the bounced light sees: add({x1,x2,z1,z2,b,t}, [r,g,b]). After changing these, light-a.bin must be rebuilt (VIEWER does that).
const lin=c=>{const k=new THREE.Color(c);return[k.r,k.g,k.b]};
export function buildingBoxes(add){const white=[.8,.79,.75],door=lin("#c9ccc9");WALLS.forEach(r=>add(r,white));DOORS.forEach(d=>{const v=d.to&&!d.slide?d.o:d.a,ox=d.slide&&d.to?d.o[0]*d.len:0,x2=d.x+ox+v[0]*d.len,z2=d.z+v[1]*d.len,x1=d.x+ox,t=.02;add({x1:Math.min(x1,x2)-(v[0]?0:t),x2:Math.max(x1,x2)+(v[0]?0:t),z1:Math.min(d.z,z2)-(v[1]?0:t),z2:Math.max(d.z,z2)+(v[1]?0:t),b:0,t:DOOR},door)});add(TALL,[.82,.83,.81]);add(BASE,[.8,.8,.78]);add(UPPER,[.82,.83,.81]);add({x1:X(815),x2:XD,z1:Z(203),z2:ZD,b:HD,t:H},[.84,.83,.8]);add({x1:X(509),x2:X(657),z1:Z(181),z2:Z(306),b:HB,t:H},[.84,.83,.8]);add({x1:X(666),x2:X(810.4),z1:Z(203),z2:Z(373),b:HB,t:H},[.84,.83,.8]);
  add({x1:X(190),x2:X(449),z1:Z(181)-.05,z2:Z(181)+.01,b:0,t:H},lin("#a9c6b7"));add({x1:X(791),x2:X(1194),z1:Z(577)-.01,z2:Z(577)+.05,b:0,t:H},lin("#a9c6b7"));add({x1:X(169),x2:X(1215),z1:Z(160),z2:Z(598),b:-.3,t:0},[.56,.37,.19]);add({x1:X(169),x2:X(1215),z1:Z(160),z2:Z(598),b:H,t:H+.3},[.84,.83,.8]);add({x1:X(1215),x2:X(1337),z1:Z(195),z2:Z(557),b:-.3,t:-.1},[.2,.2,.19]);
  add({x1:32,x2:33,z1:-30,z2:26,b:-9,t:7.2},[.3,.22,.14]);add({x1:17,x2:17.3,z1:-17,z2:17,b:-9,t:1.4},[.05,.08,.02]);add({x1:-34,x2:-33,z1:-26,z2:26,b:-9,t:6},[.42,.44,.45]);add({x1:-22.3,x2:-22,z1:-17,z2:17,b:-9,t:1.3},[.06,.09,.03]);}

/* ---------- The view: a brick terrace 25 m away across the gardens, a pale modern block behind trees on the bedroom side ---------- */
function outside(){
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  // emissive pictures that brighten and dim with the day like the materials planner.js drives
  const picture=(w,h,fn,like,gain=1)=>{const c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.MeshStandardMaterial({color:0,map:t,emissive:0xffffff,emissiveMap:t,roughness:1,alphaTest:.5});return[m,()=>{m.emissiveIntensity=like.emissiveIntensity*gain}]};
  const put=([m,sync],w,h,x,y,z,ry)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.y=ry;o.onBeforeRender=sync;inside.add(o);noAO.push(o)};
  const E=-Math.PI/2,W=Math.PI/2;
  { // the terrace. Canvas runs from z=z0 on the left to z1 on the right, y0 to y1
    const z0=-34,z1=26,y0=-3.5,y1=9.5,k=54,PX_=z=>(z-z0)*k,PY=y=>(y1-y)*k;
    const wall=picture((z1-z0)*k,(y1-y0)*k,g=>{const top=z=>z>2.6?7.0:z>-29?7.5:7.1,row=.075;
      const cols=["#b7a47c","#a3905f","#94825f","#c4b28a","#867357","#ad9a72","#76685a","#bba884","#9c895f","#8b7862"];
      for(let y=y0,r=0;y<7.5;y+=row,r++)for(let z=z0-(r%2)*.1125;z<z1;z+=.225){const t=top(z+.1);if(y+row>t+.01)continue;const patch=Math.sin(z*.55+Math.sin(y*.9)*1.3)+Math.sin(z*1.9+y*1.1)*.5,soot=Math.max(0,1-(t-y)/1.6);g.fillStyle="#857a69";g.fillRect(PX_(z),PY(y+row),.225*k+1,row*k+1);g.fillStyle=cols[(rnd()*10)|0];g.globalAlpha=.92;g.fillRect(PX_(z)+.6,PY(y+row)+.5,.225*k-1.1,row*k-.9);g.globalAlpha=Math.max(0,Math.min(.6,.02+soot*.3+(patch<-.5?.16:0)+rnd()*.12));g.fillStyle="#2e2822";g.fillRect(PX_(z),PY(y+row),.225*k+1,row*k+1);g.globalAlpha=1}
      g.fillStyle="#4b443b";for(const[a,b]of[[z0,-29],[-29,2.6],[2.6,z1]])g.fillRect(PX_(a),PY(top((a+b)/2)),(b-a)*k,.07*k);
      // windows: z, z, y, y, kind (0 plain sash, 1 net curtain, 2 blind, 3 Georgian bars, 4 two-light casement)
      const win=[[-10.1,-9,1.65,3.87,3],[-7.2,-6,2.93,5.01,2],[-3.6,-2.5,3.6,4.65,4],[-.8,.4,2.84,4.95,1],[2.8,3.9,1.26,3.28,3],[5.6,6.9,2.61,4.71,3],[-13.6,-12.4,2.95,5.05,0],[-16.4,-15.2,3.65,4.65,4],[-19.8,-18.5,2.95,5.0,0],[-25.9,-24.5,2.95,5.05,0],[-28.5,-27.4,1.6,3.7,3],[-31.5,-30.6,2.95,4.7,0],[-13.7,-12.4,-.2,1.75,3],[-16.4,-15.3,.5,1.5,4],[-7.2,-6,-.4,1.6,1],[-.8,.3,-.5,1.5,1],[2.8,3.9,-1.6,.3,2],[5.8,6.9,-1.2,.7,3],[9.6,10.7,1.3,3.3,3],[12.4,13.6,2.7,4.75,1],[15.2,16.2,3.6,4.6,4],[18.2,19.3,2.8,4.9,0],[22,23.2,1.4,3.4,3]];
      for(const[a,b,c,d,t]of win){const x=PX_(a),y=PY(d),w=(b-a)*k,h=(d-c)*k,f=.09*k;for(let i=0;i<(b-a)/.075;i++){g.fillStyle=i%2?"#8a5f43":"#9c7350";g.fillRect(x-2+i*.075*k,y-.24*k,.075*k-1,.24*k)}
        g.fillStyle="#e4e4df";g.fillRect(x,y,w,h);g.fillStyle="#cfcfc9";g.fillRect(x-.05*k,y+h-.1*k,w+.1*k,.1*k);
        const pane=(px,py,pw,ph,n)=>{const q=g.createLinearGradient(0,py,0,py+ph);q.addColorStop(0,n===1?"#cfd2cf":n===2?"#e3e2da":"#5d686d");q.addColorStop(1,n===1?"#b4b8b6":n===2?"#d8d7ce":"#333b3f");g.fillStyle=q;g.fillRect(px,py,pw,ph)};
        if(t===4){pane(x+f,y+f,w/2-f*1.4,h-f*2.4,0);pane(x+w/2+f*.4,y+f,w/2-f*1.4,h-f*2.4,0)}
        else{const m=y+h*.49;pane(x+f,y+f,w-f*2,h*.49-f*1.4,t);pane(x+f,m+f*.4,w-f*2,h*.51-f*2,t===2?0:t);g.fillStyle="#dededa";if(t===3)for(let i=1;i<3;i++)g.fillRect(x+w*i/3-1,y+f,2,h-f*2.4);if(t===3)for(const q of[.25,.75])g.fillRect(x+f,y+h*q-1,w-f*2,2);if(t===1||t===0)g.fillRect(x+w/2-1,y+f,2,h-f*2.4);if(t===1){g.globalAlpha=.25;for(let i=0;i<9;i++){g.fillStyle=i%2?"#9aa09e":"#eceeec";g.fillRect(x+f+(w-2*f)*i/9,y+f,(w-2*f)/9,h-f*2.4)}g.globalAlpha=1}}}
      // cast iron downpipes with hoppers
      for(const[z,t]of[[-1.0,5.9],[2.6,7.05],[5.4,5.7],[-7.7,5.7],[-13.9,5.75],[-20.2,5.6],[-26.5,5.6],[-32.5,5.6],[9.1,5.8],[14.4,5.8]]){g.fillStyle="#201e1d";g.fillRect(PX_(z)-.055*k,PY(t),.11*k,(t-y0)*k);if(t<7)g.fillRect(PX_(z)-.15*k,PY(t+.14),.3*k,.3*k)}},mTerr,1.5);
    put(wall,z1-z0,y1-y0,32,(y0+y1)/2,(z0+z1)/2,E);
  }
  // shrubs: ragged leafy bands at two depths, a slatted fence and ivy between them and the balcony
  const leaves=(hue,spread,light,n,w=1536,h=512)=>picture(w,h,g=>{const tops=[];for(let i=0;i<11;i++)tops.push([rnd()*w,60+rnd()*110,70+rnd()*150]);const top=x=>{let t=h*.52;for(const[a,b,r]of tops){const d=Math.abs(x-a)/r;if(d<1)t=Math.min(t,b+(h*.52-b)*d*d)}return t};
    for(let i=0;i<n;i++){const x=rnd()*w,t=top(x),y=t-14*rnd()*rnd()+Math.pow(rnd(),.8)*(h-t),r=1.8+rnd()*4.2,dp=Math.min(1,(y-t)/230);g.fillStyle=`hsl(${hue+(rnd()-.5)*spread},${22+rnd()*22}%,${light*(1-dp*.55)*(.6+rnd()*.9)}%)`;g.beginPath();g.ellipse(x,y,r,r*.5,rnd()*3.14,0,7);g.fill()}},mHedge);
  const back=leaves(96,40,36,60000),front=leaves(84,50,40,60000),far=leaves(94,46,44,52000);
  put(back,30,8,19,-.6,-1,E);put(front,28,5.4,13.2,-.95,2,E);
  const fence=picture(1024,160,g=>{for(let y=0;y<160;y+=10){g.fillStyle=["#4d3f31","#57483a","#43382c"][(rnd()*3)|0];g.fillRect(0,y,1024,7);g.fillStyle="#17130f";g.fillRect(0,y+7,1024,3)}},mHedge,.8);put(fence,34,2.4,13.7,-1.15,0,E);
  { // bedroom side: a long pale building with bands of windows, bare branches in front, planting below
    const block=picture(1800,460,g=>{const k=30,Y=y=>(9.5-y)*k;g.fillStyle="#d9dcdb";g.fillRect(0,Y(6.2),1800,460);g.fillStyle="#e6e7e4";g.fillRect(760,Y(6.9),150,460);g.fillStyle="#c5cac9";g.fillRect(0,Y(6.2),1800,6);
      for(const[y1,y2]of[[5.7,4.1],[3.4,1.9],[1.2,-.4]]){for(let x=0;x<1800;x+=36){if(x>750&&x<905)continue;const b=rnd();g.fillStyle=b<.2?"#b9c3c5":b<.55?"#7f8f95":"#93a1a5";g.fillRect(x+2,Y(y1),32,(y1-y2)*k)}g.fillStyle="#5c6a70";g.fillRect(0,Y(y1)-3,1800,4)}},mTerr,1.7);put(block,60,15.3,-33,1.85,0,W);
    put(far,34,6.4,-22,-.1,1,W);
    const twigs=picture(1536,768,g=>{g.lineCap="round";const br=(x,y,a,l,w)=>{if(l<12||w<.4)return;const u=x+Math.cos(a)*l,v=y-Math.sin(a)*l;g.strokeStyle=`rgba(${72+rnd()*24|0},${62+rnd()*18|0},50,1)`;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();const n=2+(rnd()>.55?1:0);for(let i=0;i<n;i++)br(u,v,a+(rnd()-.5)*1.15,l*(.66+rnd()*.2),w*.7)};for(let i=0;i<9;i++)br(70+i*165+rnd()*70,768,1.45+rnd()*.24,130+rnd()*40,3.6)},mHedge);put(twigs,26,13,-17,2.6,0,W);
  }
}

/* ---------- Construction. Called once by planner.js, after the lighting is ready for materials to use ---------- */
export function construct(scene){
  scene.add(inside);
  const mW=M("plaster","#f3f1ec"),mCut=M("satin","#2c3532"),mSage=M("plaster","#a9c6b7"),mDoor=M("satin","#c9ccc9"),mWood=M("grain","#c6884f"),mGloss=M("gloss","#f4f5f3"),mSteel=M("metal","#aab0b2"),mDark=M("black","#15181a"),mHob=M("screen","#0a0b0c"),mSkirt=M("satin","#efeee9"),mStone=M("granite","#e3e2dc"),mTile=M("tile","#f3f7ee"),mSplash=M("gloss","#a3aca6"),mFrame=M("satin","#c3c1bc"),mTaupe=M("gloss","#b4b0a4"),mPlate=M("metal","#8d8780"),mAlu=M("satin","#8b979b"),mWhite=M("satin","#f1f1ee"),mGap=M("satin","#55554f"),mSlot=M("satin","#dfdfdb");
  const bm=(k,x1,x2,z1,z2,y1,y2,m,o={})=>k.box(x2-x1,y2-y1,z2-z1,(x1+x2)/2,y1,(z1+z2)/2,m,{r:.002,seg:1,...o});
  function piece(fn,cut){const k=new Kit();fn(k);const g=k.done();scene.add(g);if(cut)g.children.forEach(m=>{m.userData.r=cut;wallMeshes.push(m)});return g}
  const bx=(r,m,cut=true,o={})=>piece(k=>{k.box(r.x2-r.x1,r.t-r.b,r.z2-r.z1,(r.x1+r.x2)/2,r.b,(r.z1+r.z2)/2,m,{r:.0015,seg:1,...o})},cut?r:null);
  const ghost=r=>{const g=new THREE.Mesh(new THREE.BoxGeometry(r.x2-r.x1,r.t-r.b,r.z2-r.z1),GHOST);g.position.set((r.x1+r.x2)/2,(r.b+r.t)/2,(r.z1+r.z2)/2);g.castShadow=true;scene.add(g);noAO.push(g);hideInPhoto.push(g)};
  WALLS.forEach(r=>{const g=bx(r,mW,true,{r:.00001});g.children.forEach(m=>m.castShadow=false);ghost(r);const c=new THREE.Mesh(new THREE.PlaneGeometry(r.x2-r.x1,r.z2-r.z1),mCut);c.rotation.x=-Math.PI/2;c.position.set((r.x1+r.x2)/2,0,(r.z1+r.z2)/2);c.userData.r=r;scene.add(c);caps.push(c);
    if(r.b===0&&r.t===H){const e=.011;bx({x1:r.x1-e,x2:r.x2+e,z1:r.z1-e,z2:r.z2+e,b:.001,t:.095},mSkirt,false,{r:.004})}});
  bx({x1:X(190),x2:X(449),z1:Z(181)-.002,z2:Z(181)+.006,b:.09,t:H},mSage);bx({x1:X(791),x2:X(1194),z1:Z(577)-.006,z2:Z(577)+.002,b:.09,t:H},mSage);
  bx({x1:X(190),x2:X(449),z1:Z(181),z2:Z(181)+.016,b:0,t:.095},mSkirt,false);bx({x1:X(791),x2:X(1194),z1:Z(577)-.016,z2:Z(577),b:0,t:.095},mSkirt,false);
  for(const[a,b]of[[181,373],[381,577]])bx({x1:X(190)-.002,x2:X(190)+.0125,z1:Z(a),z2:Z(b),b:.001,t:.0955},mSkirt,false,{r:.003});
  function floorOf(pts,m,y,swap){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(X(p[0]),-Z(p[1])))),g=new THREE.ShapeGeometry(s);g.rotateX(-Math.PI/2);const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)swap?uv.setXY(i,p.getZ(i),p.getX(i)):uv.setXY(i,p.getX(i),p.getZ(i));const me=new THREE.Mesh(g,m);me.position.y=y;me.receiveShadow=true;scene.add(me);return me}
  floorOf([[169,170],[1215,170],[1215,590],[169,590]],M("bamboo","#ffe2a6"),0,true);floorOf([[509,181],[657,181],[657,308],[509,308]],mTile,.004);floorOf([[666,203],[808,203],[808,376],[666,376]],mTile,.004);floorOf([[1215,237],[1337,195],[1337,557],[1215,523]],M("deck"),-.1);
  // Doors that really open: each leaf hangs on its hinge
  const handle=(k,x,y,z,ax)=>{for(const s of[-1,1]){k.cyl(.024,.024,.008,x+(ax?0:s*.028),y,z+(ax?s*.028:0),mSteel,{rx:ax?Math.PI/2:0,rz:ax?0:Math.PI/2,n:20});ax?k.box(.12,.018,.018,x+.05,y-.009,z+s*.05,mSteel,{r:.008}):k.box(.018,.018,.12,x+s*.05,y-.009,z+.05,mSteel,{r:.008})}};
  DOORS.forEach(d=>{const k=new Kit(),ax=!!d.a[0],L=d.len-(d.cup?.004:.012),th=d.cup?.022:.042,mx=d.a[0]*d.len/2,mz=d.a[1]*d.len/2,q=d.len-(d.cup?.05:.07),hx=d.a[0]*q,hz=d.a[1]*q;k.box(ax?L:th,DOOR-.012,ax?th:L,mx,.006,mz,mDoor,{r:.003});
    if(d.cup){const px=hx+d.o[0]*(th/2),pz=hz+d.o[1]*(th/2),q=(e,y)=>[px+d.o[0]*e,y,pz+d.o[1]*e];k.tube([q(0,.855),q(.03,.855),q(.045,.87),q(.045,1.01),q(.045,1.165),q(.03,1.18),q(0,1.18)],.0095,mSteel,40)}else if(d.slide)for(const s of[-1,1])k.box(.03,.16,.006,hx,.95,s*(th/2+.001),mSteel,{r:.003});
    else{const dir=-1;for(const s of[-1,1]){k.cyl(.025,.025,.008,hx+(ax?0:s*(th/2+.004)),1.016,hz+(ax?s*(th/2+.004):0),mSteel,{rx:ax?Math.PI/2:0,rz:ax?0:Math.PI/2,n:20});k.box(ax?.125:.018,.018,ax?.018:.125,hx+(ax?dir*d.a[0]*.05:s*(th/2+.038)),1.011,hz+(ax?s*(th/2+.038):dir*d.a[1]*.05),mSteel,{r:.008});k.cyl(.009,.009,.04,hx+(ax?0:s*(th/2+.02)),1,hz+(ax?s*(th/2+.02):0),mSteel,{rx:ax?Math.PI/2:0,rz:ax?0:Math.PI/2,n:12})}}
    if(!d.slide)for(const y of[.25,1.39,1.8])k.cyl(.007,.007,.1,d.o[0]*(th/2+.004),y,d.o[1]*(th/2+.004),mSteel,{n:10});
    const g=k.done();d.g=g;g.children.forEach(m=>{m.userData.r={b:0,t:DOOR};m.userData.door=d;wallMeshes.push(m)});scene.add(g);
    if(!d.slide){const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(d.poly.slice(1).map(p=>new THREE.Vector3(p[0],.012,p[1]))),new THREE.LineBasicMaterial({color:0x4a3b26,transparent:true,opacity:.4}));l.visible=false;scene.add(l);swings.push(l);hideInPhoto.push(l)}});
  DOORS.forEach(poseDoor);
  // Inside the cupboards
  piece(k=>{const b=(a,c,d2,e,y,h,m)=>k.box(X(d2)-X(a),h,Z(e)-Z(c),(X(a)+X(d2))/2,y,(Z(c)+Z(e))/2,m,{r:.003});b(455,181,501,306,1.78,.02,mSkirt);k.cyl(.013,.013,Z(306)-Z(181),X(478),1.02,(Z(181)+Z(306))/2,mSteel,{rx:Math.PI/2});for(const y of[.45,.85,1.25,1.65]){b(515,460,569,488,y,.02,mSkirt);b(735,460,769,577,y,.02,mSkirt)}b(610,313,658,373,1.6,.02,mSkirt)},{b:0,t:DOOR});
  // Door linings: a grey frame with a flat 60 mm architrave on both faces. [across x?, a, b, near face, far face]
  for(const[ax,a,b,f,g]of[[1,527,577,373,381],[1,680,730,373,381],[1,541,591,306,313],[1,588,643,577,598],[0,386,434,509,515],[0,390,450,808,815],[0,216.5,294.6,449,455],[0,485,548,569,575],[0,485,548,671,677],[0,324,369,604,610]]){const U=ax?X:Z,V=ax?Z:X,p=U(a),q=U(b),n=V(f),m=V(g),put=(u1,u2,v1,v2,y1,y2)=>bx(ax?{x1:u1,x2:u2,z1:v1,z2:v2,b:y1,t:y2}:{x1:v1,x2:v2,z1:u1,z2:u2,b:y1,t:y2},mFrame,true,{r:.002});
    put(p-.002,p+.01,n-.004,m+.004,0,DOOR);put(q-.01,q+.002,n-.004,m+.004,0,DOOR);put(p,q,n-.004,m+.004,DOOR-.01,DOOR+.002);
    for(const[v1,v2]of[[n-.014,n+.002],[m-.002,m+.014]]){put(p-.058,p+.006,v1,v2,0,DOOR+.056);put(q-.006,q+.058,v1,v2,0,DOOR+.056);put(p+.006,q-.006,v1,v2,DOOR-.004,DOOR+.056)}}
  // Balcony glazing, four bays: two fixed panes, the door, and a narrow opening light over a fixed one. Metres along z.
  const pane=(w,h,x,y,z,ry)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mGlass);m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);noAO.push(m);hideInPhoto.push(m);return m};
  {const x0=X(1194)+.04,x1=x0+.075,W=(z1,z2,y1,y2,m=mWood,a=x0,b=x1,g=1)=>bx({x1:a,x2:b,z1,z2,b:y1,t:y2},m,true,{r:.004,grain:g});
    const zL=Z(244.3),zR=Z(493.8),top=2.245,fb=.024;
    W(zL,-1.83,fb,top);W(-.965,-.902,fb,top);W(-.899,-.838,fb,top);W(.046,.106,fb,top);W(.11,.169,fb,top);W(1.063,1.115,fb,top);W(1.119,1.18,fb,top);W(1.545,zR,fb,top);
    for(const[a,b]of[[-1.83,-.965],[-.838,.046],[.169,1.063],[1.18,1.545]])W(a,b,top-.045,top,mWood,x0,x1,2);
    for(const[a,b]of[[-1.83,-.965],[-.838,.046],[1.18,1.545]])W(a,b,fb,.085,mWood,x0,x1,2);
    // pale strip along the foot of the frame, and the door's metal threshold
    for(const[a,b]of[[zL,.169],[1.063,zR]])W(a,b,0,fb,mSkirt,x0-.035,x1);
    W(.169,1.063,0,.068,mAlu,x0+.005,x1+.03);W(1.18,1.545,.811,.855,mWood,x0,x1,2);W(1.18,1.545,.86,.904,mWood,x0,x1,2);
    // slim grey edge round each pane, glass set behind it
    for(const[a,b,y1,y2]of[[-1.83,-.965,.085,2.2],[-.838,.046,.085,2.2],[.169,1.063,.068,2.2],[1.18,1.545,.904,2.2],[1.18,1.545,.085,.811]]){const e=.022,p=x0+.018,q=x1+.02;W(a,a+e,y1,y2,mAlu,p,q);W(b-e,b,y1,y2,mAlu,p,q);W(a+e,b-e,y1,y1+.014,mAlu,p,q);W(a+e,b-e,y2-e,y2,mAlu,p,q);const g=pane(b-a-e*2,y2-y1-e-.014,(p+q)/2,(y1+.014+y2-e)/2,(a+b)/2,Math.PI/2);g.userData.full=1}
    piece(k=>{const p=x0+.018;bm(k,p-.008,p,.18,.204,.895,1.025,mSteel);k.tube([[p-.004,.96,.192],[p-.045,.96,.192],[p-.052,.955,.192],[p-.052,.93,.194],[p-.05,.83,.198]],.008,mSteel,24);bm(k,p-.03,p,1.35,1.38,.935,.96,mSteel,{r:.006});k.tube([[p-.02,.95,1.365],[p-.03,.965,1.35],[p-.03,.98,1.24]],.006,mSteel,16)},{b:0,t:top})}
  // Pointed bay windows. Each side is a frame with a side jamb, a tall opening light and half of the timber corner post
  function slab(a,b,b0,t0,m,th,o={}){const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);const g=piece(k=>k.box(L,t0-b0,th,(a[0]+b[0])/2,b0,(a[1]+b[1])/2,m,{r:.003,seg:1,ry:-Math.atan2(dz,dx),...o}),{b:b0,t:t0});return g}
  const mPale=M("satin","#ece7df"),mBlind=M("weave","#3d4c6e"),mPole=M("satin","#a3a09a");
  BAY.forEach((b,n)=>{const A=[X(169),Z(b[0])],B=[X(130),Z(b[1])],C=[X(169),Z(b[2])],mF=n?mWood:mPale,vert={grain:1};
    [[A,B],[C,B]].forEach(e=>{const dx=e[1][0]-e[0][0],dz=e[1][1]-e[0][1],L=Math.hypot(dx,dz),at=t=>[e[0][0]+dx*t/L,e[0][1]+dz*t/L],seg=(t1,t2,y1,y2,m,th=.07,o)=>slab(at(t1),at(t2),y1,y2,m,th,o),ry=-Math.atan2(dz,dx);
      slab(...e,0,SILL,mW,.12);slab(...e,HEAD,H+.2,mW,.12);
      seg(0,.05,SILL,HEAD,mF,.08,vert);seg(L-.085,L+.02,SILL,HEAD,mWood,.08,vert);seg(.05,L-.085,SILL,.945,mF);seg(.05,L-.085,2.275,HEAD,mF);
      seg(L-.13,L-.085,.945,2.275,mPale,.06,vert);seg(.05,.075,.945,2.275,mF,.06,vert);
      for(const[t1,t2,y1,y2]of[[.075,.095,.945,2.275],[L-.152,L-.13,.945,2.275],[.095,L-.152,.945,.962],[.095,L-.152,2.255,2.275]])seg(t1,t2,y1,y2,mAlu,.045);
      const g=[(at(.095)[0]+at(L-.152)[0])/2,(at(.095)[1]+at(L-.152)[1])/2];pane(L-.247,1.293,g[0],1.6085,g[1],ry);
      const h=at(L-.107),s=e[0]===A?1:-1,nx=-dz/L*-s,nz=dx/L*-s;piece(k=>{k.box(.018,.04,.018,h[0]+nx*.04,1.37,h[1]+nz*.04,mSteel,{r:.004});k.box(.012,.012,.05,h[0]+nx*.055,1.395,h[1]+nz*.055,mSteel,{r:.004,ry:ry+Math.PI/2})},{b:SILL,t:HEAD});
      if(n){const p=at(.03),q=at(L-.03);piece(k=>k.tube([[p[0]+nx*.07,2.285,p[1]+nz*.07],[(p[0]+q[0])/2+nx*.07,2.285,(p[1]+q[1])/2+nz*.07],[q[0]+nx*.07,2.285,q[1]+nz*.07]],.03,mBlind,8),{b:SILL,t:HEAD})}});
    // white sill board with little ears past the opening, and the head of the bay
    const tri=(pts,y,h,m)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],-p[1]))),g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-Math.PI/2);const o=new THREE.Mesh(g,m);o.position.y=y;o.receiveShadow=o.castShadow=true;o.userData.r={b:y,t:y+h};wallMeshes.push(o);scene.add(o)};
    const x=X(190);tri([[x+.03,A[1]-.04],[x+.03,C[1]+.04],[x,C[1]+.04],[x,C[1]],C,B,A,[x,A[1]],[x,A[1]-.04]],SILL-.025,.03,mSkirt);tri([A,C,[B[0]-.05,B[1]]],HEAD,.05,mW);
    // steel curtain pole on two brackets
    piece(k=>{const[p,q,r1,r2]=n?[1.19,2.725,1.31,2.6]:[-1.36,-.16,-1.29,-.222],y=2.415;k.cyl(.0125,.0125,q-p,x+.08,y-(q-p)/2,(p+q)/2,mPole,{rx:Math.PI/2,n:16});for(const z of[p,q])k.cyl(.017,.017,.035,x+.08,y-.0175,z,mPole,{rx:Math.PI/2,n:18});for(const z of[r1,r2]){k.cyl(.024,.024,.012,x+.006,y-.026,z,mPole,{rz:Math.PI/2,n:20});k.cyl(.007,.007,.085,x+.043,y-.055,z,mPole,{rz:Math.PI/2,n:12});k.cyl(.018,.018,.022,x+.08,y-.02,z,mPole,{rx:Math.PI/2,n:18})}},{b:2,t:2.45});
    // Bedroom One: a white blind cassette across the front of the opening, with side channels
    if(!n)piece(k=>{const z1=A[1]+.004,z2=C[1]-.004;bm(k,x-.1,x-.02,z1,z2,2.18,2.272,mWhite,{r:.006});bm(k,x-.085,x-.045,z1,z1+.055,SILL+.005,2.18,mWhite);bm(k,x-.085,x-.045,z2-.055,z2,SILL+.005,2.18,mWhite);bm(k,x-.07,x-.055,z1+.055,z2-.055,2.135,2.18,mPale);bm(k,x-.072,x-.053,z1+.055,z2-.055,2.127,2.135,mBlind)},{b:SILL,t:HEAD})});
  // Kitchen: handleless white gloss. All in metres, solved from photos 03, 04 and 11
  ghost(TALL);
  {const xf=X(859),z0=Z(203),g=.002,xc=2.19;// xf: front of the tall doors, xc: splashback return in the corner
    const front=(k,a,b,y1,y2)=>bm(k,xf-.02,xf,a+g,b-g,y1,y2,mGloss,{r:.0025,seg:2}),row=(k,a,b,y1,y2,z)=>bm(k,a+g,b-g,z-.02,z,y1,y2,mGloss,{r:.0025,seg:2});
    piece(k=>{bm(k,X(815),xf-.022,-1.82,-.022,.17,2.29,mGap,{r:.0005});// carcass, seen only in the gaps
      bm(k,X(815),xf-.012,-.02,.06,0,HD,mTaupe);bm(k,X(815),xf-.03,-1.82,-.02,0,.172,mTaupe);bm(k,X(815),xf-.03,z0,-.02,2.29,HD,mTaupe,{r:.0005});
      bm(k,X(815),xf+.004,-1.82,-.018,2.292,2.316,mGloss);
      for(const[a,b]of[[-.62,-.02],[-1.82,-1.22]]){front(k,a,b,.175,.866);front(k,a,b,.886,2.286)}
      bm(k,xf-.03,xf-.014,-1.818,-.022,.86,.89,mSlot,{r:.0005});bm(k,xf-.03,xf-.014,-1.218,-.622,1.55,1.585,mSlot,{r:.0005});
      front(k,-1.22,-.62,.175,.866);front(k,-1.22,-.62,1.578,2.286);bm(k,xf-.03,xf-.004,-1.2185,-.6215,1.488,1.556,mGloss);
      // oven
      const oz=[-1.217,-.623],of=xf+.004;bm(k,xf-.03,of-.002,...oz,.886,1.486,mDark);bm(k,xf-.02,of,...oz,1.374,1.486,mSteel);bm(k,xf-.02,of+.002,...oz,.886,.926,mSteel);bm(k,of-.002,of+.004,...oz,.93,1.37,mDark,{r:.003});
      k.cyl(.0085,.0085,.5,of+.042,1.337-.25,-.92,mSteel,{n:14,rx:Math.PI/2});for(const z of[-1.14,-.7])bm(k,of,of+.042,z-.008,z+.008,1.328,1.346,mSteel);
      for(const[z,r]of[[-.76,.024],[-1.06,.013],[-.83,.011]])k.cyl(r,r,.02,of+.008,1.425,z,mSteel,{rz:Math.PI/2,n:28});bm(k,of-.001,of+.0015,-1.01,-.89,1.4,1.452,mHob)},TALL);
    // corner box-out, wine rack two wide and five high, and the wall cupboards
    piece(k=>{bm(k,X(815),xc,z0,-1.82,0,1.55,mSplash);bm(k,X(815),2.03,z0,-1.82,1.55,2.29,mGap);
      const a=-2.122,b=-1.822,t=.014,y1=1.545,y2=2.29;for(let i=0;i<3;i++){const z=a+(b-a-t)*i/2;bm(k,2.03,xf,z,z+t,y1,y2,mWhite)}for(let j=0;j<6;j++){const y=y1+(y2-y1-t)*j/5;bm(k,2.03,xf,a,b,y,y+t,mWhite)}
      bm(k,X(815),xf+.004,-2.13,-1.818,2.292,2.316,mGloss);bm(k,2.1,xf,-2.12,-1.82,1.515,1.545,mGloss)},{b:1.5,t:2.315});
    bx({x1:X(815),x2:xf-.03,z1:z0,z2:-1.82,b:2.316,t:HD},mTaupe);
    piece(k=>{const u=-2.115;bm(k,2.03,5.94,z0,u-.022,1.55,2.29,mGap,{r:.0005});bm(k,2.439,5.94,u-.023,u-.01,1.54,1.572,mSlot,{r:.0005});bm(k,xf,2.438,z0,u,1.545,2.29,mGloss);for(let i=0;i<7;i++)row(k,2.439+.5*i,2.939+.5*i,1.564,2.286,u);
      bm(k,2.1,5.985,z0,u+.004,2.292,2.316,mGloss);bm(k,2.1,5.985,z0,u-.004,1.515,1.545,mGloss);bm(k,5.942,5.985,z0,u,1.515,2.292,mGloss);bm(k,3.62,4.26,-2.43,-2.2,1.508,1.516,mSteel)},UPPER);
    piece(k=>{const f=-1.82;bm(k,xc,5.94,z0,f-.03,.17,.66,mGap,{r:.0005});bm(k,xc,5.94,f-.05,f-.03,.66,.883,mWhite,{r:.0005});bm(k,xf-.03,5.94,f-.07,f-.05,0,.172,mTaupe);for(const y of[.448,.725])bm(k,3.441,4.441,f-.026,f-.014,y-.018,y+.018,mSlot,{r:.0005});
      bm(k,xf,2.361,f-.02,f,.175,.866,mGloss);row(k,2.361,2.841,.175,.866,f);row(k,2.841,3.441,.175,.866,f);for(const[y1,y2]of[[.175,.437],[.459,.713],[.737,.866]])row(k,3.441,4.441,y1,y2,f);row(k,4.441,5.041,.175,.866,f);row(k,5.041,5.491,.175,.866,f);row(k,5.491,5.941,.175,.866,f);bm(k,5.943,5.985,z0,f,0,.883,mGloss);
      // worktop with the sink let into it
      const wf=-1.8,s=[5.085,5.555,-2.28,-1.9],T=(a,b,c,d)=>bm(k,a,b,c,d,.883,.906,mStone,{r:.0008});T(xc,s[0],z0,wf);T(s[1],5.99,z0,wf);T(s[0],s[1],z0,s[2]);T(s[0],s[1],s[3],wf);
      bm(k,s[0]-.006,s[1]+.006,s[2]-.006,s[3]+.006,.7,.706,mSteel);for(const[a,b,c,d]of[[s[0]-.006,s[0],s[2],s[3]],[s[1],s[1]+.006,s[2],s[3]],[s[0],s[1],s[2]-.006,s[2]],[s[0],s[1],s[3],s[3]+.006]])bm(k,a,b,c,d,.7,.884,mSteel,{r:.0005});k.cyl(.04,.04,.004,5.32,.706,-2.09,M("metal","#6f7678"),{n:24});
      bm(k,3.695,4.285,-2.37,-1.86,.906,.912,mHob);
      const tz=-2.395;k.cyl(.024,.026,.012,5.318,.906,tz,mSteel,{n:28});k.cyl(.02,.02,.1,5.318,.916,tz,mSteel,{n:28});k.tube([[5.318,1.0,tz],[5.318,1.15,tz],[5.318,1.2,tz+.008],[5.318,1.243,tz+.05],[5.318,1.25,tz+.095],[5.318,1.235,tz+.14],[5.318,1.195,tz+.165],[5.318,1.15,tz+.17]],.0125,mSteel,48);k.cyl(.008,.008,.08,5.37,.935,tz,mSteel,{rz:Math.PI/2-.25,n:12})},BASE);
    // back-painted glass splashback in two sheets, with a return in the corner
    bx({x1:xc,x2:3.963,z1:z0,z2:z0+.008,b:.906,t:1.53},mSplash);bx({x1:3.966,x2:5.99,z1:z0,z2:z0+.008,b:.906,t:1.53},mSplash);bx({x1:xc,x2:xc+.008,z1:z0,z2:-1.822,b:.906,t:1.53},mSplash)}
  // Bathrooms. Tiles are 600 x 300, half bond, first joint .247 above the floor
  const rr=(w,d,r,P=THREE.Shape,ox=0,oy=0)=>{const p=new P(),x=w/2,y=d/2;p.moveTo(ox-x+r,oy-y);p.lineTo(ox+x-r,oy-y);p.absarc(ox+x-r,oy-y+r,r,-Math.PI/2,0);p.lineTo(ox+x,oy+y-r);p.absarc(ox+x-r,oy+y-r,r,0,Math.PI/2);p.lineTo(ox-x+r,oy+y);p.absarc(ox-x+r,oy+y-r,r,Math.PI/2,Math.PI);p.lineTo(ox-x,oy-y+r);p.absarc(ox-x+r,oy-y+r,r,Math.PI,Math.PI*1.5);return p};
  const up3=(sh,h,bev=.008)=>{const g=new THREE.ExtrudeGeometry(sh,{depth:h-bev*2,bevelEnabled:true,bevelSize:bev,bevelThickness:bev,bevelOffset:-bev,bevelSegments:3,curveSegments:14});g.rotateX(-Math.PI/2);g.translate(0,bev,0);return g};
  const mCer=M("gloss","#fbfbf9"),mChrome=M("metal","#c9cdcf",{set:{roughness:.12}}),mEdge=M("satin","#a9c4ba"),mTop=M("tile","#fff4dc");
  const tiles=(x1,x2,z1,z2,y1,y2,u=0,m=mTile)=>{const g=bx({x1,x2,z1,z2,b:y1,t:y2},m,true,{r:.0008});g.traverse(o=>{if(o.isMesh){const a=o.geometry.attributes.uv,q=o.geometry.attributes.normal;for(let i=0;i<a.count;i++){a.setX(i,a.getX(i)-u);if(Math.abs(q.getY(i))<.5)a.setY(i,a.getY(i)-.247)}}});return g};
  const mirror=(z1,z2,y1,y2,x,face)=>{const g=new THREE.PlaneGeometry(z2-z1,y2-y1),m=new Reflector(g,{textureWidth:1024,textureHeight:1024,clipBias:.001,color:0xb9bdbb});m.rotation.y=face*Math.PI/2;m.position.set(x,(y1+y2)/2,(z1+z2)/2);m.userData.r={b:y1,t:y2};const draw=m.onBeforeRender;m.onBeforeRender=(r,s,c)=>{const e=c.matrixWorld.elements,d=(e[12]-x)*face;if(d>0&&d<2.6&&Math.abs(e[14]-(z1+z2)/2)<2.4)draw(r,s,c)};/* only worth drawing from nearby */inside.add(m);noAO.push(m)};
  // a wide square basin half set into the ledge: bowl with a deck at the back for the tap. f: which way it faces, xb: back edge
  const basin=(k,xb,xf,z1,z2,t)=>{const f=Math.sign(xf-xb),w=Math.abs(xf-xb),l=z2-z1,cx=(xb+xf)/2,cz=(z1+z2)/2,o=rr(w,l,.014);o.holes.push(rr(w-.16,l-.05,.03,THREE.Path,f*.055,0));k.add(up3(o,.112,.003),mCer,cx,t-.112,cz,{after:true});k.add(up3(rr(w,l,.014),.036,.003),mCer,cx,t-.146,cz,{after:true});
    const tx=xb+f*.055;k.cyl(.02,.021,.125,tx,t,cz,mChrome,{n:28});bm(k,Math.min(tx,tx+f*.12),Math.max(tx,tx+f*.12),cz-.014,cz+.014,t+.082,t+.104,mChrome,{r:.006,seg:2});k.cyl(.02,.02,.026,tx,t+.128,cz,mChrome,{n:28});bm(k,Math.min(tx,tx+f*.08),Math.max(tx,tx+f*.08),cz-.009,cz+.009,t+.156,t+.164,mChrome,{r:.003});k.cyl(.013,.013,.006,xb+f*.137,t-.052,cz,mDark,{rz:Math.PI/2,n:20});k.cyl(.02,.02,.004,xb+f*.25,t-.11,cz,mChrome,{n:20})};
  // tiled ledge from the wall xw to the front xf, notched where the basin sits. xb: back of the basin
  const ledge=(xf,xw,z0,z3,z1,z2,xb,u)=>{const f=Math.sign(xf-xw),bk=(a,c,p,q,y1,y2,m,uu)=>tiles(Math.min(a,c),Math.max(a,c),p,q,y1,y2,uu,m),e=.002;
    bk(xf,xw,z0,z3,0,.742,mTile,u);for(const[p,q]of[[z0,z1+e],[z2-e,z3]]){bk(xf,xw,p,q,.742,.852,mTile,u);bk(xf,xw,p,q,.852,.862,mTop,0);bx({x1:Math.min(xf+f*.001,xf+f*.0045),x2:Math.max(xf+f*.001,xf+f*.0045),z1:p,z2:q,b:.848,t:.8625},mSteel)}bk(xb+f*e,xw,z1,z2,.742,.862,mTop,0)};
  // square wall-hung pan with a flat lid, and the flush plate above it
  const pan=(k,xw,f,cz)=>{const b=(a,c,y1,y2,hw,r)=>bm(k,Math.min(xw+f*a,xw+f*c),Math.max(xw+f*a,xw+f*c),cz-hw,cz+hw,y1,y2,mCer,{r,seg:4});b(0,.49,.12,.22,.15,.045);b(0,.525,.18,.402,.18,.02);b(.105,.525,.407,.442,.18,.014);
    const p=(a,c,z1,z2,y1,y2,m)=>bm(k,Math.min(xw+f*a,xw+f*c),Math.max(xw+f*a,xw+f*c),z1,z2,y1,y2,m,{r:.0015});p(0,.009,cz-.108,cz+.108,.671,.811,mChrome);p(.008,.0105,cz-.078,cz+.078,.709,.774,mGap);p(.008,.0125,cz-.075,cz+.012,.712,.771,mChrome);p(.008,.0125,cz+.015,cz+.075,.712,.771,mChrome)};
  // ladder towel rail on a wall facing f
  const ladder=(k,xw,f,z1,z2,y0)=>{const x=xw+f*.075;for(const z of[z1,z2])k.cyl(.016,.016,.665,x,y0,z,mChrome,{n:20});for(const y of[.075,.14,.18,.215,.325,.365,.405,.445,.555,.595,.635])k.tube([[x,y0+y,z1],[x+f*.03,y0+y,(z1+z2)/2],[x,y0+y,z2]],.008,mChrome,14);for(const z of[z1+.02,z2-.02])for(const y of[.1,.58])k.cyl(.009,.009,.075,xw+f*.0375,y0+y-.0375,z,mChrome,{rz:Math.PI/2,n:12})};
  const hose=(k,pts)=>k.tube(pts,.0065,mChrome,60);
  { // Bathroom
    const L=X(666),R=X(790),mx=X(810.4),zb=Z(203),zn=Z(253.2),zd=Z(373),t=.008;
    tiles(L,R,zb-.002,zb+t,0,HB,-.095);tiles(R-t,R+.002,zb,zn+t,0,HB,.3);tiles(R-t,mx,zn-.002,zn+t,.86,HB,1.0745);tiles(L-.002,L+t,zb,-1.84,0,HB,.2);
    tiles(L,R,zn-.03,zn,0,.505,-.095);ledge(R-.002,mx,zn,zd,-1.405,-.907,1.53,-.045);
    tiles(mx-t,mx+.002,zn,zd,.862,.962,.246);bx({x1:mx-.011,x2:mx-.004,z1:zn+t,z2:zd,b:.956,t:.964},mSteel);mirror(zn+t,zd,.964,HB,mx-.006,-1);
    piece(k=>{const w=R-L-.01,d=zn-zb-.004,cx=(L+R)/2-.002,cz=(zb+zn)/2+.003,o=rr(w,d,.012);o.holes.push(rr(w-.13,d-.12,.07,THREE.Path));k.add(up3(o,.043,.006),mCer,cx,.505,cz,{after:true});
      const inn=(q,y,h)=>{const s=rr(w-.12-q,d-.11-q,.08);s.holes.push(rr(w-.14-q,d-.13-q,.07,THREE.Path));k.add(up3(s,h,.001),mCer,cx,y,cz,{after:true})};inn(0,.36,.15);inn(.02,.14,.23);k.add(up3(rr(w-.14,d-.13,.08),.02,.006),mCer,cx,.13,cz,{after:true});
      k.cyl(.034,.034,.008,R-.098,.45,cz,mChrome,{rz:Math.PI/2,n:24});k.cyl(.03,.03,.005,R-.3,.15,cz,mChrome,{n:24});
      // mixer and spout on the long wall
      k.cyl(.075,.075,.008,.516,1.056,zb+t+.004,mChrome,{rx:Math.PI/2,n:40});k.cyl(.036,.032,.05,.516,1.035,zb+t+.03,mChrome,{rx:Math.PI/2,n:28});k.cyl(.007,.007,.04,.516,1.09,zb+t+.045,mChrome,{n:12});k.cyl(.026,.026,.008,.512,.759,zb+t+.004,mChrome,{rx:Math.PI/2,n:28});k.cyl(.017,.02,.1,.512,.713,zb+t+.05,mChrome,{rx:Math.PI/2,n:24});
      // riser rail, handset and hose on the end wall
      const x=R-.055,z=-2.07;k.cyl(.011,.011,.9,x,1.27,z,mChrome,{n:18});for(const y of[1.28,2.13])bm(k,x-.012,R-t,z-.016,z+.016,y,y+.045,mChrome,{r:.004});bm(k,x-.025,x+.018,z-.03,z+.02,1.66,1.7,mChrome,{r:.006});k.tube([[x-.02,1.68,z+.01],[x-.11,1.78,z+.03],[x-.2,1.86,z+.05]],.015,mWhite,20);k.cyl(.047,.04,.026,x-.235,1.855,z+.055,mWhite,{rz:.55,n:32});
      bm(k,R-.03,R-t,-2.37,-2.325,1.22,1.268,mChrome,{r:.004});hose(k,[[R-.034,1.225,-2.35],[R-.045,1.0,-2.34],[R-.05,.93,-2.27],[R-.05,1.0,-2.17],[R-.052,1.2,-2.09],[R-.06,1.5,-2.05],[x-.03,1.67,z+.02]]);
      // clamps of the bath screen, shaver point, basin, pan, towel rail
      for(const y of[.62,1.8])bm(k,R-.045,R-t,-1.805,-1.775,y,y+.032,mChrome,{r:.004});bm(k,1.4825,1.5675,zn+t,zn+t+.007,1.23,1.375,M("metal","#5b5752"),{r:.003});bm(k,1.505,1.545,zn+t+.006,zn+t+.0085,1.262,1.292,mWhite,{r:.001});
      basin(k,1.53,1.115,-1.405,-.907,.89);pan(k,R,-1,-.525);ladder(k,L,1,-1.17,-.8,.75)});
    pane(.755,1.34,.98,1.228,-1.79,0);piece(k=>{bm(k,.6,.606,-1.794,-1.786,.558,1.898,mEdge,{r:.001});bm(k,.6,1.357,-1.794,-1.786,1.894,1.9,mEdge,{r:.001});bm(k,.6,1.357,-1.797,-1.783,.549,.56,mEdge,{r:.001})})}
  { // Shower room
    const L=X(509),R=X(602.4),F=-2.315,E=X(657),zb=Z(181),zs=Z(236.4),zd=Z(306),t=.008;
    ledge(F,L,zb,zd,-1.68,-1.182,-2.518,.258);tiles(L-.002,L+t,zb,zd,.862,.952,-.057);bx({x1:L+.004,x2:L+.011,z1:zb,z2:zd,b:.946,t:.954},mSteel);mirror(zb+.002,zd,.954,HB,L+.006,1);
    tiles(F,R,zb-.002,zb+.018,0,.095,.082);tiles(R,E,zs-.002,zs+t,0,HB,-.06);tiles(E-t,E+.002,zs,zd,0,HB,.1);tiles(-1.2,E,zd-t,zd+.002,0,HB,.1);
    piece(k=>{basin(k,-2.518,-2.103,-1.68,-1.182,.89);pan(k,F,1,-2.445);ladder(k,R,-1,-2.38,-2.058,.69);bm(k,R-.008,R,-2.482,-2.398,.36,.446,M("metal","#5b5752"),{r:.003});
      // paper holder on the back wall
      bm(k,-1.825,-1.785,zb,zb+.012,.785,.825,mDark,{r:.003});k.cyl(.007,.007,.13,-1.74,.74,zb+.045,mDark,{rz:Math.PI/2,n:12});bm(k,-1.81,-1.8,zb,zb+.05,.8,.81,mDark);
      // tray, frame, sliding door
      const q=-1.2;bm(k,q-.02,E-t,zs+t,zd-t,.004,.045,mCer,{r:.008,seg:3});for(const z of[zs+t,zd-t-.028])bm(k,q-.02,q+.02,z,z+.028,.045,1.95,mChrome,{r:.004});bm(k,q-.02,q+.02,zs+t,zd-t,1.915,1.95,mChrome,{r:.004});bm(k,q-.02,q+.02,zs+t,zd-t,.045,.07,mChrome,{r:.004});
      bm(k,q+.004,q+.02,-1.56,-1.535,.07,1.915,mChrome,{r:.003});bm(k,q-.02,q-.002,-1.452,-1.427,.07,1.915,mChrome,{r:.003});bm(k,q-.066,q-.044,-1.505,-1.475,.885,1.075,mChrome,{r:.006});for(const y of[.91,1.05])k.cyl(.007,.007,.04,q-.03,y-.02,-1.49,mChrome,{rz:Math.PI/2,n:12});
      // bar valve, riser and hose
      const z=zs+t;k.cyl(.021,.021,.3,-.86,.91,z+.055,mChrome,{rz:Math.PI/2,n:24});for(const x of[-.985,-.735])k.cyl(.027,.027,.05,x,1.035,z+.055,mChrome,{rz:Math.PI/2,n:24});for(const x of[-.93,-.79])k.cyl(.02,.02,.05,x,1.035,z+.025,mChrome,{rx:Math.PI/2,n:20});
      k.cyl(.01,.01,.75,-.86,1.3,z+.05,mChrome,{n:16});for(const y of[1.31,2.02])k.cyl(.012,.012,.05,-.86,y,z+.025,mChrome,{rx:Math.PI/2,n:16});k.tube([[-.86,1.86,z+.06],[-.86,1.92,z+.13],[-.86,1.95,z+.19]],.013,mChrome,14);k.cyl(.045,.04,.024,-.86,1.93,z+.21,mChrome,{rx:.6,n:30});hose(k,[[-.86,1.04,z+.06],[-.8,.8,z+.07],[-.72,.75,z+.08],[-.68,1.0,z+.08],[-.74,1.5,z+.09],[-.84,1.84,z+.075]]);k.cyl(.045,.045,.004,-.84,.044,-1.5,mChrome,{n:28})});
    pane(.44,1.845,-1.188,.9925,-1.77,Math.PI/2);pane(.52,1.845,-1.211,.9925,-1.3,Math.PI/2)}
  // Balcony: white flat-bar railing, a stouter bar every sixth, a pale side panel with joint lines at the kitchen end, open railing at the other, and the pale pier at the rail
  {const P=[[1215,237],[1337,207],[1337,557],[1215,523]].map(p=>[X(p[0]),Z(p[1])]),x=P[1][0];piece(k=>{const n=46,L=P[2][1]-P[1][1];for(let i=0;i<=n;i++){const z=P[1][1]+L*i/n,t=i%6===1?.022:.009;bm(k,x-.02,x+.02,z-t/2,z+t/2,-.02,1.055,mSkirt,{r:.0015})}bm(k,x-.025,x+.025,P[1][1],P[2][1],1.05,1.082,mSkirt,{r:.004});bm(k,x-.025,x+.025,P[1][1],P[2][1],-.045,-.015,mSkirt,{r:.004});
      bm(k,x-.04,x+.07,1.09,1.435,-.1,2.95,mW)});slab(P[0],P[1],-.12,1.105,mW,.05);slab(P[0],P[1],1.112,2.222,mW,.05);slab(P[0],P[1],2.229,2.95,mW,.05);slab(P[0],P[1],-.1,2.9,mGap,.04);slab(P[3],P[2],1.05,1.082,mSkirt,.05);slab(P[3],P[2],-.045,-.015,mSkirt,.05);piece(k=>{for(let i=0;i<17;i++){const q=i/16.5,a=P[3][0]+(P[2][0]-P[3][0])*q,z=P[3][1]+(P[2][1]-P[3][1])*q,u=i%6===3?.022:.009;bm(k,a-u/2,a+u/2,z-.02,z+.02,-.02,1.055,mSkirt,{r:.0015})}})}
  // Sockets, switches, ceiling lights
  {const g=new THREE.PlaneGeometry(X(1215)-X(169),Z(598)-Z(160));const c=new THREE.Mesh(g,M("plaster","#f6f5f1"));c.rotation.x=Math.PI/2;c.position.set(0,H-.004,0);inside.add(c);{const kk=new Kit();bm(kk,X(815),XD,Z(203),ZD,HD,H,M("plaster","#f6f5f1"),{r:.0015});for(const[a,b,c,d]of[[X(509),X(658),Z(181),Z(306)],[X(666),X(810.4),Z(203),Z(373)]])bm(kk,a,b,c,d,HB,H,M("plaster","#f6f5f1"),{r:.0005});inside.add(kk.done())}const gl=new THREE.Mesh(g,GHOST);gl.rotation.x=Math.PI/2;gl.position.y=H-.03;gl.castShadow=true;const g2=gl.clone();g2.position.y=H+.04;g2.scale.setScalar(1.02);scene.add(gl,g2);noAO.push(gl,g2);hideInPhoto.push(gl,g2);
   const k=new Kit(),bulb=M("glow","#fff1d8",{bulb:1,e:.4});[...FITTINGS,[LAMPS[4][0],H,LAMPS[4][2]],[-1.75,H,-.32],...LAMPS.slice(7).map(l=>[l[0],HB,l[2]])].forEach(([x,y,z])=>{y-=.004;k.cyl(.044,.044,.005,x,y-.005,z,mSkirt,{n:32});k.cyl(.03,.03,.003,x,y-.007,z,bulb,{n:24})});
   // round extract vents and the smoke alarm
   for(const[x,y,z]of[[6.48,H-.004,-.08],[3.665,HD-.004,-.55],[-6.142,H-.004,1.467],[.446,HB-.004,-1.344]]){k.cyl(.078,.07,.01,x,y-.01,z,mSkirt,{n:40});k.cyl(.058,.058,.012,x,y-.013,z,mDark,{n:36});k.cyl(.052,.046,.01,x,y-.022,z,mSkirt,{n:36})}k.cyl(.205,.2,.035,LAMPS[6][0],H-.04,LAMPS[6][2],mSteel,{n:56});k.cyl(.188,.188,.006,LAMPS[6][0],H-.044,LAMPS[6][2],bulb,{n:56});k.cyl(.052,.046,.032,3.87,HD-.036,-1.46,mSkirt,{n:36});const dl=k.done();dl.children.forEach(m=>m.castShadow=false);inside.add(dl)}
  piece(k=>{for(const[x,h,z,f]of[[-6.145,.073,Z(181)+.006,1],[-4.19,.073,Z(181)+.006,1],[-4.72,.073,Z(381),1],[-4.55,.043,Z(381),1]]){bm(k,x-h,x+h,z,z+.009,.47,.556,mPlate,{r:.003});for(const e of h>.05?[-.034,.034]:[0])bm(k,x+e-.019,x+e+.019,z+.0085,z+.0105,.488,.518,h>.05?mWhite:mDark,{r:.001})}});
  // Living room plates, brushed nickel, where photos 03 and 04 show them: [middle, half width, white face?]
  piece(k=>{const w=Z(577),D=mPlate,plate=(x,h,m)=>bm(k,x-h,x+h,w-.013,w-.005,.447,.533,m,{r:.003}),inlay=(x,a,m,y=.49)=>bm(k,x-a,x+a,w-.0145,w-.012,y-a*.75,y+a*.75,m,{r:.001});
    for(const[x,h]of[[6.19,.073],[5.917,.043],[5.583,.043],[5.417,.073],[5.28,.073],[5.137,.073]])plate(x,h,D);plate(6.032,.043,mWhite);for(const x of[6.223,6.157,5.45,5.384,5.17,5.104])inlay(x,.021,mWhite,.478);inlay(5.59,.021,mWhite,.478);bm(k,5.225,5.335,w-.0145,w-.012,.465,.515,mWhite,{r:.001});
    bm(k,X(815)-.001,X(815)+.008,1.129,1.215,1.125,1.211,D,{r:.003});bm(k,X(815)+.007,X(815)+.011,1.164,1.18,1.155,1.181,D,{r:.002});
    bm(k,3.288,3.374,Z(203)+.007,Z(203)+.015,1.002,1.088,D,{r:.003});bm(k,3.312,3.35,Z(203)+.014,Z(203)+.017,1.02,1.05,mWhite,{r:.001})});
  // Outside, seen when walking. Positions come from photos 01, 05 and 10 (see ../blender/critique/GEOMETRY.md)
  outside();
  inside.visible=false;
}
