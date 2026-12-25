const fs=require('fs'),vm=require('vm'),assert=require('assert').strict
let src=fs.readFileSync(__dirname+"/../index.html","utf8").split("<script>")[1].split("</script>")[0]
let elements={}
let stub=()=>({setAttribute(k,v){this[k]=v},open:false,hidden:false,value:'',innerHTML:'',style:{},querySelector:()=>({focus(){}}),focus(){},scrollIntoView(){},querySelectorAll:()=>[],classList:{toggle(){},add(){},remove(){}},addEventListener(t,fn){this[t]=fn},getBoundingClientRect(){return {top:0}},showModal(){this.open=true},close(){this.open=false}})
let document={querySelector(q){if(['#plane','#canvas','#aid'].includes(q))return null;return elements[q]??=stub()},querySelectorAll:()=>[],addEventListener(type,fn){document[type]=fn}}
let queued
document.documentElement={clientWidth:360}
let context={assert,document,window:{scrollBy(){},scrollTo(){},innerHeight:650,addEventListener(k,f){this[k]=f}},console,Date,clearInterval,performance,setTimeout(fn){queued=fn;return 1},clearTimeout(){queued=null},flush(){if(queued){let next=queued;queued=null;next()}}}
context.exportCase=(a,b)=>{assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(fs.readFileSync(__dirname+'/../examples/listening-study.json','utf8')));assert.equal(fs.readFileSync(__dirname+'/../examples/listening-brief.txt','utf8'),b)}
context.readCase=()=>fs.readFileSync(__dirname+'/../examples/listening-study.json','utf8')
let testCode=`
const q='How did you feel while listening?'
const refs=['Opening','Ending','Overall']
const ex={ctx:'audio',goal:['v','a'],measure:'direct',prompt:q,person:'Listeners',time:'after',exposure:'memory',unit:'parts',parts:refs.join(', '),cue:'pause',cueText:'Take a moment to recall the music.',expression:['skip'],representation:'sliders',scale:'five',initial:'unset',anchorStyle:'text',device:'touch',moves:['drag'],layout:'separate',orientation:'horizontal',feedback:'review',revision:'before',ratingHistory:'reviewed',retention:'raw',transform:[],access:'research',privacy:'Keep the rehearsal free of identifying details.'}
loadStudy({n:'One track, three reports',obs:'Compare the listener’s own valence and arousal during the opening and ending of one track. Let the track play uninterrupted. Afterwards, ask about each part and then about the track as a whole. Treat the overall ratings as a separate report.',tasks:[ex]})
assert.equal(completed(),true)
const toSave=studyExport()
exportCase(toSave,report())
const reimported=JSON.parse(readCase())
study=parseStudy(reimported)
assert.equal(completed(),true)
assert.deepEqual(studyExport(),reimported)
assert.equal(active().ratingHistory,'reviewed')
assert.equal(toSave.brief[0].decisions[9].question,'What information should be recorded?')
assert.equal(study.tasks[0].prompt,q);assert.equal(toSave.brief[0].decisions.length,10)
assert.equal(study.tasks[0].visuals.length,0)
assert.deepEqual(references(study.tasks[0]),refs)
const vals=[[2,4],[5,2],[3,3]]
const press=(pv,val='')=>modal.click({target:{closest(){return {dataset:{pv,val}}}}})
const pair=(v,a)=>[{name:'Valence',value:v},{name:'Arousal',value:a}]
const assertNoHistory=record=>{
 assert(!Object.hasOwn(record,'initialRatings'))
 assert(!Object.hasOwn(record,'revisions'))
}
startPreview()
for(let i=0;i<3;i++){
 const html=modal.innerHTML
 assert.equal(demo.n,i)
 assert.equal(answer.current,refs[i])
 assert(html.includes(refs[i]+' · '+(i+1)+' of 3'))
 for(const term of [q,'Take a moment to recall the music.','Prefer not to answer','Review answer','Low activation','High activation','Pleasant','Unpleasant'])assert(html.includes(term),term)
 assert.equal(html.split('aria-valuetext="Unset"').length-1,2)
 assert.equal(html.split('type="range" min="1" max="5"').length-1,2)
 assert.deepEqual(answer.vals,{})
 assert.throws(()=>makeAnswer(active(),'',()=>''),/Choose each rating/)
 assert.equal(makeAnswer(active(),'Declined',()=>'').ratings,undefined)
 recordPoint('d0',vals[i][0])
 assert.throws(()=>makeAnswer(active(),'',()=>''),/Choose each rating/)
 recordPoint('d1',1)
 press('answer')
 assert(!!answer.pending)
 assert.equal(demo.log.length,i)
 assert($('#reviewpane').innerHTML.includes('Does this response reflect how you felt?'))
 // Going back without a change must not create another version.
 press('edit')
 press('answer')
 if(i===0){
  press('edit')
  recordPoint('d1',2)
  recordPoint('d1',3)
  press('answer')
  press('edit')
  press('answer')
 }
 press('edit')
 recordPoint('d1',vals[i][1])
 press('answer')
 assert.deepEqual(answer.pending.ratings.map(x=>x.value),vals[i])
 press('confirm')
}
assert.equal(demo.log.length,3)
assert(modal.innerHTML.includes('Example records'))
assert.deepEqual(demo.log.map(x=>x.reference),refs)
assert.deepEqual(demo.log.map(x=>x.ratings.map(y=>y.value)),vals)
// Only changes between reviewed answers count, not slider movements.
assert.deepEqual(demo.log.map(r=>r.initialRatings),[pair(2,1),pair(5,1),pair(3,1)])
assert.deepEqual(demo.log.map(r=>r.revisions),[[pair(2,3),pair(2,4)],[pair(5,2)],[pair(3,3)]])
for(const rec of demo.log){
 assert.deepEqual(rec.ratings.map(x=>x.name),['Valence','Arousal'])
 assert.deepEqual(rec.ratings.map(x=>x.anchors),[['Unpleasant','Pleasant'],['Low activation','High activation']])
 assert.equal(rec.perspective,'own feeling')
 assert.equal(rec.phase,'After the event')
 assert(!rec.plannedAnalysis)
}
console.log(JSON.stringify(demo.log))
clearDemo()
startPreview()
for(const ref of refs){
 if(ref==='Opening'){
  recordPoint('d0',2);recordPoint('d1',3);press('answer')
  press('edit');recordPoint('d1',4);press('answer')
  press('edit')
 }
 press('omit','skip')
 assert.equal(answer.pending.reference,ref)
 assert.equal(answer.pending.status,'Declined')
 assert(!answer.pending.ratings)
 press('confirm')
}
assert.equal(demo.log.length,3)
for(const r of demo.log){
 assert.equal(r.status,'Declined')
 assert(!r.ratings)
 assertNoHistory(r)
}
clearDemo()
// An explicit final-only design and a legacy design without the setting
// must both keep only confirmed ratings.
for(const legacy of [false,true]){
 const payload=JSON.parse(readCase())
 if(legacy)delete payload.study.tasks[0].ratingHistory
 else payload.study.tasks[0].ratingHistory='final'
 study=parseStudy(payload)
 assert.equal(active().ratingHistory,'final')
 startPreview()
 recordPoint('d0',3);recordPoint('d1',4);press('answer')
 press('edit');recordPoint('d0',2);press('answer');press('confirm')
 assert.deepEqual(demo.log[0].ratings.map(r=>r.value),[2,4])
 assertNoHistory(demo.log[0])
 clearDemo()
}
console.log('All tests passed')
`
vm.runInNewContext(src+'\n;'+testCode,context)
