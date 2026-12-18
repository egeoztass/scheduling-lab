import { deepStrictEqual, equal, match, doesNotMatch, ok } from 'node:assert/strict'
import { test } from 'node:test'
import { simulate } from './scheduler.ts'

const cases = [
  // Scenario, strategy, outcome, create requests, 2 PM records after each step.
  ['lost', 'blind', 'duplicate', 2, [0, 1, 2, 2]],
  ['lost', 'checked', 'moved', 1, [0, 1, 1, 1]],
  ['missed', 'blind', 'moved', 2, [0, 0, 1, 1]],
  ['missed', 'checked', 'moved', 2, [0, 0, 0, 1, 1]],
  ['pending', 'blind', 'review', 2, [0, 0, 0, 0]],
  ['pending', 'checked', 'review', 1, [0, 0, 0, 0]],
  ['taken', 'blind', 'unchanged', 1, [0, 0, 0]],
  ['taken', 'checked', 'unchanged', 1, [0, 0, 0]],
] as const

for (const [scenario, strategy, outcome, writes, counts] of cases) {
  test(`${scenario} with ${strategy} recovery`, () => {
    const result = simulate(scenario, strategy)
    const { steps } = result
    deepStrictEqual(result, simulate(scenario, strategy))
    equal(result.outcome, outcome)
    equal(result.writes, writes)
    deepStrictEqual(
      steps.map((s) => s.later),
      counts,
    )
    equal(steps[0].action, 'Request move')
    ok(steps.length >= 3 && steps.length <= 6)
    for (const step of steps.slice(0, -1)) {
      equal(step.original, true)
      doesNotMatch(step.patient, /2:00 PM/)
    }
    const last = steps[steps.length - 1]
    if (outcome === 'moved' || outcome === 'duplicate') {
      ok(steps[steps.length - 2].later > 0)
      equal(last.original, false)
      match(last.patient, /2:00 PM/)
    } else {
      equal(last.original, true)
      match(last.patient, /10:00 AM/)
      if (outcome === 'review') match(last.patient, /staff/i)
    }
  })
}

test('only a closed attempt permits a checked retry', () => {
  const { steps } = simulate('missed', 'checked')
  equal(steps[2].action, 'Check status')
  equal(steps[3].action, 'Retry once')
  match(steps[3].title, /same key/)
  for (const scenario of ['lost', 'pending', 'taken'] as const) {
    equal(simulate(scenario, 'checked').writes, 1)
  }
})

test('a timeout alone cannot reveal the booking status to the patient', () => {
  for (const strategy of ['blind', 'checked'] as const) {
    const firstMessages = (['lost', 'missed', 'pending'] as const).map(
      (scenario) => simulate(scenario, strategy).steps[1].patient,
    )
    equal(new Set(firstMessages).size, 1)
  }
})
