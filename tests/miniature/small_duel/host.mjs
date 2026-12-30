// Dedicated Node host for P-VIS-03 / P04-C07 Small Duel & A01 comparison runs.
// Executes actual Three.js geometry, camera, matrices, simulation, and visual controllers.
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

const read = p => fs.readFileSync(p, 'utf8');
const three = await import(pathToFileURL('dist/three/three.module.min.js'));
const noop = () => {};
const width = Number(process.env.VIEW_W) || 1024;
const height = Number(process.env.VIEW_H) || 768;
const rect = () => ({width, height, left: 0, top: 0, right: width, bottom: height});

const handlers = {};
const dom = new Map();
const fxOps = {pills: [], strokes: 0};

function makeContext() {
 let stack = [];
 return new Proxy({
  globalAlpha: 1, strokeStyle: '#fff', fillStyle: '#000', lineWidth: 1,
  save() { stack.push([this.strokeStyle, this.fillStyle, this.lineWidth, this.globalAlpha]); },
  restore() { if (stack.length) [this.strokeStyle, this.fillStyle, this.lineWidth, this.globalAlpha] = stack.pop(); },
  beginPath() { this._lastRoundRect = null; },
  roundRect(x, y, w, h, r) { this._lastRoundRect = {x, y, w, h, r}; },
  stroke() {
   fxOps.strokes++;
   if (this._lastRoundRect && (this.strokeStyle === '#f1f6f5' || this.strokeStyle === '#ff3948')) {
    fxOps.pills.push({outline: this.strokeStyle, ...this._lastRoundRect});
   }
  },
  fillRect() {}, fill() {}, clip() {}, moveTo() {}, lineTo() {}, arc() {}, closePath() {},
  clearRect() { fxOps.pills.length = 0; fxOps.strokes = 0; },
  measureText: s => ({width: String(s).length * 7}),
  createLinearGradient: () => ({addColorStop: noop}),
  createRadialGradient: () => ({addColorStop: noop}),
  getImageData: () => ({data: new Uint8Array(4)}),
 }, {get: (o, k) => o[k] ?? noop});
}

class Element {
 constructor(id = '', tag = 'DIV') {
  this._attrs = {};
  this._classes = new Set();
  Object.assign(this, {
   parentElement: {}, id, tagName: tag, value: '', textContent: '', _innerHTML: '',
   style: {setProperty: noop, removeProperty: noop},
   classList: {
    add: (...c) => c.forEach(x => this._classes.add(x)),
    remove: (...c) => c.forEach(x => this._classes.delete(x)),
    toggle: (c, f) => { const on = f ?? !this._classes.has(c); on ? this._classes.add(c) : this._classes.delete(c); return on; },
    contains: c => this._classes.has(c),
   },
   dataset: {}, children: [], options: [], hidden: false, disabled: false, checked: false,
   width, height, clientWidth: width, clientHeight: height,
   getBoundingClientRect: rect,
   addEventListener: noop, removeEventListener: noop, setPointerCapture: noop, add: noop,
   append: (...nodes) => { for (const n of nodes) if (n && typeof n === 'object') { n.parentElement = this; this.children.push(n); } },
   appendChild: n => { if (n && typeof n === 'object') { n.parentElement = this; this.children.push(n); } return n; },
   replaceChildren: noop, remove: noop, focus: noop, blur: noop,
   getContext: () => this.ctx ??= makeContext(),
   closest: () => null, contains: () => false,
  });
 }
 get innerHTML() { return this._innerHTML; }
 set innerHTML(html) {
  this._innerHTML = String(html);
  // Register elements with id= and data-* buttons so querySelectorAll works cleanly.
  this._parsedButtons = [];
  for (const m of this._innerHTML.matchAll(/<(\w+)([^>]*)>/g)) {
   const tag = m[1].toUpperCase(), attrs = m[2];
   const idm = attrs.match(/\bid="([^"]+)"/);
   const el = idm ? get(idm[1]) : new Element('', tag);
   el.tagName = tag;
   el.parentElement = this;
   if (/\bhidden\b/.test(attrs)) el.hidden = true;
   for (const dm of attrs.matchAll(/\bdata-([a-z0-9-]+)="([^"]+)"/g)) {
    el.dataset[dm[1]] = dm[2];
    el._attrs['data-' + dm[1]] = dm[2];
   }
   if (tag === 'BUTTON') this._parsedButtons.push(el);
  }
 }
 setAttribute(k, v) { this._attrs[k] = String(v); this[k] = String(v); }
 getAttribute(k) { return this._attrs[k] ?? this[k] ?? null; }
 removeAttribute(k) { delete this._attrs[k]; delete this[k]; }
 querySelectorAll(q) {
  if (q === 'input') return [new Element(), new Element()];
  if (q === 'button') return this._parsedButtons ?? [];
  const dm = q.match(/^\[data-([a-z0-9-]+)\]$/);
  if (dm) return (this._parsedButtons ?? []).filter(b => dm[1] in b.dataset);
  return [];
 }
 querySelector(q) {
  if (q.startsWith('#')) return get(q.slice(1));
  return get(q);
 }
 click() { if (!this.disabled) this.onclick?.({target: this}); }
}

