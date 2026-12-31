// Browser entry point. scripts/render.mjs calls window.renderAt(t).
// Without ?episode=<id> it draws the 3D intro only; with it, the whole episode (intro, then the code scene).
import { computeFrame, FOV } from './timeline.js';
import { buildScene } from './scene.js';
import { buildTimeline, computeEpisodeFrame } from './episode-timeline.js';
import { tokenizePython } from './python-highlight.js';
import { splitNarration } from './narration.js';

const THREE = window.THREE;
const $ = (id) => document.getElementById(id);
const stage = $('stage');

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
stage.insertBefore(renderer.domElement, stage.firstChild);

const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text });

const episodeId = new URLSearchParams(window.location.search).get('episode');
let timeline = null;
let screen; // what the monitor shows during the intro
if (episodeId) {
  const response = await fetch(`/episodes/${episodeId}.json`);
  if (!response.ok) throw new Error(`Episode "${episodeId}" not found`);
  const episode = await response.json();
  screen = episode.intro;
  timeline = buildTimeline(episode);
  $('chapters').replaceChildren(...timeline.chapters.map((c) => Object.assign(el('div', ''), { style: `flex:${c.end - c.start}` })));
}

const createCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
const world = buildScene(THREE, { createCanvas, fov: FOV, screen });

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  world.camera.aspect = window.innerWidth / window.innerHeight;
  world.camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize', resize);


function drawIntro(t, options) {
  const state = computeFrame(t, options);
  world.applyState(state);
  renderer.render(world.scene, world.camera);
  $('cap').textContent = state.caption;
  $('bar').style.width = `${state.progress * 100}%`;
}

function codeElement(code) {
  const element = el('code', 'inline-code', '');
  element.replaceChildren(...tokenizePython(code).map((tok) => el('span', `t-${tok.type}`, tok.text)));
  return element;
}

function drawCodeScene(frame) {
  const scene = $('code-scene');
  scene.style.display = frame.overlayOpacity > 0 ? 'flex' : 'none';
  scene.style.opacity = frame.overlayOpacity;
  scene.classList.toggle('split', frame.code.split);
  scene.classList.toggle('dense', frame.code.dense);
  $('chapter-title').textContent = frame.chapter.title;
  $('chapter-count').textContent = `${frame.chapter.index + 1} / ${frame.chapter.count}`;
  $('tab').textContent = frame.code.filename;
  const { typed, cursorAt } = frame.code;
  // At the end of the program the cursor is a block; inside it, a thin bar that does not push the text around.
  const inside = cursorAt < typed.length;
  let offset = 0;
  const tokens = tokenizePython(typed).flatMap((tok) => {
    const from = offset;
    offset += tok.text.length;
    const part = (text) => el('span', `t-${tok.type}`, text);
    if (!inside || cursorAt < from || cursorAt >= offset) return [part(tok.text)];
    return [part(tok.text.slice(0, cursorAt - from)), el('span', frame.code.cursor ? 'caret' : 'caret off', ''), part(tok.text.slice(cursorAt - from))];
  });
  if (!inside) tokens.push(el('span', frame.code.cursor ? 'cursor' : 'cursor off', '█')); // hidden, not removed: no resizing
  $('code').replaceChildren(...tokens);
  $('out').replaceChildren(...frame.code.output.map((line, i) => el('span', frame.code.isError && i >= frame.code.errorFrom ? 'error' : '', `${line}\n`)));
  $('narration').replaceChildren(
    ...splitNarration(frame.narration).map((part) =>
      part.type === 'text'
        ? document.createTextNode(part.text)
        : codeElement(part.text)),
  );
  $('countdown').style.display = frame.countdown ? 'flex' : 'none';
  if (frame.countdown) $('countdown-number').textContent = String(frame.countdown.number);
  [...$('chapters').children].forEach((segment, i) => {
    segment.className = i === frame.chapter.index ? 'current' : frame.progress >= frame.chapters[i].to ? 'done' : '';
  });
}

window.renderAt = (t) => {
  if (!timeline) return drawIntro(t);
  const frame = computeEpisodeFrame(timeline, t);
  drawIntro(frame.introTime, frame.introOptions);
  drawCodeScene(frame);
};

window.renderAt(0);
window.__ready = true;
