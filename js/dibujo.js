// ═══════════════════════════════════════════════════════════════════
//  DIBUJOS DE LA ESCENA «RAYOS Y TORMENTAS»
//  Pasados del boceto aprobado (capturas/escena-rayos/boceto.html) a trazados
//  sobre el lienzo de p5, con las mismas coordenadas: mundo de 880 × 540,
//  suelo en y = 500. Perspectiva única: vista lateral pura (todo de perfil).
//  Luz: la del cielo de tormenta y, en el rayo, la del propio canal.
//  Usa forma(), R(), E(), T() y anchoT() de js/dibujo-comun.js.
// ═══════════════════════════════════════════════════════════════════

// Colores del boceto (los objetos no cambian con el tema)
const CO = {
    ink: '#071a2b', cyan: '#00c8ff', txt: '#eef7ff', mut: '#b5d3ec', cam: '#ffd84a',
    headBg: '#0e2238', headEdge: '#9fb9cc',
    POS: '#ff8f7f', NEG: '#6cb8ff', POSp: '#c0392b', NEGp: '#1f6fae',
    LUZ: '#ffd84a', SON: '#5ee89a', SONp: '#178a55', LID: '#c9b8ff',
};
const INK = CO.ink;
const SW = 880, SH = 540, YG = 500;     // mundo y suelo
let KT = 1;                             // factor de letra en el mundo (en el móvil el mundo se dibuja reducido)
let SIN_DESTELLOS = false;              // ⚙ «Sin destellos» o «reducir movimiento»

Object.assign(GR, {
    cielo:    ['l', [0, 0, 0, 1], [[0, '#050e1a'], [0.55, '#0d2238'], [1, '#1f4566']]],
    nubeG:    ['l', [0, 0, 0, 1], [[0, '#d4e1ee'], [0.28, '#8ea6bf'], [0.62, '#4a6481'], [1, '#22374f']]],
    suelo:    ['l', [0, 0, 0, 1], [[0, '#244a3a'], [1, '#0d1f17']]],
    colina:   ['l', [0, 0, 0, 1], [[0, '#1a3a33'], [1, '#10261f']]],
    lluvia:   ['l', [0, 0, 0, 1], [[0, 'rgba(169,196,220,.30)'], [1, 'rgba(169,196,220,.02)']]],
    metal:    ['l', [0, 0, 1, 0], [[0, '#9fb3c4'], [1, '#506576']]],
    crono:    ['l', [0, 0, 0, 1], [[0, '#fbfdff'], [0.6, '#e3ebf2'], [1, '#c3d0dc']]],
    fachada:  ['l', [0, 0, 0, 1], [[0, '#e9d8bf'], [1, '#c7ab86']]],
    teja:     ['l', [0, 0, 0, 1], [[0, '#c4553b'], [1, '#8e3523']]],
    ventana:  ['r', [0.5, 0.5, 0.7], [[0, '#fff2b8'], [1, '#f2b54a']]],
    copa:     ['r', [0.35, 0.3, 0.8], [[0, '#4f9a5f'], [1, '#1f5233']]],
    destello: ['r', [0.5, 0.5, 0.5], [[0, 'rgba(234,243,255,.55)'], [0.5, 'rgba(188,214,255,.18)'], [1, 'rgba(188,214,255,0)']]],
    baseLuz:  ['r', [0.5, 0.5, 0.5], [[0, 'rgba(219,232,255,.75)'], [1, 'rgba(219,232,255,0)']]],
    intraLuz: ['r', [0.5, 0.5, 0.5], [[0, 'rgba(214,226,255,.9)'], [0.6, 'rgba(190,206,255,.25)'], [1, 'rgba(190,206,255,0)']]],
    modBg:    ['r', [0.45, 0.4, 0.7], [[0, '#1a2e44'], [1, '#0d1824']]],
    vineta:   ['r', [0.5, 0.55, 0.75], [[0.6, 'rgba(2,8,15,0)'], [1, 'rgba(2,8,15,.55)']]],
    cono:     ['l', [0, 0, 1, 0], [[0, 'rgba(191,233,255,.05)'], [1, 'rgba(191,233,255,.2)']]],
});

