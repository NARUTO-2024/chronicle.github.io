"use strict";
(() => {
  const $=s=>document.querySelector(s);
  const all=s=>[...document.querySelectorAll(s)];
  const menu=$("#menubtn");
  function expand(open){
    menu.setAttribute("aria-expanded",String(open));
    $("#menu").classList.toggle("open",open);
  }
  menu.onclick=()=>expand(menu.getAttribute("aria-expanded")!=="true");
  document.addEventListener("click",e=>{if(!menu.contains(e.target))expand(false)});
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape" && menu.getAttribute("aria-expanded")==="true"){expand(false);menu.focus()}
  });
  all("[data-dialog]").forEach(b=>b.onclick=()=>$("#"+b.dataset.dialog).showModal());
  all("dialog").forEach(d=>d.addEventListener("click",e=>{
    const b=d.getBoundingClientRect();
    if(e.target===d && (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom))d.close();
  }));

  // The same three user events as the main walkthrough, observed from the user side.
  const moments=[
    ["Ask for a bug fix. Save the version constraint for later.","The user sees a timeout in utils.py. No repair has started.",0],
    ["Add the Python version requirement once work begins.","The front-brain confirms that the fix is underway.",6],
    ["Approve only unit tests, and only after the agent asks.","The front-brain asks for permission to run tests.",9]
  ];
  const roles=[["script","violet"],["box","teal"],["user","sky"]];
  roles.forEach(([kind,color])=>{
    $('[data-role="'+kind+'"]').innerHTML=portrait(kind,color);
  });
  function moment(i){
    const [rule,evidence,index]=moments[i];
    $("#spec-rule").textContent=rule;
    $("#spec-signal").textContent=evidence;
    $("#spec-utterance").textContent="“"+caseMessages[index].words+"”";
    all("[data-event]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.event)===i)));
  }
  all("[data-event]").forEach(b=>b.onclick=()=>moment(+b.dataset.event));
  moment(0);

  const groupLabels={systems:"System",front:"Front-brain",harness:"Harness"};
  const columns={
    single:["success","code","general","turn","ux"],
    multi:["multi","multiTurn","multiUX"],
    snapshot:["chat","tool","toolScore","relay","del","multiDel"]
  };
  const labels={
    success:"Completion",code:"Code",general:"General",turn:"Turn",ux:"UX",
    multi:"Completion",multiTurn:"Turn",multiUX:"UX",chat:"Chat",tool:"Tool",
    toolScore:"Tool score",relay:"Relay",del:"Single del.",multiDel:"Multi del."
  };
  const protocols={single:"200 single-task runs",multi:"58 multi-task runs",snapshot:"749 single-turn cases"};
  const findings={
    systems:{
      single:"On its native harness, Chronicle raises Gander’s completion score from 38.5% to 54.7%, a gain of 16.2 percentage points.",
      multi:"GPT-Live-1 leads on multi-task completion at 29.3%. Qwen-Audio-3.1-Live leads on single tasks.",
      snapshot:"Chronicle-Gander scores 85.5% on relay, up from 45.5% for Gander Base."},
    front:{
      single:"Chronicle-Gander scores 54.7% with Gander and 55.0% with Realtime-Venus.",
      multi:"GPT-Realtime-2.1 has the highest mean multi-task completion among the voice front-brains at 19.5%.",
      snapshot:"GPT-Realtime-2.1 leads the three-harness voice models on local tool verification at 52.2%."},
    harness:{
      single:"Realtime-Venus leads on single tasks at 58.5%. Switch to multi-task to see Gander take the lead.",
      multi:"Gander leads at 22.7% when two tasks share an environment. Its harness tracks multiple active tasks.",
      snapshot:"AmphionLive leads on tool verification at 42.1%. Gander leads on relay and both delegation measures."}
  };
  let group="systems",test="single",key="success",descending=true;
  const tabButtons=all("[data-board]");
  const select=$("#protocol");
  const isUX=k=>["ux","multiUX"].includes(k);
  function value(n,k){
    if(n==null)return "—";
    return isUX(k)?n.toFixed(2):n.toFixed(1)+"%";
  }
  function draw(){
    const filter=group==="front"?select.value:group;
    const external=filter!==group;
    const visible=columns[test].filter(k=>scoreRows[filter].some(r=>r[k]!=null));
    if(!visible.includes(key)){key=visible[0];descending=true}
    const picker=$("#rank-metric");
    picker.innerHTML=visible.map(k=>'<option value="'+k+'">'+labels[k]+'</option>').join("");
    picker.value=key;
    const rows=scoreRows[filter].slice().sort((a,b)=>{
      if(a[key]==null)return b[key]==null?0:1;
      if(b[key]==null)return -1;
      return descending?b[key]-a[key]:a[key]-b[key];
    });
    const note={
      systems:"Each voice system uses its native harness.",
      front:external?"Voice front-brains tested with "+filter+".":"Means over three harnesses, or two for Chronicle-Gander.",
      harness:"The same seven front-brains run on each harness."+(test==="snapshot"?" Four support relay.":"")
    };
    $("#scope").textContent=note[group];
    $("#external").hidden=group!=="front";
    $("#ranking").setAttribute("aria-labelledby",group+"-tab");
    tabButtons.forEach(b=>{
      const on=b.dataset.board===group;
      b.setAttribute("aria-selected",String(on));
      b.tabIndex=on?0:-1;
    });
    all("[data-test]").forEach(b=>b.setAttribute("aria-pressed",String(test===b.dataset.test)));
    const readout=groupLabels[group]+" ranking, "+protocols[test]+", "+labels[key]+(descending?" descending":" ascending");
    $(".scores caption").textContent=readout;
    $("#rank-status").textContent=readout;
    $(".scores").dataset.test=test;
    $("#case-count").textContent=protocols[test];
    $("#key").textContent=test==="snapshot"?"Tool uses native verification. A dash means unavailable.":"Completion and turn quality in %. UX on a 1–5 scale.";
    const max=Object.fromEntries(visible.map(k=>[k,Math.max(...rows.map(r=>r[k]??-1))]));
    $(".scores thead").innerHTML=`<tr><th scope="col" class="rank-num">#</th><th scope="col" class="entry">${groupLabels[group]}</th>${visible.map(k=>{
      const on=k===key;
      return `<th scope="col" class="${on?"rank-on":""}" ${on?'aria-sort="'+(descending?"descending":"ascending")+'"':""}><button data-sort="${k}" aria-label="Sort by ${labels[k]}">${labels[k]}<i class="sort-icon" aria-hidden="true"></i></button></th>`;
    }).join("")}</tr>`;
    let lastValue=null,rank=0;
    $(".scores tbody").innerHTML=rows.map((row,i)=>{
      const ours=row.name.startsWith("Chronicle");
      const score=row[key];
      if(score!==lastValue){lastValue=score;rank=i+1}
      const rowLabel=row.name.replace(" (RL)","").replace(" (Base)","");
      const tag=ours?"RL":row.name.endsWith("(Base)")?"Base":"";
      const cells=visible.map(k=>{
        const v=row[k],current=key===k;
        const bar=current && v!=null?`<i class="bar-value" style="--pct:${v/(isUX(k)?5:100)*100}%" aria-hidden="true"></i>`:"";
        return `<td data-metric="${k}" data-label="${labels[k]}" class="${current?"rank-on ":""}${max[k]===v?"winner":""}"><div>${bar}<span>${value(v,k)}</span></div></td>`;
      });
      return `<tr class="${ours?"our-result":""}"><td class="rank-num">${score==null?"—":rank}</td><th scope="row" class="entry">${rowLabel}${tag?` <small>${tag}</small>`:""}</th>${cells.join("")}</tr>`;
    }).join("");
    $("#finding").hidden=external;
    $("#finding").textContent=external?"":findings[group][test];
    all("[data-sort]").forEach(btn=>btn.onclick=()=>{
      descending=key!==btn.dataset.sort || !descending;
      key=btn.dataset.sort; draw();
      $('[data-sort="'+key+'"]').focus({preventScroll:true});
    });
  }
  function changeGroup(target){
    group=target.dataset.board;
    select.value="front";
    draw();
  }
  tabButtons.forEach((btn,i)=>{
    btn.onclick=()=>changeGroup(btn);
    btn.onkeydown=e=>{
      const idx={Home:0,End:2,ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3}[e.key];
      if(idx===undefined)return;
      e.preventDefault();
      changeGroup(tabButtons[idx]);
      tabButtons[idx].focus();
    };
  });
  all("[data-test]").forEach(btn=>btn.onclick=()=>{
    test=btn.dataset.test;key=columns[test][0];descending=true;
    draw();$(".score-scroll").scrollLeft=0;
  });
  select.onchange=draw;
  $("#rank-metric").onchange=e=>{key=e.target.value;descending=true;draw()};
  draw();
})();

