// ═══════════════════════════════════════════════════════════════════
//  ESCENA DE «RAYOS Y TORMENTAS» (plantilla v1.1)
//  Común: js/escena-comun.js, js/arranque-comun.js, js/dibujo-comun.js, js/retos-comun.js.
//  Física: js/fisica.js. Dibujos del boceto aprobado: js/dibujo.js. Retos: js/retos.js.
//
//  Retícula «escena grande» (como Caída libre y Fuerzas): tarjeta de la
//  escena de 880 × 680 a la izquierda (mundo de 540 arriba y mandos debajo)
//  y columna de 434 a la derecha con el panel de estado y dos gráficas
//  ampliables. Móvil: una columna de 370 (escena → mandos → panel → gráficas).
//
//  Destellos seguros: nunca pantalla blanca, el cielo se aclara como mucho
//  un 10 %, como mucho un destello cada 0,4 s y, a velocidad real, el rayo
//  entero es un solo destello (sin parpadeo). «Sin destellos» en ⚙.
// ═══════════════════════════════════════════════════════════════════
let CV_W = 1330, CV_H = 680;       // usados por arranque-comun.js
let ESC_MOVIL = null;
let LAY = null;

const S = {
    modo: 'tormenta',               // tormenta | trueno
    zoom: null,                     // gráfica ampliada: 'g1' | 'g2' | null
    tag: '', tagT0: 0, selloK: '', selloT0: 0,
    tor: null, tru: null,
    cargas: true, modelo: true, ritmo: 'lenta',
    medir: 'yo', sonido: true, ocultar: false, d: 2.0,
    tm: 0,                          // reloj de pantalla (s), para animaciones
};
// Cámara lenta de cada fase del rayo: segundos de pantalla por segundo real.
// La descarga de retorno se parte en «subida» (el frente sube por el canal, unos 20 µs)
// y «brillo» (el canal se apaga); la 1.ª descarga va más lenta que las siguientes.
const LENTO = {
    real:  { lider: 1, trazador: 1, subida: 1, brillo: 1, subida2: 1, brillo2: 1, pausa: 1, dardo: 1, resplandor: 1, fin: 1 },
    lenta: { lider: 1000, trazador: 1000, subida: 100000, brillo: 20000, subida2: 20000, brillo2: 8000, pausa: 40, dardo: 1000, resplandor: 8, fin: 1 },
    muy:   { lider: 2000, trazador: 2000, subida: 200000, brillo: 40000, subida2: 50000, brillo2: 20000, pausa: 40, dardo: 2000, resplandor: 8, fin: 1 },
};
const subfase = (f) => f.f === 'retorno' ? (f.tf < T_SUBIDA ? 'subida' : 'brillo') + (f.k > 0 ? '2' : '') : f.f;
const lentoDe = (f) => LENTO[S.ritmo][subfase(f)];
const claveFase = (r, t) => { const f = faseDelRayo(r, t); return subfase(f) + f.k; };
const txtLento = (x) => x === 1 ? i18n.t('VELOCIDAD REAL') : i18n.t('CÁMARA LENTA') + ' · 1/' + miles(x);

// Colores de cada tema para lo que rodea a la escena (texto del panel, curvas en el papel)
const TEMA_PROPIO = {
    pizarra:   { gE: '#1f6fae', gLuz: '#b88a00', gSon: '#178a55', gPunto: '#ffd84a', ejePapel: '#6f8aa1', cursor: '#00c8ff', mut: '#b5d3ec', linea: '#2d6996', tagNeutro: '#9fc4e0' },
    dia:       { gE: '#1f6fae', gLuz: '#b88a00', gSon: '#178a55', gPunto: '#ffd84a', ejePapel: '#6f8aa1', cursor: '#0369a1', mut: '#3f5f7a', linea: '#a9c6de', tagNeutro: '#9fc4e0' },
    marca:     { gE: '#1d4ed8', gLuz: '#a16207', gSon: '#047857', gPunto: '#facc15', ejePapel: '#94a3b8', cursor: '#0369a1', mut: '#475569', linea: '#cbd5e1', tagNeutro: '#cbd5e1' },
    contraste: { gE: '#33aaff', gLuz: '#ffff00', gSon: '#00ff88', gPunto: '#ffff00', ejePapel: '#ffffff', cursor: '#00ffff', mut: '#dddddd', linea: '#ffff00', tagNeutro: '#ffffff' },
};
const COL_BARRA = { torre: '#9fb3c4', arbol: '#4f9a5f', casa: '#c4553b', campo: '#c7ab86' };

// ═════════ RETÍCULA ═════════
function calcularEscena() {
    const movil = esMovil(), cambia = movil !== ESC_MOVIL;
    ESC_MOVIL = movil;
    const antesH = CV_H;
    LAY = movil ? retMovil() : retEscritorio();
    CV_W = LAY.W; CV_H = LAY.H;
    colocarMandos();
    return cambia || antesH !== CV_H;
}
function retEscritorio() {
    return { W: 1330, H: 680, movil: false, esc: { x: 0, y: 0, w: 880, h: 680 }, mundo: { w: 880, h: 540 },
        mandos: { x: 0, y: 540, w: 880, h: 140 }, panel: { x: 896, y: 0, w: 434, h: 290 }, graf: { x: 896, y: 306, w: 434, h: 374 } };
}
const MOV = { s: 0.42, x0: 0, y0: 0 };
function retMovil() {
    const HE = Math.round(SH * MOV.s), hM = S.modo === 'trueno' ? (S.ocultar ? 292 : 192) : 176, hP = 318, hG = 470;
    const y2 = HE + 16, y3 = y2 + hM + 16, y4 = y3 + hP + 16;
    return { W: 370, H: y4 + hG + 6, movil: true, esc: { x: 0, y: 0, w: 370, h: HE }, mundo: { w: 370, h: HE },
        mandos: { x: 0, y: y2, w: 370, h: hM }, panel: { x: 0, y: y3, w: 370, h: hP }, graf: { x: 0, y: y4, w: 370, h: hG } };
}
function colocarMandos() {
    if (!LAY) return;
    const M = LAY.mandos, m = LAY.movil;
    ['mandos-tormenta', 'mandos-trueno'].forEach(id => colocarSobreLienzo($(id), m ? { x: M.x + 16, y: M.y + 14, w: M.w - 32 } : { x: 24, y: M.y + 12, w: M.w - 48 }, CV_W, CV_H));
    colocarZoom();
}

// ═════════ TARJETAS Y PAPEL ═════════
function tarjetaE(x, y, w, h, r = 24, fill) {
    if (THEME.fun) forma(R(x + 4, y + 5, w, h, r), { f: INK, op: 0.55 });
    forma(R(x, y, w, h, r), { f: fill || THEME.cardBg, s: THEME.cardEdge, sw: 1.5 });
}
function papel(x, y, w, h) {
    if (THEME.fun) forma(R(x + 4, y + 5, w, h, 16), { f: INK, op: 0.55 });
    forma(R(x, y, w, h, 16), { f: THEME.paper, s: THEME.fun ? INK : THEME.paperLine, sw: THEME.fun ? 2.5 : 1.5 });
}

