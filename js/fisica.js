// ═══════════════════════════════════════════════════════════════════
//  FÍSICA DE «RAYOS Y TORMENTAS»
//  · La tormenta: la corriente ascendente carga la nube (Q, en kV/m: el
//    campo bajo su centro). Al pasar un umbral salta el rayo. El medidor
//    del suelo lee Q según lo lejos que esté la nube.
//  · El rayo: líder escalonado que baja a saltos al azar; conecta con el
//    objeto cuyo trazador lo alcanza antes (la altura acorta esa distancia),
//    descarga de retorno que sube, y 1 a 7 descargas por el mismo canal.
//  · El trueno: la luz llega casi al instante; el sonido, a 343 m/s.
//  Tiempos del rayo en segundos «físicos»; la escena los estira con la
//  cámara lenta de cada fase (js/escena.js).
// ═══════════════════════════════════════════════════════════════════

// Corriente ascendente: campo al que tiende la nube (kV/m) y lo deprisa que se carga (s)
const CORRIENTE = [
    { nombre: 'débil', Emax: 6.0, tau: 24 },
    { nombre: 'moderada', Emax: 9.0, tau: 20 },
    { nombre: 'fuerte', Emax: 10.5, tau: 14 },
    { nombre: 'muy fuerte', Emax: 12.0, tau: 10 },
];
const E_BUEN_TIEMPO = 0.1;          // kV/m con buen tiempo
const X_NUBE = 450;                 // centro de la carga negativa de la nube (x en el mundo, sin arrastrar)
const X_MEDIDOR = 722;
const NX_MAX = 230;                 // lo que se puede arrastrar la nube a cada lado

// Objetos del paisaje: x, punta (y) y altura sobre el suelo (en px del mundo)
const OBJETOS = [
    { id: 'torre', x: 630, y: YG - 210, h: 206, yc: YG - 206, rc: 7 },
    { id: 'arbol', x: 420, y: YG - 114, h: 112, yc: YG - 118, rc: 6.5 },
    { id: 'casa', x: 818, y: YG - 134, h: 130, yc: YG - 136, rc: 6 },
];
const NOMBRE_OBJ = { torre: 'la torre', arbol: 'el árbol', casa: 'el pararrayos de la casa', campo: 'campo abierto' };

// Lectura del medidor: el campo baja si la nube se aleja
const lecturaMedidor = (Q, nx) => { const dx = X_MEDIDOR - (X_NUBE + nx); return Math.max(E_BUEN_TIEMPO, Q / (1 + (dx / 600) * (dx / 600))); };
const nuevoUmbral = (r = Math.random) => 7.3 + r() * 1.1;

// ═════════ EL RAYO ═════════
const DT_SALTO = 0.00065;           // cada salto del líder: unos 50 m en 0,65 ms
const T_TRAZADOR = 0.0008, T_RETORNO = 0.00016, T_SUBIDA = 0.00002, T_PAUSA = 0.05, T_DARDO = 0.0012;

// Número de descargas por el mismo canal (lo normal, 3 o 4; a veces más)
function numDescargas(r) {
    const p = [[1, 0.13], [2, 0.18], [3, 0.25], [4, 0.22], [5, 0.11], [6, 0.07], [7, 0.04]];
    let u = r(), acc = 0;
    for (const [n, q] of p) { acc += q; if (u <= acc) return n; }
    return 3;
}
// Crea un rayo nuevo bajo la nube (nx: lo arrastrada que está). Devuelve todo lo que hay que dibujar.
function crearRayo(nx, r = Math.random) {
    const x0 = Math.max(120, Math.min(SW - 60, X_NUBE + nx + (r() - 0.5) * 320)), y0 = NY(214) - 2;
    const pts = [[x0, y0]];
    let x = x0, y = y0, deriva = (r() - 0.5) * 9, objetivo = null, guard = 0;
    const alcance = (o) => 58 + 0.16 * o.h;     // un objeto alto y con punta lanza su trazador antes
    while (!objetivo && guard++ < 80) {
        x += (r() - 0.5) * 30 + deriva; y += 10 + r() * 5;
        x = Math.max(24, Math.min(SW - 24, x));
        pts.push([x, y]);
        // ¿algún trazador alcanza la punta? Gana el que está más cerca (llega antes)
        let mejor = null;
        OBJETOS.forEach(o => { const d = Math.hypot(o.x - x, o.y - y); if (d < alcance(o) && (!mejor || d / alcance(o) < mejor.k)) mejor = { o, d, k: d / alcance(o) }; });
        if (mejor) objetivo = { id: mejor.o.id, x: mejor.o.x, y: mejor.o.y };
        else if (y >= YG - 6 - 50) {
            // campo abierto, lejos de los objetos: el trazador sale de la hierba
            const yy = YG - 6 + (Math.sin(x / 60) * 4);
            objetivo = { id: 'campo', x: x + (r() - 0.5) * 20, y: yy };
        }
    }
    const punta = pts[pts.length - 1];
    const encuentro = [(punta[0] + objetivo.x) / 2 + (r() - 0.5) * 8, (punta[1] + objetivo.y) / 2];
    // ramas que salen del canal principal y no llegan a ningún sitio
    const ramas = [];
    pts.forEach((p, i) => {
        if (i > 1 && i < pts.length - 3 && r() < 0.5) {
            const q = [p.slice()], dir = r() < 0.5 ? -1 : 1, m = 2 + Math.floor(r() * 4);
            for (let k = 0; k < m; k++) { const a = q[q.length - 1]; q.push([a[0] + dir * (10 + r() * 18), a[1] + 12 + r() * 12]); }
            ramas.push({ i, pts: q });
        }
    });
    // trazadores que salieron de otros objetos y no llegaron
    const perdedores = OBJETOS.filter(o => o.id !== objetivo.id).map(o => ({ o, d: Math.hypot(o.x - punta[0], o.y - punta[1]) }))
        .filter(q => q.d < 2.2 * alcance(q.o)).map(q => ({ id: q.o.id, x: q.o.x, y: q.o.y, len: Math.max(14, Math.min(40, (2.2 * alcance(q.o) - q.d) * 0.4)) }));
    const canal = pts.concat([encuentro, [objetivo.x, objetivo.y]]);
    const n = numDescargas(r);
    return { pts, canal, ramas, objetivo, encuentro, perdedores, n, saltos: pts.length - 1 };
}
// Línea de tiempo de un rayo (fases con su duración física)
function faseDelRayo(rayo, t) {
    let t0 = 0;
    const tl = rayo.saltos * DT_SALTO;
    if (t < t0 + tl) return { f: 'lider', tf: t - t0, k: 0 };
    t0 += tl;
    if (t < t0 + T_TRAZADOR) return { f: 'trazador', tf: t - t0, k: 0 };
    t0 += T_TRAZADOR;
    for (let k = 0; k < rayo.n; k++) {
        if (k > 0) {
            if (t < t0 + T_PAUSA) return { f: 'pausa', tf: t - t0, k };
            t0 += T_PAUSA;
            if (t < t0 + T_DARDO) return { f: 'dardo', tf: t - t0, k };
            t0 += T_DARDO;
        }
        if (t < t0 + T_RETORNO) return { f: 'retorno', tf: t - t0, k };
        t0 += T_RETORNO;
    }
    if (t < t0 + 0.12) return { f: 'resplandor', tf: t - t0, k: rayo.n - 1 };
    return { f: 'fin', tf: t - t0 - 0.12, k: rayo.n - 1 };
}
const duracionRayo = (rayo) => rayo.saltos * DT_SALTO + T_TRAZADOR + rayo.n * T_RETORNO + (rayo.n - 1) * (T_PAUSA + T_DARDO);

