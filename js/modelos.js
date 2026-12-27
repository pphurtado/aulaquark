// Algoritmos de machine learning escritos desde cero, sin dependencias.
// Cada clasificador recibe X (lista de puntos) e y (clases 0, 1, ...) y
// devuelve { prob(x) }, donde prob(x) es la lista de probabilidades por clase.
(function (raiz) {
  'use strict';

  // ---------- Utilidades ----------
  function azar(semilla) { // mulberry32: números aleatorios reproducibles
    let a = semilla >>> 0;
    const u = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    u.normal = (media = 0, sigma = 1) =>
      media + sigma * Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
    u.entero = (n) => Math.floor(u() * n);
    return u;
  }

  const sigmoide = (z) => 1 / (1 + Math.exp(-z));
  const media = (v) => v.reduce((s, a) => s + a, 0) / v.length;
  const indiceMax = (v) => v.reduce((m, a, i) => (a > v[m] ? i : m), 0);

  // Lleva cada variable a media 0 y desviación 1
  function escalador(X) {
    const d = X[0].length;
    const mu = [], sd = [];
    for (let j = 0; j < d; j++) {
      const col = X.map((x) => x[j]);
      mu[j] = media(col);
      sd[j] = Math.sqrt(media(col.map((a) => (a - mu[j]) ** 2))) || 1;
    }
    return (x) => x.map((a, j) => (a - mu[j]) / sd[j]);
  }

  const exactitud = (modelo, X, y) =>
    X.reduce((s, x, i) => s + (indiceMax(modelo.prob(x)) === y[i] ? 1 : 0), 0) / X.length;

  // ---------- Regresión lineal (mínimos cuadrados) ----------
  function regresionLineal(x, y) {
    const mx = media(x), my = media(y);
    let sxy = 0, sxx = 0;
    x.forEach((a, i) => { sxy += (a - mx) * (y[i] - my); sxx += (a - mx) ** 2; });
    const pendiente = sxy / sxx;
    return { pendiente, ordenada: my - pendiente * mx };
  }

  const errorCuadratico = (x, y, r) =>
    media(x.map((a, i) => (y[i] - r.pendiente * a - r.ordenada) ** 2));

  // ---------- Regresión logística (descenso de gradiente) ----------
  function regresionLogistica(X, y, { pasos = 300, tasa = 0.5 } = {}) {
    const esc = escalador(X), Z = X.map(esc), n = Z.length, d = Z[0].length;
    let w = Array(d).fill(0), b = 0;
    for (let p = 0; p < pasos; p++) {
      const g = Array(d).fill(0);
      let gb = 0;
      Z.forEach((z, i) => {
        const e = sigmoide(z.reduce((s, a, j) => s + a * w[j], b)) - y[i];
        z.forEach((a, j) => { g[j] += e * a; });
        gb += e;
      });
      w = w.map((a, j) => a - (tasa * g[j]) / n);
      b -= (tasa * gb) / n;
    }
    return {
      w, b,
      prob(x) {
        const p = sigmoide(esc(x).reduce((s, a, j) => s + a * w[j], b));
        return [1 - p, p];
      },
    };
  }

  // ---------- K vecinos más próximos ----------
  function knn(X, y, { k = 7 } = {}) {
    const esc = escalador(X), Z = X.map(esc), clases = Math.max(...y) + 1;
    k = Math.min(k, X.length);
    const ds = new Float64Array(k), is = new Int32Array(k);
    function vecinos(x) {
      const q = esc(x);
      let m = 0;
      for (let i = 0; i < Z.length; i++) {
        let s = 0;
        for (let j = 0; j < q.length; j++) { const e = Z[i][j] - q[j]; s += e * e; }
        if (m < k || s < ds[m - 1]) { // inserción ordenada
          let p = m < k ? m++ : k - 1;
          while (p > 0 && ds[p - 1] > s) { ds[p] = ds[p - 1]; is[p] = is[p - 1]; p--; }
          ds[p] = s; is[p] = i;
        }
      }
      return Array.from(is.subarray(0, k));
    }
    return {
      vecinos,
      prob(x) {
        const v = Array(clases).fill(0);
        vecinos(x).forEach((i) => { v[y[i]] += 1 / k; });
        return v;
      },
    };
  }

  // ---------- Naive Bayes gaussiano ----------
  function naiveBayes(X, y, { previas } = {}) {
    const clases = Math.max(...y) + 1;
    const C = Array.from({ length: clases }, (_, c) => {
      const P = X.filter((_, i) => y[i] === c);
      const mu = X[0].map((_, j) => media(P.map((x) => x[j])));
      const varianza = mu.map((m, j) => media(P.map((x) => (x[j] - m) ** 2)) + 1e-12);
      return { mu, varianza, previa: previas ? previas[c] : P.length / X.length };
    });
    return {
      clases: C,
      prob(x) {
        const l = C.map((c) => x.reduce((s, a, j) =>
          s - 0.5 * Math.log(2 * Math.PI * c.varianza[j]) - (a - c.mu[j]) ** 2 / (2 * c.varianza[j]),
        Math.log(c.previa)));
        const m = Math.max(...l), e = l.map((a) => Math.exp(a - m)), s = e.reduce((a, b) => a + b);
        return e.map((a) => a / s);
      },
    };
  }

  // ---------- Árboles ----------
  // Construye un árbol minimizando la suma de cuadrados de t en cada corte.
  // Con t = 0/1 eso equivale a usar la impureza de Gini.
  function construir(X, t, idx, prof, op, r) {
    let s = 0;
    for (const i of idx) s += t[i];
    const n = idx.length, nodo = { n, valor: s / n };
    if (prof <= 0 || n < 2 * op.minHoja) return nodo;
    let mejor = null;
    const todas = X[0].map((_, j) => j);
    const vars = op.variables ? [todas[r.entero(todas.length)]] : todas;
    for (const j of vars) {
      const o = Array.from(idx).sort((a, b) => X[a][j] - X[b][j]);
      let si = 0;
      for (let k = 1; k < n; k++) {
        si += t[o[k - 1]];
        const a = X[o[k - 1]][j], b = X[o[k]][j];
        if (a === b || k < op.minHoja || n - k < op.minHoja) continue;
        const ganancia = (si * si) / k + ((s - si) ** 2) / (n - k) - (s * s) / n;
        if (!mejor || ganancia > mejor.ganancia) mejor = { ganancia, j, corte: (a + b) / 2 };
      }
    }
    if (!mejor || mejor.ganancia < 1e-9) return nodo;
    nodo.j = mejor.j;
    nodo.corte = mejor.corte;
    nodo.si = construir(X, t, idx.filter((i) => X[i][mejor.j] < mejor.corte), prof - 1, op, r);
    nodo.no = construir(X, t, idx.filter((i) => X[i][mejor.j] >= mejor.corte), prof - 1, op, r);
    return nodo;
  }
  function hoja(nodo, x) {
    while (nodo.si) nodo = x[nodo.j] < nodo.corte ? nodo.si : nodo.no;
    return nodo;
  }
  const hojas = (nodo) => (nodo.si ? hojas(nodo.si) + hojas(nodo.no) : 1);

  function arbol(X, y, { profundidad = 3, minHoja = 1 } = {}) {
    const nodo = construir(X, y, X.map((_, i) => i), profundidad, { minHoja });
    return { raiz: nodo, hojas: hojas(nodo), prob(x) { const p = hoja(nodo, x).valor; return [1 - p, p]; } };
  }

  // ---------- Random forest ----------
  function bosque(X, y, { arboles = 50, profundidad = 12, semilla = 1 } = {}) {
    const r = azar(semilla), B = [];
    for (let b = 0; b < arboles; b++) {
      const idx = X.map(() => r.entero(X.length)); // muestra con reemplazo
      B.push(construir(X, y, idx, profundidad, { minHoja: 1, variables: true }, r));
    }
    return {
      arboles: B,
      prob(x, n = B.length) {
        let p = 0;
        for (let b = 0; b < n; b++) p += hoja(B[b], x).valor;
        return [1 - p / n, p / n];
      },
    };
  }

  // ---------- Gradient boosting ----------
  function boosting(X, y, { rondas = 100, profundidad = 2, tasa = 0.1 } = {}) {
    const p0 = media(y), base = Math.log(p0 / (1 - p0));
    const F = X.map(() => base), B = [], idx = X.map((_, i) => i);
    for (let m = 0; m < rondas; m++) {
      const p = F.map(sigmoide), res = y.map((a, i) => a - p[i]);
      const nodo = construir(X, res, idx, profundidad, { minHoja: 5 });
      const suma = new Map(); // paso de Newton en cada hoja
      const donde = X.map((x, i) => {
        const h = hoja(nodo, x), s = suma.get(h) || [0, 0];
        s[0] += res[i]; s[1] += p[i] * (1 - p[i]);
        suma.set(h, s);
        return h;
      });
      suma.forEach(([g, h], o) => { o.valor = Math.max(-4, Math.min(4, g / (h + 1e-9))); });
      donde.forEach((h, i) => { F[i] += tasa * h.valor; });
      B.push(nodo);
    }
    return {
      rondas: B,
      prob(x, n = B.length) {
        let f = base;
        for (let m = 0; m < n; m++) f += tasa * hoja(B[m], x).valor;
        const p = sigmoide(f);
        return [1 - p, p];
      },
      // Pérdida media tras cada ronda, para dibujar la curva de aprendizaje
      perdidas(Xs, ys) {
        const f = Xs.map(() => base);
        return B.map((nodo) => media(Xs.map((x, i) => {
          f[i] += tasa * hoja(nodo, x).valor;
          return Math.log(1 + Math.exp(ys[i] ? -f[i] : f[i]));
        })));
      },
    };
  }

  // ---------- Máquina de vectores de soporte (SMO) ----------
  function svm(X, y, { C = 1, gamma = 1, nucleo = 'rbf', maxIter = 20000 } = {}) {
    const esc = escalador(X), Z = X.map(esc), n = Z.length, s = y.map((a) => (a ? 1 : -1));
    const K = nucleo === 'rbf'
      ? (a, b) => { let d = 0; for (let j = 0; j < a.length; j++) d += (a[j] - b[j]) ** 2; return Math.exp(-gamma * d); }
      : (a, b) => { let d = 0; for (let j = 0; j < a.length; j++) d += a[j] * b[j]; return d; };
    const Q = Z.map((a) => Float64Array.from(Z, (b) => K(a, b)));
    const al = new Float64Array(n), G = new Float64Array(n).fill(-1);
    let b = 0;
    for (let it = 0; it < maxIter; it++) { // par que más viola las condiciones KKT
      let i = -1, j = -1, sube = -Infinity, baja = Infinity;
      for (let t = 0; t < n; t++) {
        const v = -s[t] * G[t];
        if ((s[t] > 0 ? al[t] < C : al[t] > 0) && v > sube) { sube = v; i = t; }
        if ((s[t] > 0 ? al[t] > 0 : al[t] < C) && v < baja) { baja = v; j = t; }
      }
      b = (sube + baja) / 2;
      if (sube - baja < 1e-3) break;
      let paso = (sube - baja) / Math.max(Q[i][i] + Q[j][j] - 2 * Q[i][j], 1e-12);
      paso = Math.min(paso, s[i] > 0 ? C - al[i] : al[i], s[j] > 0 ? al[j] : C - al[j]);
      al[i] += s[i] * paso;
      al[j] -= s[j] * paso;
      for (let t = 0; t < n; t++) G[t] += s[t] * paso * (Q[i][t] - Q[j][t]);
    }
    const soporte = [];
    al.forEach((a, i) => { if (a > 1e-8) soporte.push(i); });
    const coef = soporte.map((i) => al[i] * s[i]), V = soporte.map((i) => Z[i]);
    const decision = (x) => {
      const q = esc(x);
      let f = b;
      for (let k = 0; k < V.length; k++) f += coef[k] * K(V[k], q);
      return f;
    };
    // La SVM no da probabilidades: esto solo pasa la distancia a la escala 0-1
    return { soporte, decision, prob(x) { const p = sigmoide(2 * decision(x)); return [1 - p, p]; } };
  }

  // ---------- Red neuronal (dos capas ocultas tanh, optimizador Adam) ----------
  function red(X, y, { neuronas = 12, semilla = 1, tasa = 0.01 } = {}) {
    const esc = escalador(X), Z = X.map(esc), r = azar(semilla);
    const tam = [X[0].length, neuronas, neuronas, 1];
    const capas = tam.slice(1).map((m, l) => {
      const e = tam[l], N = m * (e + 1);
      const w = Float64Array.from({ length: N }, (_, i) => (i % (e + 1) === e ? 0 : r.normal(0, Math.sqrt(1 / e))));
      return { e, m, w, g: new Float64Array(N), m1: new Float64Array(N), m2: new Float64Array(N), a: new Float64Array(m), d: new Float64Array(m) };
    });
    let pasos = 0, epocas = 0;
    function adelante(z) {
      let ent = z;
      capas.forEach((c, l) => {
        for (let i = 0; i < c.m; i++) {
          let v = c.w[i * (c.e + 1) + c.e];
          for (let j = 0; j < c.e; j++) v += c.w[i * (c.e + 1) + j] * ent[j];
          c.a[i] = l === capas.length - 1 ? sigmoide(v) : Math.tanh(v);
        }
        ent = c.a;
      });
      return ent[0];
    }
    function acumular(z, t) { // retropropagación
      const p = adelante(z);
      for (let l = capas.length - 1; l >= 0; l--) {
        const c = capas[l], sig = capas[l + 1], ent = l ? capas[l - 1].a : z;
        for (let i = 0; i < c.m; i++) {
          if (!sig) c.d[i] = p - t;
          else {
            let v = 0;
            for (let k = 0; k < sig.m; k++) v += sig.w[k * (sig.e + 1) + i] * sig.d[k];
            c.d[i] = v * (1 - c.a[i] ** 2);
          }
          for (let j = 0; j < c.e; j++) c.g[i * (c.e + 1) + j] += c.d[i] * ent[j];
          c.g[i * (c.e + 1) + c.e] += c.d[i];
        }
      }
    }
    function epoca(lote = 32) {
      const o = Z.map((_, i) => i);
      for (let i = o.length - 1; i > 0; i--) { const j = r.entero(i + 1); [o[i], o[j]] = [o[j], o[i]]; }
      for (let a = 0; a < o.length; a += lote) {
        const parte = o.slice(a, a + lote);
        capas.forEach((c) => c.g.fill(0));
        parte.forEach((i) => acumular(Z[i], y[i]));
        pasos++;
        const f1 = 1 - 0.9 ** pasos, f2 = 1 - 0.999 ** pasos;
        capas.forEach((c) => {
          for (let k = 0; k < c.w.length; k++) {
            const g = c.g[k] / parte.length;
            c.m1[k] = 0.9 * c.m1[k] + 0.1 * g;
            c.m2[k] = 0.999 * c.m2[k] + 0.001 * g * g;
            c.w[k] -= (tasa * (c.m1[k] / f1)) / (Math.sqrt(c.m2[k] / f2) + 1e-8);
          }
        });
      }
      epocas++;
    }
    return {
      capas, acumular, epoca, escalar: esc,
      get epocas() { return epocas; },
      entrenar(n) { for (let i = 0; i < n; i++) epoca(); return this; },
      prob(x) { const p = adelante(esc(x)); return [1 - p, p]; },
    };
  }

  // ---------- PCA (autovectores de la covarianza, método de Jacobi) ----------
  function pca(X) {
    const d = X[0].length, mu = X[0].map((_, j) => media(X.map((x) => x[j])));
    const A = mu.map((_, i) => mu.map((_, j) =>
      X.reduce((s, x) => s + (x[i] - mu[i]) * (x[j] - mu[j]), 0) / (X.length - 1)));
    const V = mu.map((_, i) => mu.map((_, j) => (i === j ? 1 : 0)));
    for (let vuelta = 0; vuelta < 60; vuelta++) {
      let fuera = 0;
      for (let p = 0; p < d; p++) for (let q = p + 1; q < d; q++) {
        fuera += A[p][q] ** 2;
        if (Math.abs(A[p][q]) < 1e-15) continue;
        const th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = (th < 0 ? -1 : 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < d; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; }
        for (let k = 0; k < d; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; }
        for (let k = 0; k < d; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
      }
      if (fuera < 1e-22) break;
    }
    const orden = mu.map((_, i) => i).sort((a, b) => A[b][b] - A[a][a]);
    const varianzas = orden.map((i) => Math.max(A[i][i], 0));
    const total = varianzas.reduce((a, b) => a + b);
    const componentes = orden.map((i) => V.map((f) => f[i]));
    const proyectar = (x, n = d) =>
      componentes.slice(0, n).map((c) => c.reduce((s, a, j) => s + a * (x[j] - mu[j]), 0));
    return {
      media: mu, componentes, varianzas, fraccion: varianzas.map((v) => v / total), proyectar,
      reconstruir: (x, n) => proyectar(x, n).reduce((r, a, k) => r.map((b, j) => b + a * componentes[k][j]), mu.slice()),
    };
  }

  // ---------- K-means ----------
  const dist2 = (a, b) => a.reduce((s, v, j) => s + (v - b[j]) ** 2, 0);
  function kmeansInicio(X, k, r) { // k-means++: centros iniciales separados
    const C = [X[r.entero(X.length)].slice()];
    while (C.length < k) {
      const d = X.map((x) => Math.min(...C.map((c) => dist2(x, c))));
      let u = r() * d.reduce((a, b) => a + b), i = 0;
      while (i < d.length - 1 && (u -= d[i]) > 0) i++;
      C.push(X[i].slice());
    }
    return C;
  }
  function kmeansAsignar(X, C) {
    return X.map((x) => C.reduce((m, c, i) => (dist2(x, c) < dist2(x, C[m]) ? i : m), 0));
  }
  function kmeansMover(X, C, grupo, peso) {
    return C.map((c, k) => {
      let s = 0;
      const m = c.map(() => 0);
      X.forEach((x, i) => {
        if (grupo[i] !== k) return;
        const w = peso ? peso[i] : 1;
        s += w;
        x.forEach((a, j) => { m[j] += w * a; });
      });
      return s ? m.map((a) => a / s) : c;
    });
  }
  function kmeans(X, k, { semilla = 1, peso, maxIter = 100 } = {}) {
    let C = kmeansInicio(X, k, azar(semilla)), grupo = kmeansAsignar(X, C), iter = 0;
    for (; iter < maxIter; iter++) {
      C = kmeansMover(X, C, grupo, peso);
      const g = kmeansAsignar(X, C);
      if (g.every((a, i) => a === grupo[i])) break;
      grupo = g;
    }
    return { centros: C, grupo, iter };
  }

  // ---------- DBSCAN ----------
  function dbscan(X, { eps = 0.3, minimo = 4 } = {}) {
    const cerca = X.map((x) => X.reduce((l, z, i) => (dist2(x, z) <= eps * eps ? (l.push(i), l) : l), []));
    const nucleo = cerca.map((v) => v.length >= minimo), grupo = X.map(() => -1); // -1 = ruido
    let g = 0;
    X.forEach((_, i) => {
      if (!nucleo[i] || grupo[i] >= 0) return;
      const cola = [i];
      grupo[i] = g;
      while (cola.length) {
        for (const v of cerca[cola.pop()]) {
          if (grupo[v] >= 0) continue;
          grupo[v] = g;
          if (nucleo[v]) cola.push(v);
        }
      }
      g++;
    });
    return { grupo, nucleo, grupos: g };
  }

  const api = {
    azar, media, indiceMax, escalador, exactitud, regresionLineal, errorCuadratico, regresionLogistica, knn,
    naiveBayes, arbol, bosque, boosting, svm, red, pca, kmeansInicio, kmeansAsignar, kmeansMover, kmeans, dbscan, dist2,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else raiz.ML = api;
})(typeof self !== 'undefined' ? self : this);
