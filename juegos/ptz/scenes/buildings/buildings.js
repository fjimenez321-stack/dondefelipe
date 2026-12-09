/* Dibujo de cada tipo de manzana o edificio (LOT[letra]) y de su estado: averiado, reparado. */
import { TAU, rng, clamp } from '../../core/util.js';
import { V, C, LW } from '../../core/world_manager.js';
import { T } from '../../core/time_manager.js';
import { G } from '../../core/game_manager.js';
import { rr, blob, box, tree, label, tag, ground, smoke, panel, sparks, person } from '../props/props.js';

export const LOT={};
LOT.h=(c,l,t)=>{ground(c,l,'#5c9b57');for(const h of l.d.hs){c.fillStyle='rgba(0,0,0,.26)';c.fillRect(h.x+6,h.y+6,h.w,h.h);c.fillStyle=h.roof;c.fillRect(h.x,h.y,h.w,h.h);c.fillStyle='rgba(0,0,0,.18)';c.fillRect(h.x,h.y,h.w,h.h/2);c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=2;c.beginPath();c.moveTo(h.x,h.y+h.h/2);c.lineTo(h.x+h.w,h.y+h.h/2);c.stroke();c.fillStyle='#6b6b6b';c.fillRect(h.x+h.w*.7,h.y+4,8,10)}
  for(const tr of l.d.ts)tree(c,tr.x,tr.y,tr.r)};
LOT.a=(c,l,t)=>{ground(c,l,'#9aa0a6');const w=l.d.w,h=l.d.h,x=l.x+(LW-w)/2,y=l.y+(LW-h)/2-10;box(c,x,y,w,h,l.d.col,8);c.fillStyle='rgba(0,0,0,.14)';c.fillRect(x+8,y+8,w-16,h-16);
  for(let k=0;k<3;k++)box(c,x+20+k*55,y+16,26,22,'#8d949b',3);blob(c,x+w-40,y+h-34,16,'#7b8b99');blob(c,x+w-40,y+h-34,10,'#a6b4c0');
  for(let k=0;k<5;k++){c.fillStyle='rgba(255,255,255,.7)';c.fillRect(l.x+24+k*54,l.y+LW-34,30,5)}tree(c,l.x+26,l.y+LW-60,12);tree(c,l.x+LW-26,l.y+LW-60,12)};
LOT.k=(c,l,t)=>{ground(c,l,'#6fae5e');c.fillStyle='#e0d3b0';c.fillRect(l.x+LW/2-9,l.y+8,18,LW-16);c.fillRect(l.x+8,l.y+LW/2-9,LW-16,18);blob(c,l.cx,l.cy,24,'#e0d3b0');blob(c,l.cx,l.cy,15,'#59a6d6');
  c.fillStyle='#59a6d6';c.beginPath();c.ellipse(l.d.pond.x,l.d.pond.y,34,22,.4,0,TAU);c.fill();for(const tr of l.d.ts)tree(c,tr.x,tr.y,tr.r)
  const a=t*.4;person(c,l.cx+Math.cos(a)*52,l.cy+Math.sin(a)*52,'#e85d75');person(c,l.cx+Math.cos(a+3)*52,l.cy+Math.sin(a+3)*52,'#4f86c6')};
LOT.s=(c,l,t)=>{ground(c,l,'#8c9096');box(c,l.x+40,l.y+40,210,110,l.d.col,7);c.fillStyle='rgba(255,255,255,.85)';c.fillRect(l.x+40,l.y+150-14,210,14);for(let k=0;k<4;k++)box(c,l.x+60+k*44,l.y+58,28,22,'#7c838b',3);
  for(let k=0;k<6;k++){c.fillStyle='rgba(255,255,255,.8)';c.fillRect(l.x+30+k*44,l.y+200,4,70)}c.fillStyle=l.d.cars[0];rr(c,l.x+50,l.y+210,34,52,6);c.fill();c.fillStyle=l.d.cars[1];rr(c,l.x+138,l.y+210,34,52,6);c.fill()};
