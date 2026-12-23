// Real view: ready-rendered 360 pictures shown in place of the live 3D while you stand at a "spot".
//
// How it fits together
//   - pano/spots.json lists the standing spots and which layouts and light were rendered for each.
//   - The picture only shows while the furniture, doors and light are exactly what was rendered (see check()).
//   - Standing on a spot, the picture is drawn by view direction alone, so it covers the live 3D to the pixel.
//   - Walking between two spots, each picture is projected from its own spot onto the live 3D's surfaces, so real
//     pixels carry through the move. A small distance map per spot says which surfaces that spot could see;
//     anything neither spot could see keeps its live 3D colour.
//   - Pictures load small first, then sharp. Only one or two sharp pictures are kept in graphics memory at a time.
import * as THREE from "three";

const FADE_IN = .35, FADE_OUT = .22, SHARPEN = .3;   // seconds
const AT_SPOT = .012;                                // metres: closer than this counts as standing on the spot
const CARRY = 5.5;                                   // metres: walks up to this long stay in the real pictures all the way
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
const approach = (v, to, step) => v < to ? Math.min(to, v + step) : Math.max(to, v - step);

// Direction to picture: the centre of the image looks along +x, turning right (towards +z) moves right in the image.
// The live 3D's film finish: contrast and saturation fitted to the made photos, and the room's white balance (wb), which
// fades out in the very brightest parts. Written as shader code because the tone maps below must see the live 3D exactly
// as the screen shows it.
export const GRADE = `
vec3 grade(vec3 c,vec3 wb){c=clamp(c,0.,1.);float l=dot(c,vec3(.3,.6,.1));c=clamp(l+(c-l)*1.23,0.,1.);c+=(c*c*(3.-2.*c)-c)*.41;l=dot(c,vec3(.3,.6,.1));
return clamp(c*(1.+(wb-1.)*(1.-.6*smoothstep(.85,1.,l))),0.,1.);}
`;

const LOOKUP = `
vec2 panoUV(vec3 d){d=normalize(d);return vec2(.5+atan(d.z,d.x)*.15915494,.5-asin(clamp(d.y,-1.,1.))*.31830989);}`;

// Fills the screen by view direction. Four samples per pixel keep fine detail steady as you turn.
const screenShader = {
  uniforms: { texA: { value: null }, texB: { value: null }, camA: { value: new THREE.Matrix4() }, camB: { value: new THREE.Matrix4() }, mixAB: { value: 0 }, alpha: { value: 1 }, px: { value: new THREE.Vector2() } },
  vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,1.,1.);}`,
  fragmentShader: `precision highp float;varying vec2 p;uniform sampler2D texA,texB;uniform mat4 camA,camB;uniform float mixAB,alpha;uniform vec2 px;${LOOKUP}
