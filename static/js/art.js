"use strict";
const strokes = {
  paper: '<path d="M6 3h8l5 5v13H6z M14 3v6h5M9 13h7m-7 4h5"/>',
  flow: '<rect x="3" y="8" width="6" height="8" rx="2"/><rect x="16" y="3" width="5" height="6" rx="1.5"/><rect x="16" y="15" width="5" height="6" rx="1.5"/><path d="M9 12h4V6h3m-3 6v6h3"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7zm-10 10 10 5 10-5M2 17l10 5 10-5"/>',
  cpu: '<rect x="5" y="5" width="14" height="14" rx="3"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3m6-3v3m-6 14v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
  play: '<path fill="currentColor" stroke="none" d="M6 3.8a1 1 0 0 1 1.6-.9L21 11a1.14 1.14 0 0 1 0 2L7.6 21.1A1 1 0 0 1 6 20.2Z"/>',
  pause: '<path fill="currentColor" stroke="none" d="M5.5 4H10v16H5.5Zm8.5 0h4.5v16H14Z"/>',
  replay: '<path d="M4.5 9a8.5 8.5 0 1 1 0 7m0-13v6H10"/>',
  prev: '<path d="M15.5 5 8.5 12l7 7"/>',next: '<path d="m8.5 5 7 7-7 7"/>',
  plus:'<path d="M5 12h14M12 5v14"/>',
  tick:'<path d="m5 13 4 4L19 7"/>',
  chat:'<path d="M21 12a9 9 0 0 1-12 8.5L3 22l1.4-5.7A9 9 0 1 1 21 12Z"/><path d="M8 12h.1m4 0h.1m4 0h.1"/>',
  voice:'<path d="M3 10v4m4-8v12m5-16v20m5-15v10m4-8v6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
  terminal:'<rect x="2.5" y="4" width="19" height="16" rx="3"/><path d="m7 9 3 3-3 3m6 0h4"/>',
  branch:'<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M6 7.5v9m12-9c0 7-12 2-12 9"/>',
  down:'<path d="m6 9 6 6 6-6"/>'
};
function icon(name) {
  return `<svg class="ui" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">${strokes[name]}</svg>`;
}
document.querySelectorAll("[data-icon]").forEach(el=>el.innerHTML=icon(el.dataset.icon));

// A pair of continuous, phase-offset voice ribbons. Draw at device resolution.
function drawWave(){
  const canvas=document.querySelector("#wave");
  const ctx=canvas.getContext("2d");
  const density=Math.min(3,Math.max(2,window.devicePixelRatio||1));
  canvas.width=Math.round(760*density);
  canvas.height=Math.round(320*density);
  ctx.scale(density,density);
  const bell=(x,c,width)=>Math.exp(-Math.pow((x-c)/width,2));
  const envelope=x=>Math.pow(Math.sin(Math.PI*x),1.45);
  const mesh=ctx.createLinearGradient(0,0,760,0);
  [[0,"#9dbeff00"],[.14,"#6287fc"],[.37,"#2447ed"],[.54,"#5663fe"],[.72,"#008ecb"],[.86,"#05b5ba"],[1,"#62cfc100"]].forEach(([k,c])=>mesh.addColorStop(k,c));
  const mint=ctx.createLinearGradient(0,0,760,0);
  [[0,"#4fb0ff00"],[.23,"#167cf4"],[.42,"#6d55f3"],[.64,"#087be9"],[.83,"#04b2ac"],[1,"#18b8b700"]].forEach(([k,c])=>mint.addColorStop(k,c));
  for(let j=0;j<2;j++){
    for(let i=0;i<63;i++){
      const v=i/62, phase=v*2-1;
      ctx.beginPath();
      for(let p=0;p<=600;p++){
        const x=p/600, e=envelope(x);
        const t=x+.13*phase;
        const h= j===0
          ? -112*bell(t,.41,.115)+86*bell(t,.594,.107)-49*bell(t,.794,.10)+29*bell(t,.19,.082)
          : 75*bell(t,.382,.114)-103*bell(t,.626,.117)+45*bell(t,.79,.09)-30*bell(t,.21,.067);
        const y=161+e*(h*(.86+.19*Math.cos(v*3.1416)) + phase*(j?32:42) + 8*Math.sin(13*x+2*v+j));
        ctx.lineTo(x*760,y);
      }
      ctx.strokeStyle=j?mint:mesh;
      ctx.lineWidth=.86;
      ctx.globalAlpha=.32+.42*(1-v);
      ctx.stroke();
    }
  }
  ctx.fillStyle=mesh;
  for(let i=0;i<320;i++){
    const x=i/320;
    const ampl=bell(x,.3,.05)*22+bell(x,.18,.06)*10+bell(x,.77,.068)*32+bell(x,.86,.05)*12+bell(x,.5,.093)*49;
    const h=1+ampl*Math.abs(Math.sin(i*5.34)*.43+Math.cos(i*.83)*.57);
    ctx.globalAlpha=.48;
    ctx.fillRect(x*760,161-h,1.35,2*h);
  }
  ctx.globalAlpha=1;
}
drawWave();