LOT.W=(c,l,t)=>{const res=l.type==='R';c.fillStyle=res?'#3d9bd0':'#2c7db8';c.fillRect(l.x,l.y,LW,LW);
  c.strokeStyle='rgba(255,255,255,.28)';c.lineWidth=2;const sp=res?6:38;for(let k=0;k<8;k++){const xx=l.x+22+k*40,yy=l.y+((t*sp+k*61)%LW);c.beginPath();c.moveTo(xx,yy);c.lineTo(xx,Math.min(yy+22,l.y+LW));c.stroke()}
  c.fillStyle='#b8a98a';c.fillRect(l.x,l.y,9,LW);c.fillRect(l.x+LW-9,l.y,9,LW);for(let k=0;k<9;k++){blob(c,l.x+4,l.y+k*36+10,4,'#8c7f66');blob(c,l.x+LW-4,l.y+k*36+22,4,'#8c7f66')}
  if(res&&l.j===2){c.fillStyle='#9aa3ab';c.fillRect(l.x,l.y+LW-12,LW,12);c.strokeStyle='#6c757d';for(let k=0;k<16;k++){c.beginPath();c.moveTo(l.x+k*20,l.y+LW-12);c.lineTo(l.x+k*20+8,l.y+LW);c.stroke()}}};
LOT.R=LOT.W;
LOT.C=(c,l,t)=>{const run=l.state!=='broken';ground(c,l,'#78b862');
  for(let k=0;k<4;k++){c.fillStyle='#e9e3d0';c.fillRect(l.x+22+k*10,l.y+LW-26,6,18)}
  box(c,l.x+40,l.y+50,170,120,'#c9743f',8);c.fillStyle='rgba(0,0,0,.2)';c.fillRect(l.x+40,l.y+50,170,60);c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=2;c.beginPath();c.moveTo(l.x+40,l.y+110);c.lineTo(l.x+210,l.y+110);c.stroke();
  for(let r=0;r<2;r++)for(let k=0;k<4;k++)panel(c,l.x+52+k*38,l.y+116+r*0+0,32,24,t+r,run);
  c.fillStyle='#f4f4f4';rr(c,l.x+52,l.y+60,70,40,6);c.fill();c.strokeStyle='#999';c.stroke();c.fillStyle=run?'#ff9d6c':'#7aa7ff';rr(c,l.x+58,l.y+66,58,28,5);c.fill();
  c.strokeStyle='#cfd8e3';c.lineWidth=3;c.beginPath();c.moveTo(l.x+130,l.y+80);c.lineTo(l.x+196,l.y+80);c.stroke();
  smoke(c,l.x+190,l.y+60,t,run,'230,230,230',.5);
  c.strokeStyle='#a98255';c.lineWidth=3;c.strokeRect(l.x+14,l.y+14,LW-28,LW-28);tree(c,l.x+250,l.y+70,18);tree(c,l.x+262,l.y+210,16);
  const a=t*1.4;person(c,l.x+220+Math.cos(a)*34,l.y+230+Math.sin(a*1.3)*20,'#e85d75');person(c,l.x+240+Math.cos(a+2)*30,l.y+215+Math.sin(a+1)*22,'#4f86c6');blob(c,l.x+232,l.y+232,4,'#fff');
  blob(c,l.x+90+Math.sin(t*.4)*3,l.y+60,6,'#555')};
LOT.S=(c,l,t)=>{const run=l.state!=='broken';ground(c,l,'#8fbf5a');
  for(let k=0;k<6;k++){c.fillStyle=k%2?'#a9cc63':'#7fae4d';c.fillRect(l.x+12,l.y+14+k*22,150,18)}
  box(c,l.x+190,l.y+16,95,64,'#b23a2e',6);c.fillStyle='#8c2c23';c.fillRect(l.x+190,l.y+16,95,32);c.strokeStyle='#ddd';c.beginPath();c.moveTo(l.x+190,l.y+48);c.lineTo(l.x+285,l.y+48);c.stroke();
  for(let r=0;r<3;r++)for(let k=0;k<5;k++)panel(c,l.x+190+k*20,l.y+96+r*26,17,20,t+k*.2,run);
  blob(c,l.x+230,l.y+240,26,'rgba(0,0,0,.2)');blob(c,l.x+228,l.y+238,26,'#c9ccd1');blob(c,l.x+228,l.y+238,19,run?'#3a8fd0':'#7b7f85');if(run){c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=2;c.beginPath();c.arc(l.x+228,l.y+238,8+(t*10)%11,0,TAU);c.stroke()}
  box(c,l.x+262,l.y+196,26,24,'#6b7480',3);c.strokeStyle='#3a8fd0';c.lineWidth=4;c.beginPath();c.moveTo(l.x+262,l.y+208);c.lineTo(l.x+254,l.y+208);c.stroke();
  const cows=[[60,200,0],[110,235,1.7],[40,260,3.1],[150,200,4.6]];cows.forEach(([cx,cy,ph],k)=>{const x=l.x+cx+Math.sin(t*.35+ph)*22,y=l.y+cy+Math.cos(t*.27+ph)*8;c.fillStyle='#f4f4f4';c.beginPath();c.ellipse(x,y,12,7,0,0,TAU);c.fill();c.fillStyle='#222';blob(c,x-3,y-1,3,'#222');blob(c,x+4,y+2,2.5,'#222');blob(c,x+12,y,4,'#f4f4f4')});
  c.strokeStyle='#8a6a3b';c.lineWidth=3;c.strokeRect(l.x+14,l.y+170,160,120)};
