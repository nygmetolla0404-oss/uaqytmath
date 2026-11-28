// DIGITAL TIME TRAVEL — 3D қозғалтқыш: Қазақстан картасы, уақыт порталдары, 5 көлік, тарихи әлемдер,
// аудиогидпен бірге пайда болатын өлшеу құралдары (сызғыш, транспортир, циркуль, өлшем сызығы, голограмма), жарқырау (bloom).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as MD from './models.js';
import * as AC from './actors.js';
import * as MD2 from './models2.js';
import * as V from './vehicles.js';
import * as MD3 from './models3.js';
import * as SIM from './sims.js';
import { makeBook } from './book.js';
import { GEO } from './geo.js';
import { ERA_COLORS } from './content.js';

// ---------- география ----------
export const LON0 = 67, LAT0 = 48, K = 6, KX = K * Math.cos(48 * Math.PI / 180);
export const KM_PER_UNIT = 111.2 / K;
export const M_PER_HUNIT = 500;
export const TIME_SCALE = 1800; // 1 нақты секунд = 30 ойын минуты
export const proj = (lon, lat) => ({ x: (lon - LON0) * KX, z: -(lat - LAT0) * K });
export const unproj = (x, z) => ({ lon: x / KX + LON0, lat: -z / K + LAT0 });
export function haversine(lon1, lat1, lon2, lat2) { const R = 6371, r = Math.PI / 180; const a = Math.sin((lat2 - lat1) * r / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lon2 - lon1) * r / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(a)); }
export function bearing(lon1, lat1, lon2, lat2) { const r = Math.PI / 180; const y = Math.sin((lon2 - lon1) * r) * Math.cos(lat2 * r); const x = Math.cos(lat1 * r) * Math.sin(lat2 * r) - Math.sin(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lon2 - lon1) * r); return (Math.atan2(y, x) / r + 360) % 360; }
function pip(pt, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, o = 4) { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2; a *= .5; } return s; }
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - ax - t * dx, py - ay - t * dy); }
function ridge(lon, lat, pts, width, amp) { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist(lon, lat, ...pts[i], ...pts[i + 1])); return amp * Math.exp(-(d * d) / (width * width)); }
function rawHeight(lon, lat) {
  let h = .32 + fbm(lon * .35, lat * .35) * .35;
  if (lon < 54 && lat < 48.5) h -= .2;
  const n = fbm(lon * 1.7, lat * 1.7, 5);
  h += ridge(lon, lat, [[74.2, 43.0], [76.0, 43.05], [77.8, 43.0], [79.5, 42.7], [80.2, 42.25]], .32, 7.5) * (.6 + n * .8);
  h += ridge(lon, lat, [[79.5, 42.3], [80.2, 42.2]], .25, 5);
  h += ridge(lon, lat, [[78.6, 45.1], [80.0, 45.25], [81.3, 45.15]], .35, 6) * (.6 + n * .8);
  h += ridge(lon, lat, [[83.6, 49.2], [85.0, 49.4], [86.5, 49.6]], .45, 8) * (.55 + n * .9);
  h += ridge(lon, lat, [[81.6, 47.3], [83.8, 47.3]], .3, 3) * (.6 + n);
  h += ridge(lon, lat, [[68.4, 43.9], [70.4, 42.7]], .3, 2.2) * (.6 + n);
  h += ridge(lon, lat, [[58.5, 50.0], [58.8, 48.0]], .4, 1.1) * (.6 + n);
  h += Math.exp(-((lon - 74) ** 2 + (lat - 49) ** 2) / 6) * 1.4 * (.4 + n);
  h += Math.exp(-((lon - 75.7) ** 2 + (lat - 50.8) ** 2) / .12) * 1.4 * (.5 + n);
  h += Math.exp(-((lon - 70.2) ** 2 + (lat - 53.0) ** 2) / .15) * 1.5 * (.5 + n);
  h += Math.exp(-((lon - 67.0) ** 2 + (lat - 48.6) ** 2) / .5) * 1.2 * (.5 + n);
  return h;
}

// көліктер: жер үстімен / әуемен, жылдамдық км/сағ
export const MOUNTS = {
  horse: { fly: false, v: 45, boost: 65, name: 'Тұлпар' },
  robot: { fly: false, v: 25, boost: 40, name: 'Робот' },
  car: { fly: false, v: 90, boost: 130, name: 'Электрокар' },
  eagle: { fly: true, v: 110, boost: 160, name: 'Бүркіт' },
  drone: { fly: true, v: 70, boost: 100, name: 'Дрон' },
};

function easeOut(t) { return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3); }

