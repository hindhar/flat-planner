// Loads the ready-painted surfaces in tex/. They are drawn by textures.js; rebuild them with bake.html after changing it.
import * as THREE from "three";
const SIZE={bamboo:[2.7,1.12],leather:[.8,.8],reclaimed:[1.9,.9],carved:[1,.5],grain:[1.2,.6],weave:[.16,.16],velvet:[.7,.7],plaster:[1.3,1.3],tile:[1.2,1.2],deck:[.9,.9],brick:[1.8,1.8],granite:[.6,.6]},ONE=["rug","hedge","terrace"];
const man=new THREE.LoadingManager(),ld=new THREE.ImageLoader(),cache={};
export const loaded=new Promise(r=>{man.onLoad=r});
// Surfaces wait at the gate until the opening picture is down, so on a slow line it isn't one of forty downloads
export let openGate;const gate=new Promise(r=>{openGate=r});
const get=(f,srgb,rep)=>{const t=new THREE.Texture(),url="./tex/"+f+".webp";man.itemStart(url);gate.then(()=>ld.load(url,i=>{t.image=i;t.needsUpdate=true;man.itemEnd(url)},undefined,()=>man.itemEnd(url)));t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/rep[0],1/rep[1])}return t};
export const TEX={};
for(const k in SIZE)TEX[k]=()=>cache[k]||(cache[k]={map:get(k+"-c",true,SIZE[k]),normalMap:get(k+"-n",false,SIZE[k]),roughnessMap:get(k+"-r",false,SIZE[k])});
for(const k of ONE)TEX[k]=()=>cache[k]||(cache[k]=get(k,true));
// Resolves when every surface asked for so far has arrived (10 seconds at most)
export const settled=async()=>{const all=()=>Object.values(cache).flatMap(t=>t.isTexture?[t]:Object.values(t));for(let n=0;n<200&&all().some(t=>!t.image);n++)await new Promise(r=>setTimeout(r,50))};
