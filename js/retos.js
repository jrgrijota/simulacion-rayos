// RETOS de la escena «Rayos y tormentas». Lo común está en js/retos-comun.js (crearRetos).
// Aquí solo van los retos; las condiciones que los cumplen están en js/escena.js. Sin álbum.
const RETOS_ESCENA = crearRetos({
    clave: 'simulaciencia-rayos-retos',
    retos: [
        { id: 'arbol', txt: 'Haz que caiga en el árbol aunque la torre sea más alta.', pista: 'Arrastra la nube: el rayo nace bajo ella.' },
        { id: 'torre2', txt: 'Consigue dos rayos seguidos en la torre.', pista: 'Pon la nube justo encima de la torre.' },
        { id: 'cuatro', txt: 'Encuentra un rayo con 4 descargas por el mismo canal.', pista: 'Cuenta los destellos en cámara lenta, o mira el panel.' },
        { id: 'calculo', txt: 'Con «Ocultar km», calcula la distancia de la tormenta con menos de 0,3 km de error.', pista: 'd = 343 m/s · t. O divide los segundos entre 3.' },
        { id: 'regla30', txt: 'Encuentra el límite de la regla de los 30 s: mide un trueno que tarde entre 28 y 30 s.', pista: '30 s son unos 10 km.' },
    ],
});