// ═════════ RELÁMPAGO DENTRO DE LA NUBE ═════════
function crearIntra(nx, r = Math.random) {
    const x = X_NUBE + nx + (r() - 0.5) * 260 - 60, y = 168 + r() * 22;
    const pts = [[x, y]]; let xx = x, yy = y;
    for (let i = 0; i < 7; i++) { xx += 14 + r() * 18; yy += (r() - 0.5) * 22; pts.push([xx, yy]); }
    return { x, y, pts, t0: 0 };
}

// ═════════ EL TRUENO ═════════
const V_SONIDO = 343, C_LUZ = 3e8;
const retrasoTrueno = (dKm) => dKm * 1000 / V_SONIDO;
// Intensidad del trueno (0–1) u segundos después de empezar a oírse. Retumba más cuanto más lejos.
function retumbo(u, dKm) {
    if (u < 0) return 0;
    const larga = 0.5 + dKm * 0.05;
    return Math.max(0, (1.05 * Math.exp(-u * 1.4 / larga) + 0.25 * Math.exp(-u * 0.5 / larga)) * (0.75 + 0.25 * Math.sin(u * 31) * Math.sin(u * 7)));
}
const volumenTrueno = (dKm) => Math.min(0.9, 1.4 / (1 + 0.3 * dKm));

// Sonido del trueno sintetizado (ruido filtrado). Se crea al primer gesto.
const AUDIO = { ctx: null, ruido: null };
function prepararAudio() {
    try {
        if (!AUDIO.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
            AUDIO.ctx = new AC();
            const n = AUDIO.ctx.sampleRate * 6, b = AUDIO.ctx.createBuffer(1, n, AUDIO.ctx.sampleRate), d = b.getChannelData(0);
            let ult = 0;
            for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; ult = (ult + 0.04 * w) / 1.04; d[i] = ult * 3.2; }   // ruido marrón
            AUDIO.ruido = b;
        }
        if (AUDIO.ctx.state === 'suspended') AUDIO.ctx.resume();
        return AUDIO.ctx.state !== 'closed';
    } catch (e) { return false; }
}
function sonarTrueno(dKm) {
    if (!prepararAudio()) return false;
    const c = AUDIO.ctx, t = c.currentTime, dur = 2.4 + dKm * 0.25;
    const src = c.createBufferSource(); src.buffer = AUDIO.ruido;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass';
    // de cerca, un chasquido agudo al principio; de lejos, solo el retumbo grave
    const f0 = dKm < 2 ? 1800 : dKm < 5 ? 700 : 320;
    lp.frequency.setValueAtTime(f0, t); lp.frequency.exponentialRampToValueAtTime(110, t + dur * 0.7);
    const g = c.createGain(), vol = volumenTrueno(dKm) * 0.9;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (dKm < 2 ? 0.02 : 0.25));
    for (let i = 1; i < 6; i++) g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * (0.55 + 0.4 * Math.random()) * Math.exp(-i * 0.45)), t + i * dur / 7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(lp).connect(g).connect(c.destination);
    src.start(t, Math.random() * 2, dur + 0.1);
    return true;
}
