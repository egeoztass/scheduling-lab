import { readFileSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { strict as assert } from 'node:assert'
import { Script } from 'node:vm'

const source = (file) => readFileSync(new URL('./src/' + file, import.meta.url), 'utf8')
const model = (file) =>
  stripTypeScriptTypes(source(file))
    .replace(/^import \{ simulate \} from '\.\/scheduler\.ts'\s*$/m, '')
    .replace(/^export /gm, '')
const checkOnly = process.argv.includes('--check')
const logo =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" fill="none" aria-hidden="true"><g stroke="#2655cb" stroke-width="3.35" stroke-linecap="round"><path d="M18 3a15 15 0 1 0 15 15"/><path d="M18 9a9 9 0 1 0 9 9"/><path d="M18 18 29 7"/></g></svg>'
function dial(hour) {
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const major = i % 5 === 0
    return (
      '<path d="M36 4v' +
      (major ? 4 : 1.5) +
      '" stroke-width="' +
      (major ? 1.65 : 0.75) +
      '" transform="rotate(' +
      i * 6 +
      ' 36 36)" opacity="' +
      (major ? 1 : 0.44) +
      '"/>'
    )
  }).join('')
  return (
    '<div><svg viewBox="0 0 72 72">' +
    ticks +
    '<path stroke-width="3.6" d="M36 36V19" transform="rotate(' +
    hour * 30 +
    ' 36 36)"/>' +
    '<path stroke-width="2.3" d="M36 39V12"/><circle cx="36" cy="36" r="2.5" fill="currentColor"/></svg>' +
    '<span>' +
    (hour === 10 ? '10 AM' : '2 PM') +
    '</span></div>'
  )
}
const clocks =
  dial(10) +
  '<svg viewBox="0 0 80 24"><path d="M3 12h70" stroke-dasharray="1 5"/><path d="M67 6l7 6-7 6"/></svg>' +
  dial(2)
function render(page, title, description) {
  const compare = page === 'comparison'
  const target = compare ? 'compare.html' : 'index.html'
  const vars = {
    page,
    title,
    description,
    logo,
    clocks,
    favicon: encodeURIComponent(logo),
    walkActive: compare ? '' : 'aria-current="page"',
    compareActive: compare ? 'aria-current="page"' : '',
    nextName: compare ? 'Back to the walkthrough' : 'Compare all three policies',
    nextUrl: compare ? './index.html' : './compare.html',
    content: source(page + '.html'),
  }
  const js = [
    model('scheduler.ts'),
    model('compare.ts'),
    source('shared.js'),
    source(compare ? 'comparison.js' : 'demo.js'),
  ].join('\n')
  new Script(js, { filename: target })
  const output = source('page.html')
    .replace(/\{\{(\w+)\}\}/g, (_, key) => {
      assert(Object.hasOwn(vars, key))
      return vars[key]
    })
    .replace('/*__CSS__*/', () => source('lab.css'))
    .replace('/*__JS__*/', () => js)
    .replace(/[ \t]+$/gm, '')
  const destination = new URL('./docs/' + target, import.meta.url)
  if (checkOnly) assert.equal(readFileSync(destination, 'utf8'), output, 'Rebuild ' + target)
  else writeFileSync(destination, output)
  console.log(checkOnly ? 'Checked' : 'Built', target)
}
render(
  'walkthrough',
  'One request, two bookings?',
  'A patient wants to move a follow-up from 10 AM to 2 PM. Pick a scenario.',
)
render(
  'comparison',
  'Same score, different mistakes',
  'A patient asks to move a visit from 10 AM to 2 PM. Select a row to compare outcomes.',
)