// Atajos: rectángulo, círculo y elipse con su caja (para los degradados)
const rect_ = (x, y, w, h, r, o) => forma(R(x, y, w, h, r), Object.assign({ bb: [x, y, w, h] }, o));
const circ_ = (cx, cy, r, o) => forma(E(cx, cy, r, r), Object.assign({ bb: [cx - r, cy - r, 2 * r, 2 * r] }, o));
const elip_ = (cx, cy, rx, ry, o) => forma(E(cx, cy, rx, ry), Object.assign({ bb: [cx - rx, cy - ry, 2 * rx, 2 * ry] }, o));
const f1 = (v, d = 1) => (v < -0.5 * Math.pow(10, -d) ? '−' : '') + Math.abs(v).toFixed(d).replace('.', i18n.lang === 'en' ? '.' : ',');
const miles = (n) => { const s = String(Math.round(n)); return s.length < 5 ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, i18n.lang === 'en' ? ',' : ' '); };
const ancho = (t, fs, w = 700, sys) => anchoT(t, { fs, w, sys });
function grupo(o, fn) {
    const ctx = cx2(); ctx.save();
    if (o.x || o.y) ctx.translate(o.x || 0, o.y || 0);
    if (o.rot) ctx.rotate(o.rot);
    if (o.s || o.sx || o.sy) ctx.scale(o.sx || o.s || 1, o.sy || o.s || 1);
    if (o.op != null) ctx.globalAlpha *= o.op;
    try { fn(); } finally { ctx.restore(); }
}
// Generador con semilla (el mismo dibujo en cada fotograma)
function gen(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const Dpts = (pts) => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
// Brillo con sombra difusa (más barato y compatible que un filtro)
function conBrillo(col, blur, fn) {
    const ctx = cx2(); ctx.save();
    if (!SIN_DESTELLOS) { ctx.shadowColor = col; ctx.shadowBlur = blur * (ctx.getTransform().a || 1); }
    try { fn(); } finally { ctx.restore(); }
}

// ═════════ ROTULOS Y ETIQUETAS ═════════
function etiqueta(x, y, t, col, an = 'middle', fs = 16) {
    fs *= KT;
    const w = ancho(t, fs) + 20 * KT, h = letraLegible(fs) + 11 * KT;
    const x0 = an === 'middle' ? x - w / 2 : an === 'end' ? x - w : x;
    forma(R(x0 + 2, y - h / 2 + 3, w, h, h / 2), { f: INK });
    forma(R(x0, y - h / 2, w, h, h / 2), { f: '#0f2338', s: col, sw: 2 });
    T(x0 + w / 2, y + letraLegible(fs) * 0.36, t, { fs, w: 700, a: 'middle', c: col });
    return w;
}
function rotuloEsc(x, y, t, an = 'start') {
    const fs = 15 * KT, w = ancho(t, fs, 400, true) + 26 * KT, h = 30 * KT, x0 = an === 'end' ? x - w : x;
    forma(R(x0, y, w, h, h / 2), { f: '#06182a', op: 0.72 });
    T(x0 + 13 * KT, y + h * 0.68, t, { fs, c: '#dcebf6', sys: true });
}
function chip(x, y, lab, col, fs = 14.5) {
    const w = ancho(lab, fs, 600) + 18, h = letraLegible(fs) + 9;
    forma(R(x - w / 2, y - h / 2, w, h, h / 2), { f: '#0b2236', fo: 0.92, s: col, sw: 1.8 });
    T(x, y + letraLegible(fs) * 0.36, lab, { fs, w: 600, a: 'middle', c: col });
}
function flecha(x1, y1, x2, y2, col, w = 2.4, hd = 9, borde) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const p = (t) => [x2 - hd * Math.cos(a + t), y2 - hd * Math.sin(a + t)];
    const ex = x2 - hd * 0.7 * Math.cos(a), ey = y2 - hd * 0.7 * Math.sin(a);
    const pu = P([x2, y2], p(0.45), p(-0.45));
    if (borde) { forma(`M${x1} ${y1}L${ex} ${ey}`, { s: INK, sw: w + 3.5, lc: 'round' }); forma(pu, { f: INK, s: INK, sw: 3.5, lj: 'round' }); }
    forma(`M${x1} ${y1}L${ex} ${ey}`, { s: col, sw: w, lc: 'round' });
    forma(pu, { f: col, s: col, sw: 1, lj: 'round' });
}
function anilloImpacto(x, y, r, t0) {
    const e = salto(t0);
    grupo({ x, y, s: e }, () => {
        circ_(0, 0, r, { s: CO.cam, sw: 3.5 });
        circ_(0, 0, r + 6, { s: CO.cam, sw: 1.4, op: 0.6 });
        chispaD(r * 0.8, -r * 0.8, 9); chispaD(-r * 0.9, r * 0.5, 7);
    });
}
// Sello de papel del momento clave (¡CONEXIÓN!, ¡TRUENO!)
function selloPapel(x, y, t, sub, t0) {
    const fsT = 23 * KT, fsS = 15 * KT;
    const w = Math.max(316 * KT, ancho(t, fsT) + 50 * KT, ancho(sub, fsS, 600) + 40 * KT), h = 82 * KT;
    const e = salto(t0);
    grupo({ x: x + w / 2, y: y + h / 2, rot: -5 * Math.PI / 180, s: e }, () => {
        rect_(-w / 2 + 3, -h / 2 + 4, w, h, 10, { f: INK, op: 0.35 });
        rect_(-w / 2, -h / 2, w, h, 10, { f: '#fff6d6', s: '#a5281b', sw: 3.5 });
        rect_(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 7, { s: '#a5281b', sw: 1.2 });
        T(0, -h / 2 + 38 * KT, t, { fs: fsT, w: 700, a: 'middle', c: '#a5281b' });
        T(0, -h / 2 + 63 * KT, sub, { fs: fsS, w: 600, a: 'middle', c: '#a5281b' });
    });
    return w;
}