export class Engine {
  constructor(canvas, worlds, cb) {
    this.canvas = canvas; this.worlds = worlds; this.cb = cb;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.camera = new THREE.PerspectiveCamera(50, 1, .1, 2200);
    this.pmrem = new THREE.PMREMGenerator(r); this.envTex = this.pmrem.fromScene(new RoomEnvironment(), .04).texture;
    this.clock = new THREE.Clock(); this.t = 0;
    this.keys = {}; this.joy = { x: 0, y: 0 }; this.btn = { up: false, down: false };
    this.mode = 'home'; this.mount = 'horse'; this.paused = false; this.labels = []; this.mixers = []; this.sparks = [];
    this.quality = 'high';
    this.player = { x: 0, z: 0, y: 1, h: 0, speed: 0, vy: 0, km: 0, hours: 0 };
    this.camYaw = 0; this.camPitch = .32; this.camDist = 6;
    this.labelLayer = document.getElementById('labels');
    this.buildMask();
    this.mapScene = new THREE.Scene(); this.buildMap(); this.scene = this.mapScene;
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true; this.controls.maxPolarAngle = 1.35; this.controls.minDistance = 8; this.controls.maxDistance = 260;
    this.camera.position.set(0, 120, 150);
    this.composer = new EffectComposer(r); this.renderPass = new RenderPass(this.mapScene, this.camera); this.composer.addPass(this.renderPass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), .45, .5, 1.25); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
    this.bindInput(); this.resize(); addEventListener('resize', () => this.resize());
    const start = worlds.find(w => w.id === 'embi') || worlds[0]; const p = proj(start.lon, start.lat);
    Object.assign(this.player, { x: p.x - .6, z: p.z + 2.7, h: Math.atan2(.6, -2.7) });
    this.loadHorse();
    r.setAnimationLoop(() => this.frame());
  }
  setQuality(q) { this.quality = q; this.renderer.setPixelRatio(q === 'high' ? Math.min(devicePixelRatio, 1.75) : 1); this.renderer.shadowMap.enabled = q === 'high'; this.resize(); }

  // ---------- маска ----------
  buildMask() {
    const W = 600, H = 330; this.mask = { W, H, a: new Uint8Array(W * H) }; this.bbox = { lon0: 46, lon1: 88, lat0: 40.3, lat1: 55.7 };
    const { lon0, lon1, lat0, lat1 } = this.bbox; const lakes = this.lakeShapes();
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const lon = lon0 + (i + .5) / W * (lon1 - lon0), lat = lat1 - (j + .5) / H * (lat1 - lat0); let v = pip([lon, lat], GEO.border) ? 1 : 0; if (v && lakes.some(f => f(lon, lat))) v = 2; this.mask.a[j * W + i] = v; }
  }
  lakeShapes() {
    return GEO.lakes.map(l => {
      if (l.c) return (lon, lat) => ((lon - l.c[0]) / l.r[0]) ** 2 + ((lat - l.c[1]) / l.r[1]) ** 2 < 1;
      return (lon, lat) => { for (let i = 0; i < l.line.length - 1; i++) { const d = segDist(lon, lat * 1.4, l.line[i][0], l.line[i][1] * 1.4, l.line[i + 1][0], l.line[i + 1][1] * 1.4); if (d < (l.w[i] + l.w[i + 1]) / 2 * 1.4) return true; } return false; };
    });
  }
  maskAt(lon, lat) { const { lon0, lon1, lat0, lat1 } = this.bbox; const { W, H, a } = this.mask; const i = Math.floor((lon - lon0) / (lon1 - lon0) * W), j = Math.floor((lat1 - lat) / (lat1 - lat0) * H); if (i < 0 || j < 0 || i >= W || j >= H) return 0; return a[j * W + i]; }
  heightAt(x, z) { const { lon, lat } = unproj(x, z); const m = this.maskAt(lon, lat); if (!m) return -.2; let h = rawHeight(lon, lat) * this.edgeTaper(x, z); if (m === 2) h = Math.min(h, .12); return h; }
  edgeTaper(x, z) { if (!this.borderXZ) this.borderXZ = GEO.border.map(([lo, la]) => { const p = proj(lo, la); return [p.x, p.z]; }); const b = this.borderXZ; let d = 1e9; for (let i = 0; i < b.length; i++) { const j = (i + 1) % b.length; d = Math.min(d, segDist(x, z, b[i][0], b[i][1], b[j][0], b[j][1])); } return sstep(0, 2.2, d); }

  // ---------- карта ----------
  buildMap() {
    const S = this.mapScene; S.environment = this.envTex; S.fog = new THREE.Fog(0x9fd2ff, 180, 560);
    S.add(this.makeSky());
    S.add(new THREE.HemisphereLight(0xcfe8ff, 0x3a5a2a, .75));
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.4); sun.position.set(-60, 90, 40); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 300 }); sun.shadow.bias = -.0008; S.add(sun, sun.target); this.sun = sun;
    S.add(this.makeOcean()); S.add(this.makeSlab());
    this.terrain = this.makeTerrain(); S.add(this.terrain);
    this.scatterTrees(S); this.makeClouds(S);
    this.makeMathSymbols(S, 30, 98, 20);
    this.placeObjs = [];
    for (const w of this.worlds) {
      const { x, z } = proj(w.lon, w.lat); const y = this.heightAt(x, z);
      const g = this.siteOf(w.site); this.normalize(g, 3.4); g.position.set(x, y, z); S.add(g);
      const col = new THREE.Color(ERA_COLORS[w.era] || '#ffd36b');
      const portal = this.timePortal(col, 1.25); portal.position.set(x + 2.2, y, z + 1.4); portal.rotation.y = .6; S.add(portal);
      const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.85, 64), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, y + .08, z); S.add(ring);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 16, 6, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .28, blending: THREE.AdditiveBlending, depthWrite: false })); beam.position.set(x, y + 8, z); S.add(beam);
      const sp = V.sparkles(60, 2.6, 4, col.getHex()); sp.position.set(x, y, z); S.add(sp); this.sparks.push(sp);
      this.placeObjs.push({ w, x, z, y, g, ring, portal });
      this.addLabel({ kind: w.kind || 'era', world: w, x, z, y: y + 5.5, title: w.short, sub: w.year, color: ERA_COLORS[w.era] });
    }
    for (const c of GEO.cities) { const { x, z } = proj(c.lon, c.lat); const y = this.heightAt(x, z); const g = MD.cityCluster(); g.scale.setScalar(.16); g.position.set(x, y, z); S.add(g); this.addLabel({ kind: 'city', x, z, y: y + 1.8, title: c.name }); }
    const rnd = MD.mulberry(99);
    for (let i = 0; i < 26; i++) { const lon = 50 + rnd() * 34, lat = 42.5 + rnd() * 11; if (this.maskAt(lon, lat) !== 1) continue; const { x, z } = proj(lon, lat); const yu = MD.yurt(.22); yu.position.set(x, this.heightAt(x, z), z); yu.rotation.y = rnd() * 6; S.add(yu); }
    const grid = new THREE.Mesh(new THREE.RingGeometry(150, 151.2, 160), MD.MAT.holoGold()); grid.rotation.x = -Math.PI / 2; grid.position.y = -1; S.add(grid);
    const grid2 = new THREE.Mesh(new THREE.RingGeometry(170, 170.6, 160), MD.MAT.holo()); grid2.rotation.x = -Math.PI / 2; grid2.position.y = -1; S.add(grid2);
    // жеңіл ұшып жүрген дрон-серіктер
    this.mapDrones = []; for (let i = 0; i < 4; i++) { const d = V.drone(); d.scale.setScalar(.7); d.userData.ph = i * 1.6; S.add(d); this.mapDrones.push(d); }
  }
  siteOf(key) { if (key === 'lab') return SIM.labHall(); return MD3.buildSite3(key) || MD2.buildSite(key); }
  normalize(g, size) { g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g); const s = b.getSize(new THREE.Vector3()); const k = size / Math.max(s.x, s.y, s.z); g.scale.multiplyScalar(k); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return k; }
  /** уақыт порталы: алтын сақина + айналған уақыт дискісі */
  timePortal(col, s = 1) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, .16, 16, 80), new THREE.MeshPhysicalMaterial({ color: 0xffc83d, metalness: 1, roughness: .15, clearcoat: 1, emissive: 0x6a4000, emissiveIntensity: .4 })); ring.position.y = 1.9; g.add(ring);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const d = new THREE.Mesh(new THREE.BoxGeometry(.08, .28, .08), new THREE.MeshBasicMaterial({ color: col, toneMapped: false })); d.position.set(Math.cos(a) * 1.82, 1.9 + Math.sin(a) * 1.82, 0); d.rotation.z = a; g.add(d); }
    const disk = new THREE.Mesh(new THREE.CircleGeometry(1.5, 64), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, uniforms: { t: { value: 0 }, c: { value: col } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv - .5; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float t; uniform vec3 c; varying vec2 vU; void main(){ float r = length(vU)*2.; float a = atan(vU.y, vU.x); float sw = sin(a*5. + r*16. - t*4.)*.5+.5; float hands = smoothstep(.04,.0,abs(sin(a - t*.8)))*(1.-r)*1.5; vec3 col = mix(c*1.6, vec3(1.,.95,.8)*1.8, sw*.6) + hands; gl_FragColor = vec4(col, (1.-smoothstep(.8,1.,r))*(.55+sw*.35)); }' }));
    disk.position.y = 1.9; g.add(disk); g.userData.disk = disk;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.2, .3, 8), MD.MAT.marble()); base.position.y = .15; g.add(base);
    g.scale.setScalar(s); return g;
  }
  makeSky() {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color(0x0b3c99) }, mid: { value: new THREE.Color(0x58a8ff) }, bot: { value: new THREE.Color(0xdff2ff) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 top,mid,bot; varying vec3 vP; void main(){ float h=vP.y; vec3 c = h>0.15? mix(mid,top,smoothstep(.15,.8,h)) : mix(bot,mid,smoothstep(-.05,.15,h)); vec3 sd=normalize(vec3(-.5,.6,.35)); float s=pow(max(dot(vP,sd),0.),180.)*1.6+pow(max(dot(vP,sd),0.),8.)*.25; gl_FragColor=vec4(c+vec3(1.,.9,.7)*s,1.); }' });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), m); sky.frustumCulled = false; sky.userData.sky = m; return sky;
  }
  makeOcean() {
    const m = new THREE.ShaderMaterial({ fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 } }]),
      vertexShader: '#include <fog_pars_vertex>\nvarying vec2 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW=w.xz; vec4 mvPosition = viewMatrix*w; gl_Position=projectionMatrix*mvPosition; \n#include <fog_vertex>\n}',
      fragmentShader: '#include <fog_pars_fragment>\nuniform float t; varying vec2 vW; void main(){ float r=length(vW); vec3 deep=vec3(.02,.18,.45), shal=vec3(.08,.45,.8); vec3 c=mix(shal,deep,smoothstep(40.,160.,r)); float w=sin(vW.x*.35+t*1.2)*sin(vW.y*.31-t*.9)+sin((vW.x+vW.y)*.8+t*2.)*.4; c+=vec3(.6,.85,1.)*smoothstep(1.05,1.35,w)*.25; vec2 g=abs(fract(vW/12.)-.5); float grid=smoothstep(.485,.5,max(g.x,g.y)); c+=vec3(.2,.8,1.)*grid*.18*smoothstep(170.,60.,r); gl_FragColor=vec4(c,1.);\n#include <fog_fragment>\n}' });
    this.oceanMat = m; const o = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), m); o.rotation.x = -Math.PI / 2; o.position.y = -1.1; return o;
  }
  makeSlab() {
    const shape = new THREE.Shape(GEO.border.map(([lo, la]) => { const p = proj(lo, la); return new THREE.Vector2(p.x, -p.z); }));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 2.6, bevelEnabled: true, bevelThickness: .35, bevelSize: .35, bevelSegments: 3, curveSegments: 1 }); geo.rotateX(-Math.PI / 2); geo.translate(0, -3.05, 0);
    const side = new THREE.MeshStandardMaterial({ color: 0xffc23a, metalness: .9, roughness: .25, emissive: 0x5a3500, emissiveIntensity: .45 }); const cap = new THREE.MeshStandardMaterial({ color: 0x6b5a3a, roughness: .9 });
    const m = new THREE.Mesh(geo, [cap, side]); m.receiveShadow = true; return m;
  }
  makeTerrain() {
    const { lon0, lon1, lat0, lat1 } = this.bbox; const a = proj(lon0, lat1), b = proj(lon1, lat0); const w = b.x - a.x, d = b.z - a.z;
    const geo = new THREE.PlaneGeometry(w, d, 360, 200); geo.rotateX(-Math.PI / 2); geo.translate(a.x + w / 2, 0, a.z + d / 2);
    const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, Math.max(-.15, this.heightAt(pos.getX(i), pos.getZ(i)))); geo.computeVertexNormals();
    const tex = this.makeLandTexture(); tex.anisotropy = 8;
    const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .5, roughness: .92 });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWY; varying vec2 vWXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 qw = modelMatrix*vec4(transformed,1.); vWY = qw.y; vWXZ = qw.xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWY; varying vec2 vWXZ;').replace('#include <map_fragment>', `#include <map_fragment>
        float nz = sin(vWXZ.x*2.3)*sin(vWXZ.y*2.7)*.35;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36,.34,.32), smoothstep(2.6, 4.0, vWY + nz) * .85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.96,.98,1.), smoothstep(4.6, 5.6, vWY + nz));`);
    };
    const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true; mesh.castShadow = true; return mesh;
  }
  makeLandTexture() {
    const W = 1600, H = Math.round(W * (15.4 / 42) * (K / KX)); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const { lon0, lon1, lat0, lat1 } = this.bbox; const img = g.createImageData(W, H); const D = img.data;
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const GREEN = [70, 132, 52], YEL = [168, 168, 82], DES = [222, 196, 138], FOR = [42, 102, 46], BEI = [226, 212, 184], FOOT = [86, 148, 66];
    for (let j = 0; j < H; j++) { const lat = lat1 - j / H * (lat1 - lat0); for (let i = 0; i < W; i++) { const lon = lon0 + i / W * (lon1 - lon0);
      const n = fbm(lon * 1.3, lat * 1.3, 4), n2 = vnoise(lon * 9, lat * 9);
      let col = mix(YEL, GREEN, sstep(49.3 + n, 52.5, lat)); col = mix(col, FOR, sstep(53.2, 55, lat + n * .8) * .7);
      const des = sstep(47.2, 44.8, lat + (n - .5) * 1.6) * (lon < 76 ? 1 : sstep(79, 76, lon)); col = mix(col, DES, des);
      col = mix(col, BEI, sstep(56, 54, lon) * sstep(46, 44.5, lat)); col = mix(col, FOOT, sstep(44.6, 43.6, lat) * sstep(73.5, 75, lon) + sstep(47.5, 49, lon > 82 ? lat : 0) * .8);
      const k = .86 + n * .22 + n2 * .08, o = (j * W + i) * 4; D[o] = col[0] * k; D[o + 1] = col[1] * k; D[o + 2] = col[2] * k; D[o + 3] = 255; } }
    g.putImageData(img, 0, 0);
    const P = (lon, lat) => [(lon - lon0) / (lon1 - lon0) * W, (lat1 - lat) / (lat1 - lat0) * H]; const sx = W / (lon1 - lon0), sy = H / (lat1 - lat0);
    g.strokeStyle = '#2f8fe0'; g.lineCap = g.lineJoin = 'round';
    for (const r of GEO.rivers) { g.lineWidth = 3; g.beginPath(); r.line.forEach((pt, i) => { const [x, y] = P(...pt); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }
    g.fillStyle = '#1e8fd8'; g.strokeStyle = '#1e8fd8';
    for (const l of GEO.lakes) { if (l.c) { const [x, y] = P(...l.c); g.beginPath(); g.ellipse(x, y, l.r[0] * sx, l.r[1] * sy, 0, 0, Math.PI * 2); g.fill(); } else for (let i = 0; i < l.line.length - 1; i++) { g.lineWidth = (l.w[i] + l.w[i + 1]) * sy; g.beginPath(); g.moveTo(...P(...l.line[i])); g.lineTo(...P(...l.line[i + 1])); g.stroke(); } }
    g.globalCompositeOperation = 'destination-in'; g.beginPath(); GEO.border.forEach((pt, i) => { const [x, y] = P(...pt); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over';
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  scatterTrees(S) {
    const rnd = MD.mulberry(7); const pines = [], leafs = [];
    for (let i = 0; i < 9000 && pines.length + leafs.length < 2600; i++) {
      const lon = 46.5 + rnd() * 41, lat = 40.6 + rnd() * 15; if (this.maskAt(lon, lat) !== 1) continue;
      const north = lat > 52.6 && rnd() < .6, east = lon > 81 && lat > 48 && rnd() < .55, se = lat < 44.4 && lon > 74 && rnd() < .5, bur = Math.hypot(lon - 70.2, lat - 53) < .8 || Math.hypot(lon - 75.7, lat - 50.8) < .6;
      if (!(north || east || se || bur)) continue; const { x, z } = proj(lon, lat); const y = this.heightAt(x, z); if (y > 4.5) continue;
      (north || bur || east ? pines : leafs).push([x, y, z, .7 + rnd() * .6]);
    }
    const dummy = new THREE.Object3D();
    const mk = (geo, mat, arr, yoff) => { const im = new THREE.InstancedMesh(geo, mat, arr.length); arr.forEach(([x, y, z, s], i) => { dummy.position.set(x, y + yoff * s, z); dummy.scale.setScalar(s); dummy.rotation.y = i; dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }); im.castShadow = true; im.receiveShadow = true; S.add(im); };
    mk(new THREE.ConeGeometry(.28, .9, 6), MD.MAT.pine(), pines, .45); mk(new THREE.IcosahedronGeometry(.32, 0), MD.MAT.leaf(), leafs, .4);
  }
  cloudTex() {
    if (this._cloudTex) return this._cloudTex; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    for (let i = 0; i < 7; i++) { const x = 30 + Math.random() * 68, y = 50 + Math.random() * 28, r = 18 + Math.random() * 22; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
    return (this._cloudTex = new THREE.CanvasTexture(c));
  }
  makeClouds(S) { this.clouds = []; for (let i = 0; i < 24; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.cloudTex(), transparent: true, opacity: .7, depthWrite: false })); s.position.set((Math.random() - .5) * 260, 18 + Math.random() * 10, (Math.random() - .5) * 150); s.scale.set(22 + Math.random() * 18, 11 + Math.random() * 6, 1); S.add(s); this.clouds.push(s); } }
  makeMathSymbols(S, n, R, y0, list) {
    const syms = list || ['π', '√x', 'Σ', '∞', 'x²', '%', '∠α', '△', 'a²+b²=c²', 'v=s/t', 'S=πr²', 'C=πd', '2ⁿ', 'sin α', '1:500', '360°', 'V=⅓πr²h', '0101'];
    const arr = [];
    for (let i = 0; i < n; i++) {
      const txt = syms[i % syms.length]; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
      g.font = `italic 600 60px "Noto Serif", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = i % 3 ? '#5fe3ff' : '#ffd36b'; g.shadowBlur = 18; g.fillStyle = i % 3 ? '#bff4ff' : '#ffe7a3'; g.fillText(txt, 128, 64);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      const a = i / n * Math.PI * 2, r = R * (.85 + Math.random() * .3); s.position.set(Math.cos(a) * r, y0 + Math.random() * 6, Math.sin(a) * r * .6); const sc = R > 50 ? 9 : 3.2; s.scale.set(sc, sc / 2, 1);
      s.userData.base = s.position.y; s.userData.ph = Math.random() * 6; S.add(s); arr.push(s);
    }
    (this.floaters ||= []).push(...arr); return arr;
  }

  // ---------- көліктер ----------
  loadHorse() {
    const done = () => { this.makeMounts(); this.cb.onReady?.(); };
    try {
      const b64 = window.HORSE_B64; if (!b64) throw new Error('no horse');
      const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      new GLTFLoader().parse(u8.buffer, '', (gl) => {
        const m = gl.scene.children[0]; if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals();
        const b = new THREE.Box3().setFromObject(m); m.scale.multiplyScalar(1.25 / b.getSize(new THREE.Vector3()).y);
        m.material = new THREE.MeshPhysicalMaterial({ vertexColors: true, color: 0xffffff, roughness: .38, metalness: .05, clearcoat: .5, clearcoatRoughness: .3, sheen: .4, envMapIntensity: .7 });
        const pos = m.geometry.attributes.position; const bb = new THREE.Box3().setFromBufferAttribute(pos); const len = bb.max.z - bb.min.z, wid = bb.max.x - bb.min.x; let vi = 0, best = -1e9;
        for (let i = 0; i < pos.count; i++) { const z = pos.getZ(i), x = pos.getX(i); if (z > bb.min.z + len * .42 && z < bb.min.z + len * .54 && Math.abs(x - (bb.min.x + bb.max.x) / 2) < wid * .12 && pos.getY(i) > best) { best = pos.getY(i); vi = i; } }
        this.horseProto = { mesh: m, clip: gl.animations[0], vi }; done();
      }, () => { this.horseProto = null; done(); });
    } catch (e) { this.horseProto = null; done(); }
  }
  horseClone(scale = 1) {
    const g = new THREE.Group(); let mixer = null, obj;
    if (this.horseProto) { obj = this.horseProto.mesh.clone(); obj.castShadow = true; if (this.horseProto.clip) { mixer = new THREE.AnimationMixer(obj); mixer.clipAction(this.horseProto.clip).setDuration(.8).play(); this.mixers.push(mixer); } }
    else { obj = new THREE.Mesh(new THREE.CapsuleGeometry(.25, .7, 4, 8), MD.MAT.wood()); obj.rotation.x = Math.PI / 2; obj.position.y = .8; }
    g.add(obj); g.scale.setScalar(scale); return { g, obj, mixer };
  }
  backPoint(obj, out) {
    const vi = this.horseProto?.vi; if (vi == null || !obj.geometry) return out.set(0, .82, 0);
    const g = obj.geometry; out.fromBufferAttribute(g.attributes.position, vi); const mp = g.morphAttributes.position, inf = obj.morphTargetInfluences;
    if (mp && inf) { const rel = g.morphTargetsRelative; for (let k = 0; k < mp.length; k++) { const w = inf[k]; if (!w) continue; const dx = mp[k].getX(vi), dy = mp[k].getY(vi), dz = mp[k].getZ(vi); if (rel) { out.x += dx * w; out.y += dy * w; out.z += dz * w; } else { out.x += (dx - out.x) * w; out.y += (dy - out.y) * w; out.z += (dz - out.z) * w; } } }
    obj.updateMatrix(); return out.applyMatrix4(obj.matrix);
  }
  /** бір көліктің толық жиынтығы {g, kind, update(dt,t,speed,turn)} */
  buildMount(kind) {
    const root = new THREE.Group(); let upd;
    if (kind === 'horse') {
      const h = this.horseClone(); root.add(h.g); const sad = AC.saddle('#c4302b'); sad.scale.setScalar(.9); root.add(sad);
      const bp = new THREE.Vector3();
      upd = (dt, t, sp) => { if (h.mixer) h.mixer.timeScale = Math.min(1.6, sp / 35); this.backPoint(h.obj, bp); sad.position.set(bp.x, bp.y - .23, bp.z); };
      root.userData.mixer = h.mixer;
    } else if (kind === 'eagle') {
      const e = AC.eagle(); e.scale.setScalar(.78); root.add(e); const rider = V.travelerRobot(0x2a7fff, true); rider.scale.setScalar(.3); rider.position.set(0, .12, .05); root.add(rider);
      upd = (dt, t, sp, turn, flap) => { AC.animateEagle(e, t, flap ?? .6, turn); };
    } else if (kind === 'drone') {
      const d = V.drone(); d.scale.setScalar(.62); d.position.y = .3; root.add(d); upd = (dt, t, sp, turn) => V.animateDrone(d, t, sp, turn);
    } else if (kind === 'car') {
      const c = V.electroCar(); c.scale.setScalar(.5); root.add(c); upd = (dt, t, sp, turn) => V.animateCar(c, dt, sp, turn);
    } else {
      const r = V.travelerRobot(0x2a7fff); r.scale.setScalar(.85); root.add(r); upd = (dt, t, sp) => V.animateTraveler(r, t, Math.min(1, sp / 15));
    }
    root.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return { g: root, kind, update: upd };
  }
  makeMounts() {
    if (this.playerGroup) this.mapScene.remove(this.playerGroup);
    this.playerGroup = new THREE.Group(); this.mapScene.add(this.playerGroup); this.mountSet = {};
    for (const k of Object.keys(MOUNTS)) { const m = this.buildMount(k); m.g.visible = false; this.playerGroup.add(m.g); this.mountSet[k] = m; }
    const halo = new THREE.Mesh(new THREE.RingGeometry(.55, .62, 48), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: .7, depthWrite: false, toneMapped: false })); halo.rotation.x = -Math.PI / 2; halo.position.y = .05; this.playerHalo = halo; this.playerGroup.add(halo);
    this.guide = V.guideRobot(); this.guide.scale.setScalar(.55); this.mapScene.add(this.guide); this.guidePos = new THREE.Vector3(this.player.x, 2, this.player.z);
    this.setMount(this.mount);
  }
  setMount(m) {
    this.mount = m; if (!this.mountSet) return; const P = this.player; const fly = MOUNTS[m].fly;
    for (const k in this.mountSet) this.mountSet[k].g.visible = k === m;
    if (fly) { P.y = Math.max(P.y, this.heightAt(P.x, P.z) + 4); } else P.speed = Math.min(P.speed, MOUNTS[m].v);
    this.camDist = fly ? 6.5 : m === 'car' ? 6 : 5.2;
    if (this.world) this.setWorldMount(m);
  }

  // ---------- белгілер ----------
  addLabel(o) {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'plabel ' + (o.kind === 'city' ? 'city' : o.kind === 'scientist' ? 'sci' : 'era');
    if (o.kind === 'city') el.textContent = o.title;
    else { el.innerHTML = `<span class="pi">⧗</span><span><b></b><small></small></span>`; el.querySelector('b').textContent = o.title; el.querySelector('small').textContent = o.sub || ''; if (o.color) el.style.setProperty('--ec', o.color); }
    el.addEventListener('click', (e) => { e.stopPropagation(); if (o.world) this.cb.onPlaceClick?.(o.world); });
    this.labelLayer.appendChild(el); o.el = el; o.v = new THREE.Vector3(o.x, o.y, o.z); o.scene = o.scene || 'map'; this.labels.push(o); return o;
  }
  markDone(ids) { for (const l of this.labels) if (l.world) l.el.classList.toggle('done', ids.has(l.world.id)); }
  updateLabels() {
    const w = this.W, h = this.H; const cam = this.camera.position; const near = this.mode === 'map' && !this.orbit;
    for (const l of this.labels) {
      if (l.scene !== 'map' || this.paused || this.mode !== 'map') { if (l.vis !== false) { l.el.style.display = 'none'; l.vis = false; } continue; }
      const d = cam.distanceTo(l.v); const v = l.v.clone().project(this.camera);
      const maxD = l.kind === 'city' ? (near ? 45 : 170) : (near ? 90 : 420);
      const show = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && d < maxD;
      if (!show) { if (l.vis !== false) { l.el.style.display = 'none'; l.vis = false; } continue; }
      if (l.vis !== true) { l.el.style.display = ''; l.vis = true; }
      const sc = Math.max(.6, Math.min(1.05, 60 / d + .45));
      l.el.style.transform = `translate(${(v.x * .5 + .5) * w}px, ${(-v.y * .5 + .5) * h}px) translate(-50%,-100%) scale(${sc})`; l.el.style.zIndex = String(1000 - Math.round(d));
    }
  }

  // ---------- енгізу ----------
  bindInput() {
    addEventListener('keydown', (e) => { if (e.target.closest('input,select,textarea')) return; this.keys[e.code] = true; if (e.code === 'KeyE' && !e.repeat) this.cb.onAction?.(); if (e.code === 'Space' && (this.mode === 'map' || this.mode === 'world')) e.preventDefault(); });
    addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    let drag = null;
    this.canvas.addEventListener('pointerdown', (e) => { if (this.controls.enabled) return; drag = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    addEventListener('pointerup', (e) => { if (drag && performance.now() - drag.t < 250 && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) this.pick(e); drag = null; });
    addEventListener('pointermove', (e) => { if (!drag) return; this.camYaw -= (e.clientX - drag.x) * .006; this.camPitch = Math.max(this.mode === 'world' ? -.3 : .05, Math.min(1.2, this.camPitch + (e.clientY - drag.y) * .004)); drag.x = e.clientX; drag.y = e.clientY; });
    this.canvas.addEventListener('wheel', (e) => { if (this.controls.enabled) return; this.camDist = Math.max(3, Math.min(30, this.camDist * (1 + Math.sign(e.deltaY) * .1))); }, { passive: true });
    const pad = document.getElementById('joy'), knob = document.getElementById('knob');
    if (pad) { let id = null; const R = 50;
      const move = (e) => { const r = pad.getBoundingClientRect(); let dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; this.joy = { x: dx / R, y: -dy / R }; };
      pad.addEventListener('pointerdown', (e) => { id = e.pointerId; pad.setPointerCapture(id); move(e); }); pad.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
      const end = () => { id = null; knob.style.transform = ''; this.joy = { x: 0, y: 0 }; }; pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end); }
    const hold = (id, k) => { const b = document.getElementById(id); if (!b) return; b.addEventListener('pointerdown', () => { this.btn[k] = true; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => { this.btn[k] = false; })); };
    hold('tUp', 'up'); hold('tDown', 'down'); document.getElementById('tE')?.addEventListener('click', () => this.cb.onAction?.());
  }
  pick(e) {
    if (this.mode !== 'world' || !this.pickables) return;
    const r = this.canvas.getBoundingClientRect(); const v = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(v, this.camera); const hit = rc.intersectObjects(this.pickables.map(p => p.obj), true)[0];
    if (!hit) return; let o = hit.object; while (o && !o.userData.pick) o = o.parent; if (o) this.cb.onWorldPick?.(o.userData.pick);
  }
  resize() { this.W = innerWidth; this.H = innerHeight; this.renderer.setSize(this.W, this.H, false); this.composer?.setSize(this.W, this.H); this.camera.aspect = this.W / this.H; this.camera.updateProjectionMatrix(); }

  // ---------- режимдер ----------
  setMode(mode) {
    this.mode = mode; this.paused = mode === 'page';
    if (mode === 'home') { this.leaveWorldScene(); this.scene = this.mapScene; this.controls.enabled = true; this.controls.enableZoom = false; this.controls.autoRotate = true; this.controls.autoRotateSpeed = .35; this.controls.target.set(4, 0, 2); this.camera.position.set(-30, 95, 120); }
    else if (mode === 'map') { this._snap = true; this.leaveWorldScene(); this.scene = this.mapScene; this.controls.autoRotate = false; this.controls.enableZoom = true; this.setOrbit(this.orbit); }
    else if (mode === 'world') { this.controls.enabled = false; this.controls.autoRotate = false; }
  }
  setOrbit(on) { this.orbit = !!on; if (this.mode !== 'map') return; const P = this.player; if (on) { this.controls.enabled = true; this.controls.target.set(P.x, P.y, P.z); this.camera.position.set(P.x, P.y + 50, P.z + 60); } else this.controls.enabled = false; }
  pause(on) { this.paused = on; }

  // ---------- кадр ----------
  frame() {
    const dt = Math.min(.1, this.clock.getDelta()); this.t += dt;
    if (this.paused) { this.updateLabels(); return; }
    for (const m of this.mixers) m.update(dt);
    if (this.oceanMat) this.oceanMat.uniforms.t.value = this.t;
    for (const s of this.floaters || []) s.position.y = s.userData.base + Math.sin(this.t + s.userData.ph) * .6;
    for (const s of this.sparks) s.material.uniforms.t.value = this.t;
    if (this.scene === this.mapScene) {
      for (const c of this.clouds) { c.position.x += dt * .8; if (c.position.x > 140) c.position.x = -140; }
      for (const o of this.placeObjs) { const s = 1 + Math.sin(this.t * 2 + o.x) * .08; o.ring.scale.set(s, s, s); o.portal.userData.disk.material.uniforms.t.value = this.t; o.g.traverse(ch => { if (ch.name === 'spin') ch.rotation.y += dt * .6; }); }
      for (const d of this.mapDrones || []) { const a = this.t * .12 + d.userData.ph; d.position.set(Math.cos(a) * 40, 14 + Math.sin(this.t + d.userData.ph) * 2, Math.sin(a) * 25); d.rotation.y = -a; V.animateDrone(d, this.t, 60, 0); }
      if (this.mode === 'map' && !this.orbit) this.updatePlayer(dt);
      else { if (this.controls.enabled) this.controls.update(); this.idleMount(dt); }
      if (this.playerGroup) { const P = this.player; if (this.mode === 'home') { this.sun.position.set(-50, 90, 40); this.sun.target.position.set(0, 0, 0); } else { this.sun.position.set(P.x - 40, 80, P.z + 30); this.sun.target.position.set(P.x, 0, P.z); } }
    } else if (this.world) this.updateWorld(dt);
    if (this.quality === 'high') { this.renderPass.scene = this.scene; this.composer.render(dt); } else this.renderer.render(this.scene, this.camera);
    this.updateLabels();
  }
  idleMount(dt) {
    if (!this.mountSet) return; const P = this.player; const m = this.mountSet[this.mount];
    this.playerGroup.position.set(P.x, P.y, P.z); this.playerGroup.rotation.y = P.h; m.update(dt, this.t, 0, 0, .3);
    this.updateGuide(dt, this.playerGroup.position, P.h, this.mapScene);
  }
  updateGuide(dt, pos, h, scene, s = 1) {
    if (!this.guide) return; const tgt = new THREE.Vector3(pos.x + (Math.cos(h) * 1.4 - Math.sin(h) * .6) * s, pos.y + 1.6 * (s > 1 ? 1.3 : 1), pos.z + (-Math.sin(h) * 1.4 - Math.cos(h) * .6) * s);
    this.guidePos.lerp(tgt, 1 - Math.exp(-dt * 3)); this.guide.position.copy(this.guidePos); this.guide.rotation.y = h + .3; V.animateGuide(this.guide, this.t, this.talking);
  }
  input() {
    const k = this.keys;
    const fwd = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + this.joy.y;
    const turn = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0) - this.joy.x;
    const up = (k.Space || this.btn.up ? 1 : 0) - (k.KeyC || this.btn.down ? 1 : 0);
    return { fwd: Math.max(-1, Math.min(1, fwd)), turn: Math.max(-1, Math.min(1, turn)), up, boost: k.ShiftLeft || k.ShiftRight || Math.hypot(this.joy.x, this.joy.y) > .95 };
  }
  updatePlayer(dt) {
    const P = this.player; if (!this.mountSet) return; const I = this.input(); const M = MOUNTS[this.mount]; const fly = M.fly;
    const maxV = I.boost ? M.boost : M.v;
    if (I.fwd > 0) P.speed += maxV * .9 * dt * I.fwd; else if (I.fwd < 0) P.speed += 60 * dt * I.fwd; else P.speed -= maxV * .45 * dt;
    if (fly) { P.vy += (I.up * 3.2 - P.vy * 1.6) * dt * 2; }
    P.speed = Math.max(0, Math.min(P.speed, maxV));
    P.h += I.turn * dt * (fly ? 1.1 : this.mount === 'car' ? 1.3 : 1.7);
    const units = P.speed * dt * TIME_SCALE / 3600 / KM_PER_UNIT;
    const nx = P.x + Math.sin(P.h) * units, nz = P.z + Math.cos(P.h) * units; const ll = unproj(nx, nz); const m = this.maskAt(ll.lon, ll.lat); const ground = this.heightAt(nx, nz);
    if (fly) { if (Math.abs(nx) < 120 && Math.abs(nz) < 80) { P.x = nx; P.z = nz; P.km += units * KM_PER_UNIT; } P.y = Math.max(Math.max(ground, -.9) + .9, Math.min(16, P.y + P.vy * dt * 2)); }
    else { if (m === 1) { P.x = nx; P.z = nz; P.km += units * KM_PER_UNIT; P.y = ground; } else { P.speed = 0; this.cb.onBlocked?.(m === 2 ? 'lake' : 'border'); } }
    P.hours += dt * TIME_SCALE / 3600 * (P.speed > 0 ? 1 : 0);
    const G = this.playerGroup; G.position.set(P.x, P.y, P.z); G.rotation.y = P.h; G.rotation.z = fly ? -I.turn * .35 : 0; G.rotation.x = fly ? -P.vy * .12 : 0;
    this.mountSet[this.mount].update(dt, this.t, P.speed, I.turn, I.fwd > 0 || I.up > 0 || P.speed < 8 ? .95 : .25);
    this.playerHalo.visible = !fly;
    this.updateGuide(dt, G.position, P.h, this.mapScene);
    const yaw = P.h + Math.PI + this.camYaw; const dist = this.camDist; const target = new THREE.Vector3(P.x, P.y + (fly ? .5 : .95), P.z);
    const cp = new THREE.Vector3(target.x + Math.sin(yaw) * dist * Math.cos(this.camPitch), target.y + dist * Math.sin(this.camPitch) + .6, target.z + Math.cos(yaw) * dist * Math.cos(this.camPitch));
    cp.y = Math.max(cp.y, this.heightAt(cp.x, cp.z) + .6); this.camera.position.lerp(cp, this._snap ? 1 : 1 - Math.exp(-dt * 5)); this._snap = false; this.camera.lookAt(target); this.camYaw *= (1 - dt * .6);
    if ((this._hudT = (this._hudT || 0) + dt) > .1) { this._hudT = 0; this.emitHud(); }
  }
  emitHud() {
    const P = this.player; const ll = unproj(P.x, P.z); const ground = this.heightAt(P.x, P.z);
    let best = null; for (const o of this.placeObjs) { const d = haversine(ll.lon, ll.lat, o.w.lon, o.w.lat); if (!best || d < best.d) best = { d, w: o.w }; }
    best.bearing = bearing(ll.lon, ll.lat, best.w.lon, best.w.lat);
    const head = ((P.h * 180 / Math.PI) % 360 + 360) % 360; // +Z = оңтүстік → бағыт
    const az = (180 - head + 360) % 360;
    this.cb.onHud?.({ speed: P.speed, alt: Math.round(Math.max(P.y, ground) * M_PER_HUNIT), km: P.km, hours: P.hours, head: az, lon: ll.lon, lat: ll.lat, nearest: best, mount: this.mount });
  }
  teleportTo(w) { this._snap = true; const p = proj(w.lon, w.lat); Object.assign(this.player, { x: p.x - .6, z: p.z + 2.7, h: Math.atan2(.6, -2.7), speed: 0 }); this.player.y = this.heightAt(this.player.x, this.player.z) + (MOUNTS[this.mount].fly ? 4 : 0); if (this.guidePos) this.guidePos.set(this.player.x, this.player.y + 2, this.player.z); }

  // ======================= ТАРИХИ ӘЛЕМ =======================
  enterWorld(w, state) {
    this.leaveWorldScene();
    const S = new THREE.Scene(); this.worldScene = S; this.scene = S; this.setMode('world'); S.environment = this.envTex;
    const th = w.theme || [0x6fa34a, 0x86b55a]; const night = w.id === 'future';
    S.fog = new THREE.Fog(night ? 0x0b1a3a : 0xbfdcff, 120, 330);
    const sky = this.makeSky(); if (night) { const u = sky.userData.sky.uniforms; u.top.value.set(0x050a24); u.mid.value.set(0x1a2a6a); u.bot.value.set(0x5a3a8a); } S.add(sky);
    S.add(new THREE.HemisphereLight(night ? 0x8fa8ff : 0xdff0ff, 0x4a5a2a, night ? .6 : .8));
    const sun = new THREE.DirectionalLight(night ? 0xbfd0ff : 0xfff0d0, night ? 1.4 : 2.6); sun.position.set(-30, 50, 25); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005;
    Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 170 }); S.add(sun);
    // жер
    const gtex = (() => { const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); const img = g.createImageData(N, N); const A = new THREE.Color(th[0]), B = new THREE.Color(th[1]);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N * 8, v = j / N * 8; const n = (vnoise(u, v) + vnoise(u * 2.7, v * 2.7) * .5 + vnoise(u * 9, v * 9) * .25) / 1.75; const t = Math.min(1, Math.max(0, n)); const k = .92 + vnoise(u * 23, v * 23) * .12; const o = (j * N + i) * 4;
        img.data[o] = (A.r + (B.r - A.r) * t) * 255 * k; img.data[o + 1] = (A.g + (B.g - A.g) * t) * 255 * k; img.data[o + 2] = (A.b + (B.b - A.b) * t) * 255 * k; img.data[o + 3] = 255; }
      g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24, 24); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
    const ground = new THREE.Mesh(new THREE.CircleGeometry(260, 64), new THREE.MeshStandardMaterial({ map: gtex, roughness: 1, envMapIntensity: .3 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; S.add(ground);
    { const im = new THREE.InstancedMesh(new THREE.ConeGeometry(.12, .6, 3), new THREE.MeshStandardMaterial({ color: new THREE.Color(th[0]).multiplyScalar(.8), roughness: 1, flatShading: true }), 1400); const d = new THREE.Object3D();
      for (let i = 0; i < 1400; i++) { const a = Math.random() * 6.28, r = 24 + Math.random() * 90; d.position.set(Math.cos(a) * r, .25, Math.sin(a) * r); d.rotation.set((Math.random() - .5) * .4, Math.random() * 3, 0); d.scale.setScalar(.6 + Math.random()); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } S.add(im); }
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; const m = MD.mountain(14 + Math.random() * 22, 16 + Math.random() * 10, i); m.position.set(Math.cos(a) * (130 + Math.random() * 40), 0, Math.sin(a) * (130 + Math.random() * 40)); S.add(m); }
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(21, 72), new THREE.MeshPhysicalMaterial({ color: 0xc9bea6, roughness: .55, clearcoat: .3, map: this.plazaTex(w) })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, .02, 0); plaza.receiveShadow = true; S.add(plaza);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(21, .2, 8, 120), MD2.GOLD()); rim.rotation.x = Math.PI / 2; rim.position.y = .05; S.add(rim);
    // негізгі нысан
    const site = this.siteOf(w.site); const k = this.normalize(site, w.size || 24); site.position.set(0, 0, -34); S.add(site); this.site = site; site.userData.k = k;
    site.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(site); this.siteBox = bb;
    const sp = V.sparkles(220, Math.max(bb.max.x - bb.min.x, 10) * .7, (bb.max.y - bb.min.y) * 1.1 + 2, night ? 0x7fffd4 : 0xffe9a8); sp.position.set(0, 0, -34); S.add(sp); this.sparks.push(sp); this.worldSparks = [sp];
    // декор: киіз үйлер / жылқылар (тарихи әлемдерде)
    this.worldHorses = [];
    if (!['future', 'baikonur', 'astana', 'embi'].includes(w.id)) {
      [[-34, 8], [34, 6], [-28, 26], [30, 24]].forEach(([x, z]) => { const y = MD.yurt(1.3); y.position.set(x, 0, z); y.rotation.y = -Math.atan2(x, z); S.add(y); });
      const herd = w.id === 'botai' ? 5 : 2; const cor = w.id === 'botai' ? site.userData.corral : null;
      for (let i = 0; i < herd; i++) { const h = this.horseClone(1.9); const x = cor ? site.position.x + cor.x * k + Math.cos(i * 1.3) * 3 * k : 24 + i * 4, z = cor ? site.position.z + cor.z * k + Math.sin(i * 1.3) * 3 * k : 32 + i * 2; h.g.position.set(x, 0, z); h.g.rotation.y = i * 1.7; if (h.mixer) h.mixer.timeScale = .2; S.add(h.g); this.worldHorses.push(h); }
    } else if (w.id === 'future' || w.id === 'astana') {
      this.worldDrones = []; for (let i = 0; i < 5; i++) { const d = V.drone(); d.scale.setScalar(1.4); d.userData.ph = i * 1.25; S.add(d); this.worldDrones.push(d); }
    }
    this.floatersWorld = this.makeMathSymbols(S, 14, 46, 22, w.symbols); this.floaters = this.floaters.filter(f => !this.floatersWorld.includes(f));
    // өлшеу құралдары (аудиогид оларды бір-бірлеп көрсетеді)
    this.tools = this.buildTools(S, w, bb);
    // қақпалар + формула кітаптары
    this.gates = []; this.pickables = [];
    const LAY = [[[-19, -7], [19, -7], [-19, 9]], [[-17, -13], [17, -13], [-22, 5]], [[-22, -3], [22, -3], [-15, 12]]]; const gpos = LAY[(w.layout ?? 0) % 3]; const types = w.stations || ['gate', 'gate', 'gate'];
    w.tasks.forEach((t, i) => {
      const stn = MD3.station(types[i], i + 1, t.s); const g = stn.g; g.position.set(gpos[i][0], 0, gpos[i][1]); g.lookAt(0, 0, 6); S.add(g);
      const book = makeBook({ n: t.n, f: t.f, pop: t.pop, e: t.ef || '' }, { place: w.name, subject: t.s, grade: t.g, task: t.t, hint: t.h, no: `${w.short} · ${i + 1}-кітап` }, [0x16306e, 0x7a1e2c, 0x0f5f4c][i]);
      book.scale.setScalar(.5); const holder = new THREE.Group(); holder.add(book); book.rotation.x = Math.PI / 4; // 45° көлбеу
      const fx = gpos[i][0], fz = gpos[i][1]; const dir = new THREE.Vector3(-fx, 0, 6 - fz).normalize(); holder.position.set(fx + dir.x * 3.2, 1.9, fz + dir.z * 3.2); holder.rotation.y = Math.atan2(dir.x, dir.z); S.add(holder);
      const aura = V.sparkles(50, 1.3, 2.6, 0xffd36b); aura.position.set(holder.position.x, .3, holder.position.z); S.add(aura); this.sparks.push(aura);
      holder.userData.pick = { type: 'book', i }; this.pickables.push({ obj: holder });
      const st = { g, i, x: holder.position.x, z: holder.position.z, open: false, anim: 0, setOpenSt: stn.setOpen, book, holder, base: holder.position.clone(), aura };
      this.gates.push(st); if (state.solved.includes(i)) this.openGate(i, true);
    });
    // аудиогид станциясы (сол жақта) және «Адал азамат» тұғыры (оң жақта)
    this.guideStation = this.makeStation('Аудиогид', 'тыңда · E', 0x14c6d0); this.guideStation.position.set(-8, 0, 21); this.guideStation.lookAt(0, 0, 10); S.add(this.guideStation); this.guideStation.userData.pick = { type: 'tour' }; this.pickables.push({ obj: this.guideStation });
    this.simPed = null; if (w.sims?.length) { this.simPed = this.makeStation('3D симулятор', `${w.sims.length > 1 ? 'тәжірибелер' : 'ойын'} · E`, 0xffc83d); this.simPed.position.set(8, 0, 21); this.simPed.lookAt(0, 0, 10); S.add(this.simPed); this.simPed.userData.pick = { type: 'sim' }; this.pickables.push({ obj: this.simPed }); this.colliders_extra = [{ x: 8, z: 21, r: 1.5 }]; } else this.colliders_extra = [];
    this.adalStand = this.makeAdalStand(w, state.adal); this.adalStand.position.set(19, 0, 9); this.adalStand.lookAt(0, 0, 6); S.add(this.adalStand); this.adalStand.userData.pick = { type: 'adal' }; this.pickables.push({ obj: this.adalStand });
    // уақыт машинасы — қайту порталы
    const portal = this.timePortal(new THREE.Color(0x5fe3ff), 1.7); portal.position.set(0, 0, 30); S.add(portal); this.exitPortal = portal; portal.userData.pick = { type: 'exit' }; this.pickables.push({ obj: portal });
    const pl = AC.textSprite(['Уақыт машинасы', '2026 жылға қайту · E'], { size: 40, scale: 1.2, stroke: '#14c6d0' }); pl.position.set(0, 7.4, 30); S.add(pl);
    // ойыншы + гид
    this.wMounts = {}; for (const k2 of Object.keys(MOUNTS)) { const m = this.buildMount(k2); m.g.scale.setScalar(1.75); m.g.visible = false; S.add(m.g); this.wMounts[k2] = m; }
    this.wp = { x: 0, z: 17, h: Math.PI, v: 0, y: 0, vy: 0 };
    this.guide = V.guideRobot(); this.guide.scale.setScalar(1.15); S.add(this.guide); this.guidePos = new THREE.Vector3(2, 3, 16);
    this.colliders = [{ x: 0, z: -34, r: Math.max(6, Math.min(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * .45) }, ...gpos.flatMap(([x, z]) => [{ x, z, r: 2.6 }]), { x: -34, z: 8, r: 3 }, { x: 34, z: 6, r: 3 }, { x: -28, z: 26, r: 3 }, { x: 30, z: 24, r: 3 }, { x: -8, z: 21, r: 1.5 }, { x: 19, z: 9, r: 1.5 }];
    this.colliders.push(...this.colliders_extra);
    this.world = { w }; this.tour = null; this.setWorldMount(MOUNTS[this.mount] ? this.mount : 'robot');
    this.camera.position.set(0, 7, 27); this.camera.lookAt(0, 3, 5); this.camYaw = 0; this.camPitch = .3;
  }
  plazaTex(w) {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#f4efe4'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512);
    g.strokeStyle = 'rgba(200,150,62,.6)'; g.lineWidth = 6; for (const r of [500, 420, 150]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
    g.lineWidth = 2; g.fillStyle = 'rgba(15,27,61,.55)'; g.font = '700 22px Montserrat, sans-serif'; g.textAlign = 'center';
    for (let a = 0; a < 360; a += 10) { const r = a * Math.PI / 180; g.beginPath(); g.moveTo(Math.cos(r) * 420, Math.sin(r) * 420); g.lineTo(Math.cos(r) * (a % 30 ? 440 : 460), Math.sin(r) * (a % 30 ? 440 : 460)); g.stroke(); if (a % 30 === 0) { g.save(); g.rotate(r + Math.PI / 2); g.fillText(a + '°', 0, -470); g.restore(); } }
    g.lineWidth = 3; g.strokeStyle = 'rgba(200,150,62,.55)'; for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * Math.PI / 8); g.beginPath(); g.moveTo(0, 160); g.lineTo(0, 410); g.stroke(); g.restore(); }
    g.font = 'italic 600 64px "Noto Serif", Georgia, serif'; g.fillStyle = 'rgba(15,27,61,.6)'; g.textBaseline = 'middle'; g.fillText(w.year, 0, -30); g.font = '800 34px Montserrat, sans-serif'; g.fillText(w.short.toUpperCase(), 0, 40);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  makeStation(title, sub, color) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 1, 8), MD.MAT.marble()); base.position.y = .5; base.castShadow = true; g.add(base);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.1, .16, 8), MD2.GOLD()); top.position.y = 1.08; g.add(top);
    const holo = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 3.4, 32, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); holo.position.y = 2.9; g.add(holo);
    const bot = V.guideRobot(); bot.scale.setScalar(1.1); bot.position.y = 1.3; bot.name = 'stationBot'; g.add(bot);
    const sp = AC.textSprite([title, sub], { size: 40, scale: 1, stroke: '#0f8b8d' }); sp.position.y = 5.2; g.add(sp);
    return g;
  }
  makeAdalStand(w, done) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1, 2.2), MD.MAT.marble()); base.position.y = .5; base.castShadow = true; g.add(base);
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    const gr = x.createRadialGradient(256, 230, 40, 256, 256, 250); gr.addColorStop(0, '#fff2b8'); gr.addColorStop(1, '#d99a1e'); x.fillStyle = gr; x.beginPath(); x.arc(256, 256, 246, 0, 7); x.fill();
    x.strokeStyle = '#7a4b00'; x.lineWidth = 10; x.stroke(); x.fillStyle = '#5a3500'; x.font = '800 64px Montserrat, sans-serif'; x.textAlign = 'center'; x.fillText('АДАЛ', 256, 230); x.fillText('АЗАМАТ', 256, 300); x.font = '600 30px Inter, sans-serif'; x.fillText(w.valueName || '', 256, 360);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const medal = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, .16, 64), [new THREE.MeshPhysicalMaterial({ color: 0xffc83d, metalness: 1, roughness: .2, clearcoat: 1 }), new THREE.MeshStandardMaterial({ map: tx, metalness: .6, roughness: .25, emissive: 0x6a4000, emissiveMap: tx, emissiveIntensity: .5 }), new THREE.MeshStandardMaterial({ map: tx, metalness: .6, roughness: .25 })]);
    medal.rotation.x = Math.PI / 2; medal.position.y = 2.8; medal.name = 'medal'; g.add(medal);
    const sp = AC.textSprite(['«Адал азамат»', done ? 'медаль алынды ✓' : 'таңдау жаса · E'], { size: 40, scale: 1, stroke: '#c8963e' }); sp.position.y = 4.8; sp.name = 'label'; g.add(sp);
    const aura = V.sparkles(40, 1.4, 3.5, 0xffd36b); aura.position.y = .8; g.add(aura); this.sparks.push(aura);
    return g;
  }
  setAdalDone() { if (!this.adalStand) return; const old = this.adalStand.getObjectByName('label'); this.adalStand.remove(old); const sp = AC.textSprite(['«Адал азамат»', 'медаль алынды ✓'], { size: 40, scale: 1, stroke: '#2fa866' }); sp.position.y = 4.8; sp.name = 'label'; this.adalStand.add(sp); }

  // ---------- өлшеу құралдары ----------
  buildTools(S, w, bb) {
    const M = w.math || {}; const T = {}; const sz = bb.getSize(new THREE.Vector3()); const c = bb.getCenter(new THREE.Vector3());
    const H = M.Hm ? M.Hm * this.site.userData.k : sz.y; const add = (name, obj, focus, view) => { obj.visible = false; obj.userData.focus = focus; obj.userData.view = view; S.add(obj); T[name] = obj; };
    const fx = bb.max.x + 3;
    if (M.H) {
      const r = new THREE.Group(); const rl = AC.bigRuler(H, M.H, M.step || 10); rl.position.set(fx, 0, c.z + 2); rl.rotation.y = -.25; r.add(rl);
      r.add(AC.dimLine(new THREE.Vector3(fx - 1.6, .05, c.z + 4), new THREE.Vector3(fx - 1.6, H, c.z + 4), `h ≈ ${String(M.H).replace('.', ',')} м`));
      add('ruler', r, new THREE.Vector3(fx, H * .5, c.z + 2), new THREE.Vector3(fx + 14, H * .55 + 2, c.z + 22));
    }
    const ang = M.angle ?? (M.H ? null : null);
    { // транспортир: биіктікке қарау бұрышы немесе берілген бұрыш (мысалы Темірқазық)
      const px = -23, pz = c.z + 12; let a, len, txt;
      if (M.H) { const dx = c.x - px, dz = c.z - pz; const dist = Math.hypot(dx, dz); a = Math.atan2(H, dist) * 180 / Math.PI; len = Math.hypot(dist, H); const dReal = dist * M.H / H; txt = [`α ≈ ${Math.round(a)}°`, `tg α = h : d ≈ ${String(M.H).replace('.', ',')} : ${Math.round(dReal)}`]; }
      else if (M.angle) { a = M.angle; len = 16; txt = [`α ≈ ${a}°`, M.angleText || '']; }
      if (a) {
        const g = new THREE.Group(); const pr = AC.protractor(a, len); g.add(pr); const lab = AC.textSprite(txt.filter(Boolean), { size: 40, scale: 1.1 }); lab.position.set(0, 4.8, 0); g.add(lab);
        if (M.H) { const dx = c.x - px, dz = c.z - pz; const dist = Math.hypot(dx, dz); pr.rotation.y = Math.atan2(dz / dist, -dx / dist); g.add(AC.dimLine(new THREE.Vector3(0, .15, 0), new THREE.Vector3(dx, .15, dz), `d ≈ ${Math.round(dist * M.H / H)} м`, 0xc8963e)); }
        else { pr.rotation.y = Math.PI / 2; if (/Темірқазық/.test(M.angleText || '')) { const star = V.sparkles(1, .01, .01, 0xffffff); const st = new THREE.Mesh(new THREE.OctahedronGeometry(.5, 0), new THREE.MeshBasicMaterial({ color: 0xfff6c0, toneMapped: false })); const rr = 16; st.position.set(0, Math.sin(a * Math.PI / 180) * rr, -Math.cos(a * Math.PI / 180) * rr); st.scale.set(.5, 1, .5); g.add(st, star); } }
        g.position.set(px, .02, pz);
        add('protractor', g, new THREE.Vector3(px + 4, 3, pz - 4), new THREE.Vector3(px - 12, 7, pz + 13));
      }
    }
    if (M.W) {
      const z = bb.max.z + 2.2; const g = AC.dimLine(new THREE.Vector3(bb.min.x, .25, z), new THREE.Vector3(bb.max.x, .25, z), M.W, 0xc8963e);
      add('dim', g, new THREE.Vector3(c.x, 1, z), new THREE.Vector3(c.x + 4, 9, z + 22));
    }
    if (M.R) { // циркуль: жерге шеңбер сызады
      const R = Math.max(sz.x, sz.z) * .5 + 1.5; const g = new THREE.Group(); g.position.set(c.x, .08, c.z);
      const pts = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R)); }
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 320, .12, 6, true), new THREE.MeshBasicMaterial({ color: 0xffc83d, toneMapped: false })); tube.name = 'arc'; g.add(tube);
      const rad = AC.dimLine(new THREE.Vector3(0, .3, 0), new THREE.Vector3(R, .3, 0), M.R, 0x0f8b8d); g.add(rad);
      const comp = new THREE.Group(); comp.name = 'compass'; const legM = new THREE.MeshPhysicalMaterial({ color: 0xd8dee8, metalness: 1, roughness: .15 });
      const HH = Math.max(6, R * .6); const L = Math.hypot(R / 2, HH); const hinge = new THREE.Vector3(R / 2, HH, 0);
      for (const [tx, col] of [[0, legM], [R, legM]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.12, .05, L, 12), col); const tip = new THREE.Vector3(tx, 0, 0); leg.position.copy(hinge).add(tip).multiplyScalar(.5); leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), hinge.clone().sub(tip).normalize()); leg.castShadow = true; comp.add(leg); }
      const knob = new THREE.Mesh(new THREE.SphereGeometry(.4, 24, 16), MD2.GOLD()); knob.position.copy(hinge); comp.add(knob); const hdl = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 1.2, 12), MD2.GOLD()); hdl.position.set(R / 2, HH + .8, 0); comp.add(hdl);
      const pen = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe066, toneMapped: false })); pen.position.set(R, .1, 0); comp.add(pen);
      g.add(comp); g.userData.R = R;
      add('compass', g, new THREE.Vector3(c.x, 1, c.z), new THREE.Vector3(c.x - R * .5, R * 1.5 + 10, c.z + R * 1.9 + 12));
    }
    if (M.holo) {
      const holoM = new THREE.LineBasicMaterial({ color: 0x3ff0ff, transparent: true, opacity: .95, toneMapped: false }); let geo, pos = new THREE.Vector3(c.x, 0, c.z); const k = M.holo;
      if (k === 'pyramid') { geo = new THREE.ConeGeometry(sz.x * .62, sz.y * 1.02, 4, 1); geo.rotateY(Math.PI / 4); pos.y = sz.y * .51; }
      else if (k === 'cone') { const h = M.holoH ? M.holoH * this.site.userData.k : sz.y * 1.02; geo = new THREE.ConeGeometry(M.holoR ? M.holoR * this.site.userData.k : Math.max(sz.x, sz.z) * .45, h, 32, 4); pos.y = (M.holoY ? M.holoY * this.site.userData.k : 0) + h / 2; }
      else if (k === 'sphere') { const r = M.holoR ? M.holoR * this.site.userData.k : Math.min(sz.x, sz.z) * .32; geo = new THREE.SphereGeometry(r, 24, 12); pos.y = M.holoY ? M.holoY * this.site.userData.k : bb.max.y + r * .2; }
      else if (k === 'dome') { const r = M.holoR ? M.holoR * this.site.userData.k : Math.min(sz.x, sz.z) * .34; if (M.holoY != null) { geo = new THREE.SphereGeometry(r, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2); pos.y = M.holoY * this.site.userData.k; } else { geo = new THREE.SphereGeometry(r, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2); pos.y = bb.max.y - r * 1.15; } }
      else if (k === 'cap') { const r = sz.x * .52; geo = new THREE.SphereGeometry(r * 1.6, 32, 10, 0, Math.PI * 2, 0, .68); pos.y = (M.Hm ? M.Hm * this.site.userData.k : sz.y * .2) - r * 1.6; }
      else if (k === 'cylinder') { geo = new THREE.CylinderGeometry(4, 4, 8, 24, 3); pos.set(bb.min.x - 7, 4, c.z + 4); }
      else if (k === 'yurt') { const r = sz.x * .16; const g1 = new THREE.CylinderGeometry(r, r, r * .75, 32, 2); g1.translate(0, r * .375, 0); const g2 = new THREE.ConeGeometry(r * 1.02, r * .62, 32, 2); g2.translate(0, r * .75 + r * .31, 0); geo = g1; this._g2 = g2; pos.y = 0; }
      else if (k === 'octa') { geo = new THREE.OctahedronGeometry(4, 0); pos.set(bb.max.x + 6, 5, c.z + 6); }
      if (M.holoAt) { pos.x = this.site.position.x + M.holoAt[0] * this.site.userData.k; pos.z = this.site.position.z + M.holoAt[1] * this.site.userData.k; }
      const g = new THREE.Group(); const wire = (gg) => { const l = new THREE.LineSegments(['sphere', 'dome', 'cap'].includes(k) ? new THREE.WireframeGeometry(gg) : new THREE.EdgesGeometry(gg, 1), holoM); return l; };
      if (geo) { const l = wire(geo); g.add(l); if (k === 'yurt' && this._g2) g.add(wire(this._g2)); g.position.copy(pos); }
      const glowFill = geo ? new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x3ff0ff, transparent: true, opacity: .08, depthWrite: false, toneMapped: false })) : null; if (glowFill) g.add(glowFill);
      if (M.holoText) { const lab = AC.textSprite(M.holoText, { size: 44, scale: 1.6, stroke: '#14a3a6' }); lab.position.set(0, (geo?.boundingSphere ? 0 : 0) + 6, 0); geo.computeBoundingSphere(); lab.position.y = geo.boundingSphere.radius + 2; g.add(lab); }
      g.name = 'holo'; geo?.computeBoundingSphere(); const hr = geo?.boundingSphere?.radius || 5; add('holo', g, pos.clone(), new THREE.Vector3(pos.x + hr * .5 + 4, pos.y + hr * .4 + 4, pos.z + hr * 1.9 + 12));
    }
    if (M.formula) { const b = AC.textSprite([M.shape || w.short, M.formula], { size: 52, scale: 2.4 }); b.position.set(c.x, bb.max.y + 5, c.z); add('formula', b, new THREE.Vector3(c.x, bb.max.y + 4, c.z), new THREE.Vector3(c.x, bb.max.y * .7 + 4, c.z + 32)); }
    { // уақыт сызығы — 3D шкала
      const g = this.makeTimeline(w); g.position.set(-32, 0, 1); g.rotation.y = Math.PI / 2 - .1; add('timeline', g, new THREE.Vector3(-32, 3.6, 1), new THREE.Vector3(-15, 6.5, 2.5));
    }
    if (w.photo && window.IMG3D?.[w.photo]) { const g = this.photoFrame(window.IMG3D[w.photo], w.photoCap || ''); g.position.set(31, 0, 1); g.rotation.y = -Math.PI / 2 + .1; add('photo', g, new THREE.Vector3(31, 4.3, 1), new THREE.Vector3(18, 5.2, 2.5)); }
    add('intro', new THREE.Group(), new THREE.Vector3(c.x, sz.y * .45, c.z), new THREE.Vector3(c.x + 8, sz.y * .5 + 6, c.z + sz.z * .5 + 30));
    return T;
  }
  makeTimeline(w) {
    const g = new THREE.Group(); const L = 14; const ys = [[-3500, 'б.з.д. 3500'], [-400, 'б.з.д. 400'], [900, '900'], [1465, '1465'], [2050, '2050']];
    const toX = (y) => -L / 2 + (y + 3500) / 5550 * L;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(L + .6, .18, .18), MD2.GOLD()); bar.position.y = 3; g.add(bar);
    for (const [y, t] of ys) { const s = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0x14a3a6, metalness: .3, roughness: .2, clearcoat: 1 })); s.position.set(toX(y), 3, 0); g.add(s); const lab = AC.textSprite(t, { size: 34, scale: .9, stroke: '#14a3a6' }); lab.position.set(toX(y), 2.2, 0); g.add(lab); }
    const cur = new THREE.Mesh(new THREE.OctahedronGeometry(.45, 0), new THREE.MeshBasicMaterial({ color: 0xff5a5a, toneMapped: false })); cur.position.set(toX(w.yearN), 3.9, 0); cur.name = 'spin'; g.add(cur);
    const now = new THREE.Mesh(new THREE.OctahedronGeometry(.35, 0), new THREE.MeshBasicMaterial({ color: 0x5fe3ff, toneMapped: false })); now.position.set(toX(2026), 3.9, 0); g.add(now);
    const diff = 2026 - w.yearN; const lab = AC.textSprite([w.year, diff > 0 ? `≈ ${diff.toLocaleString('ru-RU')} жыл бұрын` : `${-diff} жылдан кейін`], { size: 40, scale: 1.2, stroke: '#e5484d' }); lab.position.set(toX(w.yearN), 5.3, 0); g.add(lab);
    for (const x of [-L / 2 - .3, L / 2 + .3]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 3), MD.MAT.marble()); p.position.set(x, 1.5, 0); g.add(p); }
    return g;
  }
  photoFrame(src, cap) {
    const g = new THREE.Group(); const tex = new THREE.TextureLoader().load(src, (t) => { const a = t.image.width / t.image.height; pl.scale.set(a, 1, 1); fr.scale.set(a * 1 + .12, 1.12, 1); }); tex.colorSpace = THREE.SRGBColorSpace;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); pl.position.set(0, 4.4, .06); g.add(pl);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(5, 5, .1), MD2.GOLD()); fr.position.set(0, 4.4, 0); g.add(fr);
    for (const x of [-1.5, 1.5]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.1, .14, 2), MD2.GOLD()); p.position.set(x, 1, -.05); g.add(p); }
    if (cap) { const s = AC.textSprite(cap, { size: 36, scale: .9 }); s.position.set(0, 1.2, .3); g.add(s); }
    return g;
  }
  /** аудиогид қадамы: құралды көрсету + камера */
  showTool(name, snap) {
    if (!this.tools) return false; const T = this.tools[name] || this.tools.intro;
    for (const k in this.tools) { const o = this.tools[k]; if (o === T) { if (!o.visible) { o.visible = true; o.userData.appear = 0; } } }
    this.tour = { focus: T.userData.focus.clone(), view: T.userData.view.clone(), tool: T, t: 0 }; if (snap) { this.camera.position.copy(this.tour.view); this._look = this.tour.focus.clone(); this.camera.lookAt(this._look); T.userData.appear = .999; } return !!this.tools[name];
  }
  showAllTools() { for (const k in this.tools || {}) { const o = this.tools[k]; if (!o.visible) { o.visible = true; o.userData.appear = 0; } } }
  endTour() { this.tour = null; }
  openGate(i, instant) { const G = this.gates[i]; if (!G || G.open) return; G.open = true; G.anim = instant ? 1 : 0; if (instant) this.applyGate(G); }
  applyGate(G) { const k = easeOut(G.anim); G.setOpenSt(k); G.book.userData.setOpen(G.open ? Math.min(1, G.anim * 1.2) : 0); }
  setBookOpen(i, v) { const G = this.gates[i]; if (G) G.book.userData.setOpen(v); }
  setWorldMount(m) {
    if (!this.wMounts) return; this.wMount = m; for (const k in this.wMounts) this.wMounts[k].g.visible = k === m; const W = this.wp; if (MOUNTS[m].fly) W.y = Math.max(W.y, 5); else { W.y = 0; W.vy = 0; }
  }
  updateWorld(dt) {
    const W = this.wp, I = this.input(); const M = MOUNTS[this.wMount]; const fly = M.fly;
    const maxV = (I.boost ? 1.6 : 1) * (fly ? 13 : this.wMount === 'car' ? 14 : this.wMount === 'robot' ? 6.5 : 9);
    if (this.tour && !this.tour.manual && (I.fwd || I.turn || I.up)) this.tour.manual = true;
    if (this.tour && !this.tour.manual) { W.v *= .9; } else { W.v += (I.fwd * maxV - W.v) * Math.min(1, dt * (fly ? 1.6 : 3)); W.h += I.turn * dt * (fly ? 1.6 : 2.1); }
    if (fly) { W.vy += (I.up * 7 - W.vy) * Math.min(1, dt * 3); W.y = Math.max(1.6, Math.min(70, W.y + W.vy * dt)); }
    let nx = W.x + Math.sin(W.h) * W.v * dt, nz = W.z + Math.cos(W.h) * W.v * dt;
    if (!fly || W.y < 8) for (const c of this.colliders) { const d = Math.hypot(nx - c.x, nz - c.z); const R = c.r + 1; if (d < R) { nx = c.x + (nx - c.x) / d * R; nz = c.z + (nz - c.z) / d * R; } }
    const rr = Math.hypot(nx, nz); if (rr > 110) { nx *= 110 / rr; nz *= 110 / rr; }
    W.x = nx; W.z = nz;
    const mnt = this.wMounts[this.wMount]; mnt.g.position.set(W.x, W.y, W.z); mnt.g.rotation.y = W.h; mnt.g.rotation.z = fly ? -I.turn * .3 : 0;
    mnt.update(dt, this.t, Math.abs(W.v) * (this.wMount === 'robot' ? 2.4 : 5), I.turn, I.fwd > 0 || I.up > 0 ? .95 : .3);
    this.updateGuide(dt, new THREE.Vector3(W.x, W.y + (fly ? 1 : 1.6), W.z), W.h, this.worldScene, 2.6);
    if (this.tour && !this.tour.manual) { const G = this.guide.position; const f = this.tour.focus; G.lerp(new THREE.Vector3(f.x + 3, f.y + 2, f.z + 3), 1 - Math.exp(-dt * 2)); this.guidePos.copy(G); }
    this.updateWorldAnims(dt);
    // камера
    if (this.tour && !this.tour.manual) { this.tour.t += dt; this.camera.position.lerp(this.tour.view, 1 - Math.exp(-dt * 1.6)); const lk = this._look || (this._look = this.tour.focus.clone()); lk.lerp(this.tour.focus, 1 - Math.exp(-dt * 2.5)); this.camera.lookAt(lk); }
    else {
      const yaw = W.h + Math.PI + this.camYaw; const dist = fly ? 11 : this.wMount === 'car' ? 10 : 8.5; const tgt = new THREE.Vector3(W.x, W.y + 2.4, W.z);
      const cp = new THREE.Vector3(tgt.x + Math.sin(yaw) * dist * Math.cos(this.camPitch), tgt.y + dist * Math.sin(this.camPitch), tgt.z + Math.cos(yaw) * dist * Math.cos(this.camPitch)); cp.y = Math.max(cp.y, .8);
      this.camera.position.lerp(cp, 1 - Math.exp(-dt * 5)); this.camera.lookAt(tgt); (this._look ||= new THREE.Vector3()).copy(tgt); this.camYaw *= (1 - dt * .5);
    }
    // жақын нысандар → нұсқау
    let pr = null; const near = (x, z, r) => Math.hypot(W.x - x, W.z - z) < r;
    for (const G of this.gates) if (near(G.x, G.z, 4.2)) pr = { type: 'book', i: G.i };
    if (!pr && near(-8, 21, 4.5)) pr = { type: 'tour' }; if (!pr && this.simPed && near(8, 21, 4.5)) pr = { type: 'sim' }; if (!pr && near(19, 9, 4.5)) pr = { type: 'adal' }; if (!pr && near(0, 30, 5)) pr = { type: 'exit' };
    if (JSON.stringify(pr) !== JSON.stringify(this.prompt)) { this.prompt = pr; this.cb.onWorldPrompt?.(pr); }
  }
  updateWorldAnims(dt) {
    const t = this.t; this.exitPortal.userData.disk.material.uniforms.t.value = t;
    for (const G of this.gates) { if (G.open && G.anim < 1) { G.anim = Math.min(1, G.anim + dt * .7); this.applyGate(G); } G.holder.position.y = G.base.y + Math.sin(t * 2 + G.i) * .18; const cr = G.g.getObjectByName('spinc'); if (cr) cr.rotation.y += dt * .8; G.holder.rotation.y += G.open ? 0 : dt * .4; }
    this.site?.traverse(o => { if (o.name === 'spin') o.rotation.y += dt * .6; else if (o.name === 'spinz') o.rotation.z += dt * .8; else if (o.name === 'spinring') o.rotation.z += dt * 1.2; else if (o.name === 'beam') o.rotation.z = Math.sin(t * 1.6) * .3; else if (o.name === 'flag') { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 1.5; p.setZ(i, Math.sin(x * 2 - t * 5) * .15 * x / 3); } p.needsUpdate = true; } else if (o.name === 'goldman') o.rotation.y = Math.sin(t * .4) * .4; else if (o.name === 'train') { o.position.x = ((t * 4) % 70) - 30; } });
    for (const d of this.worldDrones || []) { const a = t * .3 + d.userData.ph; d.position.set(Math.cos(a) * 26, 12 + Math.sin(t + d.userData.ph) * 2, -20 + Math.sin(a) * 16); d.rotation.y = -a; V.animateDrone(d, t, 60, .3); }
    this.sim?.update(dt); const sb2 = this.simPed?.getObjectByName('stationBot'); if (sb2) V.animateGuide(sb2, t + 2, false);
    const sb = this.guideStation?.getObjectByName('stationBot'); if (sb) V.animateGuide(sb, t + 1, false);
    const md = this.adalStand?.getObjectByName('medal'); if (md) md.rotation.z = t * .8;
    for (const k in this.tools || {}) { const o = this.tools[k]; if (!o.visible || o.userData.appear == null || o.userData.appear >= 1) continue; o.userData.appear = Math.min(1, o.userData.appear + dt * 1.2); const e = easeOut(o.userData.appear); if (o.isSprite) { o.material.opacity = e; } else o.scale.setScalar(Math.max(.001, e)); if (k === 'compass') { const arc = o.getObjectByName('arc'); arc.geometry.setDrawRange(0, Math.floor(e * arc.geometry.index.count / 6) * 6); } }
    const cp = this.tools?.compass; if (cp?.visible) { const comp = cp.getObjectByName('compass'); const e = easeOut(cp.userData.appear ?? 1); comp.rotation.y = -e * Math.PI * 2; }
    for (const s of this.floatersWorld || []) s.position.y = s.userData.base + Math.sin(t + s.userData.ph) * .6;
  }
  simStart(type) {
    this.simEnd(); if (!this.worldScene) return null; const bb = this.siteBox; const c = bb.getCenter(new THREE.Vector3());
    const ctx = { site: this.site, siteCenter: new THREE.Vector3(c.x, 0, c.z), k: this.site.userData.k, S: this.worldScene, horseClone: (s) => this.horseClone(s), dropMixer: (m) => { this.mixers = this.mixers.filter(x => x !== m); } };
    this.sim = SIM.buildSim(type, this.worldScene, new THREE.Vector3(0, 0, -11), ctx);
    this.tour = { focus: this.sim.focus.clone(), view: this.sim.view.clone(), t: 0 }; return this.sim;
  }
  simEnd() { if (this.sim) { this.sim.dispose(); this.sim = null; this.tour = null; } }
  leaveWorldScene() {
    if (!this.worldScene) return;
    this.simEnd();
    for (const h of this.worldHorses || []) if (h.mixer) this.mixers = this.mixers.filter(m => m !== h.mixer);
    for (const k in this.wMounts || {}) { const mx = this.wMounts[k].g.userData.mixer; if (mx) this.mixers = this.mixers.filter(m => m !== mx); }
    this.worldScene.traverse(o => { o.geometry?.dispose?.(); });
    this.sparks = this.sparks.filter(s => !this.worldScene.getObjectById(s.id));
    this.worldScene = null; this.world = null; this.tools = null; this.gates = []; this.pickables = null; this.worldDrones = null; this.tour = null; this.prompt = null; this.floatersWorld = null;
    if (this.mountSet) { this.guide = this.mapScene.children.find(o => o.userData.kind === 'guide') || this.guide; this.guidePos?.set(this.player.x, this.player.y + 2, this.player.z); }
  }
  leaveWorld() { this.leaveWorldScene(); this.scene = this.mapScene; this.setMode('map'); }
}
