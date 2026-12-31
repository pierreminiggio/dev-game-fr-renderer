// Browser entry point of public/thumbnail.html?episode=<id>: the character in his room, then the texts over it.
import { buildScene } from './scene.js';
import { thumbnailSpec } from './thumbnail.js';
import { loadEpisode, parseEpisodeId } from './shorts.js';

const THREE = window.THREE;
const id = new URLSearchParams(window.location.search).get('episode');
const episode = await loadEpisode(id, async (file) => (await fetch(`/${file}`)).json());
const { short } = parseEpisodeId(id);
const [width, height] = short ? [1080, 1920] : [1280, 720];
document.body.classList.toggle('short', short);
const spec = thumbnailSpec(episode);

let monitor;
const createCanvas = (width, height) => {
  monitor = Object.assign(document.createElement('canvas'), { width, height });
  return monitor;
};
const world = buildScene(THREE, { createCanvas, fov: 50, screen: episode.intro });
if (spec.screen) {
  const g = monitor.getContext('2d');
  g.fillStyle = '#0b0e14';
  g.fillRect(0, 0, monitor.width, monitor.height);
  g.fillStyle = '#d7dce8';
  g.font = '34px monospace';
  spec.screen.forEach((line, i) => g.fillText(line, 24, 70 + i * 44));
}

const { pose } = spec;
world.applyState({
  character: { x: 0, y: 0, z: 1.2, rotY: pose.turn, scaleY: 1 },
  pose: { legL: 0, legR: 0, armLX: 0, armRX: 0, armLZ: pose.armLZ, armRZ: pose.armRZ },
  face: { lid: 0.01, mouthOpen: pose.mouthOpen },
  camera: { position: [0, 1.6, short ? 4.3 : 3.55], lookAt: [0, 1.38, 1.2] },
});
world.camera.aspect = width / height;
// The character sits on the right of a landscape thumbnail, and under the texts of a vertical one.
const [shiftX, shiftY] = short ? [0, -380] : [-350, 0];
world.camera.setViewOffset(width, height, shiftX, shiftY, width, height);
world.camera.updateProjectionMatrix();

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(width, height);
document.body.prepend(renderer.domElement);
renderer.render(world.scene, world.camera);

const text = (element, value) => { document.getElementById(element).textContent = value; };
text('number', `Python #${spec.number}`);
text('label', spec.label);
text('keyword', spec.keyword);
text('output', spec.output);
text('tagline', spec.tagline);
document.getElementById('keyword').style.fontSize = `${spec.keywordSize}px`;
await document.fonts.ready;
window.__ready = true;
