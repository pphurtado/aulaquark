// Muestras simuladas con modelos de juguete. No son datos reales del LHC.
(function (raiz) {
  'use strict';
  const { azar } = typeof module !== 'undefined' ? require('./modelos.js') : raiz.ML;
  const MASA = { pion: 0.1396, kaon: 0.4937, proton: 0.9383 }; // GeV
  const ESPECIES = [MASA.pion, MASA.kaon, MASA.proton];

  const repetir = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  function muestra(n, clases, f) { // reparte n puntos entre las clases por turnos
    const y = repetir(n, (i) => i % clases);
    return { X: y.map(f), y };
  }

  // Haz de electrones de energía conocida contra un calorímetro
  function calorimetro(n, semilla) {
    const r = azar(semilla), E = repetir(n, () => 10 + 190 * r());
    return { y: E, x: E.map((e) => 40 + 5.2 * e + r.normal(0, 5.2 * 0.9 * Math.sqrt(e))) };
  }

  // 1 = electrón, 0 = pion. Variables: E/p y anchura de la cascada (cm)
  function electrones(n, semilla) {
    const r = azar(semilla);
    return muestra(n, 2, (c) => (c
      ? [r.normal(1, 0.1), Math.abs(r.normal(2.3, 0.6))]
      : [Math.abs(r.normal(0.62, 0.22)), Math.abs(r.normal(4, 1.2))]));
  }

  // Bethe-Bloch simplificada (argón, sin corrección de densidad), mínimo = 1
  function bethe(p, m) {
    const bg = p / m, b2 = (bg * bg) / (1 + bg * bg);
    return (Math.log((2 * 0.511e6 * bg * bg) / 188) - b2) / b2 / 11.6;
  }

  // 0 = pion, 1 = kaón, 2 = protón. Variables: momento (GeV) y log10(dE/dx)
  function ionizacion(n, semilla) {
    const r = azar(semilla);
    return muestra(n, 3, (c) => {
      const p = 0.3 + 1.2 * r();
      return [p, Math.log10(bethe(p, ESPECIES[c]) * Math.max(0.5, r.normal(1, 0.09)))];
    });
  }

  // Tiempo de vuelo (ns, 3,7 m) y dE/dx para partículas de 1 GeV
  const vuelo = (p, m) => (3.7 / 0.299792) * Math.sqrt(1 + (m / p) ** 2);
  function tiempoVuelo(n, semilla, resolucion) {
    const r = azar(semilla), p = 1;
    return muestra(n, 3, (c) => [
      r.normal(vuelo(p, ESPECIES[c]), resolucion),
      bethe(p, ESPECIES[c]) * r.normal(1, 0.08),
    ]);
  }

  // 1 = H → γγ, 0 = fondo. Variables: masa del par (GeV) y su pT (GeV)
  function fotones(n, semilla) {
    const r = azar(semilla);
    return muestra(n, 2, (c) => {
      if (c) return [r.normal(125, 3), Math.min(195, 20 - 45 * Math.log(1 - r()))];
      let m;
      do m = 100 - 45 * Math.log(1 - r()); while (m > 160);
      return [m, Math.min(195, -38 * Math.log(1 - r()))];
    });
  }

  // 1 = jet de un bosón W, 0 = jet de QCD. Variables: masa (GeV) y tau21
  function jetsW(n, semilla) {
    const r = azar(semilla);
    return muestra(n, 2, (c) => {
      let m;
      if (c) return [r.normal(80.4, 11), Math.min(0.98, Math.max(0.02, r.normal(0.4, 0.13)))];
      do m = 12 - 55 * Math.log(1 - r()); while (m > 200);
      return [m, Math.min(0.98, Math.max(0.02, r.normal(0.56, 0.14)))];
    });
  }

  // 1 = kaón, 0 = pion o protón. Variables: momento (GeV) y ángulo Cherenkov (mrad)
  const N_GAS = 1.0014;
  const cherenkov = (p, m) => 1000 * Math.acos(Math.min(1, Math.sqrt(1 + (m / p) ** 2) / N_GAS));
  function anillos(n, semilla) {
    const r = azar(semilla);
    return muestra(n, 2, (c) => {
      const p = 19 + 31 * r(), otra = r() < 0.5 ? MASA.pion : MASA.proton;
      return [p, r.normal(cherenkov(p, c ? MASA.kaon : otra), 1)];
    });
  }

  // D0 → K- π+ π0. 1 = pasa por una resonancia (K* o rho), 0 = espacio de fases.
  // Variables: masas al cuadrado m²(Kπ) y m²(ππ) en GeV²
  const M = 1.8648, K = MASA.kaon, P = MASA.pion, P0 = 0.135;
  function permitido(a, b) { // a = m²(K-π+), b = m²(π+π0): frontera cinemática
    const m12 = Math.sqrt(a);
    if (m12 < K + P || m12 > M - P0) return false;
    const e2 = (a - K * K + P * P) / (2 * m12), e3 = (M * M - a - P0 * P0) / (2 * m12);
    const p2 = Math.sqrt(Math.max(0, e2 * e2 - P * P)), p3 = Math.sqrt(Math.max(0, e3 * e3 - P0 * P0));
    return b > (e2 + e3) ** 2 - (p2 + p3) ** 2 && b < (e2 + e3) ** 2 - (p2 - p3) ** 2;
  }
  function dalitz(n, semilla) {
    const r = azar(semilla);
    const bw = (s, m0, g) => (m0 * g) ** 2 / ((s - m0 * m0) ** 2 + (m0 * g) ** 2);
    return muestra(n, 2, (c) => {
      for (;;) {
        const a = 0.3 + 2.8 * r(), b = 2 * r();
        if (!permitido(a, b)) continue;
        if (!c) return [a, b];
        if (r() < Math.max(bw(a, 0.892, 0.06), 0.7 * bw(b, 0.775, 0.149))) return [a, b];
      }
    });
  }

  // Muones rectos que cruzan 8 capas; cada capa mide una posición en mm
  function trazas(n, semilla, resolucion) {
    const r = azar(semilla), T = repetir(n, () => ({ x0: r.normal(0, 10), t: r.normal(0, 0.1) }));
    const ideal = T.map(({ x0, t }) => repetir(8, (k) => x0 + t * 40 * (k + 1)));
    return { ideal, X: ideal.map((f) => f.map((a) => a + r.normal(0, resolucion))) };
  }

  // Depósitos de energía en el plano (eta, phi): tres jets y ruido
  function deposito(semilla, ruido = 0, jets = 3) {
    const r = azar(semilla), C = [];
    for (let intento = 0; C.length < jets && intento < 5000; intento++) {
      const c = [-2 + 4 * r(), -2.3 + 4.6 * r()];
      if (C.every((d) => Math.hypot(c[0] - d[0], c[1] - d[1]) > 1.6)) C.push(c);
    }
    const X = [], E = [], origen = [];
    C.forEach((c, k) => repetir(28 + r.entero(14), () => {
      X.push([r.normal(c[0], 0.23), r.normal(c[1], 0.23)]);
      E.push(1 - 9 * Math.log(1 - r()));
      origen.push(k);
    }));
    repetir(ruido, () => {
      X.push([-3 + 6 * r(), -Math.PI + 2 * Math.PI * r()]);
      E.push(0.5 - 1.5 * Math.log(1 - r()));
      origen.push(-1);
    });
    return { X, E, origen, centros: C };
  }

  const api = { calorimetro, electrones, ionizacion, tiempoVuelo, fotones, jetsW, anillos, dalitz, trazas, deposito, bethe, vuelo, cherenkov, permitido, ESPECIES };
  if (typeof module !== 'undefined') module.exports = api;
  else raiz.Datos = api;
})(typeof self !== 'undefined' ? self : this);