// ═════════ CIELO, SUELO Y COLINAS ═════════
function cielo() { rect_(0, 0, SW, SH, 0, { f: 'g:cielo' }); }
const LINEA_SUELO = `C120 ${YG - 18} 220 ${YG} 330 ${YG - 2} C460 ${YG - 6} 560 ${YG + 4} 700 ${YG - 4} C780 ${YG - 10} 840 ${YG - 2} ${SW} ${YG - 6}`;
function suelo() {
    forma(`M0 ${YG - 6} C120 ${YG - 22} 220 ${YG - 4} 330 ${YG - 6} C460 ${YG - 10} 560 ${YG} 700 ${YG - 8} C780 ${YG - 14} 840 ${YG - 6} ${SW} ${YG - 10} V${SH} H0Z`, { f: INK });
    forma(`M0 ${YG - 2} ${LINEA_SUELO} V${SH} H0Z`, { f: 'g:suelo', bb: [0, YG - 20, SW, SH - YG + 20] });
    forma(`M0 ${YG - 2} ${LINEA_SUELO}`, { s: '#5f9a72', sw: 2.5, op: 0.6 });
}
function colinasLejos() {
    forma(`M0 ${YG - 40} C90 ${YG - 70} 160 ${YG - 58} 240 ${YG - 44} C330 ${YG - 30} 420 ${YG - 62} 520 ${YG - 50} C620 ${YG - 38} 720 ${YG - 66} ${SW} ${YG - 46} V${YG} H0Z`,
        { f: 'g:colina', bb: [0, YG - 70, SW, 70], op: 0.85 });
}
function vineta() { rect_(0, 0, SW, SH, 0, { f: 'g:vineta' }); }

