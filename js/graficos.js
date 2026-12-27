// Gráficos en canvas: ejes, puntos, zonas de decisión y sonda.
(function () {
  'use strict';
  const COLOR = ['#1f5fd0', '#d8430f', '#0b9a7a', '#8a4fd0', '#a87400', '#cf3f86'];
  const TINTA = '#16130b', SUAVE = '#5d5846', REJA = '#e7e3d4';
  const num = (v, d = 1) => v.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (v, d = 0) => num(100 * v, d) + ' %';
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

  // op: { x: [min, max], y: [min, max], tx: marcas, ty: marcas, nx, ny: nombres, fy: formato }
  function Grafico(id, op) {
    const c = document.getElementById(id), g = c.getContext('2d');
    const M = op.mini ? { i: 0, d: 0, s: 0, b: 0 } : { i: 50, d: 20, s: 28, b: 44 };
    let W = 0, H = 0, pinta = null, zona = null;
    const px = (v) => M.i + ((v - op.x[0]) / (op.x[1] - op.x[0])) * (W - M.i - M.d);
    const py = (v) => H - M.b - ((v - op.y[0]) / (op.y[1] - op.y[0])) * (H - M.s - M.b);
    const yo = {
      op, g, px, py,

      // Calcula de una vez el color de cada zona: prob(x) da la probabilidad por clase
      fondo(prob, { corte = 0.5, frontera = true } = {}) {
        const nx = op.mini ? 64 : 110, ny = op.mini ? 48 : 80;
        const lienzo = document.createElement('canvas');
        lienzo.width = nx; lienzo.height = ny;
        const k = lienzo.getContext('2d'), im = k.createImageData(nx, ny), P = [];
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const x = op.x[0] + ((i + 0.5) / nx) * (op.x[1] - op.x[0]);
          const y = op.y[1] - ((j + 0.5) / ny) * (op.y[1] - op.y[0]);
          const p = prob([x, y]), m = ML.indiceMax(p), base = 1 / p.length;
          const fuerza = 0.06 + 0.36 * Math.max(0, (p[m] - base) / (1 - base));
          const col = rgb(COLOR[m]), o = 4 * (j * nx + i);
          for (let q = 0; q < 3; q++) im.data[o + q] = 255 + (col[q] - 255) * fuerza;
          im.data[o + 3] = 255;
          P.push(p[1] - corte);
        }
        k.putImageData(im, 0, 0);
        const S = [];
        if (frontera) { // curva de nivel (cuadrados en marcha)
          for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
            const v = [P[j * nx + i], P[j * nx + i + 1], P[(j + 1) * nx + i + 1], P[(j + 1) * nx + i]];
            const q = [[0, 0], [1, 0], [1, 1], [0, 1]], T = [];
            for (let e = 0; e < 4; e++) {
              const f = (e + 1) % 4;
              if (v[e] > 0 === v[f] > 0) continue;
              const t = v[e] / (v[e] - v[f]);
              T.push([(i + 0.5 + q[e][0] + t * (q[f][0] - q[e][0])) / nx, (j + 0.5 + q[e][1] + t * (q[f][1] - q[e][1])) / ny]);
            }
            for (let e = 0; e + 1 < T.length; e += 2) S.push([T[e], T[e + 1]]);
          }
        }
        zona = { lienzo, S };
      },

      marca(x, y, clase, r = 4, borde = '#fff') {
        const a = px(x), b = py(y);
        g.beginPath();
        if (clase === 0) g.rect(a - r * 0.85, b - r * 0.85, r * 1.7, r * 1.7);
        else if (clase === 2) { g.moveTo(a, b - r * 1.25); g.lineTo(a + r * 1.15, b + r * 0.8); g.lineTo(a - r * 1.15, b + r * 0.8); g.closePath(); }
        else g.arc(a, b, r, 0, 7);
        g.fillStyle = COLOR[clase]; g.fill();
        g.lineWidth = 1; g.strokeStyle = borde; g.stroke();
      },
      puntos(D, r) { D.X.forEach((x, i) => yo.marca(x[0], x[1], D.y[i], r)); },
      linea(P, color = TINTA, ancho = 2, trazo = []) {
        g.beginPath();
        P.forEach(([x, y], i) => (i ? g.lineTo(px(x), py(y)) : g.moveTo(px(x), py(y))));
        g.setLineDash(trazo); g.lineWidth = ancho; g.strokeStyle = color; g.stroke(); g.setLineDash([]);
      },
      aro(x, y, r = 9, color = TINTA, ancho = 2) {
        g.beginPath(); g.arc(px(x), py(y), r, 0, 7); g.lineWidth = ancho; g.strokeStyle = color; g.stroke();
      },
      cruz(x, y) { // posición de la sonda
        const a = px(x), b = py(y);
        [['#fff', 6], [TINTA, 2.5]].forEach(([col, w]) => {
          g.beginPath(); g.moveTo(a - 9, b); g.lineTo(a + 9, b); g.moveTo(a, b - 9); g.lineTo(a, b + 9);
          g.lineWidth = w; g.strokeStyle = col; g.stroke();
        });
      },
      texto(t, x, y, { color = TINTA, alin = 'left', peso = 600, dx = 0, dy = 0 } = {}) {
        g.font = `${peso} 15px "Familjen Grotesk", Arial, sans-serif`;
        g.textAlign = alin; g.textBaseline = 'middle';
        g.lineWidth = 4; g.strokeStyle = '#fff'; g.lineJoin = 'round';
        g.strokeText(t, px(x) + dx, py(y) + dy);
        g.fillStyle = color; g.fillText(t, px(x) + dx, py(y) + dy);
      },

      dibujar(f) {
        if (f) pinta = f;
        if (!W || !pinta) return;
        g.clearRect(0, 0, W, H);
        const x0 = M.i, y0 = M.s, w = W - M.i - M.d, h = H - M.s - M.b;
        if (zona) {
          g.imageSmoothingEnabled = true;
          g.drawImage(zona.lienzo, x0, y0, w, h);
        }
        if (!op.mini) {
          g.font = '14px "Familjen Grotesk", Arial, sans-serif';
          g.lineWidth = 1; g.strokeStyle = zona ? 'rgba(22,19,11,.08)' : REJA; g.fillStyle = SUAVE;
          g.textBaseline = 'middle'; g.textAlign = 'right';
          op.ty.forEach((v) => {
            g.beginPath(); g.moveTo(x0, py(v)); g.lineTo(x0 + w, py(v)); g.stroke();
            g.fillText(op.fy ? op.fy(v) : num(v, v % 1 ? 1 : 0), x0 - 8, py(v));
          });
          g.textAlign = 'center'; g.textBaseline = 'top';
          op.tx.forEach((v) => {
            g.beginPath(); g.moveTo(px(v), y0); g.lineTo(px(v), y0 + h); g.stroke();
            g.fillText(num(v, v % 1 ? 1 : 0), px(v), H - M.b + 7);
          });
          g.fillText(op.nx, x0 + w / 2, H - 17);
          g.textAlign = 'left';
          g.fillText(op.ny, 0, 2);
        }
        g.save();
        g.beginPath(); g.rect(x0, y0, w, h); g.clip();
        if (zona) {
          g.beginPath();
          zona.S.forEach(([a, b]) => { g.moveTo(x0 + a[0] * w, y0 + a[1] * h); g.lineTo(x0 + b[0] * w, y0 + b[1] * h); });
          g.lineWidth = 2; g.strokeStyle = TINTA; g.stroke();
        }
        pinta(yo);
        g.restore();
      },

      // Avisa con las coordenadas cuando el puntero o el dedo recorren el gráfico
      sonda(f) {
        const ver = (e) => {
          const r = c.getBoundingClientRect();
          const x = op.x[0] + ((e.clientX - r.left - M.i) / (W - M.i - M.d)) * (op.x[1] - op.x[0]);
          const y = op.y[1] - ((e.clientY - r.top - M.s) / (H - M.s - M.b)) * (op.y[1] - op.y[0]);
          if (x >= op.x[0] && x <= op.x[1] && y >= op.y[0] && y <= op.y[1]) f([x, y]);
        };
        c.addEventListener('pointermove', ver);
        c.addEventListener('pointerdown', ver);
      },
    };
    function medir() {
      const e = window.devicePixelRatio || 1;
      W = c.clientWidth; H = c.clientHeight;
      c.width = W * e; c.height = H * e;
      g.setTransform(e, 0, 0, e, 0, 0);
      yo.dibujar();
    }
    new ResizeObserver(medir).observe(c);
    if (document.fonts) document.fonts.ready.then(() => yo.dibujar());
    medir();
    return yo;
  }
  window.Graficos = { Grafico, COLOR, TINTA, SUAVE, num, pct };
})();
