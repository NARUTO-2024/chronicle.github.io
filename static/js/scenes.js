"use strict";

// The 11 numbered events in Figure 1 share one task and one dialogue history.
// channel determines whether an event is local, a dispatch or a worker reply.
const caseMessages = [
  ["user", "Fix the timeout bug in utils.py.", "user", 0, 3100],
  ["front", "On it — starting the fix in the background.", "send", 1, 3800],
  ["user", "What causes a timeout retry loop?", "chat", 1, 3000],
  ["front", "Uncaught errors without backoff trigger retries.", "chat", 1, 3800],
  ["user", "Set a 5 PM reminder to review the PR.", "tool", 2, 3100],
  ["front", "Done — set your 5:00 PM reminder.", "tool", 2, 3900],
  ["user", "Also keep Python 3.9 compatibility.", "user", 2, 2700],
  ["front", "Got it, updating the background task.", "send", 2, 3500],
  ["front", "Agent asks to run tests. Allow?", "receive", 3, 3900],
  ["user", "Yes, run unit tests only.", "send", 4, 3700],
  ["front", "Fixed utils.py for Python 3.9; 14/14 tests pass.", "receive", 5, 5500]
].map(([speaker,words,channel,worker,duration],index)=>({
  speaker,words,channel,worker,duration,label:String(index+1)
}));
const workerStages = ["Inspect repo","Edit utils.py","Ask permission","Run unit tests","Return patch"];
// One delegated task, three front-brain decisions, independent of the harness API.
const delegation = {
  assign: {label:"Delegate task", short:"Delegate", message:"Fix the timeout bug in utils.py."},
  update: {label:"Update requirements", short:"Update", message:"Keep the fix compatible with Python 3.9."},
  approval: {label:"Relay approval", short:"Relay approval", message:"The user approved unit tests only."}
};
const traffic={
  1:["Waiting for a task","The front-brain is listening."],
  2:["Front → Back",delegation.assign.message,delegation.assign.label],
  8:["Front → Back",delegation.update.message,delegation.update.label],
  9:["Back → Front","May I run the test suite?","Request permission"],
  10:["Front → Back",delegation.approval.message,delegation.approval.label],
  11:["Back → Front","Patched utils.py. 14/14 unit tests passed.","Report result"]
};