// ═════════ NUBE (cumulonimbo con yunque) ═════════
// Se dibuja dos veces: todas las formas en tinta un poco más gruesas (contorno de la unión) y luego el relleno.
const BULTOS = [[250, 150, 66], [325, 118, 84], [418, 92, 96], [512, 100, 92], [600, 128, 80], [676, 160, 58], [186, 182, 48], [292, 186, 58], [458, 178, 72], [600, 190, 54], [388, 198, 52], [536, 204, 50]];
const YUNQUE = 'M96 74 C150 44 240 36 330 34 L650 26 C760 22 820 34 850 56 C826 72 760 74 690 70 L420 66 C300 68 190 78 96 74Z';
const BASE_NUBE = 'M170 150 H706 V214 C640 230 300 232 170 222Z';
const NY = (y) => 2 + 0.9 * y;          // la nube va algo achatada (0,9 en vertical) para dar alto al rayo
function formasNube(fill, stroke, sw) {
    const o = stroke ? { f: fill, s: stroke, sw, lj: 'round', bb: [0, 14, SW, 218] } : { f: fill, bb: [0, 14, SW, 218] };
    forma(YUNQUE, o); forma(BASE_NUBE, o);
    BULTOS.forEach(([x, y, r]) => forma(E(x, y, r, r), o));
}
// luz: x de la base que ilumina el canal (o null); intra: relámpago dentro de la nube { x, y, a }
function nube(luz, intra) {
    grupo({ y: 2, sy: 0.9 }, () => {
        formasNube(INK, INK, 10);
        formasNube('g:nubeG');
        BULTOS.forEach(([x, y, r]) => elip_(x - r * 0.28, y - r * 0.42, r * 0.5, r * 0.3, { f: '#ffffff', op: 0.13 }));
        forma('M120 60 C260 48 520 40 820 44', { s: '#ffffff', sw: 4, op: 0.22, lc: 'round' });
        forma('M176 214 C320 228 600 226 700 212', { s: '#0b1726', sw: 10, op: 0.35, lc: 'round' });
        if (intra && intra.a > 0) {
            // relámpago tenue dentro de la nube: un resplandor, nunca un fogonazo
            recortar(BULTOS.map(([x, y, r]) => E(x, y, r, r)).join('') + BASE_NUBE, () => {
                elip_(intra.x + 60, intra.y, 190, 80, { f: 'g:intraLuz', op: intra.a * 0.75 });
                conBrillo('#c9d8ff', 8, () => forma(Dpts(intra.pts), { s: '#f2f6ff', sw: 2.2, op: intra.a * 0.7, lj: 'round' }));
            });
        }
        if (luz != null && !SIN_DESTELLOS) elip_(luz.x, 214, 250, 90, { f: 'g:baseLuz', op: luz.a });
    });
}
function lluvia(x0, x1, yb, tm) {
    forma(`M${x0} 196 L${x1} 196 L${x1 - 40} ${yb} L${x0 - 40} ${yb}Z`, { f: 'g:lluvia', bb: [x0 - 40, 196, x1 - x0 + 40, yb - 196] });
    const r = gen(7), v = MOV_REDUCIDO ? 0 : 300;
    let d = '';
    for (let i = 0; i < 26; i++) {
        const fx = r(), fy = r(), h = yb - 250;
        const y = 226 + ((fy * h + tm * v) % h), x = x0 + fx * (x1 - x0) - (y - 226) * 40 / (yb - 196);
        d += `M${x.toFixed(1)} ${y.toFixed(1)}l-5 16`;
    }
    forma(d, { s: '#cfe0ef', sw: 1.6, op: 0.38, lc: 'round' });
}

// ═════════ CARGAS ═════════
// Cada símbolo representa mucha carga repartida en el granizo y los cristales.
function carga(x, y, pos, r = 9.5) {
    circ_(x, y + 1.5, r, { f: INK, op: 0.6 });
    circ_(x, y, r, { f: pos ? CO.POS : CO.NEG, s: INK, sw: 2 });
    const k = r * 0.48;
    forma(`M${x - k} ${y}h${2 * k}` + (pos ? `M${x} ${y - k}v${2 * k}` : ''), { s: INK, sw: 2.4, lc: 'round' });
}
// k: cuánto está cargada la nube (0 a 1); tm: tiempo para un leve vaivén
function cargasNube(k, tm) {
    const r = gen(11), osc = (i) => MOV_REDUCIDO ? 0 : Math.sin(tm * 1.3 + i * 1.7) * 1.6;
    const nPos = Math.round(14 * Math.min(1, 0.25 + k)), nNeg = Math.round(22 * k);
    for (let i = 0; i < 14; i++) { const x = 250 + i * 34 + r() * 14, y = NY(48 + r() * 18); if (i < nPos) carga(x, y + osc(i), true, 8.5); }
    for (let i = 0; i < 22; i++) { const x = 270 + (i % 11) * 34 + r() * 12, y = NY(128 + Math.floor(i / 11) * 28 + r() * 12); if (i < nNeg) carga(x, y + osc(i + 20), false, 8.5); }
    if (k > 0.3) [[318, 198], [346, 204], [372, 196]].forEach(([x, y], i) => carga(x, NY(y) + osc(i + 50), true, 7.5));
}
// Cargas + del suelo por inducción, bajo la nube (cx), y algo más juntas en las puntas
function cargasSuelo(cx, k, objs) {
    const n = Math.round(12 * k); if (n < 1) return;
    const x0 = cx - 230, x1 = cx + 260;
    for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (n === 1 ? 0.5 : i / (n - 1)); if (x > 14 && x < SW - 14) carga(x, YG + 14, true, 7); }
    if (k > 0.35) objs.forEach(o => { if (Math.abs(o.x - cx) < 330) carga(o.x, o.yc, true, o.rc); });
}

