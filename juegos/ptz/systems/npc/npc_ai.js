/* Comportamiento de los peatones: dan vueltas a su manzana a su propio ritmo. */
import { posicionEnVereda } from '../navigation/pedestrian_navigation.js';
export function posicionPeaton(p, anim) { return posicionEnVereda(p.l, (p.u + anim * p.sp) % 4); }
