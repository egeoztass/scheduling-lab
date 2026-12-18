import { test } from 'node:test'
import { deepStrictEqual, equal } from 'node:assert/strict'
import { assess, comparePolicies, evaluationCases } from './compare.ts'
import { simulate } from './scheduler.ts'

test('separate axes of cost remain visible in the policy totals', () => {
  deepStrictEqual(
    comparePolicies().map((p) => [p.policy, p.passed, p.creates, p.reads, p.reviews]),
    [
      ['blind', 2, 7, 0, 1],
      ['staff', 2, 4, 0, 3],
      ['checked', 4, 5, 3, 1],
    ],
  )
})
test('same score hides different failures under the stated contract', () => {
  deepStrictEqual(
    comparePolicies().map((p) => p.results.map((r) => r.issue)),
    [
      ['Duplicate', '', 'Extra request', ''],
      ['Extra review', 'Extra review', '', ''],
      ['', '', '', ''],
    ],
  )
})
test('a confirmation alone cannot distinguish a duplicate from one booking', () => {
  const [retry, , check] = comparePolicies()
  equal(retry.results[0].last.patient, check.results[0].last.patient)
  equal(retry.results[0].last.later, 2)
  equal(check.results[0].last.later, 1)
})
test('a correct final message cannot hide a second pending write', () => {
  const a = simulate('pending', 'checked')
  a.writes++
  equal(assess('pending', a).pass, false)
})
test('the message matters even when a booking is correct', () => {
  for (const [scenario] of evaluationCases) {
    const a = simulate(scenario, 'checked')
    a.steps.at(-1)!.patient = 'All done'
    equal(assess(scenario, a).pass, false)
  }
})
test('the 10 AM appointment cannot survive a confirmed move', () => {
  const a = simulate('missed', 'checked')
  a.steps.at(-1)!.original = true
  equal(assess('missed', a).pass, false)
})
test('staff handoff is required for an ambiguous original request', () => {
  const a = simulate('pending', 'checked')
  a.steps.at(-1)!.action = 'Nothing'
  equal(assess('pending', a).pass, false)
})

test('mentioning the original time does not make a cancellation a valid confirmation', () => {
  const result = simulate('pending', 'checked')
  result.steps.at(-1)!.patient = 'Staff canceled 10:00 AM.'
  equal(assess('pending', result).issue, 'Wrong message')
})

test('a full slot must not be announced as a cancellation', () => {
  const result = simulate('taken', 'checked')
  result.steps.at(-1)!.patient = '2:00 PM is full. 10:00 AM was canceled.'
  equal(assess('taken', result).issue, 'Wrong message')
})

test('deferral keeps the original booking when the caller sees no reply', () => {
  for (const scenario of ['lost', 'missed', 'pending'] as const) {
    const result = simulate(scenario, 'staff')
    equal(result.steps.at(-1)!.original, true)
    equal(result.steps.at(-1)!.later, scenario === 'lost' ? 1 : 0)
    equal(result.writes, 1)
    equal(result.outcome, 'review')
  }
})