// ═════════ PAISAJE: TORRE, ÁRBOL, CASA Y MEDIDOR ═════════
function torre(x, h) {      // torre de celosía con pararrayos y balizas
    const yb = YG - 4, yt = yb - h, wb = 40, wt = 10;
    const L = (t) => x - wb / 2 + (wb - wt) / 2 * t, Rr = (t) => x + wb / 2 - (wb - wt) / 2 * t, Y = (t) => yb - h * t;
    const perfil = `M${L(0)} ${yb}L${L(1)} ${yt}H${Rr(1)}L${Rr(0)} ${yb}`;
    forma(perfil, { s: INK, sw: 7, lj: 'round' });
    let br = '';
    for (let i = 0; i < 8; i++) { const a = i / 8, b = (i + 1) / 8; br += `M${L(a)} ${Y(a)}L${Rr(b)} ${Y(b)}M${Rr(a)} ${Y(a)}L${L(b)} ${Y(b)}M${L(b)} ${Y(b)}H${Rr(b)}`; }
    forma(br, { s: INK, sw: 4.5 }); forma(br, { s: '#b8c7d4', sw: 1.8 });
    forma(perfil, { s: '#9fb3c4', sw: 3.2, lj: 'round' });
    rect_(x - 9, Y(0.62) - 14, 18, 22, 3, { f: '#dfe8ef', s: INK, sw: 2.5 });
    forma(`M${x} ${yt}V${yt - 26}`, { s: INK, sw: 6, lc: 'round' });
    forma(`M${x} ${yt}V${yt - 26}`, { s: '#d7e2ea', sw: 2.4, lc: 'round' });
    [[Y(1) + 4, 1], [Y(0.5), 0.7]].forEach(([yy, k]) => { circ_(x, yy, 5 * k + 3, { f: '#ff4d5e', op: 0.35 }); circ_(x, yy, 3.4 * k, { f: '#ff6b78', s: INK, sw: 1.5 }); });
}
function arbol(x, h) {
    const yb = YG - 2;
    forma(`M${x - 7} ${yb}C${x - 6} ${yb - 30} ${x - 4} ${yb - h * 0.45} ${x - 3} ${yb - h * 0.55}L${x + 3} ${yb - h * 0.55}C${x + 4} ${yb - h * 0.45} ${x + 7} ${yb - 30} ${x + 9} ${yb}Z`, { f: '#6b4a30', s: INK, sw: 3.5, lj: 'round' });
    const cs = [[0, -0.72, 0.34], [-0.28, -0.58, 0.26], [0.28, -0.6, 0.27], [-0.14, -0.86, 0.24], [0.16, -0.88, 0.22], [0, -1, 0.16]];
    cs.forEach(([dx, dy, r]) => circ_(x + dx * h, yb + dy * h, r * h + 3, { f: INK }));
    cs.forEach(([dx, dy, r]) => circ_(x + dx * h, yb + dy * h, r * h, { f: 'g:copa' }));
    cs.forEach(([dx, dy, r]) => elip_(x + dx * h - r * h * 0.3, yb + dy * h - r * h * 0.35, r * h * 0.42, r * h * 0.26, { f: '#bfe6b0', op: 0.16 }));
}
// alumna: dibuja a la alumna asomada a la ventana (modo «Relámpago y trueno»)
function casa(x, alumna) {
    const yb = YG - 4, w = 92, h = 56;
    rect_(x - w / 2, yb - h, w, h, 0, { f: 'g:fachada', s: INK, sw: 3.5 });
    forma(`M${x - w / 2 - 10} ${yb - h + 2}L${x} ${yb - h - 40}L${x + w / 2 + 10} ${yb - h + 2}Z`, { f: 'g:teja', s: INK, sw: 3.5, lj: 'round', bb: [x - w / 2 - 10, yb - h - 40, w + 20, 42] });
    rect_(x + 18, yb - h - 34, 12, 22, 0, { f: '#9c4a33', s: INK, sw: 2.5 });
    rect_(x - 30, yb - h + 14, 22, 20, 2, { f: 'g:ventana', s: INK, sw: 2.5 });
    if (alumna) {
        // silueta a contraluz: cabeza con coleta y hombros, mirando hacia la tormenta (a la derecha)
        recortar(R(x - 30, yb - h + 14, 22, 20, 2), () => {
            forma(`M${x - 28} ${yb - h + 34}C${x - 27} ${yb - h + 27} ${x - 23} ${yb - h + 25} ${x - 19} ${yb - h + 25}C${x - 15} ${yb - h + 25} ${x - 11} ${yb - h + 27} ${x - 10} ${yb - h + 34}Z`, { f: '#2a1f1a' });
            circ_(x - 18, yb - h + 21, 4.6, { f: '#2a1f1a' });
            forma(`M${x - 22} ${yb - h + 19}q-5 2 -4 8`, { s: '#2a1f1a', sw: 3, lc: 'round' });
            forma(`M${x - 13.6} ${yb - h + 21.5}l1.6 0.6`, { s: '#2a1f1a', sw: 1.6, lc: 'round' });
        });
    }
    forma(`M${x - 19} ${yb - h + 14}v20M${x - 30} ${yb - h + 24}h22`, { s: INK, sw: 1.6 });
    rect_(x + 8, yb - 26, 20, 26, 2, { f: '#6b4a30', s: INK, sw: 2.5 });
    // pararrayos: varilla sobre el caballete y cable de bajada por la fachada
    forma(`M${x} ${yb - h - 40}V${yb - h - 74}`, { s: INK, sw: 5, lc: 'round' });
    forma(`M${x} ${yb - h - 40}V${yb - h - 74}`, { s: '#d7e2ea', sw: 2, lc: 'round' });
    forma(`M${x} ${yb - h - 74}l-4 9h8z`, { f: '#d7e2ea', s: INK, sw: 1.5 });
    forma(`M${x + w / 2 + 8} ${yb - h + 4}V${yb + 2}`, { s: '#8fa3b4', sw: 2, op: 0.9 });
}
function molinillo(x, val, giro) {    // medidor de campo eléctrico en un poste, con su cabeza de lectura
    const yb = YG - 2;
    forma(`M${x} ${yb}V${yb - 62}`, { s: INK, sw: 7 }); forma(`M${x} ${yb}V${yb - 62}`, { s: '#9fb3c4', sw: 3 });
    rect_(x - 17, yb - 80, 34, 20, 5, { f: '#dfe8ef', s: INK, sw: 2.5 });
    forma(`M${x - 12} ${yb - 60}h24`, { s: INK, sw: 2.5 });
    // aspas del molinillo (giran despacio mientras mide)
    let d = '';
    for (let i = 0; i < 4; i++) { const xx = x - 12 + ((i * 8 + giro) % 32 + 32) % 32 * 0.75; d += `M${xx} ${yb - 60}l4 -5`; }
    forma(d, { s: '#5f7486', sw: 2 });
    const w = 132, hx = x - w / 2, hy = yb - 150;
    forma(`M${x} ${yb - 80}V${hy + 46}`, { s: INK, sw: 2.5 });
    rect_(hx + 3, hy + 4, w, 46, 12, { f: INK, op: 0.6 });
    rect_(hx, hy, w, 46, 12, { f: CO.headBg, s: CO.headEdge, sw: 2 });
    T(hx + 12, hy + 30, 'E', { fs: 18, w: 700, c: CO.cam });
    T(hx + w - 12, hy + 31, val, { fs: 21, w: 700, a: 'end', c: '#fff' });
}

