/* Catálogo de vehículos (data/vehicles/vehiculos.json) y vehículo actual del jugador. */
import { DB } from '../../core/game_manager.js';
import { S } from '../../core/save_manager.js';
export const VEH = { cur: { tipo: 'auto', maxv: 330, acc: 260, dren: 1, col: '#f26b3a', ic: '🚗', nom: 'Auto eléctrico' } };
export function usarVehiculo(id) { const v = DB.vehiculos[id] || DB.vehiculos.auto; VEH.cur = Object.assign({}, v, { col: v.col || (S.CR && S.CR.color) || '#f26b3a' }); }
export const maxv = () => VEH.cur.maxv;
export const datosVehiculo = id => DB.vehiculos[id] || DB.vehiculos.auto;
