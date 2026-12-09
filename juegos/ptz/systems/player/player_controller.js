/* Controles: teclado y botones táctiles → intención del jugador (inp). Atajos de juego. */
import { $ } from '../../core/util.js';
import { G, togglePause } from '../../core/game_manager.js';
import { AudioFX } from '../../assets/audio/audio_fx.js';
import { enEscena, avanzarEscena } from '../interaction/interaction_manager.js';
import { pedirAtender, atenderVisible } from './player_interaction.js';
import { toggleMute, toggleCam } from '../../ui/hud/hud.js';

export const inp = { up: false, down: false, left: false, right: false, space: false };
export function soltarTodo() { for (const k in inp) inp[k] = false; }
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'space' };

export function iniciarControles() {
  window.addEventListener('keydown', e => {
    const k = KEYMAP[e.code]; if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    if (enEscena() && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); avanzarEscena(); return; }
    if (k) { inp[k] = true; if (G.state === 'play' && !G.modal) e.preventDefault(); }
    else if ((e.code === 'KeyE' || e.code === 'Enter') && G.state === 'play' && !G.modal && atenderVisible()) { e.preventDefault(); pedirAtender(); }
    else if (e.code === 'KeyM') toggleMute(); else if (e.code === 'KeyC') toggleCam(); else if (e.code === 'Escape' && G.state === 'play' && !G.modal) togglePause();
  });
  window.addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) inp[k] = false; });
  window.addEventListener('blur', () => { soltarTodo(); if (G.state === 'play' && !G.modal && !G.paused) togglePause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play' && !G.modal && !G.paused) togglePause(); });
  document.querySelectorAll('#touch button').forEach(b => {
    const k = b.dataset.k; const on = e => { e.preventDefault(); inp[k] = true; b.classList.add('on'); }, off = e => { e.preventDefault(); inp[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off); b.addEventListener('contextmenu', e => e.preventDefault());
  });
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) document.body.classList.add('touch');
  $('#bAtender').onclick = () => { AudioFX.init(); pedirAtender(); };
}
