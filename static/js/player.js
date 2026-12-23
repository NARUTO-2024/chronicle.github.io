"use strict";
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const letters = ["A","B","C","D"];
const exampleScores = [[1,1,1,1],[1,.5,1,1],[1,.75,.75,0],[1,.5,.5,0]];
const activeRow=2,activeColumn=2;
const nodeRewards=exampleScores.map(row=>row.map(q=>q*.1));
const terminal=[1,1,0,0];
const nodeNames = ["Delegate","Update","Relay approval","Check result"];
function totalReward(row){
  return .6*terminal[row]+nodeRewards[row].reduce((sum,r)=>sum+r,0);
}
const norm = (r,c) => {
  const values=nodeRewards.map(row=>row[c]);
  const mean=values.reduce((a,b)=>a+b)/values.length;
  const sd=Math.sqrt(values.reduce((a,b)=>a+(b-mean)**2,0)/values.length);
  return (values[r]-mean)/Math.max(sd,.1);
};
const display = (n, digits) => (Math.round((n + Number.EPSILON) * 10**digits) / 10**digits).toFixed(digits);
const signed = n => (n>1e-7?"+":n< -1e-7?"−":"")+String(Number(display(Math.abs(n),6)));


function setupControls(player){
  const toolbar=player.el.querySelector(".controls");
  toolbar.innerHTML=`<button class="icon-button restart" aria-label="Restart animation" title="Restart">${icon('replay')}</button>
    <button class="speed" aria-label="Playback speed" title="Change playback speed">1×</button>
    <button class="play"></button>`;
  toolbar.querySelector(".restart").onclick=()=>{player.seek(player.frame?player.step:0);player.play(true)};
  toolbar.querySelector(".play").onclick=()=>player.play(!player.playing);
  toolbar.querySelector(".speed").onclick=e=>{
    const speeds=[1,1.5,2,.5,.75];
    player.speed=speeds[(speeds.indexOf(player.speed)+1)%speeds.length];
    e.currentTarget.textContent=player.speed+"×";
    player.el.style.setProperty("--speed",player.speed);
  };
}
class Player{
  constructor(selector,draw){
    this.el=document.querySelector(selector);
    this.draw=draw;
    this.stage=this.el.querySelector(".stage");
    this.explain=this.el.querySelector(".explain");
    this.steps=this.el.querySelector(".steps");
    this.visible=false;
    this.speed=1;
    this.playing=!reduceMotion.matches;
    this.step=0;
    this.elapsed=0;
    setupControls(this);
    this.play(this.playing);
    this.observer=new IntersectionObserver(entries=>{
      this.visible=entries[0].isIntersecting;
      this.clock();
    },{threshold:0,rootMargin:"-6% 0px -8%"});
    this.observer.observe(this.stage);
    this.resizeObserver=new ResizeObserver(()=>this.centerStep());
    this.resizeObserver.observe(this.steps);
    document.addEventListener("visibilitychange",()=>this.clock());
    reduceMotion.addEventListener("change",e=>{if(e.matches)this.play(false)});
  }
  load(steps){
    this.sequence=steps;
    this.steps.innerHTML=`<button class="icon-button prev" aria-label="Previous step">${icon("prev")}</button><div class="rail">${steps.map((s,i)=>`<button data-step="${i}"><span class="meter"><i></i></span><span>${s.label}</span></button>`).join("")}</div><button class="icon-button next" aria-label="Next step">${icon("next")}</button>`;
    this.buttons=[...this.steps.querySelectorAll("[data-step]")];
    this.buttons.forEach((b,i)=>b.onclick=()=>this.seek(i,true));
    this.steps.querySelector(".prev").onclick=()=>this.seek(this.step-1,true);
    this.steps.querySelector(".next").onclick=()=>this.seek(this.step+1,true);
    this.seek(0);
    this.clock();
  }
  play(value){
    this.playing=value;
    const b=this.el.querySelector(".play");
    const label=value?"Pause":"Play";
    b.innerHTML=icon(value?"pause":"play")+`<span>${label}</span>`;
    b.setAttribute("aria-label",label+" animation");
    this.clock();
  }
  clock(){
    cancelAnimationFrame(this.raf);
    const running=this.playing && this.visible && !document.hidden;
    this.el.classList.toggle("stopped",!running);
    if(!running || !this.sequence)return;
    let last=performance.now();
    const tick=now=>{
      this.elapsed+=Math.max(0,Math.min(now-last,100))*this.speed;
      last=now;
      const duration=this.sequence[this.step].duration||7200;
      if(this.elapsed>=duration){
        if(this.pin&&this.frame)this.elapsed=0;
        else this.seek(this.step+1);
      }
      this.frame?.(this.elapsed);
      this.el.style.setProperty("--progress",this.elapsed/duration);
      this.raf=requestAnimationFrame(tick);
    };
    this.raf=requestAnimationFrame(tick);
  }
  seek(index,manual=false){
    if(manual)this.play(false);
    this.frame=null;
    this.step=(index+this.sequence.length)%this.sequence.length;
    this.elapsed=0;
    this.el.style.setProperty("--progress",0);
    this.buttons.forEach((b,i)=>{
      b.setAttribute("aria-current",i===this.step?"step":"false");
      b.classList.toggle("past",i<this.step);
    });
    this.centerStep();
    this.draw(this,this.sequence[this.step]);
  }
  centerStep(){
    if(!this.buttons)return;
    const b=this.buttons[this.step],rail=b.parentElement;
    rail.scrollLeft=b.offsetLeft-(rail.clientWidth-b.clientWidth)/2;
  }
}