// ═════════ RAYO ═════════
function trazoCanal(pts, o) {
    forma(Dpts(pts), Object.assign({ lj: 'round', lc: 'round' }, o));
}
// Líder escalonado (violeta tenue, con ramas). pts: lo que ya ha bajado; ramas: [[…pts]]
function lider(pts, ramas, a = 1) {
    if (pts.length < 2) return;
    ramas.forEach(b => {
        if (b.length < 2) return;
        trazoCanal(b, { s: CO.LID, sw: 6, op: 0.18 * a });
        trazoCanal(b, { s: CO.LID, sw: 2.4, op: 0.75 * a });
        const e = b[b.length - 1]; circ_(e[0], e[1], 2.6, { f: '#fff', op: 0.8 * a });
    });
    conBrillo(CO.LID, 8, () => trazoCanal(pts, { s: CO.LID, sw: 7, op: 0.25 * a }));
    trazoCanal(pts, { s: CO.LID, sw: 2.6, op: 0.85 * a });
    const e = pts[pts.length - 1]; circ_(e[0], e[1], 3.4, { f: '#fff', op: 0.9 * a });
}
// Canal brillante de la descarga (a: intensidad 0–1)
function canalBrillante(pts, a = 1) {
    if (pts.length < 2 || a <= 0.01) return;
    const k = SIN_DESTELLOS ? 0.7 : 1;
    if (!SIN_DESTELLOS) conBrillo('#9cc4ff', 26, () => trazoCanal(pts, { s: '#9cc4ff', sw: 16, op: 0.35 * a }));
    trazoCanal(pts, { s: '#e7f1ff', sw: 10, op: 0.6 * a * k });
    trazoCanal(pts, { s: '#ffffff', sw: 4.5, op: Math.min(1, 1.2 * a) * k });
}
// Chispa que sube de un objeto (trazador). k: lo que ha crecido (0–1)
function trazador(x, y, len, fuerte, k = 1) {
    const L = len * k;
    if (L < 2) return;
    const d = `M${x} ${y}l2 ${-L * 0.4}l-3 ${-L * 0.3}l2 ${-L * 0.3}`;
    conBrillo(CO.cam, 6, () => forma(d, { s: '#ffd84a', sw: 7, op: 0.25, lc: 'round', lj: 'round' }));
    forma(d, { s: fuerte ? '#fff2b0' : '#ffe7a0', sw: fuerte ? 3 : 2, op: fuerte ? 0.95 : 0.7, lc: 'round', lj: 'round' });
}