function get(k) {
 if (!dom.has(k)) dom.set(k, new Element(k));
 return dom.get(k);
}
const listen = (k, f) => (handlers[k] ??= []).push(f);

Object.assign(globalThis, {
 window: globalThis, self: globalThis, VEILWARDS_BUILD_MODE: 'solo',
 location: new URL('http://localhost/'),
 innerWidth: width, innerHeight: height, devicePixelRatio: 1,
 Option: Element, HTMLElement: Element, HTMLInputElement: class {}, HTMLSelectElement: class {}, Element,
 document: {
  body: get('body'), documentElement: get('html'), activeElement: get('body'),
  createElement: tag => new Element('', String(tag || 'DIV').toUpperCase()),
  getElementById: get, addEventListener: listen, removeEventListener: noop,
  querySelector: q => get(q.startsWith('#') ? q.slice(1) : q),
  querySelectorAll: () => [],
 },
 localStorage: {getItem: () => null, setItem: noop, removeItem: noop},
 requestAnimationFrame: noop, cancelAnimationFrame: noop,
 matchMedia: q => ({
  matches: (q.includes('portrait') && height > width) || (q.includes('pointer: coarse') && !!process.env.TOUCH),
  addEventListener: noop,
 }),
 addEventListener: listen, removeEventListener: noop,
 getComputedStyle: () => ({getPropertyValue: () => ''}),
 ResizeObserver: class { observe() {} },
 screen: {width, height},
});

class Renderer {
 shadowMap = {};
 info = {
  autoReset: false,
  reset() { this.render.calls = 0; this.render.triangles = 0; },
  render: {calls: 0, triangles: 0},
  memory: {geometries: 0, textures: 0},
 };
 getRenderTarget() { return null; }
 setRenderTarget() {}
 getActiveCubeFace() { return 0; }
 getActiveMipmapLevel() { return 0; }
 getClearColor(c) { return c; }
 getClearAlpha() { return 1; }
 clear() {}
 getDrawingBufferSize(v) { return v.set(width, height); }
 getPixelRatio() { return 1; }
 setDrawingBufferSize() {}
 setClearColor() {}
 render(scene, camera) {
  scene.updateMatrixWorld();
  camera.updateMatrixWorld();
  let calls = 0, tris = 0;
  scene.traverse(obj => {
   if (!obj.visible || !obj.geometry) return;
   const g = obj.geometry;
   let count = 1;
   if (obj.isInstancedMesh) {
    count = obj.count;
    if (!count) return;
   } else if (g.isInstancedBufferGeometry) {
    count = g.instanceCount;
    if (!count) return;
   }
   const primTris = g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
   calls += 1;
   tris += primTris * count;
  });
  this.info.render.calls += calls;
  this.info.render.triangles += tris;
 }
 getContext() { return {isContextLost: () => false}; }
}

const targetPath = process.argv[2];
const htmlPath = targetPath.endsWith('.html')
 ? targetPath
 : 'dist/' + fs.readdirSync('dist').find(f => f.includes(targetPath) && f.endsWith('.html'));
const html = read(htmlPath);
const src = html.slice(html.indexOf("(()=>{'use strict';"), html.lastIndexOf('scheduleFrame();\n})();'));
const scripts = process.argv.slice(3).map(p => read(p)).join('\n');
const meta = JSON.parse(html.match(/const BENCHMARK_BUILD=(.*?);/)[1]);
const fn = new Function('THREE', 'BENCHMARK_BUILD', 'fxOps', 'fs', 'handlers', src + '\n' + scripts + '\n})();');
fn({...three, WebGLRenderer: Renderer}, meta, fxOps, fs, handlers);
