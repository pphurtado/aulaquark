// Un laboratorio por técnica. Cada uno se prepara cuando se acerca a la pantalla.
(function () {
  'use strict';
  const { Grafico, COLOR, TINTA, SUAVE, num, pct } = Graficos;
  const $ = (id) => document.getElementById(id);
  const di = (id, t) => { $(id).textContent = t; };

  // Une un deslizador o un desplegable con su valor escrito
  function mando(id, alCambiar, formato = (v) => num(v, 0)) {
    const e = $(id), s = $(id + '-v');
    const leer = () => (e.type === 'range' ? +e.value : e.value);
    const ver = () => { if (s) s.textContent = formato(leer()); };
    e.addEventListener('input', () => { ver(); alCambiar(); });
    ver();
    return { get v() { return leer(); }, set v(x) { e.value = x; ver(); } };
  }

  const labs = {
    'regresion-lineal'() {
      const D = Datos.calorimetro(70, 4), mejor = ML.regresionLineal(D.x, D.y);
      const G = Grafico('lin-g', { x: [0, 1200], y: [0, 220], tx: [0, 300, 600, 900, 1200], ty: [0, 50, 100, 150, 200], nx: 'Respuesta del calorímetro (cuentas)', ny: 'Energía (GeV)' });
      let q = 600;
      const rmse = (r) => Math.sqrt(ML.errorCuadratico(D.x, D.y, r));
      function ver() {
        const r = { pendiente: a.v, ordenada: b.v }, f = (x) => r.pendiente * x + r.ordenada;
        G.dibujar(() => {
          D.x.forEach((x, i) => G.linea([[x, D.y[i]], [x, f(x)]], COLOR[1], 1.5));
          G.linea([[0, f(0)], [1200, f(1200)]], TINTA, 3);
          D.x.forEach((x, i) => G.marca(x, D.y[i], 0, 4.5));
          G.cruz(q, f(q));
        });
        di('lin-err', num(rmse(r)) + ' GeV');
        di('lin-min', num(rmse(mejor)) + ' GeV');
        di('lin-s', `Tu recta dice: ${num(q, 0)} cuentas equivalen a ${num(f(q))} GeV.`);
      }
      const a = mando('lin-a', ver, (v) => num(v, 3)), b = mando('lin-b', ver);
      $('lin-fit').onclick = () => { a.v = mejor.pendiente.toFixed(3); b.v = mejor.ordenada.toFixed(1); ver(); };
      G.sonda(([x]) => { q = x; ver(); });
      ver();
    },

    'regresion-logistica'() {
      const D = Datos.electrones(300, 3), T = Datos.electrones(2000, 4);
      const G = Grafico('log-g', { x: [0, 1.4], y: [0, 8], tx: [0, 0.4, 0.8, 1.2], ty: [0, 2, 4, 6, 8], nx: 'E/p: energía entre momento', ny: 'Anchura de la cascada (cm)' });
      let m, q = [0.88, 3.1];
      function ver() {
        G.dibujar(() => { G.puntos(D); G.cruz(...q); });
        const p = m.prob(q)[1];
        di('log-s', `E/p = ${num(q[0], 2)} y ${num(q[1])} cm: ${pct(p)} de probabilidad de ser un electrón. ${p >= c.v ? 'Lo aceptas.' : 'Lo rechazas.'}`);
      }
      function ajustar() {
        m = ML.regresionLogistica(D.X, D.y, { pasos: n.v });
        G.fondo(m.prob, { corte: c.v });
        const si = [0, 0];
        T.X.forEach((x, i) => { if (m.prob(x)[1] >= c.v) si[T.y[i]]++; });
        di('log-ef', pct(si[1] / 1000)); di('log-co', pct(si[0] / 1000, 1));
        ver();
      }
      const n = mando('log-n', ajustar), c = mando('log-c', ajustar, (v) => num(v, 2));
      G.sonda((x) => { q = x; ver(); });
      ajustar();
    },

    knn() {
      const D = Datos.ionizacion(360, 5), T = Datos.ionizacion(1500, 6), N = ['pion', 'kaón', 'protón'];
      const G = Grafico('knn-g', { x: [0.3, 1.5], y: [-0.2, 0.9], tx: [0.3, 0.6, 0.9, 1.2, 1.5], ty: [0, 0.301, 0.602], fy: (v) => num(10 ** v, 0), nx: 'Momento (GeV)', ny: 'Pérdida de energía dE/dx (mínimo = 1, escala log.)' });
      let m, q = [0.72, 0.13];
      function ver() {
        const v = m.vecinos(q), votos = [0, 0, 0];
        v.forEach((i) => votos[D.y[i]]++);
        G.dibujar(() => {
          v.forEach((i) => G.linea([q, D.X[i]], TINTA, 1));
          G.puntos(D);
          v.forEach((i) => G.aro(D.X[i][0], D.X[i][1], 7));
          G.cruz(...q);
          G.texto('Protón', 0.62, 0.47, { dy: -4 }); G.texto('Kaón', 0.42, 0.34); G.texto('Pion', 0.36, -0.12);
        });
        const g = ML.indiceMax(votos);
        di('knn-s', `La partícula de la cruz parece un ${N[g]}: ${votos[g]} de ${v.length} vecinos lo son.`);
      }
      function ajustar() {
        m = ML.knn(D.X, D.y, { k: k.v });
        G.fondo(m.prob, { frontera: false });
        di('knn-tr', pct(ML.exactitud(m, D.X, D.y))); di('knn-te', pct(ML.exactitud(m, T.X, T.y)));
        ver();
      }
      const k = mando('knn-k', ajustar);
      G.sonda((x) => { q = x; ver(); });
      ajustar();
    },

    'naive-bayes'() {
      const N = ['pion', 'kaón', 'protón'];
      const G = Grafico('nb-g', { x: [10, 20], y: [0.6, 1.8], tx: [10, 12, 14, 16, 18, 20], ty: [0.8, 1.2, 1.6], nx: 'Tiempo de vuelo en 3,7 m (ns)', ny: 'dE/dx (mínimo = 1)' });
      let m, D, q = [13.3, 1];
      function ver() {
        G.dibujar(() => {
          G.puntos(D, 3.5);
          m.clases.forEach((c, i) => [1, 2].forEach((s) => {
            const P = [];
            for (let a = 0; a <= 6.3; a += 0.1) P.push([c.mu[0] + s * Math.sqrt(c.varianza[0]) * Math.cos(a), c.mu[1] + s * Math.sqrt(c.varianza[1]) * Math.sin(a)]);
            G.linea(P, TINTA, s === 1 ? 2 : 1);
            if (s === 2) G.texto(['Pion', 'Kaón', 'Protón'][i], c.mu[0], c.mu[1] + 2 * Math.sqrt(c.varianza[1]), { alin: 'center', dy: i === 1 ? -30 : -12 });
          }));
          G.cruz(...q);
        });
        const p = m.prob(q);
        di('nb-s', `Con ${num(q[0])} ns y dE/dx = ${num(q[1], 2)}: ` + p.map((v, i) => `${N[i]} ${pct(v)}`).join(', ') + '.');
      }
      function ajustar() {
        const f = f0.v / 100, previas = [f, (1 - f) * 0.6, (1 - f) * 0.4];
        D = Datos.tiempoVuelo(300, 7, s.v);
        m = ML.naiveBayes(D.X, D.y, { previas });
        G.fondo(m.prob, { frontera: false });
        ver();
      }
      const s = mando('nb-r', ajustar, (v) => num(v) + ' ns'), f0 = mando('nb-p', ajustar, (v) => num(v, 0) + ' %');
      G.sonda((x) => { q = x; ver(); });
      ajustar();
    },

    'arbol-decision'() {
      const D = Datos.fotones(400, 8), T = Datos.fotones(2000, 9);
      const G = Grafico('arb-g', ejesFotones());
      let m, q = [124, 90];
      const V = [['masa', 'GeV', 1], ['pT', 'GeV', 0]];
      function rama(nodo, nivel) { // dibuja el árbol como lista anidada
        const li = document.createElement('li');
        if (!nodo.si || nivel === 3) {
          const s = nodo.valor >= 0.5;
          li.innerHTML = `<b class="c${s ? 1 : 0}">${s ? 'Higgs' : 'Fondo'}</b> ${pct(s ? nodo.valor : 1 - nodo.valor)}${nodo.si ? ' y sigue' : ''}`;
          return li;
        }
        const [n, u, d] = V[nodo.j], ul = document.createElement('ul');
        li.append(`¿${n} < ${num(nodo.corte, d)} ${u}?`, ul);
        [['Sí: ', nodo.si], ['No: ', nodo.no]].forEach(([t, h]) => { const r = rama(h, nivel + 1); r.prepend(t); ul.append(r); });
        return li;
      }
      function ver() {
        G.dibujar(() => { G.puntos(D); G.cruz(...q); });
        const p = m.prob(q)[1];
        di('arb-s', `Masa ${num(q[0])} GeV y pT ${num(q[1], 0)} GeV: el árbol responde ${p >= 0.5 ? 'Higgs' : 'fondo'}, con un ${pct(Math.max(p, 1 - p))} de su hoja a favor.`);
      }
      function ajustar() {
        m = ML.arbol(D.X, D.y, { profundidad: k.v });
        G.fondo(m.prob);
        $('arb-t').replaceChildren(rama(m.raiz, 0));
        di('arb-h', num(m.hojas, 0)); di('arb-tr', pct(ML.exactitud(m, D.X, D.y))); di('arb-te', pct(ML.exactitud(m, T.X, T.y)));
        ver();
      }
      const k = mando('arb-k', ajustar);
      G.sonda((x) => { q = x; ver(); });
      ajustar();
    },

    'random-forest'() {
      const D = Datos.fotones(400, 8), T = Datos.fotones(2000, 9), m = ML.bosque(D.X, D.y, { arboles: 100, semilla: 3 });
      const G = Grafico('rf-g', ejesFotones());
      let q = [131, 60];
      function ver() {
        G.dibujar(() => { G.puntos(D); G.cruz(...q); });
        const v = Math.round(m.prob(q, n.v)[1] * n.v);
        di('rf-s', `Masa ${num(q[0])} GeV y pT ${num(q[1], 0)} GeV: ${v} de ${n.v} ${n.v === 1 ? 'árbol vota' : 'árboles votan'} Higgs.`);
      }
      function ajustar() {
        const f = (x) => m.prob(x, n.v);
        G.fondo(f);
        di('rf-tr', pct(ML.exactitud({ prob: f }, D.X, D.y))); di('rf-te', pct(ML.exactitud({ prob: f }, T.X, T.y)));
        ver();
      }
      const n = mando('rf-n', ajustar);
      G.sonda((x) => { q = x; ver(); });
      ajustar();
    },

    boosting() {
      const D = Datos.jetsW(400, 10), T = Datos.jetsW(2000, 11), R = 200;
      const G = Grafico('gb-g', ejesJets());
      const L = Grafico('gb-l', { x: [0, R], y: [0, 0.7], tx: [0, 50, 100, 150, 200], ty: [0, 0.2, 0.4, 0.6], nx: 'Rondas', ny: 'Pérdida (menos es mejor)' });
      let m, a, b, q = [100, 0.45];
      function ver() {
        G.dibujar(() => { G.puntos(D); G.cruz(...q); });
        const p = m.prob(q, n.v)[1];
        di('gb-s', `Masa ${num(q[0], 0)} GeV y τ21 = ${num(q[1], 2)}: ${pct(p)} de probabilidad de ser un W.`);
      }
      function etapa() {
        G.fondo((x) => m.prob(x, n.v));
        const mejor = b.indexOf(Math.min(...b)) + 1;
        L.dibujar(() => {
          L.linea(a.map((v, i) => [i + 1, v]), COLOR[0], 2, [6, 4]);
          L.linea(b.map((v, i) => [i + 1, v]), COLOR[1], 2.5);
          L.linea([[n.v, 0], [n.v, 0.7]], TINTA, 1.5);
          L.marca(n.v, b[n.v - 1], 1, 5); L.marca(n.v, a[n.v - 1], 0, 5);
          L.texto('Prueba', 196, b[R - 1], { alin: 'right', dy: -14 });
          L.texto('Entrenamiento', 196, a[R - 1], { alin: 'right', dy: 14 });
        });
        di('gb-me', num(mejor, 0));
        di('gb-te', pct(ML.exactitud({ prob: (x) => m.prob(x, n.v) }, T.X, T.y)));
        ver();
      }
      function ajustar() {
        m = ML.boosting(D.X, D.y, { rondas: R, profundidad: d.v, tasa: 0.1 });
        a = m.perdidas(D.X, D.y); b = m.perdidas(T.X, T.y);
        etapa();
      }
      const n = mando('gb-n', etapa), d = mando('gb-d', ajustar);
      G.sonda((x) => { q = x; ver(); });
      ajustar();
    },

    svm() {
      const D = Datos.anillos(260, 12), T = Datos.anillos(2000, 13);
      const G = Grafico('svm-g', ejesAnillos());
      let m, q = [30, 49];
      function ver() {
        G.dibujar(() => {
          G.puntos(D);
          m.soporte.forEach((i) => G.aro(D.X[i][0], D.X[i][1], 7, TINTA, 1.2));
          G.cruz(...q);
          G.texto('Piones', 20, 56, {}); G.texto('Kaones', 20.2, 38.5, {}); G.texto('Protones', 22, 24, {});
        });
        const f = m.decision(q);
        di('svm-s', `Momento ${num(q[0], 0)} GeV y ángulo ${num(q[1])} mrad: ${f > 0 ? 'kaón' : 'pion o protón'}${Math.abs(f) < 1 ? ', dentro del margen' : ''}.`);
      }
      function ajustar() {
        const rbf = k.v === 'rbf';
        $('svm-g2').disabled = !rbf;
        m = ML.svm(D.X, D.y, { nucleo: k.v, C: 10 ** c.v, gamma: 10 ** g.v });
        G.fondo(m.prob);
        di('svm-n', `${m.soporte.length} de ${D.X.length}`);
        di('svm-te', pct(ML.exactitud(m, T.X, T.y)));
        ver();
      }
      const pot = (v) => num(10 ** v, v < 0 ? 2 : v < 1 ? 1 : 0);
      const k = mando('svm-k', ajustar), c = mando('svm-c', ajustar, pot), g = mando('svm-g2', ajustar, pot);
      G.sonda((x) => { q = x; ver(); });
      ajustar();
    },

    'red-neuronal'() {
      const D = Datos.dalitz(1000, 14), T = Datos.dalitz(2000, 15), META = 200;
      const G = Grafico('nn-g', ejesDalitz()), borde = [];
      for (const s of [1, -1]) for (let i = 0; i <= 140; i++) {
        const a = 0.36 + (2.99 - 0.36) * (s > 0 ? i / 140 : 1 - i / 140);
        let e = null;
        for (let b = s > 0 ? 0 : 2; b >= 0 && b <= 2; b += s * 0.01) if (Datos.permitido(a, b)) { e = b; break; }
        if (e !== null) borde.push([a, e]);
      }
      borde.push(borde[0]);
      let m, q = [0.8, 1.1], marcha = null;
      function ver() {
        G.dibujar(() => { G.linea(borde, SUAVE, 1.5, [5, 4]); G.puntos(D, 2.6); G.cruz(...q); });
        const p = m.prob(q)[1];
        di('nn-s', `m²(Kπ) = ${num(q[0], 2)} y m²(ππ) = ${num(q[1], 2)} GeV²: ${Datos.permitido(...q) ? pct(p) + ' de probabilidad de venir de una resonancia.' : 'fuera de la zona que permite la conservación de la energía.'}`);
      }
      function pinta() {
        G.fondo(m.prob);
        di('nn-e', `${m.epocas} de ${META}`); di('nn-te', pct(ML.exactitud(m, T.X, T.y)));
        ver();
      }
      function parar() { cancelAnimationFrame(marcha); marcha = null; di('nn-go', m.epocas ? 'Entrenar otra vez' : 'Entrenar'); }
      function nueva() { m = ML.red(D.X, D.y, { neuronas: n.v, semilla: 2 }); }
      function paso() {
        m.entrenar(2); pinta();
        if (m.epocas < META) marcha = requestAnimationFrame(paso); else parar();
      }
      const n = mando('nn-n', () => { nueva(); m.entrenar(META); pinta(); parar(); });
      $('nn-go').onclick = () => {
        if (marcha) return parar();
        nueva(); di('nn-go', 'Parar'); marcha = requestAnimationFrame(paso);
      };
      G.sonda((x) => { q = x; ver(); });
      nueva(); m.entrenar(META); pinta(); parar();
    },

    pca() {
      const G = Grafico('pca-g', { x: [0.5, 8.5], y: [-60, 60], tx: [1, 2, 3, 4, 5, 6, 7, 8], ty: [-60, -30, 0, 30, 60], nx: 'Capa del detector', ny: 'Posición (mm)' });
      let i = 0, D, m;
      const rms = (A, B) => Math.sqrt(ML.media(A.map((f, k) => ML.dist2(f, B[k]) / 8)));
      const enCapas = (f) => f.map((v, k) => [k + 1, v]);
      function ver() {
        const r = m.reconstruir(D.X[i], n.v), real = D.ideal[i];
        const c = (Math.min(...real) + Math.max(...real)) / 2, h = Math.max(20, (Math.max(...real) - Math.min(...real)) / 2 + 12);
        G.op.y = [c - h, c + h];
        const paso = h > 45 ? 30 : h > 28 ? 20 : 10;
        G.op.ty = [];
        for (let v = Math.ceil((c - h) / paso) * paso; v <= c + h; v += paso) G.op.ty.push(v);
        G.dibujar(() => {
          G.linea(enCapas(real), SUAVE, 2, [6, 5]);
          G.linea(enCapas(r), COLOR[1], 3);
          D.X[i].forEach((v, k) => G.marca(k + 1, v, 0, 6));
        });
        const R = D.X.map((x) => m.reconstruir(x, n.v));
        di('pca-e0', num(rms(D.X, D.ideal), 2) + ' mm'); di('pca-e1', num(rms(R, D.ideal), 2) + ' mm');
        const guardado = m.fraccion.slice(0, n.v).reduce((a, b) => a + b);
        di('pca-s', `Con ${n.v} ${n.v === 1 ? 'componente conservas' : 'componentes conservas'} el ${pct(guardado, 1)} de la varianza de las 8 medidas.`);
        $('pca-b').replaceChildren(...m.fraccion.map((f, k) => {
          const li = document.createElement('li'), t = document.createElement('span'), b = document.createElement('i'), v = document.createElement('b');
          t.textContent = 'Componente ' + (k + 1);
          b.style.width = `${Math.max(0.4, 100 * f)}%`;
          v.textContent = pct(f, 1);
          if (k < n.v) li.className = 'si';
          li.append(t, b, v);
          return li;
        }));
      }
      function ajustar() { D = Datos.trazas(400, 16, s.v); m = ML.pca(D.X); ver(); }
      const n = mando('pca-n', ver), s = mando('pca-r', ajustar, (v) => num(v) + ' mm');
      $('pca-o').onclick = () => { i = (i + 1) % 400; ver(); };
      ajustar();
    },

    kmeans() {
      const G = Grafico('km-g', ejesEtaPhi());
      let sem = 21, D, C, grupo, mover, listo, vuelta;
      function ver() {
        G.dibujar(() => {
          D.X.forEach((x, i) => { if (grupo) G.linea([x, C[grupo[i]]], COLOR[grupo[i]] + '66', 1); });
          D.X.forEach((x, i) => disco(G, x, 2.5 + 1.1 * Math.sqrt(D.E[i]), grupo ? COLOR[grupo[i]] : '#8b8672'));
          C.forEach((c, j) => etiqueta(G, c, j + 1, COLOR[j]));
        });
        const E = C.map((_, j) => D.E.reduce((s, e, i) => s + (grupo && grupo[i] === j ? e : 0), 0));
        di('km-v', num(vuelta, 0));
        di('km-i', grupo ? num(D.X.reduce((s, x, i) => s + ML.dist2(x, C[grupo[i]]), 0), 1) : '–');
        di('km-s', listo ? 'Terminado. Energía de cada grupo: ' + E.map((e, j) => `${j + 1}, ${num(e, 0)} GeV`).join('; ') + '.'
          : mover ? 'Cada depósito ya tiene su centro más cercano. Ahora toca mover los centros.' : grupo ? 'Los centros se han movido. Ahora toca volver a repartir.' : 'Los centros salen de depósitos elegidos al azar. Pulsa «Un paso».');
        $('km-p').disabled = $('km-f').disabled = listo;
      }
      function paso() {
        if (listo) return;
        if (mover) { C = ML.kmeansMover(D.X, C, grupo, D.E); mover = false; vuelta++; return; }
        const g = ML.kmeansAsignar(D.X, C);
        listo = !!grupo && g.every((v, i) => v === grupo[i]);
        grupo = g; mover = !listo;
      }
      function inicio() {
        D = Datos.deposito(sem); C = ML.kmeansInicio(D.X, k.v, ML.azar(sem + k.v));
        grupo = null; mover = false; listo = false; vuelta = 0;
        ver();
      }
      const k = mando('km-k', inicio);
      $('km-p').onclick = () => { paso(); ver(); };
      $('km-f').onclick = () => { while (!listo) paso(); ver(); };
      $('km-o').onclick = () => { sem++; inicio(); };
      inicio(); paso(); ver();
    },

    dbscan() {
      const G = Grafico('db-g', ejesEtaPhi());
      let D, m, q = [0, 0];
      function ver() {
        G.dibujar(() => {
          D.X.forEach((x, i) => {
            const c = m.grupo[i];
            if (c < 0) {
              const a = G.px(x[0]), b = G.py(x[1]);
              G.g.beginPath(); G.g.moveTo(a - 4, b - 4); G.g.lineTo(a + 4, b + 4); G.g.moveTo(a + 4, b - 4); G.g.lineTo(a - 4, b + 4);
              G.g.strokeStyle = '#77725f'; G.g.lineWidth = 1.8; G.g.stroke();
            } else disco(G, x, m.nucleo[i] ? 5.5 : 3.5, COLOR[c % 6]);
          });
          for (let j = 0; j < m.grupos; j++) {
            const P = D.X.filter((_, i) => m.grupo[i] === j);
            etiqueta(G, [ML.media(P.map((p) => p[0])), ML.media(P.map((p) => p[1]))], j + 1, COLOR[j % 6]);
          }
          const P = [];
          for (let a = 0; a <= 6.4; a += 0.1) P.push([q[0] + e.v * Math.cos(a), q[1] + e.v * Math.sin(a)]);
          G.linea(P, TINTA, 2); G.cruz(...q);
        });
        const n = D.X.filter((x) => ML.dist2(x, q) <= e.v ** 2).length;
        di('db-s', `La zona marcada (radio ε) contiene ${n} ${n === 1 ? 'depósito' : 'depósitos'}: ${n >= k.v ? 'es zona densa' : 'no llega al mínimo de ' + k.v}.`);
      }
      function ajustar() {
        D = Datos.deposito(21, r.v); m = ML.dbscan(D.X, { eps: e.v, minimo: k.v });
        di('db-n', num(m.grupos, 0)); di('db-r', num(m.grupo.filter((g) => g < 0).length, 0));
        ver();
      }
      const e = mando('db-e', ajustar, (v) => num(v, 2)), k = mando('db-k', ajustar), r = mando('db-u', ajustar);
      D = Datos.deposito(21, 0); q = D.centros[0].map((v) => v + 0.35);
      G.sonda((x) => { q = x; ver(); });
      ajustar();
    },

    comparar() {
      const S = {
        fotones: [Datos.fotones, ejesFotones()], jets: [Datos.jetsW, ejesJets()],
        anillos: [Datos.anillos, ejesAnillos()], dalitz: [Datos.dalitz, ejesDalitz()],
      };
      const F = {
        log: (D) => ML.regresionLogistica(D.X, D.y), knn: (D) => ML.knn(D.X, D.y, { k: 15 }), nb: (D) => ML.naiveBayes(D.X, D.y),
        arb: (D) => ML.arbol(D.X, D.y, { profundidad: 5, minHoja: 5 }), rf: (D) => ML.bosque(D.X, D.y, { arboles: 60, profundidad: 7 }),
        gb: (D) => ML.boosting(D.X, D.y, { rondas: 80 }), svm: (D) => ML.svm(D.X, D.y, { C: 3, gamma: 2 }), nn: (D) => ML.red(D.X, D.y).entrenar(120),
      };
      const G = {};
      let sem = 30;
      for (const k in F) G[k] = Grafico('cmp-' + k, { mini: true, x: [0, 1], y: [0, 1] });
      function ajustar() {
        const [gen, ejes] = S[$('cmp-d').value], D = gen(500, sem), T = gen(3000, sem + 1000), R = {};
        for (const k in F) {
          const m = F[k](D);
          G[k].op.x = ejes.x; G[k].op.y = ejes.y;
          G[k].fondo(m.prob);
          G[k].dibujar(() => D.X.slice(0, 160).forEach((x, i) => G[k].marca(x[0], x[1], D.y[i], 2.4)));
          R[k] = ML.exactitud(m, T.X, T.y);
        }
        const mejor = Math.max(...Object.values(R));
        for (const k in F) {
          di('cmp-' + k + '-v', pct(R[k], 1));
          $('cmp-' + k).parentElement.classList.toggle('mejor', mejor - R[k] <= 0.01);
        }
      }
      $('cmp-d').addEventListener('input', ajustar);
      $('cmp-o').onclick = () => { sem++; ajustar(); };
      ajustar();
    },
  };

  // ---------- Ejes que comparten varios laboratorios ----------
  function ejesFotones() { return { x: [100, 160], y: [0, 200], tx: [100, 115, 130, 145, 160], ty: [0, 50, 100, 150, 200], nx: 'Masa de los dos fotones (GeV)', ny: 'pT del par (GeV)' }; }
  function ejesJets() { return { x: [0, 200], y: [0, 1], tx: [0, 50, 100, 150, 200], ty: [0, 0.5, 1], nx: 'Masa del jet (GeV)', ny: 'Subestructura τ21' }; }
  function ejesAnillos() { return { x: [19, 50], y: [5, 60], tx: [20, 30, 40, 50], ty: [10, 20, 30, 40, 50, 60], nx: 'Momento (GeV)', ny: 'Ángulo Cherenkov (mrad)' }; }
  function ejesDalitz() { return { x: [0.3, 3.1], y: [0, 2], tx: [0.5, 1, 1.5, 2, 2.5, 3], ty: [0, 0.5, 1, 1.5, 2], nx: 'm²(Kπ) en GeV²', ny: 'm²(ππ) en GeV²' }; }
  function ejesEtaPhi() { return { x: [-3, 3], y: [-Math.PI, Math.PI], tx: [-3, -2, -1, 0, 1, 2, 3], ty: [-3, -2, -1, 0, 1, 2, 3], nx: 'Pseudorrapidez η', ny: 'Ángulo φ (rad)' }; }
  function disco(G, x, r, color) {
    G.g.beginPath(); G.g.arc(G.px(x[0]), G.py(x[1]), r, 0, 7);
    G.g.fillStyle = color; G.g.fill(); G.g.lineWidth = 1; G.g.strokeStyle = '#fff'; G.g.stroke();
  }
  function etiqueta(G, x, t, color) {
    disco(G, x, 14, TINTA);
    G.g.fillStyle = '#fff'; G.g.font = '700 16px "Familjen Grotesk", Arial, sans-serif';
    G.g.textAlign = 'center'; G.g.textBaseline = 'middle';
    G.g.fillText(t, G.px(x[0]), G.py(x[1]) + 1);
    G.g.beginPath(); G.g.arc(G.px(x[0]), G.py(x[1]), 16, 0, 7); G.g.lineWidth = 3; G.g.strokeStyle = color; G.g.stroke();
  }

  // ---------- Arranque ----------
  const vista = new IntersectionObserver((L) => L.forEach((e) => {
    if (!e.isIntersecting) return;
    vista.unobserve(e.target);
    labs[e.target.id]();
  }), { rootMargin: '900px 0px' });
  Object.keys(labs).forEach((id) => vista.observe($(id)));

  // Marca en el menú la técnica que se está leyendo
  const menu = $('menu');
  const actual = new IntersectionObserver((L) => L.forEach((e) => {
    if (!e.isIntersecting) return;
    menu.querySelectorAll('[aria-current]').forEach((a) => a.removeAttribute('aria-current'));
    const a = menu.querySelector(`[href="#${e.target.id}"]`);
    a.setAttribute('aria-current', 'true');
    menu.scrollTo({ left: a.offsetLeft - menu.clientWidth / 2 + a.offsetWidth / 2 });
  }), { rootMargin: '-35% 0px -60% 0px' });
  Object.keys(labs).forEach((id) => actual.observe($(id)));

  document.querySelectorAll('.copiar').forEach((b) => b.addEventListener('click', async () => {
    const c = b.parentElement.querySelector('code');
    try { await navigator.clipboard.writeText(c.textContent); b.textContent = 'Copiado'; }
    catch { getSelection().selectAllChildren(c); b.textContent = 'Seleccionado: pulsa Ctrl+C'; }
    setTimeout(() => { b.textContent = 'Copiar código'; }, 2500);
  }));
})();