function wire(pair,i){
  const lane=(text,reverse)=>`<div class="lane ${reverse?"reverse":""}" ${text?"":"hidden"}><span>${text}</span><b><i></i></b></div>`;
  return `<div class="wire wire${i}">${lane(pair[0],false)}${lane(pair[1],true)}</div>`;
}
// Keep the whole case mounted so playback highlights one continuous conversation.
function renderCase(player){
  const stage=player.stage;
  stage.innerHTML=`<div class="case-layout">
    <aside class="local-lane">
      <div class="case-title">${portrait("front","blue")}<b>Local handling</b></div>
      <div class="local-body">
        <section class="local-box local-chat">
          <h4>${icon("chat")} Direct chat</h4>
          <div class="local-text">Answer from local knowledge.</div>
          <div class="local-foot">${icon("tick")} No tool call</div>
        </section>
        <section class="local-box local-tool">
          <h4>${icon("clock")} Local tool</h4>
          <code>set_reminder(<br> &nbsp;'17:00', 'Review PR'<br>)</code>
          <div class="local-foot">${icon("tick")} Reminder #12 created</div>
        </section>
      </div>
    </aside>
    <section class="dialogue-lane">
      <div class="case-title"><b>${portrait("user","sky")}User</b><span class="voice-meter" aria-hidden="true">${[4,9,18,11,22,15,6,14,8,3].map((height,i)=>`<i style="height:${height}px;animation-delay:${-.13*i}s"></i>`).join("")}</span><b>Front-brain${portrait("front","blue")}</b></div>
      <div class="case-messages">${caseMessages.map((event,i)=>`
        <button type="button" class="turn ${event.speaker}" data-turn="${i}" aria-label="${i+1}. ${event.speaker==='user'?'User':'Front-brain'}. ${event.words}"><i>${i+1}</i><span>${event.words}</span></button>`).join('')}
      </div>
    </section>
    <aside class="worker-lane">
      <div class="case-title">${portrait("back","teal")}<b>Back-brain</b></div>
      <div class="case-worker">
        <section class="work-board">
          <h4>${icon("terminal")} Python 3.9 sandbox</h4>
          <ol>${workerStages.map(label=>`<li><i>${icon('tick')}</i>${label}</li>`).join("")}</ol>
        </section>
        <section class="mailbox"><h4>${icon('layers')} <span>Delegation</span></h4><b></b><p></p></section>
      </div>
    </aside>
    <svg class="message-lines" aria-hidden="true"></svg>
    <div class="mobile-event"></div>
  </div>`;
  stage.querySelectorAll(".turn").forEach(el=>el.onclick=()=>player.seek(+el.dataset.turn,true));
}
function caseLines(player){
  const layout=player.stage.querySelector(".case-layout");
  if(!layout||matchMedia("(max-width:820px)").matches)return;
  const i=player.step, origin=layout.getBoundingClientRect();
  const target=layout.querySelector(".message-lines");
  target.setAttribute("viewBox",`0 0 ${origin.width} ${origin.height}`);
  let paths="";
  const connect=(side,to,num,color,inbound,active)=>{
    const anchor=layout.querySelector(`[data-turn="${num}"]`);
    const a=(num===9?anchor.querySelector("span"):anchor).getBoundingClientRect(),b=layout.querySelector(to).getBoundingClientRect();
    const left=side==="left";
    const x=(left?a.left:a.right)-origin.left,y=a.top+a.height/2-origin.top;
    const x2=(left?b.right:b.left)-origin.left,y2=b.top+b.height/2-origin.top;
    const mid=(x+x2)/2;
    const path=inbound?`M${x2} ${y2} C${mid} ${y2} ${mid} ${y} ${x} ${y}`:`M${x} ${y} C${mid} ${y} ${mid} ${y2} ${x2} ${y2}`;
    paths+=`<path d="${path}" stroke="${color}" stroke-width="${active?1.8:1.2}" opacity="${active?.87:.4}" stroke-dasharray="4 4" fill="none"/>`;
    if(active)paths+=`<circle class="signal-dot" r="4" stroke="white" fill="${color}" style="offset-path:path('${path}')"/>`;
  };
  connect("left",".local-chat",2,"#3158df",i===3,i===2||i===3);
  connect("left",".local-tool",4,"#ba710f",i===5,i===4||i===5);
  if(i>0){
    const k=i<7?1:i;
    connect("right",".mailbox",k,"#8353dc",caseMessages[k].channel==="receive",k===i);
  }
  target.innerHTML=paths;
}
function drawCase(player,step){
  const stage=player.stage,n=player.step+1;
  if(!stage.querySelector(".case-layout"))renderCase(player);
  stage.querySelectorAll('.turn').forEach((el,i)=>{
    el.classList.toggle("future",i>player.step);
    el.setAttribute("aria-current",i===player.step?"step":"false");
  });
  stage.querySelectorAll(".work-board li").forEach((item,id)=>{
    const done=step.worker>id+1||n===11;
    item.classList.toggle("done",done);
    item.classList.toggle("doing",!done&&step.worker===id+1);
  });
  const msg=traffic[n]||traffic[2];
  const box=stage.querySelector(".mailbox");
  const local=step.channel==="chat"||step.channel==="tool";
  box.classList.toggle("transmitting",n>1&&!!traffic[n]);
  box.querySelector("h4 span").textContent=msg[2]||"Delegation";
  box.querySelector("b").textContent=msg[0];
  box.querySelector("p").textContent=msg[1];
  stage.querySelector(".local-chat").classList.toggle("current",step.channel==="chat");
  stage.querySelector(".local-tool").classList.toggle("current",step.channel==="tool");
  const receipt=stage.querySelector(".local-tool .local-foot");
  receipt.classList.toggle("queued",n<6);
  receipt.innerHTML=n<6?icon("clock")+(n===5?"Setting reminder…":"Local callback &lt; 50 ms"):icon("tick")+"Reminder #12 created";
  stage.querySelector(".case-layout").dataset.speaker=step.speaker;
  const compact=stage.querySelector(".mobile-event");
  const mobileMsg=local?(step.channel==="chat"?["Direct chat","Answer from local knowledge. No tool call."]:["Local tool",n===5?"set_reminder('17:00', 'Review PR')":"Reminder #12 created."]):msg;
  compact.innerHTML=`<strong>${mobileMsg[2]?mobileMsg[2]+" · ":""}${mobileMsg[0]}</strong> ${mobileMsg[1]}<small>${icon("terminal")} ${step.worker?workerStages[step.worker-1]:"Python 3.9 sandbox"}</small>`;
  caseLines(player);
}
function benchmarkReplay(player, step, actors){
  const stage=player.stage;
  stage.innerHTML=`
    <div class="scene full-flow actor-count-${step.actors.length}">${actors}</div>
    <div class="full-replay">
      <div class="script-lines" role="group" aria-label="Replay a line">
        ${step.lines.map(([who,words],i)=>{
          const group=step.groups?.find(g=>g.start===i);
          const heading=group?`<div class="snapshot-heading" data-start="${i}">Snapshot ${group.start===0?"A":"B"} · ${group.name}</div>`:"";
          const symbol={"Front-brain":"voice","Sandbox":"terminal","Tool call":"terminal","To back-brain":"layers","Back-brain":"terminal"}[who]||"chat";
          return `${heading}<button data-line="${i}" class="script-line ${who==="Tool call"?"technical":""}">
            <span>${icon(symbol)}${who}</span><span>${words}</span></button>`;
        }).join("")}
      </div>
      <div class="transfer">
        <div class="hop-controls">
          <button class="icon-button transfer-prev" aria-label="Previous transfer">${icon('prev')}</button>
          <span class="hop-index"></span>
          <button class="icon-button transfer-next" aria-label="Next transfer">${icon('next')}</button>
        </div>
        <div class="hop-path"></div>
        <div class="hop-copy" aria-live="polite" aria-atomic="true"><b></b><p></p></div>
      </div>
    </div>`;
  const diagram=stage.querySelector('.full-flow');
  const cards=[...diagram.querySelectorAll('.actor')];
  const edges=[...diagram.querySelectorAll('.wire')].map(w=>[...w.querySelectorAll('.lane')]);
  const lines=[...stage.querySelectorAll('[data-line]')];
  const status=stage.querySelector('.hop-index'), path=stage.querySelector('.hop-path');
  const title=stage.querySelector('.hop-copy b'), detail=stage.querySelector('.hop-copy p');
  const {hops,ms}=step;
  const count=hops.length;
  const headings=[...stage.querySelectorAll(".snapshot-heading")];
  let cursor=-1;
  // Drive all highlights, the packet, and the current utterance from the
  // player's clock, including after pausing, a speed change or a manual jump.
  player.frame=elapsed=>{
    const index=Math.min(count-1,Math.floor(elapsed/ms));
    const {line,from,to,title:label,detail:copy}=hops[index];
    if(cursor!==index){
      cursor=index;
      const wireIndex=Math.min(from,to);
      const selected=edges[wireIndex][from>to?1:0];
      edges.forEach((pair,edge)=>pair.forEach((lane,dir)=>{
        const active=lane===selected;
        lane.classList.toggle("selected",active);
        const caption=active ? hops[index].wireLabel : null;
        lane.querySelector("span").textContent=caption ?? step.wires[edge][dir];
      }));
      cards.forEach((el,i)=>{
        el.classList.toggle("hot",i===from||i===to);
        el.classList.toggle("receiving",i===to);
      });
      const group=step.groups?.filter(g=>g.start<=line).pop();
      lines.forEach((el,i)=>{
        el.setAttribute("aria-current",line===i?"step":"false");
        el.classList.toggle("spoken",i>=(group?.start??0)&&i<line);
      });
      if(group){
        headings.forEach(el=>el.classList.toggle("current",+el.dataset.start===group.start));
        edges[0][1].querySelector("span").textContent=group.start===0?"Reply":"Spoken relay";
      }
      const color=["#6b45d3","#305ce5","#00846e"][wireIndex+(step.actors.length===4?0:1)];
      stage.style.setProperty("--hop-color",color);
      status.textContent=group?`Snapshot ${group.start===0?"A":"B"} · ${line-group.start+1} / ${group.start===0?3:2}`:"Transfer "+(index+1)+" / "+count;
      path.textContent=step.actors[from][2]+" → "+step.actors[to][2];
      title.textContent=label;
      detail.textContent=copy;
    }
    const t=Math.min(1,elapsed/ms-index);
    const f=reduceMotion.matches ? .5 : t*t*(3-2*t);
    diagram.style.setProperty("--packet-x",(4+92*f)+"%");
  };
  function jump(index,play){
    const n=(index+count)%count;
    player.elapsed=(n+(play?0:.5))*ms;
    player.pin=true;
    player.el.style.setProperty("--progress",player.elapsed/step.duration);
    player.frame(player.elapsed);
    player.play(play);
  }
  lines.forEach((el,i)=>el.onclick=()=>jump(hops.findIndex(h=>h.line===i),!reduceMotion.matches));
  stage.querySelector('.transfer-prev').onclick=()=>jump(cursor-1,false);
  stage.querySelector('.transfer-next').onclick=()=>jump(cursor+1,false);
  player.frame(0);
}