// ═════════ LA TORMENTA: ESTADO Y TIEMPO ═════════
function nuevaTormenta() {
    const c = S.tor ? S.tor.c : 2, nx = S.tor ? S.tor.nx : 0;
    S.tor = { c, nx, t: 0, Q: 3.0, umbral: nuevoUmbral(), hist: [{ t: 0, E: lecturaMedidor(3.0, nx) }], marcas: [],
        rayo: null, tr: 0, kHecho: -1, ultimo: null, repe: false, num: 0,
        imp: { torre: 0, arbol: 0, casa: 0, campo: 0 }, previo: null, tras: -1, Eantes: 0, Edespues: 0, finDestello: -9,
        intra: null, proxIntra: 6 + Math.random() * 6 };
}
const QNubeK = () => Math.max(0, Math.min(1, (S.tor.Q - 0.3) / 8));
function apuntarCampo(forzar) {
    const T = S.tor, E_ = lecturaMedidor(T.Q, T.nx), u = T.hist[T.hist.length - 1];
    if (forzar || T.t - u.t >= 0.1) T.hist.push({ t: T.t, E: E_ });
    if (T.hist.length > 4000) T.hist.splice(0, T.hist.length - 3000);
}
function empezarRayo(repetir) {
    const T = S.tor;
    if (S.tm - T.finDestello < 0.5 && S.ritmo === 'real') return false;   // nunca más de 2 destellos por segundo
    if (repetir) { if (!T.ultimo) return false; T.rayo = T.ultimo; T.repe = true; }
    else { T.rayo = crearRayo(T.nx); T.ultimo = T.rayo; T.repe = false; T.num++; T.Eantes = lecturaMedidor(T.Q, T.nx); }
    T.tr = 0; T.kHecho = -1; T.tras = -1; T.intra = null;
    S.selloK = '';
    actualizarUI();
    anunciar({ tag: 'rayo-' + Date.now(), txt: repetir ? i18n.t('Repetición del último rayo.') : i18n.t('Salta un rayo. Baja el líder escalonado.') });
    return true;
}
function alSiguienteRayo() {
    if (S.modo !== 'tormenta') return;
    const T = S.tor;
    if (T.rayo) return;
    if (T.c === 0) { anunciar({ tag: 'debil-' + Date.now(), txt: i18n.t('Con la corriente débil la nube no llega a cargarse lo bastante: no salta el rayo.') }); S.tag = ''; return; }
    // la tormenta avanza deprisa hasta que la nube llega al umbral
    const C = CORRIENTE[T.c];
    let n = 0;
    while (T.Q < T.umbral && n++ < 3000) { T.Q += (C.Emax - T.Q) / C.tau * 0.1; T.t += 0.1; apuntarCampo(true); }
    if (TIEMPO.pausa && TIEMPO.ui) TIEMPO.ui.pausar(false);
    empezarRayo(false);
}
function repetirRayo() {
    if (S.modo !== 'tormenta' || S.tor.rayo || !S.tor.ultimo) return;
    if (TIEMPO.pausa && TIEMPO.ui) TIEMPO.ui.pausar(false);
    empezarRayo(true);
}
// Una descarga de retorno llega a la nube: el campo cae, se cuentan los impactos y los retos
function alDescargar(k) {
    const T = S.tor, r = T.rayo;
    if (T.repe) return;
    T.Q = Math.max(0.9, T.Q * 0.42);
    apuntarCampo(true);
    if (k === 0) {
        T.imp[r.objetivo.id]++;
        T.marcas.push(T.t);
        if (r.objetivo.id === 'arbol') RETOS_ESCENA.hecho('arbol');
        if (r.objetivo.id === 'torre' && T.previo === 'torre') RETOS_ESCENA.hecho('torre2');
        T.previo = r.objetivo.id;
    }
    if (k === 3) RETOS_ESCENA.hecho('cuatro');
}
function avanzarTormenta(dt) {
    const T = S.tor;
    if (dt <= 0) return;
    if (T.rayo) {
        // la cámara lenta depende de la fase: se avanza por trozos para no saltarse ninguna
        let resto = dt, guard = 0;
        while (resto > 1e-9 && T.rayo && guard++ < 50) {
            const f = faseDelRayo(T.rayo, T.tr), lento = lentoDe(f);
            if (f.f === 'fin') { terminarRayo(); break; }
            const dFis = resto / lento, fin = finDeFase(T.rayo, T.tr), paso = Math.min(dFis, fin - T.tr + 1e-9);
            T.tr += paso; T.t += paso; resto -= paso * lento;
            const g = faseDelRayo(T.rayo, T.tr);
            if (g.f === 'retorno' && g.k > T.kHecho) { T.kHecho = g.k; alDescargar(g.k); }
            if (g.f !== f.f) anunciarFase(g);
        }
        return;
    }
    if (T.tras >= 0) T.tras += dt;
    const C = CORRIENTE[T.c];
    T.Q += (C.Emax - T.Q) / C.tau * dt;
    T.t += dt;
    apuntarCampo(false);
    // relámpagos tenues dentro de la nube cuando ya está muy cargada
    if (T.intra) { T.intra.t0 += dt; if (T.intra.t0 > 0.9) T.intra = null; }
    else if (T.Q > 0.6 * T.umbral && T.t > T.proxIntra) { T.intra = crearIntra(T.nx); T.proxIntra = T.t + 5 + Math.random() * 8; }
    if (T.Q >= T.umbral) empezarRayo(false);
}
function finDeFase(r, t) {
    // el instante en que termina la (sub)fase en la que está t (se busca hacia delante)
    const f0 = claveFase(r, t);
    let a = t, b = t + 1e-6;
    while (claveFase(r, b) === f0 && b - t < 1) b = t + (b - t) * 2;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (claveFase(r, m) === f0) a = m; else b = m; }
    return b;
}
function terminarRayo() {
    const T = S.tor;
    if (!T.repe) { T.Edespues = lecturaMedidor(T.Q, T.nx); T.umbral = nuevoUmbral(); }
    T.rayo = null; T.tras = 0; T.finDestello = S.tm;
    actualizarUI();
}
function anunciarFase(g) {
    const txt = { lider: '', trazador: i18n.t('De los objetos altos salen trazadores hacia el líder.'), retorno: g.k === 0 ? i18n.t('¡Conexión! La descarga de retorno sube desde el suelo.') : i18n.t('Otra descarga por el mismo canal.'), dardo: '', pausa: '', resplandor: '' }[g.f];
    if (txt) anunciar({ tag: 'fase-' + g.f + g.k + '-' + Date.now(), txt });
}

// ═════════ RELÁMPAGO Y TRUENO: ESTADO Y TIEMPO ═════════
function nuevoTrueno() {
    const m = S.tru ? S.tru.medidas : [];
    S.tru = { t: 0, activo: false, medido: null, retraso: retrasoTrueno(S.d), d: S.d, sonado: false, perdido: false, pronto: -9, medidas: m, estim: null, sem: Math.floor(Math.random() * 1e6), tFlash: -9 };
}
function relampago() {
    if (S.modo !== 'trueno') return;
    const U = S.tru;
    if (S.tm - U.tFlash < 1) return;          // como mucho un relámpago por segundo
    if (S.sonido) prepararAudio();
    const med = U.medidas;
    S.tru = { t: 0, activo: true, medido: null, retraso: retrasoTrueno(S.d), d: S.d, sonado: false, perdido: false, pronto: -9, medidas: med, estim: null, sem: Math.floor(Math.random() * 1e6), tFlash: S.tm };
    if (TIEMPO.pausa && TIEMPO.ui) TIEMPO.ui.pausar(false);
    S.selloK = '';
    $('fila-calculo').hidden = true; $('nota-trueno').hidden = false;
    anunciar({ tag: 'rel-' + Date.now(), txt: i18n.t('¡Relámpago! El cronómetro está en marcha. Pulsa «¡Lo oigo!» al oír el trueno.') });
}
function loOigo() {
    if (S.modo !== 'trueno') return;
    const U = S.tru;
    if (!U.activo || U.medido != null) return;
    if (U.t < U.retraso - 0.3) { U.pronto = S.tm; anunciar({ tag: 'pronto-' + Date.now(), txt: i18n.t('Todavía no ha llegado el trueno.') }); return; }
    medir(U.t);
}
function medir(t) {
    const U = S.tru;
    U.medido = Math.round(t * 10) / 10;
    U.medidas.push({ t: U.medido, d: U.d, oculta: S.ocultar });
    if (U.medidas.length > 12) U.medidas.shift();
    if (U.medido >= 28 && U.medido <= 30) RETOS_ESCENA.hecho('regla30');
    if (S.ocultar) { $('fila-calculo').hidden = false; $('nota-trueno').hidden = true; $('in-calculo').value = ''; }
    anunciar({ tag: 'medido-' + Date.now(), txt: S.ocultar ? i18n.t('Trueno a los {t} s. ¿A cuántos kilómetros está la tormenta?', { t: f1(U.medido, 1) }) : i18n.t('Trueno a los {t} s: la tormenta está a unos {d} km.', { t: f1(U.medido, 1), d: f1(343 * U.medido / 1000, 1) }) });
}
function avanzarTrueno(dt) {
    const U = S.tru;
    if (!U.activo || dt <= 0) return;
    U.t += dt;
    if (!U.sonado && U.t >= U.retraso) { U.sonado = true; if (S.sonido) sonarTrueno(U.d); }
    if (U.medido == null && S.medir === 'solo' && U.t >= U.retraso) medir(U.retraso);
    if (U.medido == null && U.t > U.retraso + 6 + U.d * 0.25) { U.perdido = true; U.activo = false; }
    if (U.t > 75) U.activo = false;
}
function comprobarCalculo(e) {
    e.preventDefault();
    const U = S.tru, v = parseFloat(String($('in-calculo').value).replace(',', '.'));
    if (!isFinite(v) || U.medido == null) return;
    U.estim = v;
    const err = Math.abs(v - U.d);
    if (err < 0.3) RETOS_ESCENA.hecho('calculo');
    anunciar({ tag: 'calc-' + Date.now(), txt: err < 0.3 ? i18n.t('¡Bien! Estaba a {d} km.', { d: f1(U.d, 1) }) : i18n.t('Estaba a {d} km: te has desviado {e} km.', { d: f1(U.d, 1), e: f1(err, 1) }) });
}

// ═════════ TIEMPO COMÚN ═════════
const DT_PASO = 0.5;   // un paso del transporte (⏭): medio segundo de pantalla
function avanzar() {
    const dt = dtDelFotograma(Math.min(deltaTime || 16.7, 50) / 1000, DT_PASO);
    S.tm += Math.min(deltaTime || 16.7, 50) / 1000;
    if (S.modo === 'tormenta') avanzarTormenta(dt); else avanzarTrueno(dt);
}
function reiniciar() {
    if (S.modo === 'tormenta') nuevaTormenta();
    else { S.tru = null; nuevoTrueno(); S.tru.medidas = []; $('fila-calculo').hidden = true; $('nota-trueno').hidden = false; }
    S.zoom = null; colocarZoom(); S.selloK = '';
    actualizarUI();
    anunciar({ tag: 'reinicio-' + Date.now(), txt: i18n.t('Vuelta al principio.') });
}

