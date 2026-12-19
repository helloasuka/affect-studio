// Run with Node. Exercise the inline application without loading media or writing responses.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const html = fs.readFileSync(process.argv[2] || __dirname + '/../index.html', 'utf8')
const source = html.split('<script>')[1].split('</script>')[0]

const stub = () => ({
  innerHTML: '', value: '', textContent: '', hidden: false, style: {},
  classList: {toggle(){}, add(){}, remove(){}},
  focus(){}, setAttribute(){}, scrollIntoView(){}, getBoundingClientRect(){return {top: 0}},
  querySelectorAll(){return []}, querySelector(){return {focus(){}}},
  addEventListener(type, fn){this['on' + type] = fn},
  showModal(){this.open = true}, close(){this.open = false}
})
const nodes = {'#modal': stub()}
// Replacing the dialog also replaces its inputs, notice and review pane.
let dialog = ''
Object.defineProperty(nodes['#modal'], 'innerHTML', {
  get(){return dialog},
  set(value){
    dialog = value
    for (const id of ['#reviewpane','#suggestionNotice','#finalWord','#labelError','#otherWord','#measures','.pv'])
      delete nodes[id]
  }
})
const document = {
  documentElement: {clientWidth: 360},
  querySelector(selector){
    if (['#canvas','#plane','#aid'].includes(selector)) return null
    if (selector === '#suggestionNotice' && !dialog.includes('id="suggestionNotice"')) return null
    return nodes[selector] ??= stub()
  },
  querySelectorAll(){return []}, addEventListener(){}
}
const context = {assert, document, console, clearInterval, setTimeout, clearTimeout, performance,
  window:{scrollTo(){}, scrollBy(){}, addEventListener(){}, innerHeight: 640}}

function scenarios(){
  const example = studies.find(c => c.n === 'When to suggest a word')
  assert.ok(example)
  const press = (pv, val) => modal.onclick({target:{closest:()=>({dataset:{pv, val}})}})
  const notice = () => $('#suggestionNotice')?.innerHTML || ''
  const preview = () => [modal.innerHTML, notice(), $('#reviewpane').innerHTML].join(' ')
  const rate = () => {recordPoint('d0', 4); recordPoint('d1', 2)}
  const checkRatings = r => assert.deepEqual(r.ratings.map(a => [a.name, a.value]), [['Valence',4],['Arousal',2]])
  const roundTrip = () => {
    const saved = JSON.stringify(studyExport())
    study = parseStudy(JSON.parse(saved))
    assert.deepEqual(studyExport(), JSON.parse(saved))
    assert.ok(completed())
  }
  const setup = (timing, feedback='review') => {
    clearDemo()
    loadStudy(example)
    move(8)
    choose('labelTiming', timing)
    choose('feedback', feedback)
    roundTrip()
    startPreview()
  }
  loadStudy(example)
  assert.equal(active().labelTiming, 'after')
  assert.equal(active().labelSuggestion, 'calm')
  assert.match(report(), /introspection/i)
  assert.match(report(), /Comparing labels/)
  roundTrip()
  startPreview()

  // The participant can review and change the first report before seeing any suggestion.
  assert.doesNotMatch(preview(), /\bcalm\b/i)
  recordPoint('d0', 4)
  press('answer')
  assert.match($('#fail').textContent, /rating/i)
  recordPoint('d1', 1)
  press('answer')
  assert.doesNotMatch(preview(), /\bcalm\b/i)
  press('edit')
  recordPoint('d1', 2)
  press('answer')
  assert.doesNotMatch(preview(), /\bcalm\b/i)
  press('confirm')
  assert.match($('#reviewpane').innerHTML, /calm/)
  assert.equal(demo.log.length, 0)
  press('finishLabel')
  assert.ok($('#labelError').textContent)
  press('decide', 'replaced')
  for (const invalid of ['   ', ' CALM ']){
    $('#finalWord').value = invalid
    press('finishLabel')
    assert.ok($('#labelError').textContent)
    assert.equal(demo.log.length, 0)
  }
  $('#finalWord').value = ' relieved '
  press('finishLabel')
  assert.equal(demo.log.length, 1)
  const record = demo.log[0]
  checkRatings(record)
  assert.equal(record.labelTiming, 'after')
  assert.equal(record.suggestedLabel, 'calm')
  assert.equal(record.labelDecision, 'replaced')
  assert.equal(record.finalLabel, 'relieved')
  assert.match(modal.innerHTML, /calm/)
  assert.match(modal.innerHTML, /relieved/)
  let download
  saveAs = (filename, data) => {download = JSON.parse(data)}
  press('downloadLabels')
  assert.equal(download.rehearsal, true)
  assert.deepEqual(download.comparisons, [record])
  assert.doesNotMatch(JSON.stringify(studyExport()), /relieved/)

  // Explicit acceptance or rejection is required even if there is no separate review.
  for (const [when, feedback, decision] of [['before','minimal','accepted'], ['during','numeric','rejected']]){
    setup(when, feedback)
    if (when === 'before') assert.match(notice(), /calm/)
    else assert.doesNotMatch(preview(), /\bcalm\b/i)
    recordPoint('d0', 4)
    assert.match(notice(), /calm/)
    recordPoint('d1', 2)
    press('answer')
    assert.match($('#reviewpane').innerHTML, /calm/)
    assert.equal(demo.log.length, 0)
    press('decide', decision)
    press('finishLabel')
    const r = demo.log[0]
    checkRatings(r)
    assert.equal(r.labelTiming, when)
    assert.equal(r.labelDecision, decision)
    assert.equal(r.suggestedLabel, 'calm')
    assert.equal(r.finalLabel, decision === 'accepted' ? 'calm' : null)
  }

  // Declining the initial report must not imply rejection, acceptance or exposure.
  for (const when of ['before','during','after']){
    setup(when)
    press('omit', 'skip')
    press('confirm')
    const r = demo.log[0]
    assert.equal(r.status, 'Declined')
    assert.equal(r.ratings, undefined)
    if (when === 'before'){
      assert.equal(r.suggestedLabel, 'calm')
      assert.equal(r.labelDecision, 'not asked')
      assert.equal(r.finalLabel, null)
    }else{
      assert.equal(r.suggestedLabel, undefined)
      assert.doesNotMatch(modal.innerHTML, /downloadLabels/)
    }
  }

  // An initial term and the final term can differ. The suggestion never overwrites either.
  clearDemo()
  loadStudy({n:'Own words',tasks:[{...example.tasks[0],goal:['labels'],mode:'free',retention:'raw'}]})
  startPreview()
  $('#otherWord').value = 'rested'
  press('answer')
  assert.doesNotMatch(preview(), /\bcalm\b/i)
  press('confirm')
  press('decide', 'replaced')
  $('#finalWord').value = 'relieved'
  press('finishLabel')
  assert.deepEqual(demo.log[0].labels, ['rested'])
  assert.equal(demo.log[0].suggestedLabel, 'calm')
  assert.equal(demo.log[0].finalLabel, 'relieved')

  setup('off')
  assert.doesNotMatch(JSON.stringify(studyExport()), /labelTiming|labelSuggestion/)
  rate()
  press('answer')
  press('confirm')
  checkRatings(demo.log[0])
  assert.equal(demo.log[0].suggestedLabel, undefined)
  assert.doesNotMatch(modal.innerHTML, /downloadLabels/)
  console.log('Verified label timing, confirmation, decision, initial report, omissions and export.')
}

vm.runInNewContext(source + '\n;(' + scenarios.toString() + ')()', context)