LOT.Q=(c,l,t)=>{const run=l.state!=='broken';ground(c,l,'#b8bcc2');c.fillStyle='#d9695f';c.fillRect(l.x+30,l.y+170,150,100);c.strokeStyle='#fff';c.lineWidth=2;c.strokeRect(l.x+30,l.y+170,150,100);c.beginPath();c.arc(l.x+105,l.y+220,18,0,TAU);c.stroke();c.beginPath();c.moveTo(l.x+105,l.y+170);c.lineTo(l.x+105,l.y+270);c.stroke();
  box(c,l.x+30,l.y+26,230,70,'#e8d9a7',7);c.fillStyle='#9c4f3a';c.fillRect(l.x+30,l.y+26,230,35);box(c,l.x+30,l.y+26,70,130,'#e8d9a7',0);c.fillStyle='#9c4f3a';c.fillRect(l.x+30,l.y+26,35,130);
  box(c,l.x+205,l.y+36,14,14,'#666',2);smoke(c,l.x+212,l.y+36,t,run,'210,210,210',.55);
  if(!run){label(c,'🥶',l.x+160,l.y+95,26)}
  c.strokeStyle='#777';c.lineWidth=2;c.beginPath();c.moveTo(l.x+245,l.y+150);c.lineTo(l.x+245,l.y+110);c.stroke();c.fillStyle='#3a7bd5';c.fillRect(l.x+245,l.y+110,22,12);
  for(let k=0;k<7;k++){const a=t*(.5+k*.07)+k*1.7;person(c,l.x+105+Math.cos(a)*(30+k*3)*1.5,l.y+220+Math.sin(a*1.2)*(22+k*2),['#e85d75','#4f86c6','#e0a92f','#58a773','#fff','#b98bff','#ff8a5c'][k]);}
  tree(c,l.x+235,l.y+230,15);tree(c,l.x+265,l.y+270,12)};
LOT.H=(c,l,t)=>{const run=l.state!=='broken';ground(c,l,'#aeb4ba');
  c.fillStyle='#8c949c';c.fillRect(l.x+LW-70,l.y+14,26,LW-60);c.fillRect(l.x+LW-70,l.y+LW-60,50,20);
  box(c,l.x+30,l.y+90,170,110,'#d8dde2',8);c.fillStyle='#4a6f8f';c.fillRect(l.x+30,l.y+90,170,30);c.fillStyle='#2f4f6b';for(let k=0;k<4;k++)c.fillRect(l.x+44+k*38,l.y+130,26,50);
  c.save();c.translate(l.x+115,l.y+160);c.rotate(run?t*3:0.4);c.strokeStyle='#ffd166';c.lineWidth=5;for(let k=0;k<4;k++){c.rotate(Math.PI/2);c.beginPath();c.moveTo(0,0);c.lineTo(0,22);c.stroke()}c.restore();blob(c,l.x+115,l.y+160,5,'#fff');
  c.strokeStyle='#8c949c';c.lineWidth=2;for(let k=0;k<3;k++){c.strokeRect(l.x+210+k*14,l.y+220,12,40)}
  if(run){c.fillStyle='rgba(255,255,255,.7)';for(let k=0;k<12;k++){const ph=((t*.9+k/12)%1);blob(c,l.x+LW-6+ph*20,l.y+110+((k*37)%80),2+ph*3,`rgba(255,255,255,${.8*(1-ph)})`)}}
  c.strokeStyle='#555';c.lineWidth=2;c.beginPath();c.moveTo(l.x+230,l.y+30);c.lineTo(l.x+230,l.y+80);c.stroke();c.beginPath();c.moveTo(l.x+215,l.y+42);c.lineTo(l.x+245,l.y+42);c.stroke();
  tree(c,l.x+30,l.y+40,14);tree(c,l.x+60,l.y+260,15)};