// ═════════ MUNDO: LA TORMENTA ═════════
// Lo que hay que dibujar del rayo en este instante
function estadoRayo() {
    const T = S.tor, r = T.rayo;
    if (!r) return null;
    const f = faseDelRayo(r, T.tr), real = S.ritmo === 'real';
    const o = { f: f.f, k: f.k, n: r.n, lider: [], ramas: [], canal: null, a: 0, frente: null, dardo: null, traz: 0, lento: lentoDe(f) };
    if (f.f === 'lider') {
        const i = Math.min(r.saltos, Math.floor(f.tf / DT_SALTO) + 1);
        o.lider = r.pts.slice(0, i + 1);
        o.ramas = r.ramas.filter(b => b.i < i).map(b => b.pts.slice(0, Math.min(b.pts.length, i - b.i + 1)));
        o.traz = Math.max(0, (i - r.saltos + 3) / 3) * 0.35;      // los trazadores asoman al final
    } else if (f.f === 'trazador') {
        o.lider = r.pts; o.ramas = r.ramas.map(b => b.pts); o.traz = 0.35 + 0.65 * (f.tf / T_TRAZADOR);
    } else {
        o.lider = r.pts; o.ramas = r.ramas.map(b => b.pts); o.traz = 1; o.canal = r.canal;
        if (f.f === 'retorno') {
            const sub = Math.min(1, f.tf / T_SUBIDA);
            o.frente = sub < 1 ? sub : null;
            o.a = sub < 1 ? 1 : 0.3 + 0.7 * Math.exp(-(f.tf - T_SUBIDA) / 0.00005);
        } else if (f.f === 'pausa') o.a = 0.18 * Math.exp(-f.tf / 0.012);
        else if (f.f === 'dardo') { o.a = 0.12; o.dardo = f.tf / T_DARDO; }
        else if (f.f === 'resplandor') o.a = 0.35 * (1 - f.tf / 0.12);
        // a velocidad real, el rayo entero es un solo destello que se apaga (sin parpadeo)
        if (real) o.a = f.f === 'resplandor' ? 0.9 * (1 - f.tf / 0.12) : 0.9;
    }
    // el líder y las ramas se apagan cuando el canal ya está abierto
    o.aLider = f.f === 'lider' || f.f === 'trazador' ? 1 : f.f === 'retorno' && f.k === 0 ? Math.max(0, 1 - f.tf / 0.00008) * 0.8 : 0;
    o.tms = T.tr * 1000;
    return o;
}
function dibujarMundoTormenta() {
    const T = S.tor, nx = T.nx, er = estadoRayo(), k = QNubeK(), tm = S.tm;
    const brillo = er ? Math.min(1, er.a) : 0, destello = SIN_DESTELLOS ? 0 : brillo;
    cielo();
    if (destello > 0.05) rect_(0, 0, SW, SH, 0, { f: '#cfe0ff', op: 0.1 * destello });
    colinasLejos();
    const intra = T.intra ? { x: T.intra.x - nx, y: T.intra.y, pts: T.intra.pts.map(p => [p[0] - nx, p[1]]), a: (SIN_DESTELLOS ? 0.5 : 1) * Math.sin(Math.PI * Math.min(1, T.intra.t0 / 0.9)) * 0.6 } : null;
    grupo({ x: nx }, () => {
        lluvia(196, 330, YG - 20, tm);
        nube(er && er.canal && destello > 0.05 ? { x: er.canal[0][0] - nx, a: destello } : null, intra);
        if (S.cargas) cargasNube(k, tm);
    });
    suelo();
    // destello en el suelo, bajo el impacto
    if (er && er.canal && destello > 0.05) { const o = T.rayo.objetivo; elip_(o.x, YG - 10, 300, 80, { f: 'g:destello', op: destello }); }
    torre(630, 180); arbol(420, 112); casa(818, false);
    const E_ = lecturaMedidor(T.Q, nx);
    molinillo(X_MEDIDOR, f1(E_, 1) + ' kV/m', MOV_REDUCIDO ? 0 : tm * 6);
    if (S.cargas) cargasSuelo(X_NUBE + nx, Math.min(1, E_ / 7.5) * (er && er.canal ? 0.55 : 1), OBJETOS);
    // ── el rayo ──
    if (er) {
        const r = T.rayo;
        if (er.aLider > 0) lider(er.lider, er.ramas, er.aLider);
        if (er.traz > 0) {
            const o = r.objetivo, L = Math.hypot(r.encuentro[0] - o.x, r.encuentro[1] - o.y);
            if (!er.canal) trazador(o.x, o.y, L, true, Math.min(1, er.traz));
            r.perdedores.forEach(p => trazador(p.x, p.y, p.len, false, Math.min(1, er.traz)));
        }
        if (er.canal) {
            if (er.frente != null) {
                // la descarga de retorno sube: brilla desde el suelo hasta el frente
                const c = er.canal, yTop = c[c.length - 1][1] - (c[c.length - 1][1] - c[0][1]) * er.frente;
                const sube = c.filter(p => p[1] >= yTop); if (sube.length) sube.unshift([sube[0][0], yTop]);
                canalBrillante(sube, 1);
            } else canalBrillante(er.canal, er.a);
            if (er.dardo != null) {
                // líder dardo: baja de un tirón por el canal ya abierto
                const c = er.canal, i = Math.min(c.length - 1, Math.floor(er.dardo * (c.length - 1)));
                trazoCanal(c.slice(0, i + 1), { s: CO.LID, sw: 3, op: 0.9 });
                circ_(c[i][0], c[i][1], 4, { f: '#fff' });
            }
            if (er.f === 'retorno' && er.k === 0 && er.frente != null && !SIN_DESTELLOS) {
                const c = er.canal, p = c[c.length - 1]; circ_(p[0], p[1], 14, { f: '#ffffff', op: 0.5 });
            }
        }
    }
    // ── el modelo (se aparta mientras cae el rayo) ──
    const opMod = S.modelo ? (er ? Math.max(0, 1 - (S.tm - (T.tIniOp || S.tm)) * 2) : 1) : 0;
    if (er && !T.tIniOp) T.tIniOp = S.tm; if (!er) T.tIniOp = 0;
    if (!LAY.movil) modelo(150, 372, 108, 300 + nx, NY(150), 24, tm, T.c / 3, opMod);
    // ── rótulos sobre el mundo ──
    if (!LAY.movil) {
        if (S.cargas && !er) {
            const cx = (x) => Math.max(80, Math.min(SW - 80, x + nx));
            etiqueta(cx(790), 80, i18n.t('arriba: +'), CO.POS, 'middle', 15);
            etiqueta(cx(720), 142, i18n.t('en medio: −'), CO.NEG, 'middle', 15);
            if (k > 0.3) etiqueta(cx(470), 226, i18n.t('abajo, un poco +'), CO.POS, 'middle', 15);
        }
        if (er) etiquetasRayo(er);
    }
    vineta();
}
function etiquetasRayo(er) {
    const r = S.tor.rayo, o = r.objetivo, NOM = { torre: 'de la torre', arbol: 'del árbol', casa: 'del pararrayos' };
    if (er.f === 'lider' || er.f === 'trazador') {
        const p = er.lider[er.lider.length - 1], x = Math.max(150, Math.min(SW - 150, p[0] + (p[0] < 560 ? 150 : -150)));
        etiqueta(x, Math.max(236, p[1] - 70), i18n.t('líder escalonado: baja a saltos'), CO.LID, 'middle', 15);
    }
    if (er.f === 'trazador' || (er.f === 'retorno' && er.k === 0)) {
        r.perdedores.forEach(q => { if (NOM[q.id]) etiqueta(Math.max(140, Math.min(SW - 140, q.x + (q.x > 700 ? -60 : 110))), q.y + 30, i18n.t('trazador ' + NOM[q.id] + ': no llegó'), CO.mut, 'middle', 15); });
    }
    if (er.f === 'retorno' && er.k === 0) {
        const c = r.canal, fr = er.frente != null ? c[c.length - 1][1] - (c[c.length - 1][1] - c[0][1]) * er.frente : c[0][1] + 40;
        const xm = c[Math.floor(c.length * 0.45)][0];
        etiqueta(xm - 34, Math.max(250, Math.min(YG - 150, fr + 22)), i18n.t('descarga de retorno: ¡sube!'), CO.cam, 'end', 16);
        flecha(xm + 30, Math.max(260, Math.min(YG - 120, fr + 80)), xm + 30, Math.max(232, Math.min(YG - 148, fr + 52)), CO.cam, 4, 13, true);
    }
    if (er.canal && er.k === 0 && er.f !== 'resplandor') anilloImpacto(o.x, o.id === 'campo' ? o.y - 8 : o.y + 2, 22, S.tor.tAnillo || (S.tor.tAnillo = millis()));
    if (!er.canal) S.tor.tAnillo = 0;
}
function hudTormenta(m) {
    const T = S.tor, er = estadoRayo();
    const esc = i18n.t('escala comprimida: la nube está a 1,5 km');
    const rot = er ? txtLento(er.lento) + ' · t = ' + f1(er.tms, er.tms < 10 ? 2 : 1) + ' ms' : '';
    if (!m) {
        rotuloEsc(SW - 16, 8, esc, 'end');
        if (er) rotuloEsc(18, 10, rot);
    } else {
        grupo({ s: 0.8 }, () => { if (er) rotuloEsc(8, 8, rot); else rotuloEsc(8, 8, esc); });
    }
    // sello del momento clave
    let k = '', tit = '', sub = '';
    if (er && er.canal) {
        const o = T.rayo.objetivo.id;
        k = 'conexion'; tit = i18n.t('¡CONEXIÓN!');
        sub = o === 'arbol' ? i18n.t('cayó en el árbol, no en la torre') : o === 'torre' ? i18n.t('cayó en la torre') : o === 'casa' ? i18n.t('el pararrayos lo llevó a tierra') : i18n.t('cayó en campo abierto');
    } else if (T.tras >= 0 && T.tras < 2.5 && S.selloK === 'conexion') { k = 'conexion'; tit = i18n.t('¡CONEXIÓN!'); sub = S.selloSub; }
    if (k !== S.selloK) { S.selloK = k; S.selloT0 = millis(); }
    if (k) {
        S.selloSub = sub;
        const o = T.rayo ? T.rayo.objetivo : { x: 400 };
        if (!m) selloPapel(o.x >= 360 ? 24 : 520, 318, tit, sub, S.selloT0);
        else grupo({ x: 8, y: 40, s: 0.62 }, () => selloPapel(0, 0, tit, sub, S.selloT0));
    }
}

