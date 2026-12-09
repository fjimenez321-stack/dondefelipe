/* Dibujo de vehículos vistos desde arriba: auto (también camioneta y camión) y bicicleta eléctrica. */
import { rr, blob } from '../props/props.js';

export function drawCar(c,x,y,a,col,player,brk){c.save();c.translate(x,y);c.rotate(a);c.fillStyle='rgba(0,0,0,.3)';rr(c,-20,-8,46,24,6);c.fill();c.fillStyle=col;rr(c,-22,-11,44,22,6);c.fill();
  c.fillStyle='rgba(15,30,50,.9)';rr(c,3,-8.5,10,17,3);c.fill();rr(c,-15,-8.5,7,17,3);c.fill();c.fillStyle='rgba(255,255,255,.18)';rr(c,-8,-8,11,16,2);c.fill();
  c.fillStyle='#fff6c8';c.fillRect(19,-9.5,3,5);c.fillRect(19,4.5,3,5);c.fillStyle=brk?'#ff2a2a':'#8f1c1c';c.fillRect(-22,-9.5,3,5);c.fillRect(-22,4.5,3,5);
  if(player){c.fillStyle='#f4b942';c.fillRect(-8,-1.3,18,2.6);}c.restore()}

export function drawBike(c,x,y,a,col,player,brk){c.save();c.translate(x,y);c.rotate(a);
  c.fillStyle='rgba(0,0,0,.28)';rr(c,-15,-3,34,10,4);c.fill();
  c.fillStyle='#1b2330';rr(c,10,-3.5,11,7,3.5);c.fill();rr(c,-17,-3.5,11,7,3.5);c.fill();
  c.fillStyle=col;rr(c,-10,-2.5,22,5,2);c.fill();c.fillStyle='#e6edf3';c.fillRect(8,-8,2.5,16);
  c.fillStyle='#ffd36b';c.fillRect(-4,-5,8,10);blob(c,-1,0,4.2,'#f1c9a5');c.fillStyle=brk?'#ff2a2a':'#8f1c1c';c.fillRect(-19,-1.5,2.5,3);c.restore()}