LOT.E=(c,l,t)=>{const run=l.state!=='broken';ground(c,l,'#7fae5d');blob(c,l.cx,l.cy+10,130,'rgba(60,110,60,.55)');blob(c,l.cx,l.cy+16,95,'rgba(60,110,60,.5)');
  c.strokeStyle='#cdb98d';c.lineWidth=7;c.beginPath();c.moveTo(l.cx,l.y+LW);c.quadraticCurveTo(l.cx-40,l.cy+60,l.x+80,l.y+100);c.stroke();
  const T=[[85,90],[215,75],[160,205]];T.forEach(([tx,ty],k)=>{const x=l.x+tx,y=l.y+ty;c.save();c.translate(x+8,y+8);c.rotate((run?t*(1.6+k*.25):0.5+k)+k*2);c.strokeStyle='rgba(0,0,0,.22)';c.lineWidth=5;for(let q=0;q<3;q++){c.rotate(TAU/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,58);c.stroke()}c.restore();
    c.save();c.translate(x,y);c.rotate((run?t*(1.6+k*.25):0.5+k)+k*2);c.strokeStyle='#f2f4f6';c.lineWidth=5;c.lineCap='round';for(let q=0;q<3;q++){c.rotate(TAU/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,58);c.stroke()}c.restore();blob(c,x,y,7,'#cfd6dc');blob(c,x,y,3,'#e63946')});
  box(c,l.x+250,l.y+240,28,22,'#6b7480',3);
  const sx=l.x+40+((t*8)%180);blob(c,sx,l.y+LW-60,5,'#fff');blob(c,sx+10,l.y+LW-56,5,'#fff')};
LOT.P=(c,l,t)=>{const run=l.state!=='broken';ground(c,l,'#b9a98b');box(c,l.x+50,l.y+40,190,120,'#e7c79a',7);c.fillStyle='rgba(0,0,0,.13)';c.fillRect(l.x+50,l.y+40,190,60);
  box(c,l.x+190,l.y+50,18,18,'#7a5b3a',3);smoke(c,l.x+199,l.y+50,t,run,'255,255,255',.7);
  for(let k=0;k<10;k++){c.fillStyle=k%2?'#fff':'#d8433a';c.fillRect(l.x+50+k*19,l.y+160,19,26)}
  c.fillStyle=run?'#ffd84a':'#666';c.fillRect(l.x+50,l.y+190,190,4);
  for(let k=0;k<5;k++)person(c,l.x+70+k*26,l.y+212+Math.sin(t*1.2+k)*2,['#e85d75','#4f86c6','#e0a92f','#58a773','#b98bff'][k]);
  c.fillStyle='#c33';rr(c,l.x+240,l.y+230,30,16,5);c.fill();blob(c,l.x+246,l.y+248,5,'#222');blob(c,l.x+266,l.y+248,5,'#222');tree(c,l.x+30,l.y+250,14);tree(c,l.x+270,l.y+60,13)};