vec3 at(sampler2D t,mat4 m,vec2 q){vec4 w=m*vec4(q,0.,0.);return textureLod(t,panoUV(vec3(m[2].xyz)+w.xyz),0.).rgb;}
vec3 soft(sampler2D t,mat4 m){return .25*(at(t,m,p+px*vec2(.25,.75))+at(t,m,p+px*vec2(-.75,.25))+at(t,m,p+px*vec2(-.25,-.75))+at(t,m,p+px*vec2(.75,-.25)));}
void main(){vec3 c=mixAB<1.?soft(texA,camA):vec3(0.);if(mixAB>0.)c=mix(c,soft(texB,camB),mixAB);gl_FragColor=vec4(c,alpha);}`
};

// Paints the live 3D's surfaces with the pictures, each projected from the place it was taken.
// Where neither spot could see, the live 3D shows, tinted to the pictures' light and colour (tone maps, see toneShader).
const projectShader = {
  uniforms: { texA: { value: null }, texB: { value: null }, seenA: { value: null }, seenB: { value: null }, toneA: { value: null }, toneB: { value: null }, live: { value: null }, size: { value: new THREE.Vector2() }, eyeA: { value: new THREE.Vector3() }, eyeB: { value: new THREE.Vector3() }, useA: { value: 0 }, useB: { value: 0 }, mixAB: { value: 0 }, alpha: { value: 1 } },
  vertexShader: `varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
  fragmentShader: `precision highp float;varying vec3 w;uniform sampler2D texA,texB,toneA,toneB,live;uniform samplerCube seenA,seenB;uniform vec3 eyeA,eyeB;uniform vec2 size;uniform float useA,useB,mixAB,alpha;${LOOKUP}
// 1 where the spot could see this surface, 0 where something stood in the way. Looks a little to each side too, so the
// edge of a chair never leaves its outline on the wall behind
float sees(samplerCube m,vec3 d){float r=length(d),b=.04+r*r*.005;vec3 n=d/r,s=normalize(abs(n.y)<.9?vec3(-n.z,0.,n.x):vec3(1.,0.,0.))*.006,t=cross(n,s);
vec4 z=vec4(textureCube(m,n+s).r,textureCube(m,n-s).r,textureCube(m,n+t).r,textureCube(m,n-t).r);z=mix(z,vec4(1e3),vec4(lessThanEqual(z,vec4(0.))));
vec4 v=1.-smoothstep(vec4(b),vec4(b*2.),r-z);return min(min(v.x,v.y),min(v.z,v.w));}
void main(){vec3 a=w-eyeA,b=w-eyeB;float va=useA>0.?sees(seenA,a)*useA:0.,vb=useB>0.?sees(seenB,b)*useB:0.;
// lean towards the picture taken closer to this surface, but always end on the one we're arriving at
float q=clamp(dot(a,a)/max(dot(b,b),.01),.05,20.),m=mixAB*q/(mixAB*q+1.-mixAB+1e-5),ka=va*(1.-m)+1e-4*va,kb=vb*m+1e-4*vb;
vec3 c=(textureLod(texA,panoUV(a),0.).rgb*ka+textureLod(texB,panoUV(b),0.).rgb*kb)/max(ka+kb,1e-6),l=textureLod(live,gl_FragCoord.xy/size,0.).rgb;
vec3 g=mix(useA>0.?textureLod(toneA,panoUV(a),0.).rgb:vec3(1.),useB>0.?textureLod(toneB,panoUV(b),0.).rgb:vec3(1.),useA>0.?mixAB:1.);
gl_FragColor=vec4(mix(l,mix(l*mix(vec3(1.),g,max(useA,useB)),c,max(va,vb)),alpha),1.);}`
};

// How the picture's light and colour differ from the live 3D's, as a small blurred map of multipliers in every direction.
// Bright surfaces count for more, or a black TV would darken the wall beside it
const toneShader = {
  uniforms: { pic: { value: null }, cube: { value: null }, exposure: { value: 1 }, wb: { value: new THREE.Vector3(1, 1, 1) } },
  vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `precision highp float;varying vec2 v;uniform sampler2D pic;uniform samplerCube cube;uniform float exposure;uniform vec3 wb;
#define toneMappingExposure exposure
AGX
${GRADE}${LOOKUP}
void main(){float a=(v.x-.5)*6.2831853,b=(.5-v.y)*3.14159265;vec3 n=vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b)),s=normalize(vec3(-n.z,0.,n.x)+1e-5),t=cross(n,s),p=vec3(0.),l=vec3(0.);
for(int i=0;i<48;i++){float r=sqrt((float(i)+.5)/48.)*.3,k=float(i)*2.399963;vec3 d=normalize(n+(s*cos(k)+t*sin(k))*r);vec3 e=grade(pow(clamp(AgX(textureCube(cube,d).rgb),0.,1.),vec3(.4545)),wb);float w=.02+dot(e,e);p+=w*textureLod(pic,panoUV(d),0.).rgb;l+=w*e;}
gl_FragColor=vec4(clamp((p+.3)/(l+.3),.45,1.9),1.);}`
};

const distanceShader = {
  uniforms: { eye: { value: new THREE.Vector3() } },
  vertexShader: projectShader.vertexShader,
  fragmentShader: `precision highp float;varying vec3 w;uniform vec3 eye;void main(){gl_FragColor=vec4(length(w-eye),0.,0.,1.);}`
};