// ═════════ MODELO: GRANIZO BLANDO Y CRISTALES ═════════
function granizo(x, y, r, sem) {
    circ_(x, y, r + 3, { f: INK });
    const k = gen(sem); let d = '';
    for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2, rr = r * (1 + (k() - 0.5) * 0.16); d += (i ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1); }
    forma(d + 'Z', { f: '#e8eef4', s: INK, sw: 2.5, lj: 'round' });
    for (let i = 0; i < 7; i++) circ_(x + (k() - 0.5) * r * 1.2, y + (k() - 0.5) * r * 1.2, 2 + k() * 2.5, { f: '#c3d2df' });
    elip_(x - r * 0.35, y - r * 0.4, r * 0.35, r * 0.2, { f: '#fff', op: 0.8 });
}
function cristal(x, y, r, rot = 0) {
    let p = '';
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + rot; p += (i ? 'L' : 'M') + (x + Math.cos(a) * r).toFixed(1) + ' ' + (y + Math.sin(a) * r).toFixed(1); }
    forma(p + 'Z', { f: '#cfeaff', fo: 0.85, s: INK, sw: 2.4, lj: 'round' });
    let d = '';
    for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + rot; d += `M${x + Math.cos(a) * r * 0.75} ${y + Math.sin(a) * r * 0.75}L${x - Math.cos(a) * r * 0.75} ${y - Math.sin(a) * r * 0.75}`; }
    forma(d, { s: '#ffffff', sw: 1.4, op: 0.8 });
}
// Círculo del modelo. (cx, cy, r): círculo; (fx, fy, fw): zona señalada en la nube; tm: tiempo; vel: corriente (0–1)
function modelo(cx, cy, r, fx, fy, fw, tm, vel, op = 1) {
    if (op <= 0.01) return;
    grupo({ op }, () => {
        if (fx != null) {
            forma(`M${fx - fw * 0.7} ${fy + fw * 0.7}L${cx - r * 0.6} ${cy - r * 0.8}L${cx + r * 0.85} ${cy - r * 0.5}L${fx + fw * 0.7} ${fy + fw * 0.7}Z`, { f: 'g:cono', bb: [cx - r * 0.6, fy, fx - cx + r * 1.6, cy - fy] });
            circ_(fx, fy, fw, { s: CO.cyan, sw: 2.5, dash: [5, 4] });
        }
        circ_(cx + 5, cy + 7, r, { f: INK, op: 0.5 });
        circ_(cx, cy, r, { f: 'g:modBg' });
        recortar(E(cx, cy, r - 4, r - 4), () => {
            const sube = MOV_REDUCIDO ? 0 : tm * (14 + 30 * vel);
            // corriente ascendente: franjas suaves que suben
            [-60, 0, 60].forEach(dx => {
                forma(`M${cx + dx} ${cy + r}V${cy - r}`, { s: '#2f5578', sw: 16, op: 0.35 });
                for (let j = 0; j < 3; j++) { const yy = cy + r - ((sube * 1.4 + j * 80 + (dx + 60) * 0.6) % (2 * r + 40)); forma(`M${cx + dx - 10} ${yy + 14}l10 -14l10 14`, { s: '#2f5578', sw: 5, op: 0.5 }); }
            });
            // gotitas de agua subenfriada (suben con el viento)
            const k = gen(5);
            for (let i = 0; i < 22; i++) { const x = cx + (k() - 0.5) * r * 1.9, y0 = cy + (k() - 0.5) * r * 1.9, rr = 2 + k() * 1.6; const y = cy + r - (((cy + r - y0) + sube * 1.2) % (2 * r)); circ_(x, y, rr, { f: '#3a9be0', s: INK, sw: 1 }); }
            // el granizo blando cae despacio y el cristal sube: se acaban de separar
            const per = 2 * r + 60, baja = MOV_REDUCIDO ? 0 : (tm * (10 + 6 * vel)) % per, subeC = MOV_REDUCIDO ? 0 : (tm * (18 + 22 * vel)) % per;
            const ciclo = (y, d) => { let v = y + d; while (v > cy + r + 30) v -= per; while (v < cy - r - 30) v += per; return v; };
            const gy = ciclo(cy + 8, baja), g2y = ciclo(cy + 26, baja), cy1 = ciclo(cy - 42, -subeC), cy2 = ciclo(cy - 50, -subeC * 0.8);
            granizo(cx - 30, gy, 30, 31); carga(cx - 30, gy, false, 9); flecha(cx - 30, gy + 36, cx - 30, gy + 68, '#ffffff', 3, 10, true);
            cristal(cx + 46, cy1, 19, 0.3 + tm * 0.2); carga(cx + 46, cy1, true, 8.5); flecha(cx + 46, cy1 - 24, cx + 46, cy1 - 62, '#ffffff', 3, 10, true);
            if (Math.abs(gy - cy1) < 70) forma(`M${cx - 2} ${(gy + cy1) / 2 - 2}l22 -16`, { s: CO.cam, sw: 2.5, lc: 'round', dash: [3, 4], op: 1 - Math.abs(gy - cy1) / 70 });
            cristal(cx - 74, cy2, 13, 0.9 - tm * 0.15); carga(cx - 74, cy2, true, 7);
            granizo(cx + 66, g2y, 18, 47); carga(cx + 66, g2y, false, 7);
        });
        circ_(cx, cy, r, { s: INK, sw: 10 });
        circ_(cx, cy, r - 1, { s: CO.cyan, sw: 2.5, dash: [10, 7] });
        const tit = i18n.t('Modelo: así se carga la nube'), tw = ancho(tit, 16) + 36;
        rect_(cx - tw / 2 + 3, cy + r - 3, tw, 34, 17, { f: INK });
        rect_(cx - tw / 2, cy + r - 6, tw, 34, 17, { f: '#0f2c45', s: CO.cyan, sw: 2.2 });
        T(cx, cy + r + 16, tit, { fs: 16, w: 700, a: 'middle', c: CO.txt });
        chip(cx + 44, cy + r - 26, i18n.t('granizo blando ↓'), CO.NEG, 14.5);
        chip(cx + 8, cy - r + 26, i18n.t('cristal de hielo ↑'), CO.POS, 14.5);
    });
}