LOT.T=(c,l,t)=>{const run=l.state!=='broken';ground(c,l,'#8d9298');
  box(c,l.x+30,l.y+120,180,110,'#5c646c',9);c.fillStyle='#454c53';c.fillRect(l.x+30,l.y+120,180,30);for(let k=0;k<5;k++)box(c,l.x+44+k*32,l.y+168,22,40,'#3a4047',3);
  for(const cx of [90,170]){c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(l.x+cx+34,l.y+90+16,15,26,.5,0,TAU);c.fill();blob(c,l.x+cx,l.y+60,16,'#9aa0a6');blob(c,l.x+cx,l.y+60,10,'#2a2d31');
    smoke(c,l.x+cx,l.y+54,t+cx,true,run?'90,90,90':'20,20,20',run?1:1.5)}
  c.fillStyle='#1f1f1f';for(let k=0;k<7;k++)blob(c,l.x+240+(k%3)*14,l.y+240+(k>>1)*8-8,12-k%2*2,'#1f1f1f');
  c.strokeStyle='#d8a928';c.lineWidth=7;c.beginPath();c.moveTo(l.x+226,l.y+230);c.lineTo(l.x+226,l.y+160);c.stroke();c.setLineDash([6,8]);c.strokeStyle='#333';c.lineDashOffset=-t*20;c.stroke();c.setLineDash([]);
  c.strokeStyle='#555';c.lineWidth=2;c.beginPath();c.moveTo(l.x+270,l.y+30);c.lineTo(l.x+270,l.y+110);c.moveTo(l.x+252,l.y+48);c.lineTo(l.x+288,l.y+48);c.stroke();
  if(!run){blob(c,l.x+170,l.y+135,6+Math.abs(Math.sin(t*4))*3,'#ff3b3b')}};
LOT.O=(c,l,t)=>{const run=l.state!=='broken';ground(c,l,'#c4c9ce');box(c,l.x+26,l.y+120,230,120,run?'#f4f7fa':'#c9d2da',8);c.fillStyle='#8fb8e8';c.fillRect(l.x+26,l.y+120,230,18);
  c.fillStyle='#e63946';c.fillRect(l.x+120,l.y+158,42,12);c.fillRect(l.x+135,l.y+143,12,42);
  blob(c,l.x+64,l.y+66,36,'#9aa3ab');blob(c,l.x+64,l.y+66,30,'#6c757d');c.fillStyle='#fff';c.font='700 34px Inter,Arial';c.textAlign='center';c.textBaseline='middle';c.save();c.translate(l.x+64,l.y+67);c.rotate(-V.camTheta);c.fillText('H',0,0);c.restore();
  box(c,l.x+222,l.y+34,56,42,'#e0a92f',4);c.fillStyle=Math.floor(t*3)%2?'#ff3b3b':'#771111';blob(c,l.x+232,l.y+44,4,c.fillStyle);if(!run){c.fillStyle='rgba(255,226,122,.5)';c.fillRect(l.x+222,l.y+34,56,42)}
  const ax=l.x+110+Math.sin(t*.4)*60;c.fillStyle='#fff';rr(c,ax,l.y+256,38,20,5);c.fill();c.fillStyle='#e63946';c.fillRect(ax+15,l.y+260,8,12);c.fillRect(ax+13,l.y+264,12,4);if(Math.floor(t*4)%2){blob(c,ax+6,l.y+258,3,'#3a7bd5');blob(c,ax+32,l.y+258,3,'#e63946')}};
LOT.B=(c,l,t)=>{ground(c,l,'#aab4c4');blob(c,l.cx,l.cy,98,'rgba(0,0,0,.2)');blob(c,l.cx,l.cy,92,'#2e3f5c');blob(c,l.cx,l.cy,72,'#3d5a8a');blob(c,l.cx,l.cy,46,'#16284a');
  c.save();c.translate(l.cx,l.cy);c.rotate(t*1.2);c.strokeStyle=G.blackout?'#ff6b6b':'#2ed3bd';c.lineWidth=3;c.beginPath();c.moveTo(0,0);c.lineTo(0,-44);c.stroke();c.restore();blob(c,l.cx,l.cy,6,'#f4b942');
  for(let k=0;k<4;k++)panel(c,l.x+18,l.y+24+k*20,50,16,t,!G.blackout);for(let k=0;k<4;k++)panel(c,l.x+LW-68,l.y+24+k*20,50,16,t,!G.blackout);
  if(G.blackout&&Math.floor(t*3)%2)blob(c,l.cx,l.cy,98,'rgba(185,139,255,.25)')};
