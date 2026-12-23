// Bounced daylight. A worker measures how light arrives at a grid of points through the flat:
// sky and sun come in through the windows, hit walls, floor and furniture, and bounce on in their colours.
import * as THREE from "three";
const work=()=>{
  let G,B,hitT,hitB,hitN,dirs,valid;const RAYS=180;
  const trace=(ox,oy,oz,dx,dy,dz,max)=>{let bt=max,bi=-1,bn=0;const ix=1/dx,iy=1/dy,iz=1/dz;for(let i=0,k=0;i<B.n;i++,k+=6){let a=(B.b[k]-ox)*ix,b=(B.b[k+3]-ox)*ix,s=1;if(a>b){const t=a;a=b;b=t}let t0=a,t1=b,ax=0;a=(B.b[k+1]-oy)*iy;b=(B.b[k+4]-oy)*iy;if(a>b){const t=a;a=b;b=t}if(a>t0){t0=a;ax=1}if(b<t1)t1=b;if(t0>t1)continue;a=(B.b[k+2]-oz)*iz;b=(B.b[k+5]-oz)*iz;if(a>b){const t=a;a=b;b=t}if(a>t0){t0=a;ax=2}if(b<t1)t1=b;if(t0>t1||t1<1e-4||t0<1e-4||t0>=bt)continue;bt=t0;bi=i;bn=ax}return[bt,bi,bn]};
  let rotC,rotS,links;const dirOf=(c,r)=>{const d=dirs[r],k=c%16;return[d[0]*rotC[k]-d[2]*rotS[k]||1e-6,d[1],d[0]*rotS[k]+d[2]*rotC[k]||1e-6]};
  const inside=(x,y,z)=>{for(let i=0,k=0;i<B.n;i++,k+=6)if(x>B.b[k]&&x<B.b[k+3]&&y>B.b[k+1]&&y<B.b[k+4]&&z>B.b[k+2]&&z<B.b[k+5])return true;return false};
  function setup(m){G=m.grid;B={n:m.boxes.length,b:new Float32Array(m.boxes.length*6),c:new Float32Array(m.boxes.length*3)};m.boxes.forEach((q,i)=>{B.b.set(q.slice(0,6),i*6);B.c.set(q.slice(6,9),i*3)});
    const N=G.nx*G.ny*G.nz;dirs=[];for(let i=0;i<RAYS;i++){const y=1-2*(i+.5)/RAYS,r=Math.sqrt(1-y*y),t=i*2.399963;dirs.push([Math.cos(t)*r||1e-6,y||1e-6,Math.sin(t)*r||1e-6])}
    rotC=[];rotS=[];for(let i=0;i<16;i++){const a=i*2.399963*1.7;rotC.push(Math.cos(a));rotS.push(Math.sin(a))}hitT=new Float32Array(N*RAYS);hitB=new Int16Array(N*RAYS);hitN=new Uint8Array(N*RAYS);valid=new Uint8Array(N);
    for(let k=0,c=0;k<G.nz;k++)for(let j=0;j<G.ny;j++)for(let i=0;i<G.nx;i++,c++){const x=G.x+(i+.5)*G.s,y=G.y+(j+.5)*G.s,z=G.z+(k+.5)*G.s;if(inside(x,y,z))continue;valid[c]=1;for(let r=0;r<RAYS;r++){const d=dirOf(c,r),h=trace(x,y,z,d[0],d[1],d[2],60);hitT[c*RAYS+r]=h[0];hitB[c*RAYS+r]=h[1];hitN[c*RAYS+r]=h[2]}}
    // which neighbouring points can see each other, so smoothing never leaks through a wall
    links=new Uint8Array(N);const st=[1,G.nx,G.nx*G.ny];for(let c=0;c<N;c++){if(!valid[c])continue;const i=c%G.nx,j=((c/G.nx)|0)%G.ny,k=(c/(G.nx*G.ny))|0,p=[G.x+(i+.5)*G.s,G.y+(j+.5)*G.s,G.z+(k+.5)*G.s],lim=[i<G.nx-1,j<G.ny-1,k<G.nz-1];for(let a=0;a<3;a++)if(lim[a]&&valid[c+st[a]]){const d=[1e-6,1e-6,1e-6];d[a]=1;if(trace(p[0],p[1],p[2],d[0],d[1],d[2],G.s)[1]<0)links[c]|=1<<a}}}
  function solve(L){const N=G.nx*G.ny*G.nz,sun=L.sun,cs=[0,1,2];let cur=new Float32Array(N*12);
    // light falling straight on each hit point from the sun and lamps, worked out once
    const direct=new Float32Array(N*RAYS*3);
    for(let c=0;c<N;c++){if(!valid[c])continue;const i=c%G.nx,j=((c/G.nx)|0)%G.ny,k=(c/(G.nx*G.ny))|0,x=G.x+(i+.5)*G.s,y=G.y+(j+.5)*G.s,z=G.z+(k+.5)*G.s;for(let r=0;r<RAYS;r++){const q=c*RAYS+r;if(hitB[q]<0)continue;const d=dirOf(c,r),t=hitT[q]-.004,px=x+d[0]*t,py=y+d[1]*t,pz=z+d[2]*t,a=hitN[q],s=d[a]>0?-1:1;
      if(L.sunE>0&&sun[a]*s>0&&trace(px,py,pz,sun[0]||1e-6,sun[1]||1e-6,sun[2]||1e-6,60)[1]<0)for(const m of cs)direct[q*3+m]+=L.sunC[m]*L.sunE*sun[a]*s;
      if(L.lampE>0)for(const l of L.lamps){if(L.lampE*l[3]<=0)continue;const vx=l[0]-px,vy=l[1]-py,vz=l[2]-pz,D=Math.hypot(vx,vy,vz);if(D>4.2)continue;const co=(a===0?vx:a===1?vy:vz)*s/D;if(co<=0)continue;const down=vy/D;if(down<=.2)continue;if(trace(px,py,pz,vx/D||1e-6,vy/D||1e-6,vz/D||1e-6,D-.05)[1]<0)for(const m of cs)direct[q*3+m]+=(l[4]||L.lampC)[m]*L.lampE*l[3]*co*down*down/(D*D)}}}
    const E=(x,y,z,a,s,m)=>{let fx=(x-G.x)/G.s-.5,fy=(y-G.y)/G.s-.5,fz=(z-G.z)/G.s-.5;const i=Math.max(0,Math.min(G.nx-1,Math.round(fx))),j=Math.max(0,Math.min(G.ny-1,Math.round(fy))),k=Math.max(0,Math.min(G.nz-1,Math.round(fz))),o=((k*G.ny+j)*G.nx+i)*12+m*4;return Math.max(.3*cur[o],.886227*cur[o]+1.023328*s*cur[o+1+a])};
    for(let it=0;it<L.bounces;it++){const nx=new Float32Array(N*12),w=4*Math.PI/RAYS;
      for(let c=0;c<N;c++){if(!valid[c])continue;const i=c%G.nx,j=((c/G.nx)|0)%G.ny,k=(c/(G.nx*G.ny))|0,x=G.x+(i+.5)*G.s,y=G.y+(j+.5)*G.s,z=G.z+(k+.5)*G.s;
        for(let r=0;r<RAYS;r++){const q=c*RAYS+r,d=dirOf(c,r),b=hitB[q];for(const m of cs){let v;if(b<0){const u=d[1];v=u>0?L.sky[m]*(.75+.45*(1-u)):L.ground[m]}else{const a=hitN[q],s=d[a]>0?-1:1,t=hitT[q]-G.s*.6,px=x+d[0]*t,py=y+d[1]*t,pz=z+d[2]*t,far=px<G.x-1||px>G.x+G.nx*G.s+1;v=B.c[b*3+m]/Math.PI*(direct[q*3+m]+(far?L.sky[m]*1.4:it?E(px,py,pz,a,s,m):0))}
          const o=c*12+m*4;nx[o]+=v*w*.282095;nx[o+1]+=v*w*.488603*d[0];nx[o+2]+=v*w*.488603*d[1];nx[o+3]+=v*w*.488603*d[2]}}}
      // points buried in walls borrow from open neighbours, then a light smoothing that never crosses a wall
      const st=[1,G.nx,G.nx*G.ny];for(let p=0;p<(it===L.bounces-1?4:2);p++){const src=nx.slice();for(let c=0;c<N;c++){if(!valid[c])continue;let n=2;const o=c*12,a=new Float32Array(12);for(let h=0;h<12;h++)a[h]=src[o+h]*2;for(let q=0;q<3;q++){for(const s of[1,-1]){const e=c+s*st[q];if(e<0||e>=N)continue;if(!(s>0?links[c]>>q&1:links[e]>>q&1))continue;n++;for(let h=0;h<12;h++)a[h]+=src[e*12+h]}}for(let h=0;h<12;h++)nx[o+h]=a[h]/n}}
      const F=L.foot,ins=c=>{const x=G.x+(c%G.nx+.5)*G.s,z=G.z+(((c/(G.nx*G.ny))|0)+.5)*G.s;return x>F[0]&&x<F[1]&&z>F[2]&&z<F[3]};// cells inside the outer walls take their light from the room, so windows don't glow through onto the wall beside them
      const skin=c=>{const x=G.x+(c%G.nx+.5)*G.s;return ins(c)&&(x<L.skin[0]||x>L.skin[1])};let ok=valid.slice();for(let c=0;c<N;c++)if(skin(c))ok[c]=0;for(let p=0;p<3;p++){const o2=ok.slice();for(let c=0;c<N;c++){if(ok[c])continue;const i=c%G.nx,j=((c/G.nx)|0)%G.ny,k=(c/(G.nx*G.ny))|0;let n=0;const a=new Float32Array(12);for(const[di,dj,dk]of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const I=i+di,J=j+dj,K=k+dk;if(I<0||J<0||K<0||I>=G.nx||J>=G.ny||K>=G.nz)continue;const e=(K*G.ny+J)*G.nx+I;if(!ok[e]||(ins(c)&&!ins(e)))continue;n++;for(let h=0;h<12;h++)a[h]+=nx[e*12+h]}if(n){for(let h=0;h<12;h++)nx[c*12+h]=a[h]/n;o2[c]=1}}ok=o2}
      cur=nx}
    return cur}
  onmessage=e=>{const m=e.data;if(m.boxes)setup(m);const r=solve(m.light);postMessage({id:m.id,r},[r.buffer])}
};
const S=.25,G={x:-7.6,y:0,z:-3.25,s:S,nx:68,ny:10,nz:26};
export class Bounce{
  constructor(done){this.done=done;this.id=0;this.count=0;this.busy=false;this.next=null;const mk=()=>{const t=new THREE.Data3DTexture(new Uint16Array(G.nx*G.ny*G.nz*4),G.nx,G.ny,G.nz);t.format=THREE.RGBAFormat;t.type=THREE.HalfFloatType;t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t};
    this.tex=[mk(),mk(),mk()];this.u={giR:{value:this.tex[0]},giG:{value:this.tex[1]},giB:{value:this.tex[2]},giMin:{value:new THREE.Vector3(G.x,G.y,G.z)},giSize:{value:new THREE.Vector3(G.nx*S,G.ny*S,G.nz*S)},giCap:{value:1e3},giRef:{value:1},giAdd:{value:0},giVary:{value:1}};
    this.w=new Worker(URL.createObjectURL(new Blob(["("+work.toString()+")()"],{type:"text/javascript"})));
    this.w.onmessage=e=>{this.busy=false;this.load(e.data.r);if(this.next){const n=this.next;this.next=null;this.run(n)}}}
  // merges waiting requests so dragging never queues up work
  run(m){if(this.busy){this.next={...(this.next||{}),...m};return}this.busy=true;this.w.postMessage({id:++this.id,grid:G,...m})}
  load(r){this.count++;this.raw=r;const H=THREE.DataUtils.toHalfFloat,N=G.nx*G.ny*G.nz;let sum=0,n=0;for(let c=0;c<N;c++)for(let m=0;m<3;m++)for(let k=0;k<4;k++)this.tex[m].image.data[c*4+k]=H(Math.max(-6e4,Math.min(6e4,r[c*12+m*4+k])));
    for(let k=6;k<22;k++)for(let i=38;i<56;i++){const c=(k*G.ny+5)*G.nx+i;sum+=.886227*r[c*12+4];n++}this.mean=sum/n;this.tex.forEach(t=>t.needsUpdate=true);this.done(this.mean)}
  // Average light arriving in a box of the flat, half a metre to two metres up: [red, green, blue]
  average(x1,z1,x2,z2){const s=[0,0,0];let n=0;if(!this.raw)return null;for(let k=0;k<G.nz;k++)for(let i=0;i<G.nx;i++){const x=G.x+(i+.5)*S,z=G.z+(k+.5)*S;if(x<x1+.15||x>x2-.15||z<z1+.15||z>z2-.15)continue;for(let j=2;j<8;j++){const o=((k*G.ny+j)*G.nx+i)*12;if(this.raw[o+4]<1e-4)continue;n++;for(let m=0;m<3;m++)s[m]+=.886227*this.raw[o+m*4]}}return n?s.map(v=>v/n):null}
  // Teaches a material to use the bounced light in place of flat ambient light
  apply(mat){const u=this.u;mat.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vGiP;").replace("#include <project_vertex>","#include <project_vertex>\nvGiP=(modelMatrix*vec4(transformed,1.)).xyz;");
      s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vGiP;uniform highp sampler3D giR,giG,giB;uniform float giVary;uniform vec3 giMin,giSize;uniform float giCap,giRef,giAdd;
vec3 giE(vec3 p,vec3 n){vec3 q=clamp((p+n*.17-giMin)/giSize,vec3(.008,.055,.02),vec3(.992,.945,.98));vec4 b=vec4(.886227,1.023328*n);vec4 r=texture(giR,q),g=texture(giG,q),l=texture(giB,q);vec3 e=vec3(dot(r,b),dot(g,b),dot(l,b)),a=vec3(r.x,g.x,l.x)*.886227;// never fully black, except where nearly all the light comes from behind the surface: a wall beside a window stays as dark as the wall
float back=-dot(n,vec3(r.y+g.y+l.y,r.z+g.z+l.z,r.w+g.w+l.w))*1.023328/max(2.*(a.x+a.y+a.z),1e-4);return min(max(e,a*mix(.34,.05,smoothstep(.12,.5,back))),vec3(giCap))+giAdd;}`)
      // slow, faint unevenness, so a big wall or floor isn't one flat colour
      .replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
{vec3 q=vGiP*1.7;float n=sin(q.x+1.3*sin(q.z*1.1+q.y))*sin(q.y*1.2+1.1*sin(q.x*.9))*.5+sin(q.z*2.3+q.x*1.9+sin(q.y*3.1))*.25+sin(q.x*5.3-q.y*4.7+q.z*6.1)*.12;diffuseColor.rgb*=1.+giVary*n*.045;roughnessFactor=clamp(roughnessFactor*(1.+giVary*n*.16),.04,1.);}`)
      .replace("#include <lights_fragment_maps>",THREE.ShaderChunk.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );","vec3 giN=normalize((vec4(geometryNormal,0.)*viewMatrix).xyz);vec3 giV=giE(vGiP,giN);iblIrradiance+=giV;")+"\n#if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)\nradiance*=clamp(dot(giV,vec3(.3,.6,.1))/giRef,.02,2.2);\n#endif\n")};mat.customProgramCacheKey=()=>"gi3";return mat}
}