const palette={
  sky:["#f1f8ff","#97bbff","#4e81ef","#2551bd"],
  blue:["#eef4ff","#95a9ff","#5267fa","#233bb7"],
  violet:["#f6efff","#c9b8fc","#8d6bed","#5337ba"],
  teal:["#e8fcf8","#83e2d4","#23afaa","#087377"],
  amber:["#fffaec","#ffdd8e","#ffa854","#b55c2c"]
};
let serial=0;
function portrait(kind,hue){
  const id="art"+serial++, [p,a,b,c]=palette[hue];
  const grad=(name,start,end,horizontal=false)=>`<linearGradient id="${id+name}" x1="0" y1="0" x2="${horizontal?1:.3}" y2="1"><stop stop-color="${start}"/><stop offset="1" stop-color="${end}"/></linearGradient>`;
  const get=name=>`url(#${id+name})`;
  const face=get("face"), main=get("main"),dark=get("dark"),glass=get("glass");
  const kinds={
    user:`<path d="M24 109q0-26 23-31h33q23 4 25 31c-20 13-60 13-81 0" fill="${main}" stroke="${c}"/>
    <path d="M37 112v-9m53 10v-10" stroke="${c}" stroke-width="2"/>
    <path d="M42 83Q60 105 85 83" fill="none" stroke="${c}" stroke-width="6" opacity=".4"/>
    <path d="M53 68h21v15q-11 12-21 0Z" fill="#f0ad7e" stroke="#b06f51"/>
    <path d="M34 58q-8-38 18-43 30-10 43 13 5 10-1 33L66 77Z" fill="${dark}"/>
    <path d="M40 50v-9q38 2 41-12 10 8 10 23v8q-3 20-21 22-21 1-29-16-12 0-11-10 0-8 10-6Z" fill="#ffcca1" stroke="#b76d4a" stroke-width="1.3"/>
    <path d="M42 51q-2-4-6-3-4-26 18-30 28-11 37 11-2 14-29 12l6-6q-10 7-25 7Z" fill="${dark}"/>
    <path d="M59 51h6m13-1h5" stroke="#734932" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="63" cy="57" rx="2.3" ry="3.5" fill="#18233f"/><ellipse cx="81" cy="56" rx="2.3" ry="3.5" fill="#18233f"/>
    <path d="M69 69q6 4 10-1" fill="none" stroke="#7e4438" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M28 57Q22 16 56 10 90 4 99 43" fill="none" stroke="#243967" stroke-width="6"/>
    <path d="M28 57Q22 16 56 10 90 4 99 43" fill="none" stroke="${a}" stroke-width="3.5"/>
    <rect x="24" y="46" width="21" height="29" rx="10" fill="${main}" stroke="${c}" stroke-width="2"/>
    <rect x="23" y="51" width="13" height="20" rx="6" fill="${face}" stroke="${c}"/>
    <path d="M35 70q5 12 26 10" fill="none" stroke="#314772" stroke-width="2.7"/><rect x="57" y="77" width="11" height="6" rx="3" fill="#223761"/>`,
    front:`<path d="M64 34V17" stroke="${c}" stroke-width="3"/><circle cx="64" cy="14" r="6" fill="${main}" stroke="${c}"/>
    <path d="M34 107q1-24 30-24t30 24l-9 6H43Z" fill="${main}" stroke="${c}"/>
    <path d="M47 96h34l-6 11H53Z" fill="${face}"/>
    <rect x="11" y="49" width="106" height="29" rx="11" fill="${main}" stroke="${c}" stroke-width="1.6"/>
    <rect x="19" y="26" width="90" height="67" rx="28" fill="${face}" stroke="${c}" stroke-width="1.7"/>
    <rect x="24" y="29" width="80" height="56" rx="25" fill="white"/>
    <rect x="28" y="40" width="72" height="42" rx="19" fill="${dark}" stroke="${b}" stroke-width="2"/>
    <path d="M37 54q5-10 16-10h24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" opacity=".22"/>
    <g class="eyes" fill="#8ff6fc"><rect x="45" y="53" width="8" height="15" rx="4"/><rect x="75" y="53" width="8" height="15" rx="4"/></g>
    <path d="M59 68q5 5 10 0" fill="none" stroke="#9de8ff" stroke-width="2.4" stroke-linecap="round"/>`,
    harness:[0,1,2].map((i)=>`<g transform="translate(0 ${(2-i)*21})"><path d="M15 40v9q0 3 5 6l39 18q5 2 10 0l39-18q5-3 5-6v-9" fill="${main}" stroke="${c}" stroke-width="1.5"/>
      <path d="M17 37 58 17q6-3 12 0l41 20q5 3 0 6L70 63q-6 3-12 0L17 43q-5-3 0-6Z" fill="${i===2?face:glass}" stroke="${c}" stroke-width="1.5"/>
      <path d="M21 42 58 60q6 3 12 0l37-18" fill="none" stroke="white" stroke-width="2" opacity=".8"/>
      <circle cx="96" cy="55" r="2" fill="white"/><circle cx="103" cy="51.5" r="2" fill="#8effdc"/></g>`).join("")+`<g fill="${b}" stroke="${c}" stroke-width="1.5"><path d="m46 39 18-9 18 9-18 10Z" fill="none" stroke-width="3"/><ellipse cx="43" cy="39" rx="7" ry="4"/><ellipse cx="64" cy="29" rx="7" ry="4"/><ellipse cx="85" cy="39" rx="7" ry="4"/><ellipse cx="64" cy="50" rx="7" ry="4"/></g>`,
    back:`<path d="M22 29 37 19q4-3 11-2l57 6q8 1 8 11v47q0 6-6 10L93 100Z" fill="${glass}" stroke="${c}" stroke-width="1.6"/>
    <path d="m99 34 11-7m-9 17 8-5m-8 10 8-5m-8 10 8-5" stroke="${c}" stroke-width="2"/>
    <g transform="matrix(1 .095 0 1 0 -6)"><rect x="15" y="31" width="84" height="68" rx="9" fill="${face}" stroke="${c}" stroke-width="1.8"/>
    <rect x="22" y="38" width="70" height="48" rx="6" fill="${dark}" stroke="${c}" stroke-width="1.6"/>
    <path d="M35 51 46 61 35 71m19-1h16" fill="none" stroke="#77ffda" stroke-width="4.3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M29 44h37" stroke="#a8eff2" stroke-width="1.3" opacity=".27"/>
    <circle cx="84" cy="92" r="2.6" fill="${b}"/><path d="M26 92h18" stroke="${c}" stroke-width="2"/>
    <path d="M29 99h55l9 7H20Z" fill="${main}" stroke="${c}"/><path d="M20 106h73v5H20Z" fill="${glass}" stroke="${c}"/></g>`,
    script:`<rect x="30" y="17" width="73" height="92" rx="9" fill="${main}" stroke="${c}" transform="rotate(8 64 64)"/><rect x="24" y="16" width="72" height="94" rx="9" fill="${face}" stroke="${c}" stroke-width="1.7"/><rect x="43" y="10" width="32" height="13" rx="5" fill="${main}" stroke="${c}"/><path d="M37 45l5 5 9-12m-14 28 5 5 9-12" fill="none" stroke="${c}" stroke-width="3"/><path d="M59 45h23M59 66h20M59 87h15" stroke="${b}" stroke-width="4" stroke-linecap="round"/><circle cx="43" cy="87" r="5" fill="white" stroke="${c}" stroke-width="2"/>`,
    box:`<path d="m16 38 47-23 48 23v54l-48 23-47-23Z" fill="${face}" stroke="${c}" stroke-width="2"/><path d="m16 38 47 23 48-23v54l-48 23-47-23Z" fill="${glass}" stroke="${c}" stroke-width="2"/><path d="m63 61 48-23v54l-48 23Z" fill="${main}" stroke="${c}" stroke-width="2"/><path d="m39 27 48 23v20m-57-1 18 9m-18 0 11 6" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>`
  };
  return `<svg class="portrait" viewBox="0 0 128 128" aria-hidden="true"><defs>${grad('face','#ffffff',a)}${grad('main',a,b,true)}${grad('glass',p,a)}${grad('dark','#334b73','#101c3c')}</defs><ellipse cx="64" cy="115" rx="41" ry="6" fill="${c}" opacity=".09"/><g stroke-linejoin="round">${kinds[kind]}</g></svg>`;
}