// A thin line round the chosen piece: finds the edge of a black and white mask
const outlineShader = {
  uniforms: { mask: { value: null }, px: { value: new THREE.Vector2() }, color: { value: new THREE.Vector3(.184, .42, .341) } },
  vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `varying vec2 v;uniform sampler2D mask;uniform vec2 px;uniform vec3 color;
float ring(float r){float hi=0.,lo=1.;for(int i=0;i<12;i++){float a=float(i)*.5235988;float m=texture2D(mask,v+vec2(cos(a),sin(a))*r*px).r;hi=max(hi,m);lo=min(lo,m);}return hi-lo;}
void main(){float a=ring(1.6),b=ring(3.4);gl_FragColor=vec4(mix(vec3(1.),color,smoothstep(.2,.8,a)),max(a,b*.95));}`
};

// The renderer's own film curve, lifted out so the tone map sees the live 3D as the screen shows it
const agx = () => THREE.ShaderChunk.tonemapping_pars_fragment.replace("uniform float toneMappingExposure;", "").replace(/#ifndef saturate[\s\S]*?#endif/, "").replace(/\bsaturate\(/g, "sat1(").replace(/^/, "#define sat1(a) clamp(a,0.,1.)\n") + "\nvec3 AgX(vec3 c){return AgXToneMapping(c);}";
const material = (s, o) => new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(s.uniforms), vertexShader: s.vertexShader, fragmentShader: s.fragmentShader, toneMapped: false, ...o });
const quad = (mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); m.frustumCulled = false; return m };

