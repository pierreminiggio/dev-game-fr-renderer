// Paints the code editor shown on the monitor during the intro (2D canvas context injected, so it is testable).
import { tokenizePython } from './python-highlight.js';

export const SCREEN_SIZE = { width: 512, height: 288 };
/** What fits on the monitor. */
export const SCREEN_LIMITS = { codeLines: 4, codeColumns: 28, outputColumns: 30 };
/** Used when the intro is rendered without an episode. */
export const DEFAULT_SCREEN = { filename: 'boucle.py', code: 'for i in range(3):\n    print(i)', stdout: '0\n1\n2' };

const COLORS = { keyword: '#ff8fb1', builtin: '#7cc4ff', string: '#ffd166', number: '#ff9f6b', comment: '#6b7488', plain: '#d7dce8' };
const CODE_SIZE = 28;
const CHAR_WIDTH = CODE_SIZE * 0.6; // monospace
const LINE_HEIGHT = 40;

/** The output fits on a single line of the monitor. */
export const screenOutput = (stdout) => stdout.split('\n').join('  ');

export function paintEditor(g, { filename, code, stdout } = DEFAULT_SCREEN) {
  g.fillStyle = '#0b0e14';
  g.fillRect(0, 0, 512, 288);
  g.fillStyle = '#232a3b';
  g.fillRect(0, 0, 512, 30);
  g.fillStyle = '#aab3c5';
  g.font = '16px monospace';
  g.fillText(filename, 14, 20);

  const lines = code.split('\n');
  g.fillStyle = '#2a3550';
  g.fillRect(0, 42 + (lines.length - 1) * LINE_HEIGHT, 512, LINE_HEIGHT); // the line being written
  g.font = `${CODE_SIZE}px monospace`;
  lines.forEach((line, row) => {
    let column = 0;
    for (const { type, text } of tokenizePython(line)) {
      g.fillStyle = COLORS[type];
      if (text.trim() !== '') g.fillText(text, 20 + column * CHAR_WIDTH, 70 + row * LINE_HEIGHT);
      column += text.length;
    }
  });

  g.fillStyle = '#aab3c5';
  g.font = '14px monospace';
  g.fillText('SORTIE', 20, 222);
  g.fillStyle = '#7ddc7a';
  g.font = '26px monospace';
  g.fillText(screenOutput(stdout), 20, 258);
}