LOT.G=(c,l,t)=>{ground(c,l,'#aeb3b8');for(let k=0;k<5;k++){c.fillStyle='rgba(255,255,255,.8)';c.fillRect(l.x+30+k*52,l.y+LW-90,4,70)}
  box(c,l.x+40,l.y+60,210,90,'#1d4f9a',8);c.strokeStyle='#8fb7ee';c.lineWidth=1.5;for(let k=1;k<7;k++){c.beginPath();c.moveTo(l.x+40+k*30,l.y+60);c.lineTo(l.x+40+k*30,l.y+150);c.stroke()}c.beginPath();c.moveTo(l.x+40,l.y+105);c.lineTo(l.x+250,l.y+105);c.stroke();
  const g=((t*.4)%1);c.fillStyle=`rgba(255,255,255,${.35*Math.max(0,1-Math.abs(g-.5)*3)})`;c.fillRect(l.x+40,l.y+60,210,90);
  for(let k=0;k<3;k++){box(c,l.x+70+k*70,l.y+170,16,26,'#2a3340',2);blob(c,l.x+78+k*70,l.y+178,4,Math.floor(t*2+k)%2?'#3ddc97':'#1a6b49')}
  label(c,'⚡',l.cx,l.y+LW-40,30,'#3ddc97')};

LOT.A=(c,l,t)=>{const run=l.state!=='broken';ground(c,l,'#b9bdc2');
  box(c,l.x+36,l.y+36,208,128,'#d6c8b2',9);c.fillStyle='rgba(0,0,0,.12)';c.fillRect(l.x+36,l.y+36,208,64);
  for(let k=0;k<5;k++)box(c,l.x+52+k*38,l.y+50,26,18,'#8d949b',3);
  c.fillStyle='rgba(255,255,255,.45)';for(let k=0;k<4;k++)c.fillRect(l.x+36,l.y+108+k*13,208,3);
  box(c,l.x+36,l.y+196,130,62,'#6d7782',4);
  for(let r=0;r<2;r++)for(let k=0;k<4;k++){const x=l.x+54+k*29,y=l.y+214+r*26;blob(c,x,y,10,'#f2f4f6');c.save();c.translate(x,y);c.rotate(run?t*(1+k*.4+r*.7):1.2+k);c.strokeStyle='#d62828';c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(0,-8);c.stroke();c.restore()}
  if(!run&&Math.floor(t*4)%2)blob(c,l.x+176,l.y+206,6,'#ff3b3b');
  tree(c,l.x+230,l.y+232,16);tree(c,l.x+264,l.y+192,12);
  const a=t*.8;person(c,l.x+205+Math.cos(a)*20,l.y+252+Math.sin(a)*8,'#e85d75');person(c,l.x+222,l.y+236,'#4f86c6')};
LOT.Z=(c,l,t)=>{const run=l.state!=='broken';ground(c,l,'#c8b49a');
  box(c,l.x+40,l.y+44,200,118,'#b8674e',8);c.fillStyle='rgba(0,0,0,.14)';c.fillRect(l.x+40,l.y+44,200,59);
  box(c,l.x+196,l.y+20,26,40,'#6b4a3a',4);smoke(c,l.x+209,l.y+18,t,run,'225,225,225');
  for(let k=0;k<6;k++){const x=l.x+44+k*34;box(c,x,l.y+196,28,40,['#e9d8c4','#9fc5c9','#d9a6a0'][k%3],3);blob(c,x+14,l.y+190,10,['#c98b6b','#7fb0b5','#e0b58c'][k%3])}
  c.strokeStyle='#5a4a3a';c.lineWidth=2;c.beginPath();c.moveTo(l.x+30,l.y+176);for(let k=0;k<=10;k++)c.lineTo(l.x+30+k*24,l.y+176+(k%2?8:0));c.stroke();
  for(let k=0;k<=10;k++){const on=run&&(T.night>.2||l.state==='fixed');blob(c,l.x+30+k*24,l.y+178+(k%2?8:0),on?5:3.5,on?['#ffd36b','#ff8fb1','#8fe3ff'][k%3]:'#4c4c4c')}
  person(c,l.x+262,l.y+120,'#ff8fb1');tree(c,l.x+268,l.y+250,14)};