export class RealView {
  // host: { R, scene, cam, base, hidden(): objects to leave out of depth work, state(): what the flat looks like now, redraw() }
  constructor(host) {
    this.host = host;
    this.spots = []; this.lights = {}; this.ready = false;
    this.fade = 0; this.a = null; this.b = null; this.mix = 0;      // what is on screen: picture a, turning into picture b
    this.trip = null; this.shown = null; this.now = { ok: false, why: null };
    this.pictures = new Map(); this.seen = new Map(); this.queue = []; this.loading = 0;
    this.onFoot = false; this.jump = false; this.warm = false;
    this.held = false; this.debug = null;                           // checks only: debug 0..1 holds the blend (.5 shows both at once)
    const caps = host.R.capabilities.maxTextureSize, phone = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700, memory = navigator.deviceMemory || 8;
    this.maxWide = phone || memory < 8 ? Math.min(4096, caps) : Math.min(8192, caps);
    this.keepSmall = phone ? 5 : 9; this.keepSharp = this.maxWide > 4096 ? 1 : 2;   // 8192 wide is 134 MB, 4096 is 34 MB
    this.saver = !!navigator.connection?.saveData;

    this.screen = quad(material(screenShader, { transparent: true, depthWrite: false }));
    this.project = material(projectShader, { side: THREE.DoubleSide });
    this.distance = material(distanceShader, { side: THREE.DoubleSide });
    this.depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    this.black = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide, toneMapped: false });
    this.white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false });
    this.outline = quad(material(outlineShader, { transparent: true, depthTest: false, depthWrite: false }));
    this.dot = new THREE.Mesh(new THREE.RingGeometry(.14, .185, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, depthWrite: false, toneMapped: false }));
    this.dot.rotation.x = -Math.PI / 2;
    this.blankCube = new THREE.WebGLCubeRenderTarget(1);
    this.toner = quad(material({ ...toneShader, fragmentShader: toneShader.fragmentShader.replace("AGX", agx()) }, { depthTest: false, depthWrite: false }));
    this.under = quad(material({ uniforms: { t: { value: null } }, vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`, fragmentShader: `varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,1.);}` }, { depthTest: false, depthWrite: false }));
    // If the browser drops the graphics memory (phones do this in the background), fetch the pictures again
    host.R.domElement.addEventListener("webglcontextrestored", () => { this.pictures.clear(); this.seen.clear(); this.a = this.b = null; this.fade = 0; host.redraw() });
  }

  /* ---------- What has been rendered ---------- */
  async load() {
    try {
      const r = await fetch(this.host.base + "spots.json"); if (!r.ok) return;
      const j = await r.json(), list = Array.isArray(j) ? j : j.spots || [];
      this.eye = j.eye || 1.6; this.lights = j.lights || { midday: { month: 1, hour: 13 } }; this.mainLight = Object.keys(this.lights)[0];
      this.doors = j.doors || ["bed1", "bed2", "living"];
      this.spots = list.map(s => { const p = s.position || [s.x, s.y ?? this.eye, s.z]; return { id: String(s.id ?? s.name), name: s.name, x: +p[0], y: +(p[1] ?? this.eye), z: +p[2], yaw: s.yaw, pitch: s.pitch, doors: s.doors || this.doors, layouts: s.layouts || ["a"], lights: s.lights || [this.mainLight] } })
        .filter(s => Number.isFinite(s.x + s.y + s.z) && /^[\w-]+$/.test(s.id));
      this.ready = this.spots.length > 0; this.host.redraw();
    } catch (e) { /* no pictures yet: the live 3D carries on alone */ }
  }

  // Is the flat, right now, what was photographed? If not, why not: "furniture", "door" or "light".
  // Door openings that happened by themselves while walking are put back by the planner before this matters.
  check(spot) {
    const s = this.host.state();
    if (!this.ready) return { ok: false, why: null };
    const has = l => this.spots.some(q => q.layouts.includes(l));
    const layout = s.matches.find(has);
    if (!layout) return { ok: false, why: has(s.layout) ? "furniture" : null };
    const light = Object.keys(this.lights).find(k => +this.lights[k].month === s.month && Math.abs(this.lights[k].hour - s.hour) < .26 && this.spots.some(q => q.lights.includes(k)));
    if (!light) return { ok: false, why: "light", layout };
    const doors = (spot || this.shown)?.doors || this.doors;
    if (s.doors.some(d => d.open !== doors.includes(d.id))) return { ok: false, why: "door", layout, light, doors };
    return { ok: true, why: null, layout, light, doors };
  }
  usable(spot, now = this.now) { return !!now.layout && !!now.light && spot.layouts.includes(now.layout) && spot.lights.includes(now.light) && !this.dead(spot, now) }
  dead(spot, now) { const s = this.pictures.get(this.key(spot, "s", now)), f = this.pictures.get(this.key(spot, "f", now)); return s?.state === "missing" && f?.state === "missing" }

  // The spot a click should take you to, or null to walk to the exact place in live 3D
  target(x, z, clear) {
    if (!this.now.layout || !this.now.light || this.now.why === "light" || this.now.why === "furniture") return null;
    const p = this.host.cam.position, here = this.at(), dist = s => Math.hypot(s.x - x, s.z - z);
    let best = null, bd = 2.6;
    for (const s of this.spots) {
      if (s === here || !this.usable(s) || dist(s) >= bd || !clear(s.x, s.z, x, z)) continue;
      // standing on the nearest spot already: only leave for one that lies the way you pointed
      if (here && dist(here) < dist(s)) { const a = Math.atan2(z - p.z, x - p.x), b = Math.atan2(s.z - p.z, s.x - p.x); if (Math.cos(a - b) < .7) continue }
      best = s; bd = dist(s);
    }
    return best;
  }
  nearest(x, z, within = 1e9, clear = () => true) { let b = null, d = within; for (const s of this.spots) { const q = Math.hypot(s.x - x, s.z - z); if (q < d && this.usable(s) && clear(s.x, s.z, x, z)) { b = s; d = q } } return b }
  at() { const p = this.host.cam.position; return this.spots.find(s => Math.hypot(s.x - p.x, s.y - p.y, s.z - p.z) < AT_SPOT) || null }

  // The spot whose picture is on screen now, which the next walk sets off from
  standing() { return this.fade > .5 ? (this.b && this.mix > .5 ? this.b : this.a)?.spot || null : this.at() }

  /* ---------- Loading ---------- */
  // At opening time: the spot nearest the usual starting place, with its small picture asked for at once
  first(x, z) { this.now = this.check(this.nearest0(x, z)); if (!this.now.ok) return null; const s = this.nearest(x, z, 1.6); if (s) this.want(s, "s", true); return s }
  nearest0(x, z) { return [...this.spots].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] }
  // Before the 3D exists: fetch this spot's small picture and have it ready to paint. The planner has checked it may be shown
  async peek(s) { this.now = { ok: true, why: null, layout: "a", light: this.mainLight, doors: s.doors }; this.want(s, "s", true); await this.arrived(s); const pic = this.best(s); if (!pic) return false; this.a = { spot: s, pic }; this.fade = 1; this.shown = s; return true }
  // Resolves true when that small picture is here, false if it can't be had
  arrived(s) { const k = this.key(s, "s"); return new Promise(r => { const t = setInterval(() => { const p = this.pictures.get(k); if (!p || p.state === "missing") { clearInterval(t); r(false) } else if (p.state === "decoded" || p.state === "ready") { clearInterval(t); while (p.state === "decoded" && this.upload(true)); r(true) } }, 20) }) }
  key(spot, size, now = this.now) { return `${now.layout}/${spot.id}/${now.light}/${size}` }
  files(spot, size, now) {
    const stem = `${this.host.base}${now.layout}/${spot.id}${now.light === this.mainLight ? "" : "-" + now.light}`;
    return size === "s" ? [stem + "-s.webp"] : this.maxWide <= 4096 ? [stem + "-m.webp", stem + ".webp"] : [stem + ".webp", stem + "-m.webp"];
  }
  // Resolves true once a spot has something to show
  async fetchNow(s) { if (this.best(s)) return true; if (!this.usable(s)) return false; this.want(s, "s", true); return this.arrived(s) }
  // The best picture we hold for a spot
  best(spot) { for (const z of ["f", "s"]) { const p = this.pictures.get(this.key(spot, z)); if (p?.state === "ready") { p.used = performance.now(); return p } } return null }
  want(spot, size, urgent) {
    const k = this.key(spot, size), had = this.pictures.get(k); if (had?.state === "missing" && had.again && performance.now() > had.again) this.pictures.delete(k);
    if (this.pictures.has(k) || (size === "f" && this.saver)) return;
    const p = { k, state: "waiting", spot, size, urls: this.files(spot, size, this.now), used: performance.now() };
    this.pictures.set(k, p); urgent ? this.queue.unshift(p) : this.queue.push(p); this.pump();
  }
  // One at a time, plus one more for anything urgent, so a slow connection serves the current spot first
  pump() { while (this.queue.length && this.loading < 2) { const p = this.queue.shift(); if (p.state !== "waiting") continue; if (!p.k.startsWith(this.now.layout + "/")) { this.pictures.delete(p.k); continue } this.loading++; this.fetch(p).finally(() => { this.loading--; this.pump() }) } }
  async fetch(p) {
    p.state = "loading";
    for (const url of p.urls) try {
      const r = await fetch(url, { priority: p.size === "s" ? "high" : "low" });
      if (!r.ok || !/image/.test(r.headers.get("content-type") || "")) continue;
      const opts = { premultiplyAlpha: "none", colorSpaceConversion: "none" };
      let bmp = await createImageBitmap(await r.blob(), opts);
      const cap = p.size === "s" ? 2048 : this.maxWide;
      if (bmp.width > cap) { const small = await createImageBitmap(bmp, { ...opts, resizeWidth: cap, resizeHeight: Math.round(cap / 2), resizeQuality: "high" }); bmp.close(); bmp = small }
      if (p.state === "dropped") { bmp.close(); return }
      const t = new THREE.Texture(bmp); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
      p.wide = bmp.width; p.tex = t; p.bmp = bmp; p.state = "decoded"; this.host.redraw(); return;
    } catch (e) { p.again = performance.now() + 15000 /* the connection dropped, or a bad file: try the next size, then once more later */ }
    p.state = "missing"; this.host.redraw();
  }
  // Sending a big picture to the graphics chip takes a moment, so it waits until nothing is moving
  upload(still) {
    for (const p of this.pictures.values()) if (p.state === "decoded" && (still || p.size === "s")) {
      this.host.R.initTexture(p.tex); p.bmp.close(); p.bmp = null; p.state = "ready"; p.used = performance.now(); this.trim(); return true;
    }
    return false;
  }
  drop(p) { p.tex?.dispose(); p.bmp?.close(); p.state = "dropped"; this.pictures.delete(p.k) }
  trim() {
    const on = new Set([this.a?.pic, this.b?.pic]);
    const old = z => [...this.pictures.values()].filter(p => p.size === z && p.state === "ready" && !on.has(p)).sort((a, b) => a.used - b.used);
    const s = old("s"); while (s.length > this.keepSmall) this.drop(s.shift());
    const f = old("f"), held = [...on].filter(p => p?.size === "f").length; while (f.length + held > this.keepSharp && f.length) this.drop(f.shift());
  }

  // What a spot can see: a small map of distances in every direction, made from the live 3D, with the tone map beside it
  look(spot, make) {
    const k = this.now.layout + "/" + spot.id; let m = this.seen.get(k);
    if (m || !make) return m;
    const { R, scene } = this.host, from = (rt, far) => { const c = new THREE.CubeCamera(.05, far, rt); c.position.set(spot.x, spot.y, spot.z); return c };
    const far = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, format: THREE.RedFormat, generateMipmaps: false }), clear = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha();
    this.distance.uniforms.eye.value.set(spot.x, spot.y, spot.z); R.setClearColor(0, 0); this.bare(this.distance, () => from(far, 60).update(R, scene)); R.setClearColor(clear, ca);
    const pic = this.best(spot), small = new THREE.WebGLCubeRenderTarget(64, { type: THREE.HalfFloatType }), tone = new THREE.WebGLRenderTarget(64, 32, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping });
    from(small, 140).update(R, scene); const u = this.toner.material.uniforms; u.pic.value = pic.tex; u.cube.value = small.texture; const eye = this.host.eyeAt(spot.x, spot.z); u.exposure.value = eye.exposure; u.wb.value.fromArray(eye.wb);
    R.setRenderTarget(tone); R.render(this.toner, this.host.cam); R.setRenderTarget(null); small.dispose();
    m = { far, tone, dispose() { far.dispose(); tone.dispose() } };
    if (this.seen.size > 11) { const [ok, ov] = this.seen.entries().next().value; ov.dispose(); this.seen.delete(ok) }
    this.seen.set(k, m); return m;
  }
  forgetSeen() { this.seen.forEach(m => m.dispose()); this.seen.clear() }
  // Draws only the solid parts of the flat, all in one material. Mirrors are drawn as plain surfaces: left alone, each would
  // render the whole room again, and in the wrong material
  bare(mat, draw) {
    const { R, scene } = this.host, off = this.host.hidden(), was = off.map(o => o.visible), bg = scene.background, auto = R.autoClear;
    if (!this.mirrors) { this.mirrors = []; scene.traverse(o => { if (o.isReflector || o.getRenderTarget) this.mirrors.push(o) }) } const draws = this.mirrors.map(o => o.onBeforeRender); this.mirrors.forEach(o => o.onBeforeRender = () => {});
    off.forEach(o => o.visible = false); scene.background = null; scene.overrideMaterial = mat; draw(); scene.overrideMaterial = null; this.mirrors.forEach((o, i) => o.onBeforeRender = draws[i]); scene.background = bg; off.forEach((o, i) => o.visible = was[i]); R.autoClear = auto;
  }

  /* ---------- Each frame ---------- */
  // go: { from, to, len } while walking to a spot. moving: anything is in motion. Returns true if another frame is needed.
  setTrip(from, to, len) { this.trip = to ? { from, to, len } : null }
  frame(dt, f) {
    if (this.held) f = { ...f, walking: true, moving: true };        // checks: a walk frozen part-way
    if (f.walking || !f.active) this.jump = false;
    const trip = f.walking ? this.trip : null, here = f.active && !trip ? this.at() : null;
    const before = this.now.layout + "/" + this.now.light + "/" + this.now.ok;
    this.now = this.check(trip ? trip.to : here); if (before !== this.now.layout + "/" + this.now.light + "/" + this.now.ok && this.now.layout !== this.seenFor) { this.forgetSeen(); this.seenFor = this.now.layout }
    if (!f.walking) this.trip = null;
    const ok = this.now.ok && f.active && !f.busy; let want = 0, live = false;
    const pic = s => { const p = s && this.usable(s) && this.best(s); return p ? { spot: s, pic: p } : null };

    if (trip && f.active) {
      // On the way: picture a fades into picture b as you cover the ground
      const p = this.host.cam.position, dA = trip.from ? Math.hypot(p.x - trip.from.x, p.z - trip.from.z) : 1e9, dB = Math.hypot(p.x - trip.to.x, p.z - trip.to.z);
      if (this.usable(trip.to)) this.want(trip.to, "s", true);
      const a = this.a && this.a.spot === trip.from ? this.a : pic(trip.from), b = !this.look(trip.to) ? null : this.b && this.b.spot === trip.to ? this.b : pic(trip.to);
      const near = d => trip.len <= CARRY && a && b ? 1 : 1 - smooth(1.1, 2.3, d);
      this.a = a || b; this.b = a ? b : null; this.mix = a && b ? smooth(.15, .85, dA / (dA + dB + 1e-6)) : 0;
      this.useA = a ? near(dA) : near(dB); this.useB = b ? near(dB) : 0; want = ok && this.a ? 1 : 0; live = true; this.onFoot = true;
    } else if (here && this.usable(here)) {
      this.want(here, "s", true); const best = pic(here);
      if (best) {
        if (this.b && this.b.spot === here && this.mix > .5) { this.a = this.b; this.b = null; this.mix = 0 }
        // Walked here in live 3D because this spot's picture came late: start from live, not from the old picture
        if (this.onFoot && this.a && this.a.spot !== here) { this.a = this.b = null; this.fade = 0 }
        this.onFoot = false;
        // Jumped here from another picture (reduced motion): hold the old view still and dissolve
        if (this.a && this.a.spot !== here && this.fade === 1 && this.a.pic.state === "ready" && !this.jump) { this.b = best; this.mix = 0; this.jump = true }
        if (this.jump) { this.mix = approach(this.mix, 1, dt / FADE_IN); live = true; if (this.mix >= 1 || !this.b || this.b.spot !== here) { this.a = best; this.b = null; this.mix = 0; this.jump = false } }
        else if (!this.a || this.a.spot !== here || this.a.pic.state !== "ready") { this.a = best; this.b = null; this.mix = 0 }
        else if (this.a.pic !== best.pic) { if (this.b?.pic !== best.pic) { this.b = best; this.mix = 0 } this.mix = approach(this.mix, 1, dt / SHARPEN); live = true; if (this.mix >= 1) { this.a = this.b; this.b = null; this.mix = 0; this.trim() } }
        else { this.b = null; this.mix = 0 }
        want = ok ? 1 : 0; this.shown = here;
      } else if (this.a && this.a.spot !== here) { this.a = this.b = null; this.fade = 0 }
      if (ok && f.lit) {
        this.want(here, "f", false);
        // Once this spot is up, get the ones you might walk to next
        if (this.fade === 1) [...this.spots].filter(s => s !== here && this.usable(s)).sort((p, q) => Math.hypot(p.x - here.x, p.z - here.z) - Math.hypot(q.x - here.x, q.z - here.z)).slice(0, this.saver ? 1 : 4).forEach(s => this.want(s, "s", false));
      }
    } else { this.useA = 1; this.useB = 0; this.mix = 0; this.b = null; if (f.hold && ok && this.a) want = 1 }   // walked off by hand: let go of the last picture. Gliding to a photo: keep it

    if (this.upload(!f.moving)) live = true;
    const old = this.fade; this.fade = this.debug !== null && this.a ? this.debug : approach(this.fade, want, dt / (want ? FADE_IN : f.busy ? FADE_OUT / 2 : FADE_OUT));
    if (this.fade === 0 && !want && !trip) { this.a = this.b = null; this.trim() }
    // Quiet moment on a spot: work out what it, then its neighbours, can see
    if (this.fade === 1 && !f.moving && !trip && here && ok && f.lit) { const s = [here, ...this.spots.filter(q => this.usable(q) && this.best(q)).sort((p, q) => Math.hypot(p.x - here.x, p.z - here.z) - Math.hypot(q.x - here.x, q.z - here.z)).slice(0, 5)].find(q => this.best(q) && !this.look(q)); if (s) { this.look(s, true); live = true } else if (!this.warm) { this.warm = live = true; this.practise() } }
    return live || this.fade !== old || (want && this.fade < 1 && this.debug === null);
  }
  // Draws the walking view once into a single pixel, so its first real use doesn't stutter
  practise() {
    const { R, scene, cam } = this.host, u = this.project.uniforms, m = this.look(this.a.spot), s = R.getSize(new THREE.Vector2());
    u.texA.value = u.texB.value = u.live.value = this.a.pic.tex; u.seenA.value = u.seenB.value = m.far.texture; u.toneA.value = u.toneB.value = m.tone.texture;
    R.setViewport(0, 0, 1, 1); this.bare(this.project, () => R.render(scene, cam)); R.setViewport(0, 0, s.x, s.y);
  }
  // True when the picture covers everything, so the live 3D needn't be drawn at all
  get solid() { return this.fade === 1 && !this.trip && !!this.a && (this.jump || this.at() === this.a.spot) }

  // live: the live 3D's finished frame, needed whenever the picture isn't covering everything
  paint(live) {
    if (!this.a || this.fade <= 0) return;
    const { R, scene, cam } = this.host, on = (this.jump || this.at() === this.a.spot) && !this.trip, k = this.fade * this.fade * (3 - 2 * this.fade), size = R.getDrawingBufferSize(new THREE.Vector2()), s = this.screen.material.uniforms, b = this.b || this.a;
    R.autoClear = false; R.setRenderTarget(null); cam.updateMatrixWorld();
    // ray for each screen corner: columns 0 and 1 step right and up, column 2 points ahead
    const ty = Math.tan(cam.fov * Math.PI / 360), e = cam.matrixWorld.elements, m = s.camB.value.elements, tx = ty * cam.aspect;
    for (let i = 0; i < 3; i++) { m[i] = e[i] * tx; m[4 + i] = e[4 + i] * ty; m[8 + i] = -e[8 + i] } if (!this.jump) s.camA.value.copy(s.camB.value);
    s.texA.value = this.a.pic.tex; s.texB.value = b.pic.tex; s.px.value.set(1 / size.x, 1 / size.y); s.mixAB.value = this.b ? this.mix : 0; s.alpha.value = this.debug !== null ? this.debug : k;
    if (live) { this.under.material.uniforms.t.value = live; R.render(this.under, cam) }
    if (on) R.render(this.screen, cam);
    else {
      // Part-way: repaint the live 3D's surfaces from the pictures
      const u = this.project.uniforms, A = this.look(this.a.spot), B = this.b && this.look(this.b.spot);
      u.live.value = live; u.size.value.copy(size);
      u.texA.value = this.a.pic.tex; u.texB.value = b.pic.tex; u.seenA.value = (A?.far || this.blankCube).texture; u.seenB.value = (B?.far || this.blankCube).texture; u.toneA.value = A?.tone.texture || null; u.toneB.value = B?.tone.texture || null;
      u.eyeA.value.set(this.a.spot.x, this.a.spot.y, this.a.spot.z); u.eyeB.value.set(b.spot.x, b.spot.y, b.spot.z);
      u.useA.value = A ? this.useA ?? 1 : 0; u.useB.value = B ? this.useB ?? 0 : 0; u.mixAB.value = this.b ? this.mix : 0; u.alpha.value = k;
      R.clearDepth(); this.bare(this.project, () => R.render(scene, cam));
    }
    R.autoClear = true;
  }

  // Where a click will take you (dots: [x, z, size]), and a line round the chosen piece, drawn over the picture.
  // Both are tested against the hidden live 3D, so the furniture in the picture covers them properly.
  overlay(dots, chosen) {
    if (!dots.length && !chosen.length) return;
    const { R, scene, cam } = this.host; R.autoClear = false;
    if (dots.length) { R.clearDepth(); this.bare(this.depthOnly, () => R.render(scene, cam)); for (const [x, z, k] of dots) { this.dot.position.set(x, .02, z); this.dot.scale.setScalar(k); this.dot.updateMatrixWorld(); R.render(this.dot, cam) } }
    if (chosen.length) {
      const size = R.getDrawingBufferSize(new THREE.Vector2()); if (!this.mask) this.mask = new THREE.WebGLRenderTarget(4, 4, { samples: 4 });
      if (this.mask.width !== size.x || this.mask.height !== size.y) this.mask.setSize(size.x, size.y);
      R.setRenderTarget(this.mask); const cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(); R.setClearColor(0, 1); R.clear();
      chosen.forEach(m => m.visible = false); this.bare(this.black, () => R.render(scene, cam)); chosen.forEach(m => m.visible = true);
      const rest = scene.children.filter(o => o.visible && !o.isLight && !chosen.includes(o)); rest.forEach(o => o.visible = false); this.bare(this.white, () => { R.autoClear = false; R.render(scene, cam) }); rest.forEach(o => o.visible = true);
      R.setRenderTarget(null); R.setClearColor(cc, ca); const u = this.outline.material.uniforms; u.mask.value = this.mask.texture; const k = R.getPixelRatio(); u.px.value.set(k / size.x, k / size.y); R.autoClear = false; R.render(this.outline, cam);
    }
    R.autoClear = true;
  }
}
