// Builds the 3D room and the character (THREE and the canvas factory are injected, so it runs in Node tests).
import { paintEditor, SCREEN_SIZE } from './screen.js';

/** The character's feet sink slightly below the floor in the model, so he is lifted by this much. */
export const FLOOR_OFFSET = 0.03;

export function buildScene(THREE, { createCanvas, fov, screen }) {
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14171f);
  var cam = new THREE.PerspectiveCamera(fov, 9 / 16, 0.05, 60);
  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  var sun = new THREE.DirectionalLight(0xffffff, 0.8);
  sun.position.set(-3, 6, 4);
  scene.add(sun);
  var V = function (x, y, z) {
    return new THREE.Vector3(x, y, z);
  };
  var M = function (c) {
    return new THREE.MeshLambertMaterial({ color: c });
  };
  function box(w, h, d, c, x, y, z, p) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c));
    m.position.set(x, y, z);
    (p || scene).add(m);
    return m;
  }
  function cyl(r, h, c, x, y, z, p) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), M(c));
    m.position.set(x, y, z);
    (p || scene).add(m);
    return m;
  }
  function sph(r, c, x, y, z, p) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), M(c));
    m.position.set(x, y, z);
    (p || scene).add(m);
    return m;
  }
  /* room */
  box(10, 0.1, 10, 0x2a3042, 0, -0.05, 1);
  box(10, 4, 0.1, 0x1e2330, 0, 2, -4);
  box(0.1, 4, 10, 0x232a3b, -5, 2, 1);
  box(0.1, 4, 10, 0x232a3b, 5, 2, 1);
  cyl(1.6, 0.02, 0x3b4a6b, 0, 0.01, 0.8);
  box(0.9, 1.2, 0.03, 0xffd166, -2.5, 2, -3.93);
  box(0.6, 0.8, 0.03, 0x7ddc7a, -1.3, 2.1, -3.93);
  box(0.03, 1.4, 2, 0x2b4a7a, -4.93, 2, 0.5);
  cyl(0.2, 0.4, 0x8a5a3c, -3.9, 0.2, -3.2);
  sph(0.35, 0x3fae5a, -3.9, 0.7, -3.2);
  /* room details */
  var BM = function (c) {
    return new THREE.MeshBasicMaterial({ color: c });
  };
  var WH = 0xdfe4ee;
  box(10, 0.12, 0.04, WH, 0, 0.06, -3.93);
  box(0.04, 0.12, 10, WH, -4.93, 0.06, 1);
  box(0.04, 0.12, 10, WH, 4.93, 0.06, 1);
  box(10, 0.04, 0.02, 0x3b4a6b, 0, 1.1, -3.94);
  box(0.02, 0.04, 10, 0x3b4a6b, -4.94, 1.1, 1);
  box(0.02, 0.04, 10, 0x3b4a6b, 4.94, 1.1, 1);
  cyl(1.75, 0.015, 0xffd166, 0, 0.005, 0.8);
  box(0.06, 0.07, 2.15, WH, -4.9, 2.73, 0.5);
  box(0.12, 0.05, 2.25, WH, -4.86, 1.27, 0.5);
  box(0.06, 1.5, 0.07, WH, -4.9, 2, -0.58);
  box(0.06, 1.5, 0.07, WH, -4.9, 2, 1.58);
  box(0.04, 1.4, 0.04, WH, -4.9, 2, 0.5);
  box(0.04, 0.04, 2, WH, -4.9, 2, 0.5);
  var rod = cyl(0.015, 2.9, 0x9aa3b8, -4.82, 2.95, 0.5);
  rod.rotation.x = Math.PI / 2;
  box(0.06, 1.7, 0.55, 0xc96b5f, -4.82, 2.05, -0.75);
  box(0.06, 1.7, 0.55, 0xc96b5f, -4.82, 2.05, 1.75);
  var wl = new THREE.PointLight(0x7fb2ff, 0.5, 8);
  wl.position.set(-4, 2.2, 0.5);
  scene.add(wl);
  box(1.1, 0.3, 2.1, 0x4a3626, -4.3, 0.2, -1.6);
  box(1.0, 0.2, 2.0, 0xe8ecf5, -4.3, 0.45, -1.6);
  box(1.02, 0.08, 1.3, 0x3b4a6b, -4.3, 0.58, -1.2);
  box(0.7, 0.12, 0.4, 0xffffff, -4.3, 0.62, -2.4);
  box(1.2, 0.7, 0.06, 0x4a3626, -4.3, 0.65, -2.7);
  box(0.04, 2.2, 0.3, 0x6b4f3a, -0.65, 1.1, -3.78);
  box(0.04, 2.2, 0.3, 0x6b4f3a, 0.65, 1.1, -3.78);
  box(1.3, 2.2, 0.02, 0x2a1f16, 0, 1.1, -3.92);
  var bc = [0xff8fb1, 0x7cc4ff, 0xffd166, 0x7ddc7a, 0xff9f6b, 0xb69cff, 0xf4f6fb];
  for (var sh = 0; sh < 5; sh++) {
    var sy = 0.4 + sh * 0.45;
    box(1.3, 0.03, 0.3, 0x6b4f3a, 0, sy, -3.78);
    if (sh < 4) {
      var bxx = -0.58;
      for (var bk = 0; bk < 10; bk++) {
        var bw = 0.045 + ((bk * 7 + sh * 3) % 4) * 0.012,
          bh = 0.24 + ((bk * 5 + sh * 2) % 4) * 0.04;
        box(bw, bh, 0.2, bc[(bk * 3 + sh) % 7], bxx + bw / 2, sy + 0.015 + bh / 2, -3.78);
        bxx += bw + 0.012;
      }
    }
  }
  cyl(0.07, 0.12, 0x8a5a3c, 0.4, 2.28, -3.78);
  sph(0.12, 0x3fae5a, 0.4, 2.42, -3.78);
  var ck = cyl(0.25, 0.03, 0xf4f6fb, 3.9, 2.9, -3.92);
  ck.rotation.x = Math.PI / 2;
  box(0.02, 0.16, 0.01, 0x14171f, 3.9, 2.95, -3.9);
  box(0.12, 0.02, 0.01, 0x14171f, 3.95, 2.9, -3.9);
  [
    [0.8, 1.75, 0xffd166],
    [1, 1.95, 0xff8fb1],
    [0.78, 2, 0x7cc4ff],
    [1.02, 1.72, 0x7ddc7a],
  ].forEach(function (n) {
    box(0.11, 0.11, 0.005, n[2], n[0], n[1], -3.93);
  });
  box(0.5, 0.4, 0.03, 0x14171f, 3, 2.2, -3.93);
  box(0.42, 0.32, 0.01, 0x2b4a7a, 3, 2.2, -3.915);
  box(0.06, 2.1, 0.95, 0x6b4f3a, 4.93, 1.05, 2.2);
  sph(0.04, 0xffd166, 4.88, 1, 1.85);
  for (var sl = 0; sl < 10; sl++) {
    sph(0.04, 0xffd166, 0.9 + sl * 0.3, 3 - 0.1 * Math.sin((sl / 9) * Math.PI), -3.9).material = BM(
      sl % 2 ? 0xffd166 : 0xff8fb1,
    );
  }
  cyl(0.18, 0.03, 0x2b3243, 4.3, 0.015, -3.3);
  cyl(0.012, 1.6, 0x9aa3b8, 4.3, 0.8, -3.3);
  var fs = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 0.3, 16), BM(0xffe2a8));
  fs.position.set(4.3, 1.75, -3.3);
  scene.add(fs);
  var fl = new THREE.PointLight(0xffd9a0, 0.6, 7);
  fl.position.set(4.3, 1.6, -3);
  scene.add(fl);
  cyl(0.1, 0.03, 0x2b3243, 1.25, 0.795, -3.55);
  var arm = cyl(0.01, 0.45, 0x9aa3b8, 1.25, 1.02, -3.55);
  arm.rotation.z = -0.25;
  var ls = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.11, 0.12, 14), BM(0xffe2a8));
  ls.position.set(1.38, 1.22, -3.5);
  ls.rotation.z = -0.5;
  scene.add(ls);
  var dll = new THREE.PointLight(0xffd9a0, 0.6, 3.5);
  dll.position.set(1.4, 1.15, -3.4);
  scene.add(dll);
  cyl(0.04, 0.09, 0xf4f6fb, 2.75, 0.825, -3.3);
  var hd = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 12), M(0xf4f6fb));
  hd.position.set(2.8, 0.825, -3.3);
  scene.add(hd);
  box(0.22, 0.02, 0.3, 0xffd166, 1.5, 0.79, -3.15);
  box(0.01, 0.01, 0.15, 0x14171f, 1.45, 0.805, -3.15);
  box(0.3, 0.006, 0.25, 0x232a3b, 2.55, 0.783, -3.15);
  box(0.06, 0.025, 0.1, 0xf4f6fb, 2.55, 0.8, -3.15);
  for (var kr = 0; kr < 3; kr++)
    for (var kc = 0; kc < 10; kc++) box(0.04, 0.012, 0.04, 0x4a5470, 1.77 + kc * 0.047, 0.8, -3.2 + kr * 0.05);
  cyl(0.05, 0.07, 0x8a5a3c, 2.75, 0.815, -3.65);
  sph(0.09, 0x3fae5a, 2.75, 0.92, -3.65);
  cyl(0.22, 0.03, 0x2b3243, 2, 0.03, -1.95);
  box(0.46, 0.03, 0.46, 0xffd166, 2, 0.5, -1.95);

  /* desk, monitor, stool */
  box(1.8, 0.06, 0.8, 0x6b4f3a, 2, 0.75, -3.4);
  [
    [-0.84, -0.34],
    [0.84, -0.34],
    [-0.84, 0.34],
    [0.84, 0.34],
  ].forEach(function (l) {
    box(0.06, 0.75, 0.06, 0x4a3626, 2 + l[0], 0.375, -3.4 + l[1]);
  });
  box(0.08, 0.3, 0.08, 0x0b0e14, 2, 0.93, -3.55);
  box(1, 0.6, 0.04, 0x0b0e14, 2, 1.25, -3.5);
  box(0.5, 0.02, 0.16, 0x2b3243, 2, 0.79, -3.15);
  cyl(0.03, 0.4, 0x3a4358, 2, 0.25, -1.95);
  box(0.5, 0.06, 0.5, 0x3a4358, 2, 0.46, -1.95);
  var cv = createCanvas(SCREEN_SIZE.width, SCREEN_SIZE.height);
  paintEditor(cv.getContext('2d'), screen);
  var tex = new THREE.CanvasTexture(cv);
  var scr = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.52), new THREE.MeshBasicMaterial({ map: tex }));
  scr.position.set(2, 1.25, -3.478);
  scene.add(scr);
  /* character */
  var ch = new THREE.Group();
  scene.add(ch);
  var SK = 0xf1c6a5,
    GR = 0x7ddc7a,
    JE = 0x3b4a6b,
    YE = 0xffd166;
  box(0.42, 0.56, 0.24, GR, 0, 1.08, 0, ch);
  cyl(0.05, 0.1, SK, 0, 1.4, 0, ch);
  sph(0.17, SK, 0, 1.56, 0, ch);
  var hr = sph(0.18, 0x2b2b3a, 0, 1.6, -0.04, ch);
  hr.scale.set(1, 0.92, 1);
  [-0.065, 0.065].forEach(function (x) {
    var t = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 8, 20), M(0x0f172a));
    t.position.set(x, 1.57, 0.165);
    ch.add(t);
    sph(0.014, 0x0f172a, x, 1.57, 0.168, ch);
  });
  var hp = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.02, 8, 24), M(YE));
  hp.position.set(0, 1.37, 0);
  hp.rotation.x = Math.PI / 2;
  ch.add(hp);
  /* head and hoodie details */
  var HC = 0x2b2b3a,
    SD = 0xe3b08e;
  [
    [0, 1.58, -0.08, 0.17],
    [-0.15, 1.62, 0, 0.07],
    [0.15, 1.62, 0, 0.07],
    [0.05, 1.76, 0.02, 0.07],
    [-0.07, 1.68, 0.11, 0.05],
    [0, 1.7, 0.12, 0.05],
    [0.07, 1.68, 0.11, 0.05],
  ].forEach(function (h) {
    sph(h[3], HC, h[0], h[1], h[2], ch);
  });
  sph(0.035, SK, -0.17, 1.55, 0, ch).scale.x = 0.5;
  sph(0.035, SK, 0.17, 1.55, 0, ch).scale.x = 0.5;
  sph(0.02, SD, 0, 1.54, 0.172, ch);
  [-0.1, 0.1].forEach(function (x) {
    sph(0.02, 0xf2a1a1, x, 1.52, 0.14, ch).scale.z = 0.3;
  });
  [-0.065, 0.065].forEach(function (x) {
    box(0.06, 0.012, 0.012, HC, x, 1.625, 0.165, ch);
    sph(0.03, 0xffffff, x, 1.57, 0.152, ch).scale.z = 0.4;
  });
  var lidL = sph(0.032, SK, -0.065, 1.57, 0.158, ch),
    lidR = sph(0.032, SK, 0.065, 1.57, 0.158, ch);
  lidL.scale.set(1, 0.01, 0.35);
  lidR.scale.set(1, 0.01, 0.35);
  box(0.03, 0.01, 0.01, 0x0f172a, 0, 1.575, 0.168, ch);
  [-1, 1].forEach(function (s) {
    box(0.01, 0.01, 0.15, 0x0f172a, s * 0.11, 1.575, 0.09, ch);
  });
  var sm = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.006, 6, 14, Math.PI), M(0x0f172a));
  sm.position.set(0, 1.515, 0.165);
  sm.rotation.z = Math.PI;
  ch.add(sm);
  var om = sph(0.028, 0x5a1f2a, 0, 1.495, 0.155, ch);
  om.scale.set(1, 0.01, 0.5);
  [-1, 1].forEach(function (s) {
    var c = cyl(0.05, 0.05, YE, s * 0.14, 1.37, 0.02, ch);
    c.rotation.z = Math.PI / 2;
  });
  sph(0.17, 0x62c25f, 0, 1.38, -0.1, ch).scale.set(1.1, 0.6, 0.7);
  box(0.3, 0.14, 0.02, 0x62c25f, 0, 0.93, 0.125, ch);
  box(0.44, 0.05, 0.26, 0x62c25f, 0, 0.82, 0, ch);
  [-0.04, 0.04].forEach(function (x) {
    cyl(0.006, 0.14, 0xffffff, x, 1.24, 0.128, ch);
  });
  box(0.09, 0.07, 0.01, YE, -0.1, 1.2, 0.123, ch);
  box(0.05, 0.008, 0.012, 0x14171f, -0.1, 1.21, 0.129, ch);
  box(0.035, 0.008, 0.012, 0x14171f, -0.105, 1.19, 0.129, ch);

  function limb(x, y, len, col, hand, sw) {
    var p = new THREE.Group();
    p.position.set(x, y, 0);
    ch.add(p);
    cyl(sw, len, col, 0, -len / 2, 0, p);
    if (hand) sph(0.06, SK, 0, -len - 0.02, 0, p);
    else box(0.12, 0.07, 0.26, 0xf4f6fb, 0, -len - 0.02, 0.06, p);
    return p;
  }
  var aL = limb(-0.27, 1.3, 0.5, GR, true, 0.055),
    aR = limb(0.27, 1.3, 0.5, GR, true, 0.055),
    lL = limb(-0.1, 0.8, 0.78, JE, false, 0.08),
    lR = limb(0.1, 0.8, 0.78, JE, false, 0.08);
  [aL, aR].forEach(function (a) {
    cyl(0.062, 0.05, 0x62c25f, 0, -0.46, 0, a);
    sph(0.028, SK, 0.045, -0.5, 0.035, a);
  });
  var wt = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 6, 14), M(YE));
  wt.position.set(0, -0.4, 0);
  wt.rotation.x = Math.PI / 2;
  aL.add(wt);
  box(0.045, 0.012, 0.045, 0x14171f, 0, -0.4, 0.07, aL);
  [lL, lR].forEach(function (l) {
    cyl(0.088, 0.06, 0x4a5c82, 0, -0.72, 0, l);
    box(0.128, 0.012, 0.2, YE, 0, -0.81, 0.06, l);
    sph(0.06, 0xf4f6fb, 0, -0.8, 0.16, l).scale.set(1, 0.6, 0.8);
  });

  function applyState(state) {
    const { character: c, pose, face, camera } = state;
    ch.position.set(c.x, c.y + FLOOR_OFFSET, c.z);
    ch.rotation.y = c.rotY;
    ch.scale.y = c.scaleY;
    lL.rotation.x = pose.legL;
    lR.rotation.x = pose.legR;
    aL.rotation.x = pose.armLX;
    aR.rotation.x = pose.armRX;
    aL.rotation.z = pose.armLZ;
    aR.rotation.z = pose.armRZ;
    lidL.scale.y = lidR.scale.y = face.lid;
    om.scale.y = face.mouthOpen;
    cam.position.set(...camera.position);
    cam.lookAt(...camera.lookAt);
  }
  return { scene, camera: cam, character: ch, applyState };
}