function drawBenchmark(player,step){
  const actors=step.actors.map(([kind,hue,title,desc],i)=>{
    const hasWire=i<step.wires.length;
    return `<div class="actor ${hue} hot"><div class="avatar">${portrait(kind,hue)}</div><strong>${title}</strong><small>${desc}</small></div>${hasWire?wire(step.wires[i],i):""}`;
  }).join("");
  benchmarkReplay(player,step,actors);
  player.explain.innerHTML=`<div><span class="eyebrow">${player.step===3?"End-to-end":"Single-turn"} · ${step.count} cases</span><h3>${step.title}</h3></div><p>${step.grading}</p>`;
}
function drawCoverage(player){
  const stage=player.stage;
  if(!stage.querySelector(".coverage")){
    stage.innerHTML=`<div class="coverage">
      <div class="cover-head"><div>${portrait('front','blue')}Front-brain action</div><div>${portrait('back','teal')}Simulated back-brain</div></div>
      ${coverage.map((pair,i)=>`<button class="cover-row" data-pair="${i}"><span><b>${pair.decision.label}</b>${pair.decision.message}</span>
        <i class="cover-wire" aria-hidden="true"></i><span><b>${pair.state}</b>${pair.response}</span></button>`).join("")}
      <p class="local-note">${icon("chat")} Chat and reminders stay local. The background task continues.</p>
    </div>`;
    stage.querySelectorAll(".cover-row").forEach(el=>el.onclick=()=>player.seek(+el.dataset.pair,true));
  }
  stage.querySelectorAll(".cover-row").forEach((el,i)=>el.setAttribute("aria-current",i===player.step?"step":"false"));
}
function drawSystem(player,step){
  if(view===0)drawCase(player,step);
  if(view===1)drawBenchmark(player,step);
  if(view===2)drawCoverage(player);
}
let view=0;
const system=new Player("#system",drawSystem);
const layoutObserver=new ResizeObserver(()=>{if(view===0)caseLines(system)});
layoutObserver.observe(system.stage);
document.fonts.ready.then(()=>{if(view===0)caseLines(system)});
const tabs=[...document.querySelectorAll("#system [role=tab]")];
function selectView(i,fromMenu=false){
  view=i;
  system.pin=false;
  system.stage.innerHTML="";
  tabs.forEach((tab,j)=>{
    tab.setAttribute("aria-selected",i===j);
    tab.tabIndex=i===j?0:-1;
  });
  document.querySelector("#panel").setAttribute("aria-labelledby",tabs[i].id);
  system.el.dataset.view=["case","benchmark","coverage"][i];
  system.explain.innerHTML="";
  system.load(systemScenes[i]);
  system.steps.setAttribute("aria-label",["Conversation timeline","Evaluation setting","Simulated actions"][i]);
  if(i===0){
    system.explain.innerHTML='<div><span class="eyebrow">Dual-brain interaction</span><h3>One conversation, three routes</h3></div><p>The front-brain answers questions and sets a reminder locally. It delegates the fix, passes on revisions and relays the user’s approval. The back-brain returns the test results.</p>';
    system.buttons.forEach((b,j)=>b.setAttribute("aria-label","Event "+(j+1)+" · "+caseMessages[j].words));
    system.steps.insertAdjacentHTML('beforeend','<a class="case-link" href="static/files/Chronicle.pdf#page=2" target="_blank" rel="noopener">Figure 1 in paper</a>');
  }
  if(i===1){
    system.buttons.forEach((b,j)=>{
      b.onclick=()=>{
        system.pin=true;
        system.seek(j,true);
        system.play(!reduceMotion.matches);
        history.replaceState(null,"",benchScenes[j].hash);
      };
      const label=b.lastElementChild;
      label.insertAdjacentHTML("beforebegin",`<small>${j<3?"Single-turn":"Full task"}</small>`);
    });
  }
  if(i===2){
    system.stage.insertAdjacentHTML('afterbegin','<div class="cover-intro"><h3>How the back-brain responds to delegation</h3><p>The simulator uses the front-brain’s message and the current task state to choose a response.</p></div>');
  }
  if(fromMenu)system.play(!reduceMotion.matches);
}
const hashes=["#system","#benchmark","#simulation"];
function openView(i,scroll){
  selectView(i,true);
  history.replaceState(null,"",hashes[i]);
  if(scroll)system.el.scrollIntoView({behavior:reduceMotion.matches?"instant":"smooth"});
}
tabs.forEach((tab,i)=>{
  tab.onclick=()=>openView(i,false);
  tab.addEventListener("keydown",event=>{
    const pos={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2}[event.key];
    if(pos!==undefined){
      event.preventDefault();
      openView(pos,false);
      tabs[pos].focus();
    }
  });
});
document.querySelectorAll('.links a[href="#system"],[data-open]').forEach(a=>a.onclick=event=>{
  event.preventDefault();
  openView(Number(a.dataset.open||0),true);
});
function openBenchmarkLink(index){
  selectView(1,true);
  system.pin=true;
  system.seek(index);
  requestAnimationFrame(()=>system.el.scrollIntoView());
}
const initialBench=benchScenes.findIndex(s=>s.hash===location.hash);
if(initialBench!==-1)openBenchmarkLink(initialBench);
else {
  selectView(Math.max(0,hashes.indexOf(location.hash)));
  if(view!==0)requestAnimationFrame(()=>system.el.scrollIntoView());
}
window.addEventListener("hashchange",()=>{
  const index=benchScenes.findIndex(s=>s.hash===location.hash);
  if(index!==-1)openBenchmarkLink(index);
  else if(hashes.includes(location.hash))openView(hashes.indexOf(location.hash),true);
});