// ═════════ MUNDO: RELÁMPAGO Y TRUENO ═════════
function vistaTrueno() {
    const d = S.d, rango = S.ocultar ? 15 : [1, 2, 3, 5, 10, 15].find(v => v >= d - 1e-9);
    const x0 = 140, kmPx = 560 / rango, xr = x0 + d * kmPx;
    const s = 0.52 - 0.16 * Math.max(0, Math.min(1, (d - 2) / 13));
    return { x0, kmPx, xr, rango, s };
}
function dibujarMundoTrueno() {
    const U = S.tru, V = vistaTrueno(), yb = YG - 6, t = U.activo || U.medido != null || U.perdido ? U.t : -1;
    // el canal brilla 0,35 s y se apaga en 1 s
    const aRayo = t < 0 ? 0 : t < 0.35 ? 1 : Math.max(0, 1 - (t - 0.35) / 0.9);
    cielo();
    if (aRayo > 0.05 && !SIN_DESTELLOS) rect_(0, 0, SW, SH, 0, { f: '#cfe0ff', op: 0.08 * aRayo });
    colinasLejos();
    const base = 212;
    nubeLejana(V.xr - 520 * V.s, base - 222 * V.s, V.s);
    if (aRayo > 0.02) {
        const g = gen(U.sem % 2147483646 + 1), pts = [[V.xr + 12, base]];
        for (let i = 1; i < 10; i++) pts.push([V.xr + 12 - 12 * i / 10 + (g() - 0.5) * 34, base + (yb - base) * i / 10 + (g() - 0.5) * 8]);
        pts.push([V.xr, yb]);
        canalBrillante(pts, aRayo);
        if (!SIN_DESTELLOS) elip_(V.xr, yb, 120, 34, { f: 'g:destello', op: aRayo });
    }
    suelo();
    // frentes del trueno: arcos centrados en el canal que avanzan hacia la casa
    const dist = V.xr - V.x0;
    if (t > 0) {
        const Rf = 343 * t * V.kmPx / 1000;
        [[0, 0.85, 5], [32, 0.55, 4], [64, 0.35, 3], [96, 0.22, 2.5]].forEach(([dr, op, sw]) => {
            const r = Rf - dr; if (r <= 4) return;
            const fade = r > dist + 140 ? Math.max(0, 1 - (r - dist - 140) / 120) : 1;
            if (fade <= 0) return;
            forma(`M${V.xr - r} ${yb} A${r} ${r} 0 0 1 ${V.xr - r * 0.64} ${yb - r * 0.77}`, { s: CO.SON, sw, op: op * fade, lc: 'round' });
        });
        if (Rf < dist - 70 && Rf > 50) etiqueta(Math.max(130, Math.min(SW - 120, V.xr - Rf * 0.72)), Math.max(70, yb - Rf * 0.82 - 18), i18n.t('el trueno: 343 m/s'), CO.SON, 'middle', 16);
    }
    // la luz: línea discontinua casi instantánea
    if (t >= 0 && t < 2.2) {
        const op = t < 1.6 ? 0.85 : 0.85 * (2.2 - t) / 0.6;
        forma(`M${V.xr - 8} 320 L${V.x0 + 40} 428`, { s: CO.LUZ, sw: 2.4, dash: [8, 7], op });
        const us = U.d * 1000 / C_LUZ * 1e6;
        grupo({ op: op / 0.85 }, () => etiqueta((V.xr + V.x0) / 2 + 30, 350, i18n.t('la luz: llega en {n} millonésimas de segundo', { n: f1(us, us < 9.95 ? 0 : 0) }), CO.LUZ, 'middle', 15));
    }
    casa(V.x0, true);
    reglaKm(V.x0, V.kmPx, V.rango, S.ocultar);
    if (!LAY.movil) {
        const val = U.medido != null ? U.medido : Math.max(0, t);
        cronometro(30, 24, f1(val, 1) + ' s', U.activo && U.medido == null);
        if (U.medido != null && !S.ocultar) etiqueta(125, 122, '≈ ' + f1(343 * U.medido / 1000, 1) + ' km', CO.cam, 'middle', 18);
        if (t < 0 && !U.perdido) rotuloEsc(SW - 16, 10, i18n.t('pulsa «⚡ Relámpago»'), 'end');
    }
    vineta();
}
function hudTrueno(m) {
    const U = S.tru;
    let k = '', tit = '', sub = '';
    if (U.medido != null) {
        k = 'trueno'; tit = i18n.t('¡TRUENO!');
        sub = S.ocultar && U.estim == null ? i18n.t('{t} s: ¿a cuántos km?', { t: f1(U.medido, 1) }) : i18n.t('{t} s / 3 ≈ {d} km', { t: f1(U.medido, 1), d: f1(U.medido / 3, 1) });
    }
    if (k !== S.selloK) { S.selloK = k; S.selloT0 = millis(); }
    if (m) {
        const t = U.activo || U.medido != null ? (U.medido != null ? U.medido : U.t) : 0;
        grupo({ x: 6, y: 6, s: 0.5 }, () => cronometro(0, 0, f1(t, 1) + ' s', U.activo && U.medido == null));
        if (k) grupo({ x: 136, y: 8, s: 0.62 }, () => selloPapel(0, 0, tit, sub, S.selloT0));
    } else if (k) selloPapel(520, 34, tit, sub, S.selloT0);
}

// ═════════ PANEL DE ESTADO ═════════
const plural = (n, uno, varios) => n === 1 ? uno : varios;
function estadoPanel() { return S.modo === 'tormenta' ? estadoTormenta() : estadoTrueno(); }
function estadoTormenta() {
    const T = S.tor, er = estadoRayo(), E_ = lecturaMedidor(T.Q, T.nx), tot = T.num;
    const tag2 = tot ? i18n.t(plural(tot, '{n} rayo en {t} s', '{n} rayos en {t} s'), { n: tot, t: f1(T.t, 0) }) : f1(T.t, 0) + ' s';
    if (er) {
        const nr = i18n.t('rayo n.º {n}', { n: T.num }) + (T.repe ? ' · ' + i18n.t('repetición') : '');
        const de = (k) => i18n.t('descarga {k} de {n}', { k: k + 1, n: er.n });
        const desde = { torre: 'De la punta de la torre', arbol: 'De la copa del árbol', casa: 'Del pararrayos de la casa', campo: 'Del suelo' }[T.rayo.objetivo.id];
        if (er.f === 'lider') return { k: 'lider', tag: i18n.t('LÍDER ESCALONADO'), col: CO.LID, tag2: nr, msg: i18n.t('De la base de la nube baja un canal de aire cargado, a saltos de unos 50 m. Apenas brilla y todavía no ha elegido dónde caer.'), eq: [i18n.t('Cada salto: unos 50 m en menos de 1 ms'), i18n.t('Lleva {t} ms bajando', { t: f1(er.tms, 1) })] };
        if (er.f === 'trazador') return { k: 'trazador', tag: i18n.t('TRAZADORES'), col: CO.cam, tag2: nr, msg: i18n.t('El líder ya está cerca del suelo. De los objetos altos y con punta salen chispas hacia arriba. La primera que lo alcanza decide dónde cae.'), eq: [i18n.t('Se decide a unas decenas de metros'), i18n.t('La altura ayuda, pero no lo decide todo')] };
        if (er.f === 'retorno' && er.k === 0) return { k: 'retorno0', tag: i18n.t('DESCARGA DE RETORNO'), col: CO.cam, tag2: er.n > 1 ? de(0) : nr, msg: i18n.t(desde) + ' ' + i18n.t('salió una chispa hacia arriba y se unió al líder. Ahora el destello sube por el canal: eso es el rayo que ves.'), eq: [i18n.t('Unos 30 000 A · el aire, a unos 30 000 °C'), i18n.t('Dura una diezmilésima de segundo')] };
        if (er.f === 'retorno') return { k: 'retorno' + er.k, tag: i18n.t('DESCARGA DE RETORNO'), col: CO.cam, tag2: de(er.k), msg: i18n.t('Otra descarga sube por el mismo canal. Cada una lleva al suelo más carga negativa de la nube.'), eq: [i18n.t('Unos 30 000 A · el aire, a unos 30 000 °C'), i18n.t('Dura una diezmilésima de segundo')] };
        if (er.f === 'pausa' || er.f === 'dardo') return { k: 'otra' + er.k, tag: i18n.t('OTRA DESCARGA'), col: '#9ec9ff', tag2: de(er.k), msg: i18n.t('El canal sigue caliente y abierto. Unas centésimas de segundo después baja por él otro líder, de un tirón y sin ramas, y el destello vuelve a subir.'), eq: [i18n.t('Lo normal: 3 o 4 descargas por rayo'), i18n.t('Por eso el rayo parpadea')] };
        return { k: 'resplandor', tag: i18n.t('DESCARGA DE RETORNO'), col: CO.cam, tag2: plural(er.n, i18n.t('1 descarga'), i18n.t('{n} descargas', { n: er.n })), msg: i18n.t('El canal se apaga. Unos segundos después llegará el trueno: el aire del canal, calentado de golpe, que estalla.'), eq: [i18n.t('Unos 30 000 A · el aire, a unos 30 000 °C'), i18n.t('Dura una diezmilésima de segundo')] };
    }
    if (T.tras >= 0 && T.tras < 7 && T.ultimo) {
        const id = T.ultimo.objetivo.id, donde = i18n.t(NOMBRE_OBJ[id]);
        const extra = id === 'arbol' ? ' ' + i18n.t('La torre es más alta, pero el trazador del árbol llegó antes.') : '';
        return { k: 'tras' + T.num + (T.repe ? 'r' : ''), tag: i18n.t('TRAS EL RAYO'), col: '#9ec9ff', tag2: plural(T.ultimo.n, i18n.t('1 descarga'), i18n.t('{n} descargas', { n: T.ultimo.n })),
            msg: (T.repe ? i18n.t('Repetición: cayó en {o}.', { o: donde }) : i18n.t('Cayó en {o}. El rayo llevó al suelo parte de la carga negativa de la nube y el campo bajó de {a} a {b} kV/m.', { o: donde, a: f1(T.Eantes, 1), b: f1(T.Edespues, 1) })) + extra,
            eq: [i18n.t('Un rayo puede caer dos veces en el mismo sitio'), i18n.t('La corriente vuelve a cargar la nube')] };
    }
    if (T.c === 0) return { k: 'debil', tag: i18n.t('CORRIENTE DÉBIL'), col: THEME.tagNeutro, tag2, msg: i18n.t('Con poco viento hacia arriba hay pocos choques entre el granizo y los cristales: la nube se carga poco y el rayo no llega a saltar. Sube la corriente ascendente.'), eq: [i18n.t('Campo en el medidor: {e} kV/m', { e: f1(E_, 1) }), i18n.t('Con buen tiempo: unos 0,1 kV/m')] };
    if (T.Q > 0.86 * T.umbral) return { k: 'apunto', tag: i18n.t('A PUNTO'), col: CO.cam, tag2, msg: i18n.t('El campo bajo la nube es muy intenso. Los electrones del suelo se han alejado y han dejado carga + en las puntas: la torre, el árbol y el pararrayos.'), eq: [i18n.t('Campo en el medidor: {e} kV/m', { e: f1(E_, 1) }), i18n.t('Con buen tiempo: unos 0,1 kV/m')] };
    return { k: 'carga', tag: i18n.t('LA NUBE SE CARGA'), col: '#9ec9ff', tag2, msg: i18n.t('Al chocar, el granizo blando les quita electrones a los cristales de hielo. El viento sube los cristales (+) y el granizo, más pesado, se queda en medio (−).'), eq: [i18n.t('Como al frotar un globo: pasan electrones'), i18n.t('El suelo se carga + por inducción')] };
}
function estadoTrueno() {
    const U = S.tru, dTxt = S.ocultar ? i18n.t('¿a cuántos km?') : f1(U.d, 1) + ' km';
    const eq0 = [i18n.t('El sonido va a 343 m/s (aire a 20 °C)'), i18n.t('La luz, a 300 000 km/s')];
    if (U.perdido && U.medido == null) return { k: 'perdido', tag: i18n.t('SE TE PASÓ'), col: CO.POS, tag2: dTxt, msg: i18n.t('El trueno ya llegó y pasó. Lanza otro relámpago y pulsa «¡Lo oigo!» en cuanto suene, o mira cuándo llegan los arcos verdes a la casa.'), eq: eq0 };
    if (!U.activo && U.medido == null) return { k: 'listo', tag: i18n.t('MIRA LA TORMENTA'), col: THEME.tagNeutro, tag2: dTxt,
        msg: S.medir === 'solo' ? i18n.t('La alumna mira la tormenta desde la ventana, a salvo. Pulsa «⚡ Relámpago»: el cronómetro se parará solo cuando llegue el trueno.') : i18n.t('La alumna mira la tormenta desde la ventana, a salvo. Pulsa «⚡ Relámpago» y, cuando oigas el trueno, pulsa «¡Lo oigo!».'), eq: eq0 };
    if (U.medido == null) {
        if (S.tm - U.pronto < 2.2) return { k: 'pronto', tag: i18n.t('¡AÚN NO!'), col: CO.POS, tag2: f1(U.t, 1) + ' s', msg: i18n.t('Todavía no ha llegado el trueno. Espera a oírlo, o a que los arcos verdes lleguen a la casa.'), eq: eq0 };
        return { k: 'viaja', tag: i18n.t('VIAJA EL SONIDO'), col: CO.SON, tag2: f1(U.t, 1) + ' s', msg: i18n.t('Ya viste el relámpago: su luz llegó casi al instante. El trueno es el aire del canal, calentado de golpe, que estalla. Viene por el aire, mucho más despacio.'), eq: [i18n.t('d = 343 m/s · t'), i18n.t('Cada 3 s, aproximadamente 1 km')] };
    }
    const t = U.medido, cerca = t <= 30;
    const msg = cerca ? i18n.t('El sonido tarda unos 3 s en cada km. Menos de 30 s: la tormenta está a menos de 10 km y un rayo puede llegar hasta aquí. ¡A cubierto!') : i18n.t('El sonido tarda unos 3 s en cada km. Más de 30 s: la tormenta está a más de 10 km. Por ahora está lejos; vigila si se acerca.');
    let eq;
    if (S.ocultar && U.estim == null) eq = [i18n.t('d = 343 m/s · {t} s = ?', { t: f1(t, 1) }), i18n.t('Escribe tu cálculo abajo, en km')];
    else if (S.ocultar) { const err = Math.abs(U.estim - U.d); eq = [i18n.t('Tu cálculo: {e} km · estaba a {d} km', { e: f1(U.estim, 1), d: f1(U.d, 1) }), err < 0.3 ? i18n.t('¡Bien hecho! Error: {x} km', { x: f1(err, 1) }) : i18n.t('Error: {x} km. Prueba otra vez', { x: f1(err, 1) })]; }
    else eq = [i18n.t('d = 343 m/s · {t} s ≈ {m} m', { t: f1(t, 1), m: miles(Math.round(343 * t / 100) * 100) }), i18n.t('Truco: segundos / 3 = kilómetros')];
    return { k: 'llega' + U.medidas.length + (U.estim != null ? 'e' : ''), tag: i18n.t('LLEGA EL TRUENO'), col: CO.SON, tag2: i18n.t('{t} s después', { t: f1(t, 1) }), msg, eq };
}
function partir(txt, w, o) {
    const pal = pegarUnidades(txt).split(' '), out = []; let l = '';
    for (const p of pal) { const prueba = l ? l + ' ' + p : p; if (l && anchoT(prueba, o) > w) { out.push(l); l = p; } else l = prueba; }
    if (l) out.push(l);
    return out;
}
function dibujarPanel() {
    const P = LAY.panel, m = LAY.movil, e = estadoPanel();
    if (e.k !== S.tag) { S.tag = e.k; S.tagT0 = millis(); anunciar({ tag: e.k, txt: e.tag + '. ' + e.msg }); }
    tarjetaE(P.x, P.y, P.w, P.h, m ? 22 : 24, THEME.panelBg);
    const px = P.x + (m ? 18 : 24), ancho_ = P.w - (m ? 36 : 48);
    const fsT = m ? 16 : 17, tw = anchoT(e.tag, { fs: fsT, w: 700 }) + 34, sal = salto(S.tagT0);
    grupo({ x: px + tw / 2, y: P.y + 37, s: sal }, () => {
        if (THEME.fun) forma(R(-tw / 2 + 3, -15, tw, 36, 18), { f: INK });
        forma(R(-tw / 2, -18, tw, 36, 18), { f: e.col, s: INK, sw: 2.5 });
        T(0, 6, e.tag, { fs: fsT, w: 700, a: 'middle', c: INK });
    });
    if (e.tag2 && anchoT(e.tag2, { fs: 15, w: 600, sys: true }) < ancho_ - tw - 12) T(P.x + P.w - (m ? 18 : 24), P.y + 43, e.tag2, { fs: 15, w: 600, c: THEME.mut, a: 'end', sys: true });
    const fs = m ? 17 : 18.5, lead = m ? 24 : 26;
    const lin = partir(e.msg, ancho_, { fs, w: 500 });
    lin.forEach((l, i) => T(px, P.y + 90 + i * lead, l, { fs, w: 500, c: THEME.text }));
    const ly = P.y + 90 + lin.length * lead - 6;
    forma(`M${px} ${ly}H${P.x + P.w - (m ? 18 : 24)}`, { s: THEME.linea, sw: 1.4 });
    e.eq.forEach((q, i) => T(px, ly + 32 + i * 30, q, { fs: m ? 16 : 17, w: 600, c: THEME.text }));
}

