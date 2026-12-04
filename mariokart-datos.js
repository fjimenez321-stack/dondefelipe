/* ═══ MARIO KART 64 · datos del torneo mixto por curso ═══
   Este archivo lo usa la página mariokart.html.

   CÓMO CARGARLO
   1) Inscripción: escribir el nombre de cada piloto en PILOTOS (nombre: 'Ana Pérez').
   2) Resultados: en cada carrera, poner el ORDEN DE LLEGADA con los códigos de piloto,
      del 1° al 4°. Ejemplo: ['5B-V', '2M-D', '6B-D', '1M-V']   (null = por correr).
   Las semifinales y la final se arman solas con los dos primeros de cada grupo / semi.
   Códigos: curso + '-V' (varón) o '-D' (dama). */
window.MARIOKART = (function () {
  const INFO = {
    fecha: 'Por confirmar',
    lugar: 'Por confirmar',
    estado: '', // texto opcional para la barra de estado (si queda vacío se calcula solo)
  };

  const CURSOS = {
    '5B': '5° Básico', '6B': '6° Básico', '7B': '7° Básico', '8B': '8° Básico',
    '1M': '1° Medio',  '2M': '2° Medio',  '3M': '3° Medio',  '4M': '4° Medio',
  };

  // Un varón y una dama por curso.
  const PILOTOS = {
    '5B-V': { nombre: '' }, '5B-D': { nombre: '' },
    '6B-V': { nombre: '' }, '6B-D': { nombre: '' },
    '7B-V': { nombre: '' }, '7B-D': { nombre: '' },
    '8B-V': { nombre: '' }, '8B-D': { nombre: '' },
    '1M-V': { nombre: '' }, '1M-D': { nombre: '' },
    '2M-V': { nombre: '' }, '2M-D': { nombre: '' },
    '3M-V': { nombre: '' }, '3M-D': { nombre: '' },
    '4M-V': { nombre: '' }, '4M-D': { nombre: '' },
  };

  // Puntos por lugar en cada carrera (1° a 4°).
  const PUNTOS = [9, 6, 3, 1];

  /* Fase de grupos: 4 grupos de 4 pilotos (2 varones y 2 damas, 4 cursos distintos).
     Los dos pilotos de un mismo curso nunca caen en el mismo grupo. */
  const GRUPOS = [
    { id: 'A', copa: 'Copa Champiñón', pilotos: ['5B-V', '1M-V', '6B-D', '2M-D'], carreras: [null, null, null, null] },
    { id: 'B', copa: 'Copa Champiñón', pilotos: ['6B-V', '2M-V', '5B-D', '1M-D'], carreras: [null, null, null, null] },
    { id: 'C', copa: 'Copa Champiñón', pilotos: ['7B-V', '3M-V', '8B-D', '4M-D'], carreras: [null, null, null, null] },
    { id: 'D', copa: 'Copa Champiñón', pilotos: ['8B-V', '4M-V', '7B-D', '3M-D'], carreras: [null, null, null, null] },
  ];
  const PISTAS_GRUPOS = ['Luigi Raceway', 'Moo Moo Farm', 'Koopa Troopa Beach', 'Kalimari Desert'];

  // Semifinales: se cruzan los grupos (A con B, C con D).
  const SEMIS = [
    { id: 'S1', cupos: [['A', 1], ['B', 2], ['C', 1], ['D', 2]], carreras: [null, null, null, null] },
    { id: 'S2', cupos: [['B', 1], ['A', 2], ['D', 1], ['C', 2]], carreras: [null, null, null, null] },
  ];
  const PISTAS_SEMIS = ['Toad\'s Turnpike', 'Frappe Snowland', 'Choco Mountain', 'Mario Raceway'];

  const FINAL = { carreras: [null, null, null, null] };
  const PISTAS_FINAL = ['Royal Raceway', 'Yoshi Valley', 'D.K.\'s Jungle Parkway', 'Rainbow Road'];

  /* ── lógica compartida (no hace falta tocarla) ── */
  const curso = id => id.split('-')[0];
  const genero = id => (id.endsWith('-D') ? 'D' : 'V');
  const nombre = id => (PILOTOS[id] && PILOTOS[id].nombre) || '';

  // Tabla de una ronda de 4 pilotos. Desempate: más 1° lugares, más 2°, mejor lugar en la última carrera corrida.
  function tabla(pilotos, carreras) {
    const t = {};
    pilotos.forEach(id => { if (id) t[id] = { id, pts: 0, lugares: [0, 0, 0, 0], porCarrera: [] }; });
    carreras.forEach((orden, i) => {
      if (!orden) return;
      orden.forEach((id, lugar) => {
        if (!t[id]) return;
        t[id].pts += PUNTOS[lugar] || 0;
        t[id].lugares[lugar]++;
        t[id].porCarrera[i] = lugar + 1;
      });
    });
    const ultima = carreras.map((c, i) => (c ? i : -1)).filter(i => i >= 0).pop();
    return Object.values(t).sort((a, b) =>
      b.pts - a.pts ||
      b.lugares[0] - a.lugares[0] ||
      b.lugares[1] - a.lugares[1] ||
      ((ultima !== undefined ? (a.porCarrera[ultima] || 9) - (b.porCarrera[ultima] || 9) : 0)) ||
      pilotos.indexOf(a.id) - pilotos.indexOf(b.id));
  }

  const completa = carreras => carreras.every(Boolean);
  const corridas = carreras => carreras.filter(Boolean).length;

  function grupo(id) { return GRUPOS.find(g => g.id === id); }

  // Piloto que ocupa el cupo [grupo, lugar] — solo cuando el grupo terminó.
  function clasificado(g, lugar) {
    const G = grupo(g);
    if (!completa(G.carreras)) return null;
    return tabla(G.pilotos, G.carreras)[lugar - 1].id;
  }

  function semis() {
    return SEMIS.map(s => {
      const pilotos = s.cupos.map(([g, l]) => clasificado(g, l));
      return { ...s, pilotos, tabla: tabla(pilotos, s.carreras) };
    });
  }

  function final() {
    const S = semis();
    const pilotos = [];
    S.forEach(s => {
      const listo = completa(s.carreras) && s.pilotos.every(Boolean);
      pilotos.push(listo ? s.tabla[0].id : null, listo ? s.tabla[1].id : null);
    });
    return { pilotos, carreras: FINAL.carreras, tabla: tabla(pilotos, FINAL.carreras) };
  }

  // Copa por curso: suma de los puntos de sus dos pilotos en la fase de grupos.
  // Desempate: puntos sumados en semifinales y final.
  function copaCursos() {
    const pts = {}, extra = {};
    for (const c in CURSOS) { pts[c] = 0; extra[c] = 0; }
    GRUPOS.forEach(g => tabla(g.pilotos, g.carreras).forEach(r => { pts[curso(r.id)] += r.pts; }));
    semis().forEach(s => s.tabla.forEach(r => { extra[curso(r.id)] += r.pts; }));
    final().tabla.forEach(r => { extra[curso(r.id)] += r.pts; });
    return Object.keys(CURSOS)
      .map(c => ({ c, nombre: CURSOS[c], pts: pts[c], extra: extra[c] }))
      .sort((a, b) => b.pts - a.pts || b.extra - a.extra);
  }

  function estado() {
    if (INFO.estado) return INFO.estado;
    const F = final();
    if (completa(F.carreras) && F.pilotos.every(Boolean)) {
      const c = F.tabla[0].id;
      return `<b>¡Tenemos campeón!</b> ${nombre(c) || 'Piloto'} (${CURSOS[curso(c)]}) gana el torneo.`;
    }
    const totalG = GRUPOS.reduce((n, g) => n + corridas(g.carreras), 0);
    const inscritos = Object.values(PILOTOS).filter(p => p.nombre).length;
    if (totalG === 0) {
      return inscritos < 16
        ? `<b>Inscripciones abiertas.</b> ${inscritos} de 16 pilotos inscritos · un varón y una dama por curso.`
        : '<b>Pilotos listos.</b> Pronto parte la fase de grupos.';
    }
    if (GRUPOS.some(g => !completa(g.carreras))) return `<b>Fase de grupos en curso.</b> ${totalG} de 16 carreras corridas.`;
    const S = semis();
    if (S.some(s => !completa(s.carreras))) return '<b>Grupos terminados.</b> Se corren las semifinales.';
    return '<b>¡Gran final!</b> Los cuatro mejores pilotos van por la copa.';
  }

  return {
    INFO, CURSOS, PILOTOS, PUNTOS, GRUPOS, SEMIS, FINAL,
    PISTAS_GRUPOS, PISTAS_SEMIS, PISTAS_FINAL,
    curso, genero, nombre, tabla, completa, corridas, semis, final, copaCursos, estado,
  };
})();