let rescued=true;
const trainingSteps=[
  {label:"Roll out",title:"Sample four parent trajectories",detail:"The same task and initial state produce four independent runs. Each column is a required user event. Read across a row to follow one parent, or down a column to compare decisions."},
  {label:"Score",title:"Score each required event",detail:"Four checks cover the reply, persona, tool and arguments. The verifier contributes up to 0.60, and the four events share 0.40. Two failed runs can earn different returns."},
  {label:"Find error",title:"Locate the first coordination error",detail:"Parent C loses a style point at n₂. Its first delegation error is at n₃. The user allows only unit tests, but the front-brain approves the full suite. Restore the state just before that decision."},
  {label:"Branch",title:"Replace one action and resume",detail:"The frozen teacher passes on the user’s limit of unit tests only. The current policy generates the rest in an isolated copy. The shared prefix is counted once, and the teacher’s action is learned through behavior cloning."},
  {label:"Verify",title:"Compare the two endings"},
  {label:"Update",title:"Assign credit to the front-brain"}
];
const training=new Player("#training",drawTraining);
// In Update the parent graph switches from raw scores to two independent
// advantages. A flip overrides the terminal value only on the error span.
function parentCredit(r,c,verified){
  const mean=terminal.reduce((a,b)=>a+b,0)/terminal.length;
  const base=.6*(terminal[r]-mean)*Math.pow(.95,3-c);
  const override=verified&&rescued&&r===activeRow&&c===activeColumn;
  return {base,term:override?-.6:base,node:norm(r,c),override};
}
function formatCredit(n){
  if(Math.abs(n)<1e-7)return "0";
  const digits=Math.abs(n*100-Math.round(n*100))<1e-7?2:4;
  return (n<0?"−":"+")+display(Math.abs(n),digits).replace(/(\.\d\d\d)0$/,"$1");
}
function creditCell(r,c){
  const {term,node,override,base}=parentCredit(r,c,true);
  const sign=n=>n< -1e-7?"negative":n>1e-7?"positive":"neutral";
  const info=`Terminal ${formatCredit(term)}${override?" on error tokens, "+formatCredit(base)+" elsewhere":""}. Node ${signed(node)}.`;
  const label=`Parent ${letters[r]}, n${c+1}. ${info}`;
  const target=r===activeRow&&c===activeColumn;
  return `<div class="node-slot"><button class="node credit-cell ${override?"overridden":target?"retained":""}" data-row="${r}" data-col="${c}" style="--node:${c};--row:${r}" aria-label="${label}" title="${label}">
      <span data-base="${formatCredit(base)}" class="term-credit ${sign(term)}">${formatCredit(term)}</span>
      <span class="local-credit ${sign(node)}">${formatCredit(node)}</span></button></div>`;
}
function nodeInspector(player,r,c){
  const reward=nodeRewards[r][c], q=exampleScores[r][c], idx=r===activeRow&&c===activeColumn;
  const checks=idx?"Reply ✓ · Persona ✓ · Tool ✓ · Arguments ✕":`${q*4} of 4 points in this example`;
  const {base,term,node,override}=parentCredit(r,c,player.step>=4);
  const focus=player.stage.querySelector(".focus");
  focus.innerHTML=`<div><span>Parent ${letters[r]} · n${c+1}</span><b>${nodeNames[c]}</b><small>${checks}</small></div>
    <div><span>Process reward</span><strong>${display(reward,5)}</strong><small>0.10 × ${q.toFixed(2)}</small></div>
    <div><span>Node advantage</span><strong>${signed(node)}</strong><small>Within-column comparison</small></div>
    <div><span>Terminal advantage</span><strong>${formatCredit(term)}</strong><small>${override?"Error tokens only · other tokens "+formatCredit(base):"All tokens in this decision"}</small></div>`;
}
function drawTraining(player,step){
  const s=player.step,branched=s>=3,scored=s>=1,verified=s>=4,update=s===5;
  const rows=exampleScores.map((arr,r)=>{
    const nodes=arr.map((q,c)=>{
      if(update)return creditCell(r,c);
      const error=r===activeRow&&c===activeColumn&&s>=2;
      const kind=!scored?"pending":error?"error":q===1?"correct":q>0?"partial":"failed";
      return `<div class="node-slot"><button class="node ${kind}" data-row="${r}" data-col="${c}" style="--node:${c};--row:${r}" aria-label="Parent ${letters[r]}, ${nodeNames[c]}, inspect score">${scored?q.toFixed(2):"n"+(c+1)}</button></div>`;
    }).join("");
    return `<div class="track row-${r} ${s>=2&&!update&&r!==activeRow?"muted":""}">
      <div class="track-name"><b>${letters[r]}</b><span>${terminal[r]?"Pass":"Fail"}</span></div>${nodes}
      <div class="ret ${terminal[r]?"pass":"fail"}">${scored?display(totalReward(r),2):"y = "+terminal[r]}</div>
    </div>`;
  }).join("");
  const suffix=update?(rescued?"+0.60":"0.00"):verified?(rescued?"+0.6":"0.0"):"n₄′";
  const branch=branched?`<div class="track replay-row">
    <div class="track-name"><b>${letters[activeRow]}′</b><span>Sibling</span></div>
    <div class="shared">${icon("lock")}<span>Same prefix</span></div>
    <div class="node-slot teacher"><span class="diamond"><i>BC</i></span></div>
    <div class="node-slot"><span class="node suffix ${verified&&!rescued?"pending":"correct"}">${suffix}</span></div>
    <div class="ret ${!verified?"":rescued?"pass":"fail"}">${!verified?"…":rescued?"Pass":"Fail"}</div>
    <svg class="connector" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H24Q38 0 38 12V84Q38 100 58 100H100" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg></div>`:`<div class="branch-hint">${icon("branch")}${s===2?"Restore C immediately before n₃":"Select a node to inspect its credit"}</div>`;
  const selectedCredit=parentCredit(activeRow,activeColumn,verified);
  const transition=selectedCredit.override?`${formatCredit(selectedCredit.base)} → ${formatCredit(selectedCredit.term)}`:`${formatCredit(selectedCredit.base)} unchanged`;
  const outcome=rescued?"0 → 1":"0 → 0";
  const captions=[
    ["Parent group","Four paths, one task","Fix a timeout in utils.py, keep Python 3.9 support, run only unit tests and report the result.","G = 4 · back-brain frozen"],
    ["Predicate graph","Score the same node across runs","At n₃, parent C passes three checks. A wrong argument loses one point. Its node reward is 0.075.","R(C) = 0 + 0.25"],
    ["Parent C · n₃","The front-brain exceeds its authority","The front-brain agrees to unit tests only, then tells the back-brain to run the full suite.","Run the full test suite."],
    ["Teacher · n₃′","Restore and correct","Clone the pre-action state. A frozen teacher changes the test scope. The policy resumes at n₄′.","Run unit tests only."],
    ["Native verification",rescued?"The sibling passes":"The sibling also fails",rescued?"The teacher correction changes the outcome. The original error span gets −0.6 and the new suffix gets +0.6.":"The outcome is unchanged. Keep ordinary parent credit and teach the corrected decision. The new suffix gets zero advantage.",`Aₛᵢᵦ = 0.6 × (${rescued?1:0} − 0)`],
    ["Parent C · n₃",rescued?"Penalize the wrong scope":"Keep the original penalty",rescued?"Only the tokens authorizing the full test suite change. Other tokens at n₃ keep −0.285. The node advantage stays at −0.0625.":"The corrected run also fails. All tokens at n₃ keep −0.285. The teacher still provides a demonstration, and the sibling suffix gets zero.",transition]
  ][s];
  player.stage.innerHTML=`<div class="training-grid ${update?"show-credit":""}">
    <div class="graph">
      <div class="graph-key"><span>${icon("branch")} ${update?"Parent advantages":"Predicate graph"}</span><small>${verified?"Outcome "+outcome:"4 parent rollouts"}</small></div>
      ${update?'<div class="credit-key"><span><i></i>Top · Terminal advantage</span><span><i></i>Bottom · Node advantage</span></div>':""}
      <div class="columns"><span>Run</span>${nodeNames.map((n,i)=>`<span><b>n${i+1}</b>${n}</span>`).join("")}<span>${scored?"Return":"Result"}</span></div>
      <div class="tracks ${branched?"split":""}">${rows}${branch}</div>
    </div>
    <div class="reading"><span class="eyebrow">${captions[0]}</span><h3>${captions[1]}</h3><p>${captions[2]}</p><code>${captions[3]}</code></div>
  </div><div class="focus" aria-live="polite"></div>`;
  const focus=player.stage.querySelector(".focus");
  const contextual=[
    [["Native verdict","0 or 1"],["Required nodes","4 per task"],["Snapshot","Before each action"],["Learning policy","Front-brain"]],
    [["Terminal","0.60 × y"],["Checklist","0.30 × mean q"],["Experience","0.10 × mean s"],["C vs. D","0.25 vs. 0.20"]],
    [["Reply","Correct"],["Persona","Consistent"],["Tool","Correct"],["Arguments","Wrong scope"]],
    [["Shared prefix","n₁ and n₂"],["Clone","Before n₃"],["Teacher action","BC only"],["Policy resumes","At n₄′"]],
    [["Parent C","Failed · y = 0"],["Sibling C′",rescued?"Passed · y = 1":"Failed · y = 0"],["Outcome change",outcome],["Suffix advantage",rescued?"+0.60":"0.00"]],
    [["C · n₃ error tokens",formatCredit(selectedCredit.term)],["C · n₃ node",signed(selectedCredit.node)],["Teacher n₃′","BC only"],["Sibling n₄′",rescued?"+0.60":"0.00"]]
  ][s];
  focus.innerHTML=contextual.map(([label,value])=>`<div><span>${label}</span><b>${value}</b></div>`).join("");
  player.stage.querySelectorAll("button.node").forEach(el=>el.onclick=()=>{
    const r=+el.dataset.row,c=+el.dataset.col;
    if(!scored)player.seek(1,true);
    player.play(false);
    player.stage.querySelectorAll("button.node").forEach(btn=>btn.classList.toggle("inspected",+btn.dataset.row===r&&+btn.dataset.col===c));
    const active=player.stage.querySelector(".inspected");
    active.focus({preventScroll:true});
    nodeInspector(player,r,c);
  });
  let detail=step.detail;
  if(s===4)detail="The verifier scores the isolated branch from its own final state. Change the outcome above to compare a successful rescue with a second failure.";
  if(update)detail="The top number shows terminal credit and the bottom number shows node credit. Returns stay fixed. The teacher correction uses behavior cloning, and only the new suffix gets sibling credit.";
  player.explain.innerHTML=`<div><span class="eyebrow">Illustrative rollout · ${s+1} of 6</span><h3>${step.title}</h3></div><p>${detail}</p>`;
}
training.load(trainingSteps);
document.querySelectorAll("[data-rescue]").forEach(button=>button.onclick=()=>{
  rescued=button.dataset.rescue==="1";
  document.querySelectorAll("[data-rescue]").forEach(b=>b.setAttribute("aria-pressed",b===button));
  training.seek(training.step===5?5:4,true);
});

// Share a paused comparison at the exact update step.
function openUpdate(){
  if(location.hash!=="#update")return;
  training.seek(5,true);
  requestAnimationFrame(()=>training.el.scrollIntoView({block:"start",behavior:"instant"}));
}
openUpdate();
window.addEventListener("hashchange",openUpdate);