// ═════════ GRÁFICAS (siempre visibles, en papel) ═════════
function rango(lo, hi, n = 4) {
    if (hi - lo < 1e-6) hi = lo + 1;
    const bruto = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(bruto)));
    const paso = [1, 2, 2.5, 5, 10].map(k => k * p).find(s => s >= bruto - 1e-9);
    return { y0: Math.floor(lo / paso + 1e-9) * paso, y1: Math.ceil(hi / paso - 1e-9) * paso, dy: paso };
}
const CAPAS_GRAF = new Map();
function capaGrafica(x, y, w, h, clave0, pinta) {
    const pd = pixelDensity(), M = 8, clave = [clave0, w, h, temaActual(), pd, ESC_MOVIL].join('|');
    let c = CAPAS_GRAF.get(x + '|' + y);
    if (!c || c.clave !== clave) {
        const cv = c ? c.cv : document.createElement('canvas');
        cv.width = Math.ceil((w + 2 * M) * pd); cv.height = Math.ceil((h + 2 * M) * pd);
        const ctx = cv.getContext('2d');
        ctx.setTransform(pd, 0, 0, pd, (M - x) * pd, (M - y) * pd);
        CTX_FUERA = ctx;
        try { pinta(); } finally { CTX_FUERA = null; }
        c = { clave, cv }; CAPAS_GRAF.set(x + '|' + y, c);
        if (CAPAS_GRAF.size > 12) CAPAS_GRAF.delete(CAPAS_GRAF.keys().next().value);
    }
    drawingContext.drawImage(c.cv, x - M, y - M, w + 2 * M, h + 2 * M);
}
// o = { tit, ud, ux, t0, t1, dt, y0, y1, dy, series: [{ pts, c, lab, w, disc }], tramos, cursor, puntos }
function grafica(x, y, w, h, o, G) {
    const mv = LAY.movil && !G, L = x + (G ? 64 : 50), Rr = x + w - (G ? 24 : 16), Tp = y + (G ? 62 : mv ? 80 : 52), B = y + h - (G ? 34 : 26);
    const t0 = o.t0 || 0, X = (t) => L + (t - t0) / (o.t1 - t0) * (Rr - L), Y = (v) => B - (v - o.y0) / (o.y1 - o.y0) * (B - Tp);
    const fsE = G ? 15 : 13, fsL = G ? 16 : 14.5;
    const clave = [o.tit, o.ud, t0, o.t1, o.dt, o.y0, o.y1, o.dy, G, o.series.map(s => s.lab + s.c + (s.disc ? 'd' : '')).join(','), !!o.puntos].join('|');
    capaGrafica(x, y, w, h, clave, () => {
        papel(x, y, w, h);
        T(x + (G ? 22 : 16), y + (G ? 30 : 24), o.tit, { fs: G ? 19 : 15, w: 700, c: THEME.paperInk });
        let rej = '';
        const ti = Math.ceil(t0 / o.dt - 1e-9) * o.dt;
        for (let t = ti; t <= o.t1 + 1e-9; t += o.dt) rej += `M${X(t)} ${Tp}V${B}`;
        for (let v = o.y0; v <= o.y1 + 1e-9; v += o.dy) if (Math.abs(v) > 1e-9) rej += `M${L} ${Y(v)}H${Rr}`;
        forma(rej, { s: THEME.paperGrid, sw: 1 });
        if (o.y0 <= 1e-9) forma(`M${L} ${Y(0)}H${Rr}`, { s: THEME.ejePapel, sw: 1.8 });
        for (let t = ti; t <= o.t1 + 1e-9; t += o.dt) if (t < o.t1 - 1e-9) T(X(t), B + (G ? 21 : 17), i18n.num(+t.toFixed(2), 0), { fs: fsE, a: 'middle', c: THEME.paperInk, sys: true });
        const salto_ = (B - Tp) / Math.round((o.y1 - o.y0) / o.dy) < (G ? 26 : 20) ? 2 : 1;
        for (let v = o.y0; v <= o.y1 + 1e-9; v += o.dy) if (Math.round((v - o.y0) / o.dy) % salto_ === 0) T(L - 7, Y(v) + (G ? 5 : 4), f1(+v.toFixed(3), Math.abs(v - Math.round(v)) < 1e-9 ? 0 : 1), { fs: fsE, a: 'end', c: THEME.paperInk, sys: true });
        T(Rr + 4, B + (G ? 21 : 17), o.ux || 't (s)', { fs: fsE, w: 700, a: 'end', c: THEME.paperInk, sys: true });
        T(L + 2, Tp - (G ? 10 : 8), o.ud, { fs: fsE, w: 600, c: THEME.paperInk, sys: true });
        let lx = Rr - (G ? 50 : mv ? 0 : 34); const yl = Tp - (G ? 14 : mv ? 32 : 12);
        o.series.slice().reverse().forEach(se => {
            const ww = anchoT(se.lab, { fs: fsL, w: 700, sys: true }) + 28; lx -= ww;
            forma(`M${lx} ${yl}h18`, { s: se.c, sw: se.disc ? 2.4 : 4, dash: se.disc ? [5, 4] : null });
            T(lx + 22, yl + fsL * 0.36, se.lab, { fs: fsL, w: 700, c: se.c, sys: true });
        });
        if (o.puntos) T(Rr - 4, B - 12, '● ' + i18n.t('tus medidas'), { fs: fsL, w: 700, a: 'end', c: '#8a5a00', sys: true });
    });
    recortar(R(L, Tp - 2, Rr - L, B - Tp + 4, 0), () => {
        (o.tramos || []).forEach(([a, b, col, lab]) => {
            forma(R(X(a), Tp, Math.max(2, X(b) - X(a)), B - Tp, 0), { f: col, op: 0.22 });
            if (lab && X(b) - X(a) > anchoT(lab, { fs: 15, w: 700, sys: true }) + 12) T((X(a) + X(b)) / 2, B - 8, lab, { fs: 15, w: 700, a: 'middle', c: THEME.paperInk, sys: true });
        });
    });
    recortar(R(L - 6, Tp - 8, Rr - L + 12, B - Tp + 16, 0), () => {
        o.series.forEach(se => {
            const p = se.pts; if (!p.length) return;
            const paso = Math.max(1, Math.floor(p.length / 500));
            let d = '';
            for (let i = 0; i < p.length; i += paso) d += (d ? 'L' : 'M') + X(p[i][0]).toFixed(1) + ' ' + Y(p[i][1]).toFixed(1);
            const u = p[p.length - 1]; d += 'L' + X(u[0]).toFixed(1) + ' ' + Y(u[1]).toFixed(1);
            if (!se.disc) forma(d, { s: INK, sw: 7, lj: 'round', op: 0.22 });
            forma(d, { s: se.c, sw: se.w || 3.6, lj: 'round', lc: 'round', dash: se.disc ? [7, 5] : null });
            if (!se.sinPunto) circ_(X(u[0]), Y(u[1]), G ? 7 : 5, { f: se.c, s: INK, sw: 2 });
            if (G && se.etq) etiquetaPapel(Math.min(Rr - 70, Math.max(L + 70, X(u[0]) - 70)), Y(u[1]) - 18, se.etq, se.c, 15);
        });
        (o.puntos || []).forEach(([t, v]) => circ_(X(t), Y(v), G ? 8 : 6.5, { f: THEME.gPunto, s: INK, sw: 2.2 }));
    });
    if (o.cursor != null) forma(`M${X(o.cursor)} ${Tp - 4}V${B}`, { s: THEME.cursor, sw: 2.6 });
}
function etiquetaPapel(x, y, lab, col, fs) {
    const w = anchoT(lab, { fs, w: 700, sys: true }) + 18, h = letraLegible(fs) + 10;
    forma(R(x - w / 2, y - h / 2, w, h, h / 2), { f: THEME.paper, s: col, sw: 2 });
    T(x, y + letraLegible(fs) * 0.36, lab, { fs, w: 700, a: 'middle', c: col, sys: true });
}
// Barras: ¿dónde ha caído?
function barras(x, y, w, h, o, G) {
    const mv = LAY.movil && !G;
    papel(x, y, w, h);
    T(x + (G ? 22 : 16), y + (G ? 30 : 24), o.tit, { fs: G ? 19 : 15, w: 700, c: THEME.paperInk });
    const L = x + 24, Rr = x + w - 20, B = y + h - (G ? 40 : 30), Tp = y + (G ? 70 : mv ? 60 : 50);
    const max = Math.max(4, Math.ceil(Math.max(...o.items.map(i => i[1])) / 2) * 2), bw = (Rr - L) / o.items.length;
    let rej = '';
    for (let v = 2; v <= max; v += max > 10 ? 4 : 2) rej += `M${L} ${B - v / max * (B - Tp)}H${Rr}`;
    forma(rej, { s: THEME.paperGrid, sw: 1 });
    forma(`M${L} ${B}H${Rr}`, { s: THEME.ejePapel, sw: 1.8 });
    o.items.forEach(([lab, n, col, act], i) => {
        const bx = L + i * bw + bw * 0.2, ww = bw * 0.6, hh = n / max * (B - Tp);
        if (hh > 0) {
            forma(R(bx + 3, B - hh + 3, ww, hh, 5), { f: INK, op: 0.18 });
            forma(R(bx, B - hh, ww, hh, 5), { f: col, s: act ? THEME.paperInk : '#6f8aa1', sw: act ? 3 : 1.5 });
        }
        T(bx + ww / 2, B - hh - 7, String(n), { fs: G ? 18 : 16, w: 700, a: 'middle', c: THEME.paperInk });
        T(bx + ww / 2, B + (G ? 24 : 19), lab, { fs: 15, w: 600, a: 'middle', c: THEME.paperInk, sys: true });
    });
}
function seriesGraficas() {
    if (S.modo === 'tormenta') {
        const T = S.tor, t1 = Math.max(60, Math.ceil(T.t / 10) * 10), t0 = t1 - 60;
        const pts = T.hist.filter(q => q.t >= t0 - 0.2).map(q => [q.t, q.E]);
        const ymax = Math.max(10, Math.ceil(Math.max(...pts.map(p => p[1]), 0) / 2) * 2);
        const act = T.rayo && T.rayo.objetivo && T.kHecho >= 0 ? T.rayo.objetivo.id : T.tras >= 0 && T.tras < 7 && T.ultimo ? T.ultimo.objetivo.id : '';
        return {
            g1: { tipo: 'l', tit: i18n.t('Campo eléctrico en el suelo'), ud: 'E (kV/m)', t0, t1, dt: 10, y0: 0, y1: ymax, dy: 2, cursor: T.t,
                tramos: T.marcas.filter(m => m > t0).map(m => [m - 0.5, m + 0.5, '#ffd84a', '']), series: [{ pts, c: THEME.gE, lab: i18n.t('medido'), etq: 'E = ' + f1(lecturaMedidor(T.Q, T.nx), 1) + ' kV/m' }] },
            g2: { tipo: 'b', tit: i18n.t('¿Dónde ha caído?') + ' · ' + i18n.t(plural(T.num, '{n} rayo', '{n} rayos'), { n: T.num }),
                items: [['torre', 'Torre'], ['arbol', 'Árbol'], ['casa', 'Casa'], ['campo', 'Campo']].map(([k, l]) => [i18n.t(l), T.imp[k], COL_BARRA[k], k === act]) },
        };
    }
    const U = S.tru, activo = U.activo || U.medido != null || U.perdido, t = activo ? U.t : 0;
    const t1 = Math.max(10, Math.ceil((U.retraso + 3 + U.d * 0.25) / 5) * 5);
    const luz = [], son = [], amp = 100 * volumenTrueno(U.d);
    if (activo) for (let s = 0; s <= Math.min(t, t1) + 1e-9; s += 0.04) { luz.push([s, s < 0.12 ? 95 : 0]); son.push([s, amp * Math.min(1, retumbo(s - U.retraso, U.d))]); }
    const tr = U.medido != null ? [[0, U.medido, '#ffd84a', i18n.t('{t} s de retraso', { t: f1(U.medido, 1) })]] : [];
    const tmax = Math.max(15, Math.ceil((Math.max(0, ...U.medidas.map(q => q.t)) + 1) / 5) * 5), dmax = Math.ceil(0.343 * tmax);
    const ptsMed = U.medidas.filter(q => !q.oculta || U.estim != null || q !== U.medidas[U.medidas.length - 1]).map(q => [q.t, q.d]);
    return {
        g1: { tipo: 'l', tit: i18n.t('Lo que ves y lo que oyes'), ud: i18n.t('intensidad (%)'), t1, dt: t1 > 30 ? 10 : t1 > 15 ? 5 : t1 > 10 ? 2 : 1, y0: 0, y1: 100, dy: 25, cursor: activo ? t : null, tramos: tr,
            series: [{ pts: luz, c: THEME.gLuz, lab: i18n.t('luz'), sinPunto: true }, { pts: son, c: THEME.gSon, lab: i18n.t('sonido'), sinPunto: true }] },
        g2: { tipo: 'l', tit: i18n.t('Distancia frente a retraso'), ud: 'd (km)', t1: tmax, dt: tmax > 30 ? 10 : tmax > 15 ? 5 : 3, ...rango(0, dmax), y0: 0,
            series: [{ pts: [[0, 0], [tmax, 0.343 * tmax]], c: THEME.gSon, lab: i18n.t('d = 0,343 · t'), sinPunto: true }], puntos: ptsMed },
    };
}
function zonasGraficas() {
    const G = LAY.graf, gap = 12, h = (G.h - gap) / 2;
    return { g1: { x: G.x, y: G.y, w: G.w, h }, g2: { x: G.x, y: G.y + h + gap, w: G.w, h } };
}
function pintarGrafica(z, o, G) { if (o.tipo === 'b') barras(z.x, z.y, z.w, z.h, o, G); else grafica(z.x, z.y, z.w, z.h, o, G); }
function dibujarGraficas() {
    const g = seriesGraficas(), Z = zonasGraficas(), m = LAY.movil;
    if (m && S.zoom) { pintarGrafica(LAY.graf, g[S.zoom], true); return; }
    pintarGrafica(Z.g1, g.g1); pintarGrafica(Z.g2, g.g2);
    if (S.zoom && !m) {
        forma(`M0 ${SH}V24Q0 0 24 0H${SW - 24}Q${SW} 0 ${SW} 24V${SH}Z`, { f: THEME.panelBg });
        pintarGrafica({ x: 18, y: 18, w: SW - 36, h: SH - 36 }, g[S.zoom], true);
    }
}
function colocarZoom() {
    if (!LAY) return;
    const Z = zonasGraficas(), m = LAY.movil;
    ['g1', 'g2'].forEach(k => {
        const b = $('zoom-' + k); if (!b) return;
        const z = m && S.zoom === k ? Z.g1 : Z[k];
        colocarSobreLienzo(b, { x: z.x + z.w - 40, y: z.y + 8, w: 28 }, CV_W, CV_H);
        b.hidden = !!(m && S.zoom && S.zoom !== k);
        b.setAttribute('aria-pressed', String(S.zoom === k));
        b.textContent = S.zoom === k && m ? '✕' : '⤢';
    });
    const c = $('zoom-cerrar');
    colocarSobreLienzo(c, { x: SW - 18 - 40, y: 26, w: 32 }, CV_W, CV_H);
    c.hidden = m || !S.zoom;
}
function ampliar(k) {
    S.zoom = S.zoom === k ? null : k;
    colocarZoom();
    const g = seriesGraficas();
    anunciar({ tag: 'zoom-' + S.zoom + '-' + Date.now(), txt: S.zoom ? i18n.t('{g}, ampliada. Esc para volver.', { g: g[k].tit }) : i18n.t('Gráfica de nuevo en su sitio.') });
}

