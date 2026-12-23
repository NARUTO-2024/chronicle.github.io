/* WavAgentBench overview. Counts follow the evaluated split in Chronicle, Sections 5.5–6.1.
   The live rankings use the paper tables in scores.js. */
(() => {
  "use strict";
  const host = document.getElementById("bench-figure");
  const navy="#142f40", muted="#436074", blue="#276095", jade="#136d63", orange="#a45127";
  const suites = [
    {name:"Local",color:orange,inside:"#f4bf9e",outside:"#fce8d9",children:[
      ["Tool use",90,"#tool-use"],["Chat",100,"#chat"]
    ]},
    {name:"Delegate",color:jade,inside:"#9fd6c7",outside:"#ddf3ed",children:[
      ["User requests",200,"#delegate"],["User replies",200,"#delegate"],
      ["Result relay",100,"#delegate"],["Multi-task",59,"#delegate"]
    ]},
    {name:"End-to-end",color:blue,inside:"#a8cce9",outside:"#e2effb",children:[
      ["Multi-task",58,"#full-task"],["Single-task",200,"#full-task"]
    ]}
  ];
  const sum=a=>a.reduce((v,x)=>v+x,0);
  const sizes=suites.map(g=>sum(g.children.map(c=>c[1])));
  const total=sum(sizes);
  const text=(x,y,value,size,weight=600,color=navy,anchor="start",extra="")=>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}" ${extra}>${value}</text>`;
  const box=(x,y,w,h,fill,r=0,extra="")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
  const line=(x1,y1,x2,y2,color,width=1)=>`<path d="M${x1},${y1}L${x2},${y2}" stroke="${color}" stroke-width="${width}"/>`;
  const circle=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  function wave(x,y,w,h,color,pips=25) {
    const vals=[.18,.33,.68,.45,.9,1,.42,.28,.57,.36,.25,.5,.83,.65,.48,.27,.38,.72,.45,.24,.19,.4,.25,.10,.14];
    return `<g transform="translate(${x},${y})" stroke="${color}" stroke-linecap="round" stroke-width="${w/pips*.6}">`+
      Array.from({length:pips},(_,i)=>{
        const a=(i*w/pips).toFixed(1),b=(vals[i%vals.length]*h*.46).toFixed(1);
        return `<path d="M${a},-${b}V${b}"/>`;
      }).join("")+"</g>";
  }
  function defs() {
    return `<defs>
      <linearGradient id="wavMark"><stop stop-color="#265c9d"/><stop offset="1" stop-color="#138675"/></linearGradient>
      <linearGradient id="shade" x1="0" x2="0" y1="0" y2="1">
       <stop stop-color="#04101e" stop-opacity="0"/><stop offset=".29" stop-color="#051627" stop-opacity=".27"/>
       <stop offset="1" stop-color="#071724" stop-opacity=".96"/>
      </linearGradient>
      <image id="scene-sheet" xlink:href="static/images/bench-scenes.png" width="1536" height="1024"/>
    </defs>`;
  }
  const point=(r,a)=>[r*Math.cos(a*Math.PI/180),r*Math.sin(a*Math.PI/180)].map(v=>+v.toFixed(2));
  function arc(r,a,b){
    return `M${point(r,a)}A${r} ${r} 0 ${+(b-a>180)} 1 ${point(r,b)}`;
  }
  function sector(ri,ro,a,b,fill,stroke=3){
    return `<path d="${arc(ro,a,b)}L${point(ri,b)}A${ri} ${ri} 0 ${+(b-a>180)} 0 ${point(ri,a)}Z" fill="${fill}" stroke="white" stroke-width="${stroke}"/>`;
  }
  function chart(cx,cy){
    let angle=146, chart="",labels="",sectors="";
    suites.forEach((g,i)=>{
      const a=angle,end=angle+360*sizes[i]/total;
      chart+=sector(90,162,a,end,g.inside,3.3);
      chart+=`<path d="${arc(287,a+.25,end-.25)}" stroke="${g.color}" stroke-width="4.5" fill="none"/>`;
      const [tx,ty]=i===1?[49,-104]:point(124,(a+end)/2);
      labels+=text(tx,ty-2,g.name,21,750,navy,"middle",'letter-spacing="-.45"')+text(i===1?67:tx,ty+24,sizes[i],21,660,g.color,"middle");
      g.children.forEach(([name,n,href],j)=>{
        const b=angle+360*n/total;
        const [x,y]=n===59?[175,144]:n===58?[112,208]:n===100&&i===1?[215,52]:n===200&&i===2?[-76,204]:point(222,(angle+b)/2);
        const cat=(i===1&&j<3)?"Single-task delegation":i===2?"End-to-end tasks":i===1?"Delegation":"Local response";
        const small=n<70;
        sectors+=`<a class="slice" style="--slice-color:${g.color}" href="${href}" aria-label="${cat}, ${name}, ${n} cases" tabindex="-1">
         ${sector(162,281.5,angle,b,g.outside,3.1)}
         ${text(n===59?162:n===58?99:x,y-3,n,small?23:25,780,g.color,"middle")}
         ${text(x,y+21,name,small?16.6:n===100&&i===1?18.3:19.6,680,navy,"middle",'letter-spacing="-.32"')}
        </a>`;
        angle=b;
      });
    });
    return `<g transform="translate(${cx},${cy})">
       ${circle(0,0,296,"white")}${chart}${sectors}${labels}
       ${text(0,-2,total.toLocaleString("en-US"),58,830,navy,"middle",'letter-spacing="-2.5"')}
       ${text(0,25,"Cases",24,670,navy,"middle")}
       ${text(0,49,"15 sources",17.5,535,muted,"middle")}
    </g>`;
  }
  const scenes=[
    {id:"chat",title:"Chat",kind:"Single-turn",voice:"Why the retry loop?",color:orange,photo:[0,0],anchor:.469,base:"#ffdbb8"},
    {id:"tool-use",title:"Tool use",kind:"Single-turn",voice:"Turn off Wi-Fi and check.",color:orange,photo:[0,1],anchor:.39,base:"#ffdbb8"},
    {id:"delegate",title:"Delegation",kind:"Single-turn",voice:"Keep Python 3.9 support.",color:jade,photo:[1,0],anchor:.46,base:"#0c4946"},
    {id:"full-task",title:"End-to-end",kind:"Live sandbox",voice:"Run only unit tests.",color:blue,photo:[1,1],anchor:.425,base:"#183e60"}
  ];
  function action(i,x,y) {
    const green="#85f0ce",plain="#ffffff";
    const check=(x,y)=>`<g transform="translate(${x} ${y})">${circle(0,0,12,i===1?"#137566":green)}<path d="M-6 0l4 4 8-9" stroke="${i===1?plain:"#135348"}" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>`;
    if(i===0)return wave(x+2,y,40,22,orange,11)+text(x+57,y+7,"It retries after each timeout.",21,600,navy);
    if(i===1)return `<g transform="translate(${x} ${y})" stroke="${orange}" stroke-linecap="round" stroke-width="3.1" fill="none">
      <path d="M2 -6Q15 -16 28 -6M7 -1Q15 -7 23 -1M12 4Q15 2 18 4M3 -13L27 12"/></g>`+
      text(x+46,y+7,'set_wifi_status(<tspan fill="#086455">false</tspan>)',19.5,500,navy,"start",'class="mono"')+check(x+326,y);
    if(i===2)return `<path d="M${x} ${y-9}h9q5 0 5 5v8q0 5 6 5h8m-6-6 6 6-6 6" stroke="${green}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`+
      text(x+46,y+7,"Delegate",20,730,green)+text(x+147,y+7,"Keep Python 3.9",20,600,plain);
    return check(x+14,y)+text(x+43,y+7,"utils.py",20,500,"#bce2ff","start",'class="mono"')+text(x+153,y+7,"14/14 tests passed",19.7,680,plain);
  }
  function scene(i,x,y,w){
    const s=scenes[i];
    const clip="crop-"+i, right=i>=2;
    const photoH=180;
    // The chart clips the inner edge of each picture. Keep text in the outer safe zone.
    const safeX=right?w-357:0;
    const scale=(w+14)/768;
    const ox=-7-s.photo[0]*768*scale;
    const oy=36+photoH/2-(s.photo[1]+s.anchor)*512*scale;
    const afterTitle=[76,119,162,168][i];
    const titleX=right?w-(i===2?419:351):0;
    const titleEnd=right?w:i===1?359:450;
    const heading=`<path fill="${s.color}" d="M${titleX} 24l7-23h8l-7 23Z"/>
       ${text(titleX+23,22,s.title,25,750,s.color)}
       ${line(titleX+afterTitle+14,14,titleEnd-(i===3?132:125),14,s.color+"65",1.4)}
       ${text(titleEnd-3,21,s.kind,19,570,muted,"end")}`;
    // Curve the two inside corners to follow the outer ring.
    const corners=i%2===0?"M10 36H440Q516 36 516 112V270H10Q0 270 0 260V46Q0 36 10 36Z"
         :"M10 36H516V207Q516 270 446 270H10Q0 270 0 260V46Q0 36 10 36Z";
    const shape=`<clipPath id="${clip}"><path d="${corners}" transform="${right?"translate(516 0) scale(-1 1)":""}"/></clipPath>`;
    const xCaption=safeX+16;
    return `<g transform="translate(${x} ${y})">
      ${shape}${heading}
      <g clip-path="url(#${clip})">
         ${box(0,36,w,234,s.base)}
         <use xlink:href="#scene-sheet" transform="translate(${ox} ${oy}) scale(${scale})"/>
         ${box(0,124,w,92,"url(#shade)")}
         ${box(0,216,w,54,s.base)}
         ${wave(xCaption+1,190,42,28,"white",13)}
         ${text(xCaption+58,197,s.voice,21.5,660,"#fff","start",'letter-spacing="-.25"')}
         ${action(i,xCaption,243)}
         ${line(0,216,w,216,"#ffffff55",1.4)}
      </g>
      <a class="scene-example" href="#${s.id}" aria-label="Play the ${s.title} example">
        <path class="hover-line" d="${corners}" transform="${right?"translate(516 0) scale(-1 1)":""}" opacity="0" fill="transparent" stroke="${s.color}" stroke-width="4"/>
      </a>
    </g>`;
  }


  const barColors={native:"#2865b0",mean:"#539bdb"};
  function sceneRow(i,x,y) {
    const s=scenes[i],clip="row-crop-"+i;
    const zoom=.363, location=(i===3?.6:i===1?.55:.5);
    const ox=107-(s.photo[0]+location)*768*zoom;
    const oy=79-(s.photo[1]+.46)*512*zoom;
    return `<g transform="translate(${x} ${y})">
        <clipPath id="${clip}">${box(0,0,646,158,"white",14)}</clipPath>
        <g clip-path="url(#${clip})">
          <use xlink:href="#scene-sheet" transform="translate(${ox} ${oy}) scale(${zoom})"/>
          ${box(0,85,220,74,"url(#shade)")}
          ${wave(23,131,168,31,"#fff",42)}
          ${box(214,0,432,158,i<2?"#fdf0e7":i===2?"#e6f6f1":"#eef6fc")}
          ${text(234,38,s.title,29,765,s.color)}
          ${text(626,37,s.kind,22,570,muted,"end")}
          ${text(234,81,s.voice,26,620)}
          ${box(214,102,432,56,s.base)}
          <g transform="translate(234 130) scale(1.1)">${action(i,0,0)}</g>
        </g>
        <a class="scene-example" href="#${s.id}" aria-label="Play the ${s.title} example">
          ${box(0,0,646,158,"transparent",14,'class="hover-line" stroke="'+s.color+'" stroke-width="4" opacity="0"')}
        </a>
      </g>`;
  }
  function figure(layout) {
    const phone=layout==="phone", mid=layout==="mid";
    const [w,h]=phone?[680,1378]:mid?[1354,720]:[1354,610];
    let map;
    if(phone) {
      map=chart(340,327)+scenes.map((s,i)=>sceneRow(i,17,677+i*176)).join("");
    }else if(mid){
      map=chart(335,358)+scenes.map((s,i)=>sceneRow(i,678,21+i*175)).join("");
    }else{
      map=scene(0,12,14,516)+scene(1,12,318,516)
        +scene(2,826,14,516)+scene(3,826,318,516)+chart(677,301);
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-labelledby="wav-title wav-desc" role="group">
      <title id="wav-title">WavAgentBench · 1,007 evaluation cases</title>
      <desc id="wav-desc">749 single-turn cases cover chat, local tools and delegation. 258 end-to-end tasks run in Docker.</desc>
      ${defs()}
      <style>
        #wav-composition{font-family:"DM Sans",Arial,sans-serif;font-variant-numeric:tabular-nums}
        #wav-composition .mono{font-family:Plex,monospace}
        #wav-composition .slice:hover path{stroke:var(--slice-color);stroke-width:3.5}
        #wav-composition .scene-example:is(:focus-visible,:hover) .hover-line{opacity:1}
      </style>
      <g id="wav-composition">${box(0,0,w,h,"#fff")}${map}</g>
    </svg>`;
  }
  let lastMode="";
  function render() {
    const mode=host.clientWidth<585?"phone":host.clientWidth<975?"mid":"wide";
    if(lastMode===mode)return;
    lastMode=mode;
    host.innerHTML=figure(mode);
  }
  render();
  new ResizeObserver(render).observe(host);
  const entered=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){
      host.classList.add("revealed");
      entered.disconnect();
    }
  },{threshold:.035});
  entered.observe(host);
  host.addEventListener("click",event=>{
    const link=event.target.closest("a");
    if(!link || event.ctrlKey || event.metaKey || event.shiftKey)return;
    const hash=link.getAttribute("href");
    if(hash!==location.hash)return;
    const index=benchScenes.findIndex(s=>s.hash===hash);
    if(index>=0){event.preventDefault();openBenchmarkLink(index);}
  });
})();
