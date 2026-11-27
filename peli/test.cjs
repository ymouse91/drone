const assert=require('node:assert/strict'),path=require('path');
const M=require('./model.js'),pack=require('../raportit_01-24.json'),independent=require('../scripts/report-validator.cjs');
let count=0;
for(const card of pack.reports){
 M.assertReport(card);const solver=independent(card),state=M.create(card);
 card.tasks.forEach((task,index)=>{
  const expected=[[task.target,task.kind==='disappearance'?task.removedMarkerId:task.kind==='skull'?task.wrongClueId:null]];
  assert.deepEqual(solver.solve(task),expected);
  const guess={...M.freshSearch(),phase:'ended',selected:task.target,marker:task.removedMarkerId??null,wrongClue:task.wrongClueId??null,outcome:'solved'};
  assert(M.correct(card,task,guess));state.searches[index]=guess;
  const wrong=Array.from({length:120},(_,i)=>i).find(i=>i!==task.target&&M.validTarget(card,i,guess.marker));
  assert(!M.correct(card,task,{...guess,selected:wrong}));
  for(const blocked of [...card.blocks,...(card.portals||[])])assert(!M.validTarget(card,blocked));
  if(task.kind==='disappearance'){
   assert(!M.correct(card,task,{...guess,marker:null}));assert(!M.validTarget(card,task.removedMarkerId,task.removedMarkerId));
   assert(!M.correct(card,task,{...guess,selected:task.removedMarkerId}));
  }
  if(task.kind==='skull')assert(!M.correct(card,task,{...guess,wrongClue:task.clueIds.find(n=>n!==task.wrongClueId)}));
  count++;
 });
 state.index=5;assert.deepEqual(M.restore(JSON.parse(JSON.stringify(state))),state);
 const damaged=structuredClone(state);damaged.searches[5].selected=-1;assert.equal(M.restore(damaged).searches[5].phase,'ready');
}
const invalid=structuredClone(pack.reports[0]);invalid.tasks[0].target=invalid.tasks[1].target;assert.throws(()=>M.assertReport(invalid));
assert.throws(()=>M.restore({version:0}));
console.log(`PASS: ${pack.reports.length} reports / ${count} unique searches; correct and incorrect answers; forbidden cells; special answers; save restoration.`);