// ═════════ BUCLE ═════════
function setup() {
    if (document.fonts) { document.fonts.load('600 16px Fredoka'); document.fonts.load('700 16px Fredoka'); }
    calcularEscena();
    pixelDensity(1);
    const cv = createCanvas(CV_W, CV_H);
    cv.parent('canvas-container');
    cv.elt.setAttribute('role', 'img');
    cv.elt.setAttribute('aria-label', i18n.t('Escena: de noche, una nube de tormenta con cargas eléctricas sobre un paisaje con una torre, un árbol y una casa con pararrayos. Los rayos caen a cámara lenta. En el otro modo, una alumna mira la tormenta desde su ventana y mide cuánto tarda en llegar el trueno. A la derecha, el panel de estado y dos gráficas. Los cambios importantes se leen en voz alta.'));
    frameRate(60);
    iniciarSelectorTema();
    nuevaTormenta(); nuevoTrueno();
    iniciarEventos();
    cambiarModo('tormenta', true);
    fitCanvas();
    aplicarUrl();
    document.addEventListener('visibilitychange', () => { if (document.hidden) noLoop(); else loop(); });
    if (window.ResizeObserver) new ResizeObserver(colocarSello).observe($('escena'));
    window.addEventListener('resize', colocarSello);
    setTimeout(colocarSello, 50);
}
function draw() {
    actualizarTema(TEMA_PROPIO);
    vigilarRendimiento();
    clear();
    avanzar();
    const m = LAY.movil, E1 = LAY.esc;
    tarjetaE(E1.x, E1.y, E1.w, E1.h, m ? 22 : 24);
    const mundo = () => { if (S.modo === 'tormenta') dibujarMundoTormenta(); else dibujarMundoTrueno(); };
    if (!m) {
        if (!S.zoom) {
            recortar(`M0 24A24 24 0 0 1 24 0H${SW - 24}A24 24 0 0 1 ${SW} 24V${SH}H0Z`, () => {
                KT = 1; mundo();
                if (S.modo === 'tormenta') hudTormenta(false); else hudTrueno(false);
            });
        }
        forma(`M0 ${SH}H${SW}`, { s: THEME.cardEdge, sw: 1.5 });
    } else {
        recortar(R(0, 0, LAY.mundo.w, LAY.mundo.h, 22), () => {
            grupo({ s: MOV.s }, () => grupo({ x: -MOV.x0, y: -MOV.y0 }, () => { KT = 1 / MOV.s * 0.8; mundo(); KT = 1; }));
            if (S.modo === 'tormenta') hudTormenta(true); else hudTrueno(true);
        });
        tarjetaE(LAY.mandos.x, LAY.mandos.y, LAY.mandos.w, LAY.mandos.h, 22);
    }
    dibujarPanel();
    dibujarGraficas();
    // el botón de repetir solo vale con un rayo ya caído y sin otro en marcha
    const rep = $('btn-repetir'), ok = !!(S.tor.ultimo && !S.tor.rayo);
    if (rep.disabled === ok) rep.disabled = !ok;
}

