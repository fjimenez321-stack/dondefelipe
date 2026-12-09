/* Bus de eventos: los sistemas se avisan cosas sin conocerse entre sí.
   Eventos usados:
   mision:llamado {m}        mision:terminada {m, estrellas}   carrera:ascenso {cargo}
   vehiculo:choque {rapidez} cargador:llegada {lot}            escena:fin {id}
   juego:pausa {pausado}      juego:fin {ascenso}                 hud:toast {texto, clase} */
const oyentes = {};
export function on(evento, fn) { (oyentes[evento] = oyentes[evento] || []).push(fn); return () => off(evento, fn); }
export function off(evento, fn) { const l = oyentes[evento]; if (l) oyentes[evento] = l.filter(f => f !== fn); }
export function emit(evento, datos) { (oyentes[evento] || []).slice().forEach(fn => { try { fn(datos); } catch (e) { console.error('[evento ' + evento + ']', e); } }); }
