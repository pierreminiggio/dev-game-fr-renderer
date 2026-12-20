// Browser entry point: draws the frame for a given time. scripts/render.mjs calls window.renderAt(t).
import { computeFrame, FOV } from './timeline.js';
import { buildScene } from './scene.js';

const THREE = window.THREE;
const stage = document.getElementById('stage');
const caption = document.getElementById('cap');
const bar = document.getElementById('bar');

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
stage.insertBefore(renderer.domElement, stage.firstChild);

const createCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
const world = buildScene(THREE, { createCanvas, fov: FOV });

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  world.camera.aspect = window.innerWidth / window.innerHeight;
  world.camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize', resize);

window.renderAt = (t) => {
  const state = computeFrame(t);
  world.applyState(state);
  renderer.render(world.scene, world.camera);
  caption.textContent = state.caption;
  bar.style.width = `${state.progress * 100}%`;
};

window.renderAt(0);
window.__ready = true;