// ═════════ INTERFAZ ═════════
function marcar(sel, activo, attr = 'aria-checked') { document.querySelectorAll(sel).forEach(b => b.setAttribute(attr, String(activo(b)))); }
const NOMBRE_CORR = ['débil', 'moderada', 'fuerte', 'muy fuerte'];
function actualizarUI() {
    const b = document.body.classList;
    ['tormenta', 'trueno'].forEach(k => b.toggle('modo-' + k, k === S.modo));
    marcar('[data-modo]', x => x.dataset.modo === S.modo, 'aria-selected');
    marcar('[data-ritmo-rayo]', x => x.dataset.ritmoRayo === S.ritmo);
    marcar('[data-medir]', x => x.dataset.medir === S.medir);
    $('sw-cargas').setAttribute('aria-checked', String(S.cargas));
    $('sw-modelo').setAttribute('aria-checked', String(S.modelo));
    $('sw-sonido').setAttribute('aria-checked', String(S.sonido));
    $('sw-ocultar').setAttribute('aria-checked', String(S.ocultar));
    const c = S.tor.c;
    $('sl-corriente').value = String(c); $('val-corriente').textContent = i18n.t(NOMBRE_CORR[c]);
    $('sl-corriente').setAttribute('aria-valuetext', i18n.t(NOMBRE_CORR[c]));
    $('sl-distancia').value = String(Math.round(S.d * 10));
    $('val-distancia').textContent = S.ocultar ? '? km' : f1(S.d, 1) + ' km';
    $('sl-distancia').setAttribute('aria-valuetext', S.ocultar ? i18n.t('distancia oculta') : f1(S.d, 1) + ' km');
    $('sl-distancia').disabled = S.ocultar;
    $('btn-otra').hidden = !S.ocultar; $('topes-distancia').hidden = S.ocultar;
    $('btn-siguiente').disabled = !!S.tor.rayo || c === 0;
    ['sl-corriente', 'sl-distancia'].forEach(id => pintarRelleno($(id)));
    escribirFrase();
}
function escribirFrase() {
    if (S.modo === 'tormenta') {
        const f = { real: ['el rayo entero dura menos de medio segundo', 'a velocidad real, un solo destello'], lenta: ['el líder a 1/1000; la descarga, hasta 1/100 000', 'al caer, la escena pasa sola a cámara lenta'], muy: ['el líder a 1/2000; la descarga, hasta 1/200 000', 'al caer, la escena pasa sola a cámara lenta'] }[S.ritmo];
        $('frase').innerHTML = `<strong>${i18n.t(f[0])}</strong><br><em>${i18n.t(f[1])}</em>`;
    } else $('frase').innerHTML = `<strong>${i18n.t('aire a 20 °C · el sonido va a 343 m/s')}</strong><br><em>${i18n.t('la luz, a 300 000 km/s: llega casi al instante')}</em>`;
}
function cambiarModo(m, forzar) {
    if (m === S.modo && !forzar) return;
    S.modo = m; S.zoom = null; S.selloK = '';
    actualizarUI();
    rehacerComposicion();
    colocarSello();
}
function rehacerComposicion() {
    calcularEscena();
    if (typeof resizeCanvas === 'function' && document.querySelector('#canvas-container canvas')) resizeCanvas(CV_W, CV_H);
    fitCanvas();
}
function interruptor(id, fn) { $(id).addEventListener('click', () => { fn(); actualizarUI(); }); }
function moverNube(dx) {
    const T = S.tor;
    T.nx = Math.max(-NX_MAX, Math.min(NX_MAX, T.nx + dx));
}
function fijarDistancia(d) {
    S.d = Math.max(0.5, Math.min(15, Math.round(d * 10) / 10));
    if (!S.tru.activo) { S.tru.d = S.d; S.tru.retraso = retrasoTrueno(S.d); }
    actualizarUI();
}
function otraTormenta() {
    fijarDistancia(1 + Math.random() * 11);
    const med = S.tru.medidas; S.tru = null; nuevoTrueno(); S.tru.medidas = med;
    $('fila-calculo').hidden = true; $('nota-trueno').hidden = false;
    anunciar({ tag: 'otra-' + Date.now(), txt: i18n.t('Otra tormenta, a una distancia que no se dice.') });
}
function fijarDestellos(v) {
    SIN_DESTELLOS = v; $('check-destellos').checked = v;
    try { localStorage.setItem('sim-rayos-sin-destellos', v ? '1' : '0'); } catch (e) { /* nada */ }
}
// Coordenadas del mundo a partir de un toque o del ratón
function aMundo(e) {
    const cv = document.querySelector('#canvas-container canvas'), r = cv.getBoundingClientRect();
    const ux = (e.clientX - r.left) / r.width * CV_W, uy = (e.clientY - r.top) / r.height * CV_H;
    if (!LAY.movil) return uy <= SH ? { x: ux, y: uy } : null;
    return uy <= LAY.mundo.h ? { x: ux / MOV.s + MOV.x0, y: uy / MOV.s + MOV.y0 } : null;
}
const sobreNube = (p) => p && S.modo === 'tormenta' && !S.zoom && p.y < 250 && p.x > 150 + S.tor.nx && p.x < 730 + S.tor.nx;
function iniciarArrastre() {
    const cv = document.querySelector('#canvas-container canvas');
    let arr = null;
    cv.addEventListener('pointerdown', (e) => { const p = aMundo(e); if (sobreNube(p)) { arr = { x: p.x, nx: S.tor.nx }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'pointer'; e.preventDefault(); } });
    cv.addEventListener('pointermove', (e) => {
        const p = aMundo(e);
        if (arr && p) { S.tor.nx = Math.max(-NX_MAX, Math.min(NX_MAX, arr.nx + p.x - arr.x)); return; }
        cv.style.cursor = sobreNube(p) ? 'pointer' : '';
    });
    const fin = () => { if (arr) { arr = null; cv.style.cursor = ''; anunciar({ tag: 'nube-' + Date.now(), txt: i18n.t('Nube movida.') }); } };
    cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    cv.style.touchAction = 'pan-y';
}
function iniciarEventos() {
    document.querySelectorAll('[data-modo]').forEach(b => b.addEventListener('click', () => cambiarModo(b.dataset.modo)));
    document.querySelectorAll('[data-ritmo-rayo]').forEach(b => b.addEventListener('click', () => { S.ritmo = b.dataset.ritmoRayo; actualizarUI(); }));
    document.querySelectorAll('[data-medir]').forEach(b => b.addEventListener('click', () => { S.medir = b.dataset.medir; actualizarUI(); }));
    $('sl-corriente').addEventListener('input', (e) => { S.tor.c = +e.target.value; actualizarUI(); });
    $('sl-distancia').addEventListener('input', (e) => fijarDistancia(+e.target.value / 10));
    $('btn-siguiente').addEventListener('click', alSiguienteRayo);
    $('btn-repetir').addEventListener('click', repetirRayo);
    $('btn-relampago').addEventListener('click', relampago);
    $('btn-oigo').addEventListener('click', loOigo);
    $('btn-otra').addEventListener('click', otraTormenta);
    $('fila-calculo').addEventListener('submit', comprobarCalculo);
    interruptor('sw-cargas', () => { S.cargas = !S.cargas; });
    interruptor('sw-modelo', () => { S.modelo = !S.modelo; });
    interruptor('sw-sonido', () => { S.sonido = !S.sonido; if (S.sonido) prepararAudio(); });
    interruptor('sw-ocultar', () => { S.ocultar = !S.ocultar; if (S.ocultar) otraTormenta(); else { $('fila-calculo').hidden = true; $('nota-trueno').hidden = false; } if (esMovil()) setTimeout(rehacerComposicion, 0); });
    $('btn-reiniciar').addEventListener('click', reiniciar);
    $('check-pantalla').addEventListener('change', (e) => {
        try {
            if (e.target.checked && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
            else if (!e.target.checked && document.fullscreenElement) document.exitFullscreen();
        } catch (err) { /* nada */ }
    });
    let guardado = null; try { guardado = localStorage.getItem('sim-rayos-sin-destellos'); } catch (e) { /* nada */ }
    fijarDestellos(guardado == null ? MOV_REDUCIDO : guardado === '1');
    $('check-destellos').addEventListener('change', (e) => { fijarDestellos(e.target.checked); anunciar({ tag: 'dest-' + Date.now(), txt: e.target.checked ? i18n.t('Sin destellos: el rayo brilla menos y el cielo no se ilumina.') : i18n.t('Destellos normales.') }); });
    ['g1', 'g2'].forEach(k => $('zoom-' + k).addEventListener('click', () => ampliar(k)));
    $('zoom-cerrar').addEventListener('click', () => { if (S.zoom) ampliar(S.zoom); });
    iniciarPopover('btn-ayuda', 'panel-ayuda');
    document.querySelectorAll('[data-reenvia]').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); $(b.dataset.reenvia).click(); }));
    iniciarTransporte({ hueco: '#transporte', ritmos: [1] });
    iniciarEnlaceClase({ ruta: 'rayos', parametros: parametrosClase, nota: notaClase });
    ayudaTeclado('panel-ayuda', [i18n.t('← →: mover la nube (o la distancia, en «Relámpago y trueno»)'), i18n.t('R: al siguiente rayo · V: repetir el último'), i18n.t('L: relámpago · O: ¡lo oigo!')]);
    iniciarArrastre();
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || focoEscribe(e)) return;
        if (e.key === 'Escape' && S.zoom && !document.querySelector('.panel-flotante:not([hidden]), .panel-retos:not([hidden])')) { ampliar(S.zoom); return; }
        if (e.target.closest('input, select, textarea, [role="radiogroup"], [role="tablist"]')) return;
        const k = e.key.toLowerCase(), flecha_ = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (flecha_ && !e.target.closest('button')) {
            e.preventDefault();
            if (S.modo === 'tormenta') moverNube(flecha_ * 20); else if (!S.ocultar) fijarDistancia(S.d + flecha_ * 0.5);
        }
        else if (k === 'r' && S.modo === 'tormenta') alSiguienteRayo();
        else if (k === 'v' && S.modo === 'tormenta') repetirRayo();
        else if (k === 'l' && S.modo === 'trueno') relampago();
        else if (k === 'o' && S.modo === 'trueno') loOigo();
    });
    document.querySelectorAll('.carril[role="radiogroup"], .carril[role="tablist"]').forEach(grupo_ => {
        grupo_.addEventListener('keydown', (e) => {
            const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
            if (!paso) return;
            const bs = [...grupo_.querySelectorAll('.carril-btn')].filter(x => x.offsetParent), i = bs.indexOf(document.activeElement);
            if (i < 0) return;
            e.preventDefault(); const b = bs[(i + paso + bs.length) % bs.length]; b.focus(); b.click();
        });
    });
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => { fitCanvas(); colocarSello(); }); document.querySelectorAll('.barra-sup, .barra-sus').forEach(n => ro.observe(n)); }
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) $('check-pantalla').checked = false; setTimeout(() => { fitCanvas(); colocarSello(); }, 100); });
    document.querySelectorAll('.theme-opt').forEach(b => b.addEventListener('click', () => { try { localStorage.setItem('sim-rayos-tema', b.dataset.theme); } catch (e) { /* nada */ } }));
    const t = temaActual(), clave = { pizarra: 'dark', dia: 'light', marca: 'marca', contraste: 'contrast' }[t];
    document.querySelectorAll('.theme-opt').forEach(b => b.classList.toggle('active', b.dataset.theme === clave));
}

