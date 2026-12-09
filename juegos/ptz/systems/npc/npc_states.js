/* Estados de los autos del tráfico. */
export const CIRCULANDO = 'circulando', DETENIDO = 'detenido';
export function estado(n) { return n.stop > 0 ? DETENIDO : CIRCULANDO; }
