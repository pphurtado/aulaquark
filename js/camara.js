// Portada: una cámara de burbujas simulada. Un fotón invisible se convierte en
// un electrón y un positrón, que giran en sentidos opuestos en el campo magnético.
(function () {
  'use strict';
  const c = document.getElementById('camara'), g = c.getContext('2d');
  const TINTA = '#16130b';

  function pintar() {
    const e = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight;
    if (!W) return;
    c.width = W * e; c.height = H * e;
    g.setTransform(e, 0, 0, e, 0, 0);
    const r = ML.azar(11), ancho = W > 760, u = ancho ? Math.min(W * 0.46, H) : Math.min(W, H);
    const ox = ancho ? W * 0.75 : W * 0.5;
    g.fillStyle = TINTA;

    // Una traza es una fila de burbujas; pierde energía y la curva se cierra
    function traza(x, y, ang, R, giro, largo, grosor, freno) {
      let s = 0;
      while (s < largo) {
        const rad = R * Math.max(0.06, 1 - s / freno), paso = grosor * (0.9 + 0.9 * r());
        ang += (giro * paso) / rad;
        x += Math.cos(ang) * paso; y += Math.sin(ang) * paso; s += paso;
        g.globalAlpha = 0.65 + 0.35 * r();
        g.beginPath(); g.arc(x + r.normal(0, 0.35), y + r.normal(0, 0.35), grosor * (0.45 + 0.3 * r()), 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      return [x, y];
    }

    // Haz: partículas muy rápidas, casi rectas
    for (let i = 0; i < 7; i++) {
      const x = ox + u * ((ancho ? -0.3 : -0.52) + (ancho ? 0.12 : 0.175) * i + 0.05 * r());
      traza(x, H + 10, -Math.PI / 2 + r.normal(0, 0.015), u * 9, i % 2 ? 1 : -1, H + 30, 1.1, 1e9);
      if (i % 3 === 0) traza(x, H * (0.2 + 0.6 * r()), 0.2, u * 0.05, 1, u * 0.5, 0.9, u * 0.55); // electrón arrancado
    }
    // Par electrón-positrón
    const vx = ox, vy = H * (ancho ? 0.76 : 0.72), R = u * 0.25, L = 2 * Math.PI * R * 1.9;
    traza(vx, vy, -Math.PI / 2 - 0.04, R, -1, L * 0.93, 2.4, L);
    traza(vx, vy, -Math.PI / 2 + 0.04, R * 0.86, 1, L * 0.8, 2.4, L * 0.86);
    g.setLineDash([3, 8]); g.lineWidth = 2; g.strokeStyle = TINTA;
    g.beginPath(); g.moveTo(vx, vy + 4); g.lineTo(vx, H); g.stroke(); g.setLineDash([]);

    const rotulo = (t, x, y) => {
      g.font = '600 16px "Familjen Grotesk", Arial, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const w = g.measureText(t).width + 16;
      g.fillStyle = '#ffd60a'; g.fillRect(x - w / 2, y - 13, w, 26);
      g.fillStyle = TINTA; g.fillText(t, x, y);
    };
    rotulo('Electrón', vx - R * 1.0, vy - R * 1.32);
    rotulo('Positrón', vx + R * 0.95, vy - R * 1.16);
  }
  new ResizeObserver(pintar).observe(c);
  if (document.fonts) document.fonts.ready.then(pintar);
})();
