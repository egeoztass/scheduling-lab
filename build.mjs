import { readFileSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { strict as assert } from 'node:assert'
import { Script } from 'node:vm'

const source = (file) => readFileSync(new URL('./src/' + file, import.meta.url), 'utf8')
const model = (file) =>
  stripTypeScriptTypes(source(file))
    .replace(/^import \{ simulate \} from '\.\/scheduler\.ts'\s*$/m, '')
    .replace(/^export /gm, '')
const scheduler = model('scheduler.ts')
const compare = model('compare.ts')
const checkOnly = process.argv.includes('--check')

function render(template, target, placeholder, code) {
  const input = source(template)
  assert.equal(input.split(placeholder).length, 2)
  const formatted = code.trim().split('\n').map((line) => line.trimEnd()).join('\n      ')
  const output = input.replace(placeholder, () => formatted).replace(/[ \t]+$/gm, '')
  const script = output.match(/<script>([\s\S]*?)<\/script>/)
  assert(script)
  new Script(script[1], { filename: target })
  const destination = new URL('./docs/' + target, import.meta.url)
  if (checkOnly) {
    assert.equal(readFileSync(destination, 'utf8'), output, 'Rebuild ' + target)
  } else {
    writeFileSync(destination, output)
  }
  console.log(checkOnly ? 'Checked' : 'Built', target)
}

render('walkthrough.html', 'index.html', '/*__MODEL__*/', scheduler + '\n' + source('demo.js'))
render('comparison.html', 'compare.html', '/*__SIMULATION__*/', scheduler + '\n' + compare)
