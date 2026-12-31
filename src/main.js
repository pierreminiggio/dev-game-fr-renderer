// Browser entry point. scripts/render.mjs calls window.renderAt(t).
// Without ?episode=<id> it draws the 3D intro only; with it, the whole episode (intro, then the code scene).
import { computeFrame, FOV } from './timeline.js';
import { buildScene } from './scene.js';
import { buildTimeline, computeEpisodeFrame } from './episode-timeline.js';
import { tokenizePython } from './python-highlight.js';
import { splitNarration } from './narration.js';
import { loadEpisode, parseEpisodeId } from './shorts.js';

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
  const readJson = async (file) => {
    const response = await fetch(`/${file}`);
    if (!response.ok) throw new Error(`Episode "${episodeId}" not found (${file})`);
    return response.json();
  };
  // scripts/render.mjs hands over the episode re-timed on its narration.
  const episode = window.__episode ?? await loadEpisode(episodeId, readJson);
  document.body.classList.toggle('short', parseEpisodeId(episodeId).short);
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

const narrationNodes = (text) => splitNarration(text).map((part) =>
  (part.type === 'text' ? document.createTextNode(part.text) : codeElement(part.text)));

function drawCodeScene(frame) {
  const scene = $('code-scene');
  scene.style.display = frame.overlayOpacity > 0 ? 'flex' : 'none';
  scene.style.opacity = frame.overlayOpacity;
  scene.classList.toggle('split', frame.code.split);
  scene.classList.toggle('dense', frame.code.dense);
  const { short } = frame;
  scene.classList.toggle('short', short !== null);
  scene.classList.toggle('text-only', short?.textOnly === true);
  if (short) {
    $('editor').style.display = short.showCode ? '' : 'none';
    $('output').style.display = short.showOutput ? '' : 'none';
    $('code').style.fontSize = `${short.codeSize}vmin`;
    $('out').style.fontSize = `${short.outputSize}vmin`;
  }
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
  $('narration').replaceChildren(...narrationNodes(short ? short.caption : frame.narration));
  $('countdown').style.display = frame.countdown ? 'flex' : 'none';
  if (frame.countdown) {
    $('countdown-number').textContent = String(frame.countdown.number);
    $('countdown-question').replaceChildren(...narrationNodes(frame.countdown.question ?? ''));
  }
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
