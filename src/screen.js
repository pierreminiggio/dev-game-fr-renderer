// Paints the code editor shown on the monitor (2D canvas context injected, so it is testable).
export const SCREEN_SIZE = { width: 512, height: 288 };

export function paintEditor(g) {
  g.fillStyle = '#0b0e14';
  g.fillRect(0, 0, 512, 288);
  g.fillStyle = '#232a3b';
  g.fillRect(0, 0, 512, 30);
  g.fillStyle = '#aab3c5';
  g.font = '16px monospace';
  g.fillText('boucle.py', 14, 20);
  g.font = '28px monospace';
  g.fillStyle = '#ff8fb1';
  g.fillText('for', 20, 90);
  g.fillStyle = '#d7dce8';
  g.fillText('i', 74, 90);
  g.fillStyle = '#ff8fb1';
  g.fillText('in', 104, 90);
  g.fillStyle = '#7cc4ff';
  g.fillText('range', 146, 90);
  g.fillStyle = '#d7dce8';
  g.fillText('(', 286, 90);
  g.fillStyle = '#ff9f6b';
  g.fillText('3', 306, 90);
  g.fillStyle = '#d7dce8';
  g.fillText('):', 326, 90);
  g.fillStyle = '#2a3550';
  g.fillRect(0, 106, 512, 40);
  g.fillStyle = '#7cc4ff';
  g.fillText('print', 60, 136);
  g.fillStyle = '#d7dce8';
  g.fillText('(i)', 190, 136);
  g.fillStyle = '#aab3c5';
  g.font = '14px monospace';
  g.fillText('SORTIE', 20, 200);
  g.fillStyle = '#7ddc7a';
  g.font = '26px monospace';
  g.fillText('0  1  2', 20, 240);
}