export function coasterPt(l,u){const a=u*TAU;return{x:l.x+120+105*Math.cos(a),y:l.y+190+55*Math.sin(a)+16*Math.sin(3*a)}}
LOT.F=(c,l,t)=>{const run=l.state!=='broken';ground(c,l,'#9fd08f');
  c.strokeStyle='#6a4a35';c.lineWidth=8;c.beginPath();for(let k=0;k<=64;k++){const p=coasterPt(l,k/64);k?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y)}c.closePath();c.stroke();c.strokeStyle='#e0c29b';c.lineWidth=2;c.stroke();
  const u0=run?(t*.1)%1:.23;for(let k=0;k<3;k++){const p=coasterPt(l,(u0-k*.02+1)%1),q=coasterPt(l,(u0-k*.02+1.004)%1);c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x));c.fillStyle=['#e63946','#f4b942','#3a86ff'][k];rr(c,-8,-6,16,12,3);c.fill();c.restore()}
  const wx=l.x+210,wy=l.y+70;blob(c,wx+6,wy+6,52,'rgba(0,0,0,.14)');c.strokeStyle='#cfd8e3';c.lineWidth=4;c.beginPath();c.arc(wx,wy,50,0,TAU);c.stroke();
  c.save();c.translate(wx,wy);c.rotate(run?t*.4:0);c.lineWidth=2;for(let k=0;k<6;k++){c.rotate(Math.PI/6*2);c.beginPath();c.moveTo(-50,0);c.lineTo(50,0);c.stroke()}for(let k=0;k<12;k++){const a=k*TAU/12;blob(c,Math.cos(a)*50,Math.sin(a)*50,5,['#e63946','#f4b942','#3a86ff','#58a773'][k%4])}c.restore();blob(c,wx,wy,6,'#555');
  for(let k=0;k<4;k++)person(c,l.x+30+k*14,l.y+34+Math.sin(t*1.5+k)*2,['#e85d75','#4f86c6','#e0a92f','#58a773'][k]);
  box(c,l.x+30,l.y+262,50,26,'#d95d39',3);tree(c,l.x+262,l.y+268,14)};
LOT.I=(c,l,t)=>{const run=l.state!=='broken';ground(c,l,'#eadbc6');
  box(c,l.x+40,l.y+40,170,104,'#f2a7c3',7);c.fillStyle='rgba(0,0,0,.12)';c.fillRect(l.x+40,l.y+40,170,52);
  c.fillStyle='#d9a066';c.beginPath();c.moveTo(l.x+100,l.y+62);c.lineTo(l.x+150,l.y+62);c.lineTo(l.x+125,l.y+122);c.closePath();c.fill();blob(c,l.x+125,l.y+58,20,'#fff4d6');blob(c,l.x+118,l.y+52,10,'#ff8fb1');blob(c,l.x+136,l.y+54,8,'#7fd1c5');
  for(let k=0;k<8;k++){c.fillStyle=k%2?'#fff':'#ff6f91';c.fillRect(l.x+40+k*21.25,l.y+144,21.25,24)}
  for(let k=0;k<5;k++)person(c,l.x+60+k*24,l.y+190+Math.sin(t*1.3+k)*2,['#e85d75','#4f86c6','#e0a92f','#58a773','#b98bff'][k]);
  for(let k=0;k<8;k++){c.fillStyle=k%2?'#fff':'#4fc3f7';c.beginPath();c.moveTo(l.x+232,l.y+222);c.arc(l.x+232,l.y+222,32,k*TAU/8,(k+1)*TAU/8);c.closePath();c.fill()}blob(c,l.x+232,l.y+222,4,'#555');
  if(!run){for(let k=0;k<4;k++){c.fillStyle='rgba(255,143,177,.65)';c.beginPath();c.ellipse(l.x+70+k*34,l.y+216+(k%2)*10,12+Math.sin(t*3+k)*3,7,0,0,TAU);c.fill()}}
  else{for(let k=0;k<6;k++){const a=t*.8+k*1.1;blob(c,l.x+232+Math.cos(a)*44,l.y+222+Math.sin(a)*44,2.5,'rgba(120,200,255,.8)')}}
  tree(c,l.x+30,l.y+262,14)};
export function drawLot(c,l,t){const f=LOT[l.type];if(f){c.save();f(c,l,t);c.restore()}
  if(l.state==='broken'){const p=(t*1.8)%1;c.strokeStyle=`rgba(255,80,80,${1-p})`;c.lineWidth=5;c.beginPath();c.arc(l.cx,l.cy,30+p*90,0,TAU);c.stroke();sparks(c,l,t);label(c,'⚠️',l.cx,l.cy-4+Math.sin(t*6)*3,34)}
  if(l.state==='fixed'){label(c,l.okStars>=3?'✅':'🔧',l.x+LW-22,l.y+22,22)}}