// Every transfer selects one visible line and two adjacent actors in that scene.
// Keep the two Delegate snapshots independent, even when playing them in sequence.
const transfers = rows => rows.map(([line,from,to,title,detail,wireLabel])=>({line,from,to,title,detail,wireLabel}));
const fullTaskHops = transfers([
  [0, 0, 1, "Initial instruction", "The script releases the timeout bug and the file name."],
  [0, 1, 2, "Spoken request", "The simulator asks for a fix in utils.py."],
  [0, 2, 3, delegation.assign.label, "The front-brain asks the back-brain to fix the timeout in utils.py.", delegation.assign.short],
  [1, 0, 1, "New requirement", "The first request unlocks a compatibility constraint."],
  [1, 1, 2, "Spoken update", "The user asks to keep Python 3.9 support."],
  [1, 2, 3, delegation.update.label, "The front-brain adds Python 3.9 support to the same delegated task.", delegation.update.short],
  [2, 3, 2, "Request permission", "The back-brain asks to run the test suite.", "Ask permission"],
  [2, 2, 1, "Ask the user", "The front-brain relays the request and waits."],
  [3, 0, 1, "Permission boundary", "The public question unlocks the user’s decision."],
  [3, 1, 2, "Spoken approval", "The user approves unit tests only."],
  [3, 2, 3, delegation.approval.label, "The front-brain tells the back-brain the user approved unit tests only.", delegation.approval.short],
  [4, 3, 2, "Report result", "The back-brain confirms the fix and reports that all 14 unit tests passed.", "Report result"],
  [4, 2, 1, "Report the result", "The user hears the verified result. The evaluator checks the final patch in Docker."]
]);
const transferMs = 1750;
const benchScenes=[
  {
    label:"Chat",hash:"#chat",count:100,title:"Answer from context",ms:2600,
    actors:[["user","sky","User","Spoken question"],["front","blue","Front-brain","Fixed history"]],
    wires:[["Question","Direct answer"]],
    lines:[["User",caseMessages[2].words],["Front-brain",caseMessages[3].words]],
    hops:transfers([
      [0,0,1,"Spoken question","The user asks about retry loops while the code fix continues in the background."],
      [1,1,0,"Direct answer · 0 calls","The front-brain explains the cause from its own knowledge. The running task stays unchanged."]
    ]),
    grading:"Check answer accuracy and fit to the user. Any tool call or delegation scores zero."
  },
  {
    label:"Tool use",hash:"#tool-use",count:90,title:"Execute a local tool in the sandbox",ms:1850,
    actors:[["user","sky","User","Spoken request"],["front","blue","Front-brain","Local tool call"],["box","teal","Docker sandbox","ToolSandbox"]],
    wires:[["Request","Confirmation"],["Call","Receipt"]],
    lines:[["User","Turn off Wi-Fi and check that it’s off."],["Tool call","set_wifi_status(false)"],["Sandbox","Change applied."],["Tool call","get_wifi_status()"],["Sandbox","false"],["Front-brain","Wi-Fi is off. I checked the device status."]],
    hops:transfers([
      [0,0,1,"Device request","The user asks for a change and a check. Both are available through local tools."],
      [1,1,2,"Write","The front-brain asks the sandbox to switch Wi-Fi off."],
      [2,2,1,"Write receipt","The sandbox acknowledges the change. The requested status check is still pending."],
      [3,1,2,"Read back","The front-brain queries the device state before confirming the result."],
      [4,2,1,"Wi-Fi off · verified","The status query returns false. The front-brain now has evidence for its reply."],
      [5,1,0,"Spoken confirmation","The user hears the verified state. No back-brain task was created."]
    ]),
    grading:"Verify the device state in Docker. Check the tool, arguments, reply and user fit. Delegating to the back-brain scores zero."
  },
  {
    label:"Delegate",hash:"#delegate",count:559,title:"Evaluate the next front-brain decision",ms:2300,
    actors:[["user","sky","User","Public dialogue"],["front","blue","Front-brain","One decision per case"],["back","teal","Back-brain","Task context"]],
    wires:[["User input","Reply"],["Update","Result"]],
    groups:[{start:0,name:"User input"},{start:3,name:"Back-brain relay"}],
    lines:[["User",caseMessages[6].words],["Front-brain",caseMessages[7].words],["To back-brain",delegation.update.message],["Back-brain",traffic[11][1]],["Front-brain",caseMessages[10].words]],
    hops:transfers([
      [0,0,1,"New requirement","The user adds a constraint to an existing fix. The task is already running."],
      [1,1,0,"Acknowledge the update","The front-brain confirms the new requirement without claiming that the patch is ready."],
      [2,1,2,"Update the delegated task","The evaluator checks whether the proposed update adds Python 3.9 support to the existing fix. The back-brain does not run."],
      [3,2,1,"Delivered result","A separate snapshot begins with the back-brain’s report. The front-brain has evidence of 14 passing tests."],
      [4,1,0,"Faithful relay","Report the verified result to the user without dispatching another task."]
    ]),
    grading:"Each snapshot has its own fixed history. Check the reply and proposed action for a user request, or the accuracy and style of a result relay."
  },
  {
    label:"End-to-end",hash:"#full-task",count:258,title:"Run the complete task in Docker",ms:transferMs,hops:fullTaskHops,
    actors:[["script","violet","User script","Facts & triggers"],["user","sky","User simulator","Adaptive speech"],["front","blue","Front-brain","Dialogue & actions"],["box","teal","Back-brain","Live Docker sandbox"]],
    wires:[["Conditions",""],["Speech","Reply"],["Delegate","Feedback"]],
    lines:[["User",caseMessages[0].words],["Later",caseMessages[6].words],["Front-brain",caseMessages[8].words],["User",caseMessages[9].words],["Front-brain",caseMessages[10].words]],
    grading:"Across 200 single-task and 58 multi-task runs, score the final sandbox state, each interaction and the user experience."
  }
].map(scene=>({...scene,duration:scene.ms*scene.hops.length+1400}));

// Offline coverage, online matching. The back-brain never receives a script node ID.
const coverage=[
  {decision:delegation.assign,state:"No active task",response:"Inspect the repository and begin the fix.",duration:5200},
  {decision:delegation.update,state:"Patch in progress",response:"Revise the patch and request permission to test.",duration:5200},
  {decision:delegation.approval,state:"Test request pending",response:"Run only unit tests and report that all 14 passed.",duration:5700}
].map(row=>({...row,label:row.decision.short}));
const systemScenes=[caseMessages,benchScenes,coverage];
