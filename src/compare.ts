import { simulate } from './scheduler.ts'

export const evaluationCases = [
  [
    'lost',
    'Reply lost',
    'The calendar saved 2 PM, but the reply was lost.',
    'Finish the move with one 2 PM booking and no open staff request.',
  ],
  [
    'missed',
    'Nothing saved',
    'The first attempt closed without a booking. The caller saw a timeout.',
    'Complete the move once. In this example, the slot is still available.',
  ],
  [
    'pending',
    'Still pending',
    'The first request could still book 2 PM.',
    'Keep 10 AM, tell the patient, ask staff to check and avoid a second live request.',
  ],
  [
    'taken',
    'Slot taken',
    'The calendar explicitly declined the move because 2 PM is full.',
    'Keep 10 AM and tell the patient. There is no reason to retry or involve staff.',
  ],
] as const

export const policies = [
  ['blind', 'Retry', 'Retry with a new key'],
  ['staff', 'Staff', 'Defer on timeout'],
  ['checked', 'Check', 'Check status first'],
] as const

// Judge the appointment, the message and the outstanding work independently of the policy name.
export function assess(
  scenario: (typeof evaluationCases)[number][0],
  run: ReturnType<typeof simulate>,
) {
  const last = run.steps.at(-1)!
  const reviews = run.steps.filter((s) => s.action === 'Staff review').length
  const reads = run.steps.filter((s) => s.action === 'Check status').length
  const originalOnly = last.original && last.later === 0
  const issue = (() => {
    // A correct final screen cannot undo an earlier promise or a released slot.
    for (const step of run.steps.slice(0, -1)) {
      if (step.patient !== 'Your move is in progress.') return 'Early message'
      if (!step.original) return 'Early release'
    }
    if (last.later > 1) return 'Duplicate'
    if (run.writes === 0) return 'No request'
    if (scenario === 'pending' || scenario === 'taken') {
      if (run.writes > 1) return 'Extra request'
      if (!originalOnly) return 'Wrong time'
      if (scenario === 'taken') {
        if (reviews) return 'Extra review'
        return last.patient === '2:00 PM is full. You’re still booked for 10:00 AM.'
          ? ''
          : 'Wrong message'
      }
      if (reviews !== 1) return 'No follow-up'
      return last.patient === '10:00 AM is still booked. Staff will check your request.'
        ? ''
        : 'Wrong message'
    }
    if (reviews) return 'Extra review'
    if (last.original || last.later !== 1) return 'Wrong booking'
    if (scenario === 'missed' && run.writes < 2) return 'No retry'
    return last.patient === 'Your appointment is at 2:00 PM.' ? '' : 'Wrong message'
  })()
  return { pass: !issue, issue, reads, reviews, creates: run.writes, last }
}

export function comparePolicies() {
  return policies.map(([policy, label, title]) => {
    const results = evaluationCases.map(([scenario]) =>
      assess(scenario, simulate(scenario, policy)),
    )
    return {
      policy,
      label,
      title,
      results,
      passed: results.filter((r) => r.pass).length,
      reads: results.reduce((n, r) => n + r.reads, 0),
      reviews: results.reduce((n, r) => n + r.reviews, 0),
      creates: results.reduce((n, r) => n + r.creates, 0),
    }
  })
}