// ═════════ MODO «RELÁMPAGO Y TRUENO» ═════════
function nubeLejana(x, y, s) { grupo({ x, y, s }, () => { formasNube(INK, INK, 14); formasNube('g:nubeG'); }); }
function cronometro(x, y, val, activo) {
    grupo({ x, y, s: KT }, () => {
        rect_(4, 6, 190, 70, 18, { f: INK, op: 0.5 });
        rect_(0, 0, 190, 70, 18, { f: 'g:crono', s: INK, sw: 3 });
        rect_(10, 10, 170, 50, 11, { f: CO.headBg, s: activo ? CO.cam : CO.headEdge, sw: 2 });
        T(24, 42, '⏱', { fs: 20, c: CO.cam });
        T(168, 45, val, { fs: 28, w: 700, a: 'end', c: '#fff' });
        rect_(16, 14, 50, 4, 2, { f: '#fff', op: 0.12 });
    });
}
// Regla de distancia sobre el suelo, de la casa (x0) a xr; rango en km; oculta: sin números
function reglaKm(x0, kmPx, rango, oculta) {
    const xf = x0 + rango * kmPx;
    forma(`M${x0} ${YG + 14}H${xf}`, { s: CO.cam, sw: 2.4 });
    const paso = rango <= 2 ? 0.5 : rango <= 5 ? 1 : rango <= 10 ? 2 : 2.5;
    const etq = rango <= 2 ? 1 : rango <= 5 ? 1 : rango <= 10 ? 2 : 5;
    let d = '';
    for (let k = 0; k <= rango + 1e-9; k += paso) {
        const xx = x0 + k * kmPx, grande = Math.abs(k / etq - Math.round(k / etq)) < 1e-6;
        d += `M${xx} ${YG + (grande ? 5 : 8)}v${grande ? 18 : 12}`;
        if (grande && !oculta) T(xx, YG + 37, f1(k, 0) + ' km', { fs: 15 * KT, w: 700, a: 'middle', c: CO.cam });
    }
    forma(d, { s: CO.cam, sw: 2.2 });
    if (oculta) T((x0 + xf) / 2, YG + 37, '? km', { fs: 15 * KT, w: 700, a: 'middle', c: CO.cam });
}
