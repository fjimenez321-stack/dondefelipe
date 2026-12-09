/* Piezas de dibujo reutilizables: formas, árboles, personas, humo, paneles, etiquetas. */
import { TAU, rng } from '../../core/util.js';
import { V, LW } from '../../core/world_manager.js';

export function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
export function blob(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
export function box(c,x,y,w,h,col,sh=5){c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x+sh,y+sh,w,h);c.fillStyle=col;c.fillRect(x,y,w,h)}
export function tree(c,x,y,r){blob(c,x+r*.35,y+r*.35,r,'rgba(0,0,0,.22)');blob(c,x,y,r,'#2c7339');blob(c,x-r*.25,y-r*.25,r*.6,'#3f9650')}
export function label(c,txt,x,y,size=22,col='#fff'){c.save();c.translate(x,y);c.rotate(-V.camTheta);c.font=size+'px Inter,Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(txt,0,0);c.restore()}
export function tag(c,txt,x,y,col){c.save();c.translate(x,y);c.rotate(-V.camTheta);c.font='700 13px Inter,Arial,sans-serif';const w=c.measureText(txt).width+16;c.fillStyle='rgba(10,23,40,.85)';rr(c,-w/2,-11,w,22,8);c.fill();c.strokeStyle=col;c.lineWidth=1.5;c.stroke();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,0,1);c.restore()}
export function ground(c,l,col){c.fillStyle=col;c.fillRect(l.x,l.y,LW,LW);c.strokeStyle='rgba(232,226,208,.9)';c.lineWidth=7;c.strokeRect(l.x+3.5,l.y+3.5,LW-7,LW-7)}
export function smoke(c,x,y,t,run,col='255,255,255',big=1){if(!run)return;for(let k=0;k<6;k++){const ph=((t*.3+k/6)%1);const px=x+ph*34+Math.sin(k*2+t)*3,py=y-ph*64*big;blob(c,px,py,(5+ph*14)*big,`rgba(${col},${(1-ph)*.5})`)}}
export function panel(c,x,y,w,h,t,glint){c.fillStyle='#1d4f9a';c.fillRect(x,y,w,h);c.strokeStyle='#8fb7ee';c.lineWidth=1;for(let k=1;k<4;k++){c.beginPath();c.moveTo(x+w*k/4,y);c.lineTo(x+w*k/4,y+h);c.stroke()}c.beginPath();c.moveTo(x,y+h/2);c.lineTo(x+w,y+h/2);c.stroke();c.strokeStyle='#cfd8e3';c.strokeRect(x,y,w,h);
  if(glint){const g=((t*.5+x*.013)%1);c.fillStyle=`rgba(255,255,255,${.5*Math.max(0,1-Math.abs(g-.5)*4)})`;c.fillRect(x,y,w,h)}}
export function sparks(c,l,t){const h=Math.floor(t*10);const r=rng(h*7+l.i*3+l.j);c.strokeStyle='#ffe27a';c.lineWidth=2;for(let k=0;k<6;k++){const a=r()*TAU,d=10+r()*22;c.beginPath();c.moveTo(l.cx+Math.cos(a)*8,l.cy+Math.sin(a)*8);c.lineTo(l.cx+Math.cos(a)*d,l.cy+Math.sin(a)*d);c.stroke()}}
export function person(c,x,y,col){blob(c,x+1,y+1,4.2,'rgba(0,0,0,.25)');blob(c,x,y,4,col);blob(c,x,y,2,'#f1c9a5')}

