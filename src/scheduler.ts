type Scenario = 'lost' | 'missed' | 'pending' | 'taken'
type Strategy = 'blind' | 'staff' | 'checked'
type Status = 'booked' | 'closed' | 'pending' | 'taken'
type Step = {
  title: string
  detail: string
  original: boolean
  later: number
  patient: string
  action: string
}
type Result = {
  steps: Step[]
  outcome: 'duplicate' | 'moved' | 'review' | 'unchanged'
  writes: number
}

const firstAttempt: Record<Scenario, { status: Status; detail: string }> = {
  lost: { status: 'booked', detail: 'The schedule saved 2:00 PM, but the reply was lost.' },
  missed: {
    status: 'closed',
    detail: 'The attempt ended without saving a booking. No reply arrived.',
  },
  pending: { status: 'pending', detail: 'The request is still in the queue. It may yet succeed.' },
  taken: { status: 'taken', detail: 'The schedule declines the request because the slot is full.' },
}

export function simulate(scenario: Scenario, strategy: Strategy): Result {
  // The fictional service deduplicates by key only. A closed attempt can
  // never commit later and allows a new attempt under the same key.
  const operations = new Map<string, Status>()
  let writes = 0 // Counts 2:00 PM create requests, including timed-out attempts.
  let later = 0
  let original = true
  function create(key: string): 'booked' | 'taken' | 'timeout' {
    writes++
    const previous = operations.get(key)
    if (previous === 'booked' || previous === 'taken') return previous
    if (previous === 'pending') return 'timeout'
    const status =
      writes === 1 ? firstAttempt[scenario].status : scenario === 'pending' ? 'pending' : 'booked'
    operations.set(key, status)
    if (status === 'booked') later++
    if (status === 'taken') return 'taken'
    return writes === 1 || status === 'pending' ? 'timeout' : 'booked'
  }

  // The viewer can see the schedule. The caller gets only a reply or a
  // status read. Patient messages reflect what the caller can confirm.
  const steps: Step[] = []
  function show(
    action: string,
    title: string,
    detail: string,
    patient = 'Your move is in progress.',
  ) {
    steps.push({ action, title, detail, original, later, patient })
  }

  show(
    'Request move',
    'Move to 2:00 PM',
    'The patient asks to move today’s 10:00 AM appointment to 2:00 PM.',
  )
  const first = create('move')
  if (first === 'taken') {
    show('Request 2:00 PM', '2:00 PM is taken', firstAttempt[scenario].detail)
    show(
      'Keep original',
      '10:00 AM stays booked',
      'The request was declined. No retry is needed.',
      '2:00 PM is full. You’re still booked for 10:00 AM.',
    )
    return { steps, outcome: 'unchanged', writes }
  }

  show('Request 2:00 PM', 'No reply arrives', firstAttempt[scenario].detail)
  if (strategy === 'staff') {
    show(
      'Staff review',
      'Request sent to staff',
      'Staff receive the timed-out request without a status lookup.',
      '10:00 AM is still booked. Staff will check your request.',
    )
    return { steps, outcome: 'review', writes }
  }
  let confirmed = false
  if (strategy === 'blind') {
    confirmed = create('fresh') === 'booked'
    show(
      'Retry',
      'Retry without checking',
      !confirmed
        ? 'A second request joins the queue. Again there is no reply.'
        : later > 1
          ? 'The retry uses a new key and creates a second 2:00 PM booking.'
          : 'The retry uses a new key and creates the only 2:00 PM booking.',
    )
  } else {
    const status = operations.get('move')
    if (status === 'booked') {
      confirmed = true
      show(
        'Check status',
        '2:00 PM is already booked',
        'The schedule confirms the first request succeeded. No retry is needed.',
      )
    } else if (status === 'closed') {
      show(
        'Check status',
        'No booking was saved',
        'The schedule confirms the first attempt ended and cannot take effect later.',
      )
      confirmed = create('move') === 'booked'
      show(
        'Retry once',
        'Reuse the same key',
        'The schedule accepts 2:00 PM and allows only one booking for this key.',
      )
    } else {
      show(
        'Check status',
        'The request is still open',
        'The first request could still book 2:00 PM, so no retry is sent.',
      )
    }
  }

  if (!confirmed) {
    show(
      'Staff review',
      'Keep 10:00 AM for now',
      'Staff receive the unresolved move for review.',
      '10:00 AM is still booked. Staff will check your request.',
    )
    return { steps, outcome: 'review', writes }
  }

  // Releasing the original always succeeds in this example.
  original = false
  show(
    'Release 10:00 AM',
    '10:00 AM is released',
    later > 1
      ? 'The patient sees one time, but two 2:00 PM bookings remain.'
      : 'One confirmed 2:00 PM booking remains.',
    'Your appointment is at 2:00 PM.',
  )
  return { steps, outcome: later > 1 ? 'duplicate' : 'moved', writes }
}
