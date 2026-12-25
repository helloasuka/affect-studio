// Run with Node. An optional output path also saves the unmodified listening study as HTML.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const studio = fs.readFileSync(__dirname + '/../index.html', 'utf8')
const listening = fs.readFileSync(__dirname + '/../examples/listening-study.json', 'utf8')

// Each exported page must work in its own document, with no designer globals.
function openPage(html, filename) {
  assert.match(html, /<!doctype html>/i)
  assert.match(html, /<\/body>\s*<\/html>\s*$/i)
  if (html !== studio) assert.equal((html.match(/<script\b/gi) || []).length, 1, filename)
  assert.equal((html.match(/<\/script>/gi) || []).length, 1, filename)
  const source = html.match(/<script>([\s\S]*?)<\/script>/i)[1]
  const css = html.match(/<style>([\s\S]*?)<\/style>/i)[1]
  assert.match(css, /:root/)
  const stub = () => ({
    value: '', innerHTML: '', textContent: '', hidden: false, style: {}, dataset: {},
    classList: {toggle(){}, add(){}, remove(){}},
    focus(){}, setAttribute(){}, scrollIntoView(){}, getBoundingClientRect(){return {top: 0}},
    querySelectorAll(){return []}, querySelector(){return {focus(){}}},
    addEventListener(type, fn){
      const previous = this['on' + type]
      this['on' + type] = e => {previous?.(e); fn(e)}
    },
    showModal(){this.open = true}, close(){this.open = false}
  })
  const nodes = {style: {textContent: css}, '#modal': stub()}
  const document = {
    currentScript: {textContent: source}, documentElement: {clientWidth: 360}, body: stub(),
    querySelector(q) {
      if (['#canvas','#plane','#aid'].includes(q)) return null
      return nodes[q] ??= stub()
    },
    querySelectorAll(){return []}, addEventListener(){}
  }
  const context = vm.createContext({
    document, assert, console, clearInterval, setTimeout, clearTimeout, performance,
    window: {scrollBy(){}, scrollTo(){}, addEventListener(){}, confirm(){return true}, innerHeight: 640}
  })
  vm.runInContext(source, context, {filename})
  document.currentScript = null
  return (fn, ...args) => vm.runInContext('(' + fn.toString() + ')(...' + JSON.stringify(args) + ')', context, {filename})
}

