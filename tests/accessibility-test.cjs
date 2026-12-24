// Exercise the app without a browser. Real focus, speech and touch still need manual tests.
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const read=file=>fs.readFileSync(path.resolve(__dirname,file),'utf8')
const source=read(process.argv[2] ? path.resolve(process.argv[2]) : '../index.html').split('<script>')[1].split('</script>')[0]
const elements=new Map()
function stub(){
 return {open:false,hidden:false,innerHTML:'',value:'',style:{},classList:{toggle(){},add(){},remove(){}},
  getBoundingClientRect(){return {top:0}},focus(){document.activeElement=this},scrollIntoView(){},
  setAttribute(k,v){this[k]=v},addEventListener(k,f){this[k]=f},
  querySelector(q){return document.querySelector(q)},querySelectorAll(){return []},
  showModal(){this.open=true},close(){this.open=false}}
}
const document={
 ...stub(),documentElement:{clientWidth:320},querySelector(q){
  if(['#plane','#canvas','#aid'].includes(q))return null
  if(!elements.has(q))elements.set(q,stub())
  return elements.get(q)
 }}
const context={assert,console,document,window:{scrollBy(){},scrollTo(){},innerHeight:650,addEventListener(){}},
 Date,clearInterval,performance,setTimeout(){},clearTimeout(){},
 examples:['listening-study','photo-diary'].map(n=>read('../examples/'+n+'.json'))}
function check(){
 let count=0
 function verifyTask(t,j){
  const before=JSON.stringify(t)
  assert.equal(steps.length,10)
  const brief=accessBrief(t,j),text=accessText(t,j)
  assert.equal(brief.split('aria-label="Revisit ').length-1,10)
  assert(brief.includes('Save checks as text for task '+(j+1)))
  for(const [i,name] of steps.entries()){
   const [q,h]=accessCheck(t,i)
   assert(q.endsWith('?')&&h.length>35)
   assert(accessStep(t,i,true).includes(' open>'))
   assert(!accessStep(t,i,false).includes(' open>'))
   assert(brief.includes('aria-label="Revisit '+name+', task '+(j+1)+'"'))
   assert(brief.includes(esc(q))&&brief.includes(esc(h)))
   assert(text.includes([(i+1)+'. '+name,q,h].join('\n')))
   assert(!text.includes('undefined'))
  }
  assert.equal(JSON.stringify(t),before)
  count++
 }
 verifyTask(task(),0)
 for(const c of [...studies,...cases]){
  loadStudy(c)
  study.tasks.forEach(verifyTask)
 }
 for(const s of examples){
  study=parseStudy(JSON.parse(s))
  study.tasks.forEach(verifyTask)
 }
 assert.equal(cases.length,24)
 study=parseStudy(JSON.parse(examples[0]))
 move(10,0)
 const t=active()
 assert(main.innerHTML.includes('aria-label="Edit Timing, task 1"'))
 assert(main.innerHTML.includes('Accessibility checks for task 1'))
 assert.match(accessCheck(t,0)[0],/listeners/)
 assert.match(accessCheck(t,3)[0],/which part/)
 assert.match(accessCheck(t,7)[0],/without dragging/)
 assert.match(accessCheck(t,9)[0],/revised rating/)
 for(const [i,patch] of [[0,{ctx:'photo'}],[2,{time:'during'}],[3,{unit:'trace'}],[4,{cue:'vocab'}],[5,{expression:['skip','recall']}],[7,{representation:'buttons',moves:['tap']}],[9,{ratingHistory:'final'}]]){
  assert.notDeepEqual(accessCheck(t,i),accessCheck({...t,...patch},i))
 }
 move(7)
 assert(main.innerHTML.includes('id="accessStep"'))
 $('#accessStep').open=true
 draw(false)
 assert(main.innerHTML.includes('id="accessStep" open'))
 move(8)
 assert(!main.innerHTML.includes('id="accessStep" open'))
 move(10)
 assert.deepEqual(studyExport(),JSON.parse(examples[0]))
 startPreview()
 assert.equal(document.activeElement,$('#previewPrompt'))
 assert(!modal.innerHTML.includes('Accessibility check'))
 assert(modal.innerHTML.includes('currentPassage previewPrompt'))
 assert(modal.innerHTML.includes('aria-describedby="start_d0 ends_d0 ratingKeys"'))
 assert(modal.innerHTML.includes('1 means “Unpleasant”. 5 means “Pleasant”.'))
 assert(modal.innerHTML.includes('1 means “Low activation”. 5 means “High activation”.'))
 assert.equal(modal.innerHTML.split('No rating selected. The slider starts at 3.').length-1,2)
 assert.equal(modal.innerHTML.split('>Not rated</output>').length-1,2)
 const inputs=['d0','d1'].map(key=>({dataset:{key},value:'3',isConnected:true,closest(){return null},focus(){document.activeElement=this}}))
 modal.querySelectorAll=q=>q==='input[type=range]'?inputs:[]
 wire(t)
 assert.deepEqual(answer.vals,{})
 inputs[0].onkeydown({key:'Enter',preventDefault(){}})
 inputs[1].onkeydown({key:' ',preventDefault(){}})
 assert.deepEqual(answer.vals,{d0:3,d1:3})
 assert.equal($('#start_d0').textContent,'Rating selected.')
 assert.equal($('#start_d1').textContent,'Rating selected.')
 lastPreviewControl=inputs[1]
 const press=pv=>modal.click({target:{closest(){return {dataset:{pv}}}}})
 press('answer')
 assert.equal(document.activeElement,$('#reviewpane').querySelector('h3'))
 assert($('#reviewpane').innerHTML.includes('Opening. Valence 3. Arousal 3'))
 press('edit')
 assert.equal(document.activeElement,inputs[1])
 recordPoint('d1',4)
 press('answer')
 press('confirm')
 assert.equal(answer.current,'Ending')
 assert.equal(document.activeElement,$('#previewPrompt'))
 assert.deepEqual(studyExport(),JSON.parse(examples[0]))
 clearDemo()
 loadStudy(studies.find(s=>s.n==='Tired and satisfied'))
 startPreview()
 for(const n of ['Tiredness','Satisfaction']){
  assert(modal.innerHTML.includes('role="group" aria-label="'+n+'"'))
  for(let i=1;i<=5;i++)assert(modal.innerHTML.includes('aria-label="'+n+' '+i+'"'))
 }
 assert(grid(task({goal:['v','a'],representation:'matrix'})).includes('aria-label="Valence 1, Arousal 5"'))
 console.log('Passed ten checks for each of '+count+' tasks including the empty draft, '+cases.length+' cases, '+studies.length+' presets and '+examples.length+' study files. Keyboard handlers, scale labels and revision state passed.')
}
vm.runInNewContext(source+'\n;('+check.toString()+')()',context)
