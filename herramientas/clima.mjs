// Genera cielo-clima.js: pronóstico cada 3 horas (Open-Meteo, CC BY 4.0), sin ninguna ubicación de visitantes.
// Uso: node herramientas/clima.mjs [días]   Si el servicio corta por límite, se vuelve a correr y sigue donde quedó.
import fs from 'node:fs'; import {execFileSync} from 'node:child_process';
const dir=new URL('..',import.meta.url).pathname,DAYS=+process.argv[2]||14,N=DAYS*8,out=dir+'cielo-clima.js';
const read=(f,k)=>{const s=fs.readFileSync(dir+f,'utf8');return JSON.parse(s.slice(s.indexOf(k+'=')+k.length+1).trim().replace(/;$/,''))};
const cities=read('cielo-ciudades.js','XG_CITIES').c.split('\n').map(r=>r.split('|').slice(5).map(Number));
// primero Viña del Mar; luego las 1800 zonas más pobladas; luego lo que quede lejos de todas
const pick=[[-33.03,-71.54]],far=(a,b,d)=>!pick.some(p=>{let l=Math.abs(p[1]-b);if(l>180)l=360-l;return Math.hypot(p[0]-a,l*Math.cos(a*Math.PI/180))<d});
for(const[a,b]of cities)if(pick.length<1800&&far(a,b,.35))pick.push([a,b]);
for(const[a,b]of cities)if(far(a,b,.8))pick.push([a,b]);
const today=Date.UTC(...new Date().toISOString().slice(0,10).split('-').map((v,i)=>i==1?v-1:+v))/1000,have=new Map();
try{const X=read('cielo-clima.js','XG_WX');if(X.t0==today&&X.n==N)X.p.split(';').forEach((p,i)=>have.set(p,X.d.slice(i*N,i*N+N)))}catch(e){}
const cls=c=>(c>=71&&c<=77)||c==85||c==86?3:c>=51?2:c>=3?1:0,todo=pick.filter(p=>!have.has(p.join()));console.log('puntos',pick.length,'faltan',todo.length);
const save=()=>{const k=[...have.keys()];fs.writeFileSync(out,'/* Pronóstico de Open-Meteo.com (CC BY 4.0). Se regenera con herramientas/clima.mjs */\nwindow.XG_WX='+JSON.stringify({t0:today,step:10800,n:N,p:k.join(';'),d:k.map(x=>have.get(x)).join('')})+';\n')};
for(let i=0;i<todo.length;i+=100){const p=todo.slice(i,i+100),u=`https://api.open-meteo.com/v1/forecast?latitude=${p.map(x=>x[0])}&longitude=${p.map(x=>x[1])}&hourly=temperature_2m,weather_code&timezone=GMT&timeformat=unixtime&forecast_days=${DAYS}`;
  const j=JSON.parse(execFileSync('curl',['-sS','-m','60',u],{maxBuffer:1e9,cwd:'/'}));if(!Array.isArray(j)){console.log(j.reason);break}
  j.forEach((e,k)=>{let s='';for(let h=0;h<N*3;h+=3){const v=e.hourly.temperature_2m[h];s+=v==null?' ':String.fromCharCode(256+(Math.round(v)+70)*4+cls(e.hourly.weather_code[h]))}have.set(p[k].join(),s)})}
save();console.log('listos',have.size);