function participant(html, name) {
  assert.match(html, /Nave, C\. \(2026\).*Affect Studio.*2\.1\.0/)
  assert.match(html, /connect-src 'none'/)
  assert.doesNotMatch(html, /const library=|function loadStudy\(|function participantHTML\(|<link\b[^>]*stylesheet/i)
  const run = openPage(html, name)
  run(() => {
    assert.match(modal.innerHTML, /data-pv="begin"/)
    modal.onclick({target: {closest: () => ({dataset: {pv: 'begin'}})}})
    for (const [j, t] of study.tasks.entries()) {
      if (j) {
        demo.j = j
        demo.n = 0
        if (t.unit === 'linked') demo.log.push({task: Number(t.source), marks: [510]})
        previewTask()
      }
      assert.ok(modal.innerHTML.includes(esc(promptFor(t))), 'Missing question for task ' + (j + 1))
    }
    startPreview()
  })
  return run
}

// Parse actual CSV fields, including commas and doubled quotes in JSON and free text.
function rows(csv) {
  assert.equal(csv[0], '\uFEFF')
  const result = []
  let row = [], field = '', quoted = false
  for (let i = 1; i < csv.length; i++) {
    const ch = csv[i]
    if (ch === '"') {
      if (quoted && csv[i+1] === '"') {field += '"'; i++}
      else quoted = !quoted
    } else if (quoted || !',\r\n'.includes(ch)) field += ch
    else {
      row.push(field)
      field = ''
      if (ch !== ',') {
        result.push(row)
        row = []
        if (ch === '\r' && csv[i+1] === '\n') i++
      }
    }
  }
  assert.equal(quoted, false)
  if (row.length || field) result.push([...row, field])
  const header = result.shift()
  for (const key of ['task','report','status','record_json','history_json']) assert.ok(header.includes(key), key)
  return result.map(values => {
    assert.equal(values.length, header.length)
    return Object.fromEntries(header.map((key, i) => [key, values[i]]))
  })
}

const design = openPage(studio, 'index.html')
design(() => {
  assert.equal(completed(), false)
  assert.throws(() => participantHTML())
})
const inventory = design(() => [...cases, ...studies].map(c => c.id || c.n))
assert.equal(design(() => cases.length), 24)
for (const [i, name] of inventory.entries()) {
  const html = design(i => {
    loadStudy([...cases, ...studies][i])
    assert.ok(completed())
    return participantHTML()
  }, i)
  participant(html, name)
}

// Check the media control and embedded source. The VM does not decode video.
const video = 'data:video/mp4;base64,AAAA'
const film = design(url => {
  loadStudy(studies.find(c => c.n === 'A short film'))
  return participantHTML([[{tag: 'video', url}]])
}, video)
participant(film, 'embedded video')(url => {
  assert.match(modal.innerHTML, /<video\b/)
  assert.ok(modal.innerHTML.includes('src="' + url + '"'))
  assert.doesNotMatch(modal.innerHTML, /type="file"/)
}, video)

function build(changes = {}) {
  return design((json, changes) => {
    study = parseStudy(JSON.parse(json))
    Object.assign(study.tasks[0], changes)
    assert.ok(completed())
    return participantHTML()
  }, listening, changes)
}
const prompt = 'Calm & happy? </script><img src=x onerror="alert(1)"><script>ação'
const unsafe = build({prompt, desc: 'PRIVATE_NOTES', aim: 'PRIVATE_AIM', privacy: 'PRIVATE_POLICY'})
assert.doesNotMatch(unsafe, /PRIVATE_NOTES|PRIVATE_AIM|PRIVATE_POLICY|<img src=x/i)
participant(unsafe, 'escaped prompt')(prompt => {
  assert.equal(study.tasks[0].prompt, prompt)
  assert.ok(modal.innerHTML.includes(esc(prompt)))
}, prompt)

function listen(edit) {
  const press = (pv, val, idx) => modal.onclick({target: {closest: () => ({dataset: {pv, val, idx}})}})
  const rate = (v, a) => {recordPoint('d0', v); recordPoint('d1', a); press('answer')}
  const refs = ['Opening', 'Ending', 'Overall']
  assert.match(modal.innerHTML, /How did you feel while listening\?/)
  assert.match(modal.innerHTML, /Take a moment to recall the music\./)
  assert.equal(answer.current, refs[0])
  press('answer')
  assert.equal(demo.log.length, 0)
  assert.ok($('#fail').textContent)
  rate(2, 1)
  assert.match($('#reviewpane').innerHTML, /how you felt\?/i)
  press('edit')
  recordPoint('d1', 3)
  recordPoint('d1', 4)
  press('answer')
  assert.equal(demo.log.length, 0)
  press('confirm')
  assert.equal(answer.current, refs[1])
  rate(4, 2)
  press('edit')
  press('omit', 'skip')
  press('confirm')
  assert.equal(answer.current, refs[2])
  rate(3, 5)
  press('confirm')
  assert.deepEqual(demo.log.map(r => r.reference), refs)
  const [first, skipped] = demo.log
  assert.deepEqual(first.ratings.map(a => a.value), [2, 4])
  assert.deepEqual(first.initialRatings.map(a => a.value), [2, 1])
  assert.deepEqual(first.revisions.map(set => set.map(a => a.value)), [[2, 4]])
  assert.equal(skipped.status, 'Declined')
  for (const field of ['ratings','initialRatings','revisions']) assert.ok(!(field in skipped))
  if (edit) {
    assert.match(modal.innerHTML, /data-pv="amend"/)
    press('amend', '', '0')
    assert.equal(answer.current, refs[0])
    $('#comment').value = '=Cansada, "mas feliz"\nTambém com saudades.'
    rate(5, 2)
    press('confirm')
    assert.equal(demo.log.length, 3)
    assert.deepEqual(demo.log[0].ratings.map(a => a.value), [5, 2])
    assert.equal(demo.log[0].comment, '=Cansada, "mas feliz"\nTambém com saudades.')
    assert.deepEqual(demo.history, [first])
  } else {
    assert.doesNotMatch(modal.innerHTML, /data-pv="amend"/)
    assert.deepEqual(demo.history, [])
  }
  const data = sessionData()
  assert.equal(data.schema, 'affect-studio/1')
  assert.equal(data.version, '2.1.0')
  assert.deepEqual(data.responses, demo.log)
  assert.deepEqual(data.history, demo.history)
  const files = {}
  saveAs = (name, body) => {files[name] = body}
  press('saveJSON')
  press('saveCSV')
  assert.deepEqual(JSON.parse(files['responses.json']), data)
  assert.equal(files['responses.csv'], sessionCSV(data))
  if (edit) {
    // Declining after an earlier submission must also remove that report's history.
    press('amend', '', '0')
    press('omit', 'skip')
    press('confirm')
    assert.equal(demo.log[0].status, 'Declined')
    assert.deepEqual(demo.history, [])
    assert.doesNotMatch(JSON.stringify(sessionData()), /Cansada/)
    press('resetSession')
    assert.equal(demo, null)
    assert.equal(answer, null)
  }
  return {json: files['responses.json'], csv: files['responses.csv']}
}

const original = build()
design(() => {
  exportDialog()
  assert.match(modal.innerHTML, /Download HTML/)
  assert.match(modal.innerHTML, /How to cite Affect Studio/)
  assert.match(modal.innerHTML, /Download quick guide/)
  assert.match(guideText(), /participant\.html/)
  assert.ok(guideText().includes(citationText()))
  let bib
  saveAs = (name, body) => {bib = [name, body]}
  citationBib()
  assert.equal(bib[0], 'Affect-Studio.bib')
  assert.ok(bib[1].includes(STUDIO_VERSION) && bib[1].includes(STUDIO_URL))
})
participant(build({cue:'practice', cueText:'Practice once here.'}), 'practice')(() => {
  assert.match(modal.innerHTML, /Practice once here\./)
  modal.onclick({target: {closest: () => ({dataset: {pv:'ready'}})}})
  assert.doesNotMatch(modal.innerHTML, /Practice once here\./)
  assert.deepEqual(sessionData().responses, [])
})
assert.doesNotMatch(original, /Keep the rehearsal free of identifying details|Compare the listener’s own valence/)
for (const edit of [false, true]) {
  const html = edit ? build({revision: 'edit', overwrite: 'retain', expression: ['skip','note']}) : original
  const {json, csv} = participant(html, 'listening')(listen, edit)
  const data = JSON.parse(json)
  const records = rows(csv)
  assert.equal(records.length, data.responses.length)
  if (edit) assert.equal(records[0].comment, "'" + data.responses[0].comment)
  for (const [i, row] of records.entries()) {
    const record = data.responses[i]
    for (const key of ['task','report','status']) assert.equal(row[key], String(record[key]))
    assert.deepEqual(JSON.parse(row.record_json), record)
    assert.deepEqual(JSON.parse(row.history_json), data.history.filter(r => r.task === record.task && r.report === record.report))
  }
}
if (process.argv[2]) fs.writeFileSync(process.argv[2], original)
console.log('Verified 24 cases, ' + (inventory.length - 24) + ' examples, media markup, escaping, revisions, omissions, JSON and CSV.')