// ═════════ ENLACE PARA CLASE Y DIRECCIÓN CON AJUSTES ═════════
function parametrosClase(p) {
    if (S.modo === 'trueno') {
        p.set('modo', 'trueno');
        if (!S.ocultar) p.set('distancia', String(S.d).replace('.', ','));
        if (S.medir !== 'yo') p.set('medir', S.medir);
        if (!S.sonido) p.set('sonido', '0');
        if (S.ocultar) p.set('ocultar', '1');
    } else {
        if (S.tor.c !== 2) p.set('corriente', String(S.tor.c + 1));
        if (S.tor.nx) p.set('nube', String(Math.round(S.tor.nx)));
        if (S.ritmo !== 'lenta') p.set('camara', S.ritmo);
        if (!S.cargas) p.set('cargas', '0');
        if (!S.modelo) p.set('modelo', '0');
    }
}
function notaClase(partes) {
    if (S.modo === 'trueno') partes.push(S.ocultar ? i18n.t('«Relámpago y trueno» con la distancia oculta') : i18n.t('«Relámpago y trueno» con la tormenta a {d} km', { d: f1(S.d, 1) }));
    else partes.push(i18n.t('«La tormenta» con corriente {c}', { c: i18n.t(NOMBRE_CORR[S.tor.c]) }) + (S.tor.nx ? ', ' + i18n.t('la nube movida') : ''));
}
function aplicarUrl() {
    const si = (v) => ['1', 'si', 'sí', 'true'].includes(v);
    const sw = (id, campo) => (v) => { if (si(v) !== S[campo]) $(id).click(); };
    aplicarParametrosUrl({
        tema:      (v) => { const k = { simulaciencia: 'marca', marca: 'marca', claro: 'light', oscuro: 'dark', contraste: 'contrast' }[v]; const b = k && document.querySelector(`.theme-opt[data-theme="${k}"]`); if (b) b.click(); },
        modo:      (v) => { const k = { tormenta: 'tormenta', rayo: 'tormenta', trueno: 'trueno', relampago: 'trueno', 'relámpago': 'trueno' }[v]; if (k) cambiarModo(k); },
        corriente: (v) => { const n = parseInt(v, 10); if (n >= 1 && n <= 4) { S.tor.c = n - 1; actualizarUI(); } },
        nube:      (v) => { const n = parseFloat(v.replace(',', '.')); if (isFinite(n)) { S.tor.nx = 0; moverNube(n); } },
        camara:    (v) => { const k = { real: 'real', lenta: 'lenta', muy: 'muy', 'muy-lenta': 'muy', muylenta: 'muy' }[v]; if (k) { S.ritmo = k; actualizarUI(); } },
        cargas:    sw('sw-cargas', 'cargas'),
        modelo:    sw('sw-modelo', 'modelo'),
        distancia: (v) => { const n = parseFloat(v.replace(',', '.')); if (isFinite(n)) fijarDistancia(n); },
        medir:     (v) => { const k = { yo: 'yo', contar: 'yo', solo: 'solo', cronometro: 'solo', 'cronómetro': 'solo' }[v]; if (k) { S.medir = k; actualizarUI(); } },
        sonido:    sw('sw-sonido', 'sonido'),
        ocultar:   sw('sw-ocultar', 'ocultar'),
        destellos: (v) => { if (['0', 'no', 'false'].includes(v)) fijarDestellos(true); },
        pausa:     TIEMPO.ui.urlParam.pausa,
        retos:     (v) => { if (si(v)) abrirRetos(); },
    });
}

// ═════════ SELLO simulaciencia.es ═════════
function colocarSello() {
    const a = document.querySelector('.sc-sello'), esc = $('escena');
    if (!a || !esc) return;
    const panel = a.offsetParent || esc.parentElement;
    const re = esc.getBoundingClientRect(), rp = panel.getBoundingClientRect();
    const libre = rp.right - re.right, alto = a.offsetHeight || 22, largo = a.offsetWidth || 130;
    if (!esMovil() && libre >= alto + 12) {
        a.classList.add('sc-vertical');
        const cx = re.right - rp.left + Math.min(libre / 2, 8 + alto / 2);
        const cy = re.top - rp.top + re.height * 0.62;
        Object.assign(a.style, { left: (cx - largo / 2) + 'px', top: (cy - alto / 2) + 'px', right: 'auto', bottom: 'auto', transform: 'rotate(-90deg)' });
    } else {
        a.classList.remove('sc-vertical');
        ['left', 'top', 'right', 'bottom', 'transform'].forEach(k => { a.style[k] = ''; });
    }
}

// ── Móvil girado (escena-comun v1.6) ─────────────────────────────
// Lo principal, entero y grande; lo demás, en pestañas (rectángulos en unidades del lienzo de escritorio)
window.LETRA_APAISADO = true;
const MANDOS_LADO = ['mandos-tormenta', 'mandos-trueno'];   // en el móvil girado, los mandos de debajo de la escena van a la columna izquierda
window.VISTAS_APAISADO = [
    { nombre: 'Experimento', x: 0, y: 0, w: 884, h: 540, mandos: MANDOS_LADO },
    { nombre: 'Explicación', x: 888, y: 0, w: 442, h: 298, mandos: MANDOS_LADO },
    { nombre: 'Gráficas', x: 888, y: 298, w: 442, h: 382, mandos: MANDOS_LADO },
];
