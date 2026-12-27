const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ML = require('../js/modelos.js');
const Datos = require('../js/datos.js');

const cerca = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) < tol, `${a} no es ${b}`);

test('la regresión lineal recupera una recta exacta', () => {
  const x = [1, 2, 3, 7], r = ML.regresionLineal(x, x.map((a) => 3 * a - 5));
  cerca(r.pendiente, 3); cerca(r.ordenada, -5);
});

test('KNN devuelve los mismos vecinos que una búsqueda completa', () => {
  const D = Datos.jetsW(200, 1), m = ML.knn(D.X, D.y, { k: 9 }), e = ML.escalador(D.X), q = [90, 0.4];
  const orden = D.X.map((x, i) => [ML.dist2(e(x), e(q)), i]).sort((a, b) => a[0] - b[0]).slice(0, 9).map((a) => a[1]);
  assert.deepEqual(m.vecinos(q), orden);
});

test('las probabilidades suman 1', () => {
  const D = Datos.tiempoVuelo(150, 1, 0.5);
  cerca(ML.naiveBayes(D.X, D.y).prob([13, 1]).reduce((a, b) => a + b), 1);
  cerca(ML.knn(D.X, D.y).prob([13, 1]).reduce((a, b) => a + b), 1);
});

test('un árbol profundo memoriza y uno corto no', () => {
  const D = Datos.fotones(300, 1);
  assert.equal(ML.exactitud(ML.arbol(D.X, D.y, { profundidad: 40 }), D.X, D.y), 1);
  assert.ok(ML.exactitud(ML.arbol(D.X, D.y, { profundidad: 1 }), D.X, D.y) < 0.9);
});

test('el gradiente de la red coincide con diferencias finitas', () => {
  const D = Datos.jetsW(50, 1), m = ML.red(D.X, D.y, { neuronas: 4 }), x = D.X[3], z = m.escalar(x), h = 1e-6;
  const perdida = () => -Math.log(m.prob(x)[1]);
  m.capas.forEach((c) => c.g.fill(0));
  m.acumular(z, 1);
  m.capas.forEach((c) => {
    for (let i = 0; i < c.w.length; i++) {
      const w = c.w[i];
      c.w[i] = w + h; const a = perdida();
      c.w[i] = w - h; const b = perdida();
      c.w[i] = w;
      cerca((a - b) / (2 * h), c.g[i], 1e-5);
    }
  });
});

test('los clasificadores no lineales separan los kaones y la SVM lineal no', () => {
  const D = Datos.anillos(400, 1), T = Datos.anillos(2000, 2);
  const ac = (m) => ML.exactitud(m, T.X, T.y);
  assert.ok(ac(ML.svm(D.X, D.y, { nucleo: 'lineal' })) < 0.75);
  assert.ok(ac(ML.svm(D.X, D.y, { C: 10, gamma: 3 })) > 0.82);
  assert.ok(ac(ML.bosque(D.X, D.y)) > 0.8);
  assert.ok(ac(ML.boosting(D.X, D.y)) > 0.8);
  assert.ok(ac(ML.red(D.X, D.y).entrenar(150)) > 0.82);
});

test('PCA: componentes ortonormales, y con todas se recupera el dato', () => {
  const { X } = Datos.trazas(200, 1, 1), m = ML.pca(X);
  m.componentes.forEach((a, i) => m.componentes.forEach((b, j) =>
    cerca(a.reduce((s, v, k) => s + v * b[k], 0), i === j ? 1 : 0)));
  m.reconstruir(X[0], 8).forEach((v, k) => cerca(v, X[0][k]));
  assert.ok(m.fraccion[0] + m.fraccion[1] > 0.98);
});

test('k-means y DBSCAN encuentran los tres jets', () => {
  const D = Datos.deposito(21);
  for (const g of [ML.kmeans(D.X, 3).grupo, ML.dbscan(D.X, { eps: 0.5, minimo: 4 }).grupo]) {
    const pares = new Set(D.origen.map((o, i) => o + '-' + g[i]).filter((s) => !s.endsWith('--1')));
    assert.equal(pares.size, 3);
  }
});

test('el código de la página es el mismo que el de la carpeta ejemplos', () => {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  const bloques = [...html.matchAll(/<code data-archivo="(.+?)">([\s\S]*?)<\/code>/g)];
  assert.equal(bloques.length, 12);
  for (const [, f, c] of bloques) {
    const limpio = c.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    assert.equal(limpio, fs.readFileSync(path.join(__dirname, '../ejemplos', f), 'utf8').trimEnd());
  }
});
