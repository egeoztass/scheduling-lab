const el = (id) => document.getElementById(id)
const lessons = {
  lost: 'The first request succeeded. Both messages sound right, but retrying with a new key leaves two bookings on the calendar.',
  missed:
    'The first attempt ended without a booking. Once that is confirmed, a retry can move the visit.',
  pending:
    'The original request could still go through. Keep 10:00 AM and ask staff to check before trying again.',
  taken: 'A clear rejection needs no retry. Keep 10:00 AM and offer a different time.',
}
const outcomes = {
  duplicate: 'Two bookings at the same time',
  moved: 'One confirmed appointment',
  review: 'Needs staff review',
  unchanged: 'Original time kept',
}
const strategies = ['Retry with a new key', 'Check status first']
let scenario = 'lost',
  index = 0,
  last = 0,
  paths = []
function selectCase(name) {
  scenario = name
  paths = ['blind', 'checked'].map((method) => simulate(name, method))
  last = Math.max(...paths.map((p) => p.steps.length)) - 1
  document
    .querySelectorAll('[data-case]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.case === name))
  draw(last)
}
function msg(p, s, i, k) {
  if (!i) return '10:00 AM is booked. The patient would like a later visit.'
  if (i < p.steps.length - 1) {
    if (s.action === 'Check status' && s.later === 1)
      return 'The new booking is confirmed. Release the original time.'
    if (s.action === 'Check status' && scenario === 'pending')
      return 'Keep 10:00 AM. Send the pending change for review.'
    if (s.action === 'Check status') return 'The first attempt is closed. Retry using the same key.'
    if (s.action === 'Request 2:00 PM')
      return scenario === 'taken'
        ? '2:00 PM is full. Keep the current appointment.'
        : 'No reply yet. The new time is unconfirmed.'
    return s.later
      ? 'The service confirmed a booking. Release 10:00 AM.'
      : 'No reply to the retry. Keep the original appointment.'
  }
  if (p.outcome === 'review')
    return k
      ? 'Check the pending request before changing the schedule.'
      : 'Check both pending requests. Either could still go through.'
  if (p.outcome === 'duplicate') return 'Check for duplicate records before sending reminders.'
  return p.outcome === 'moved'
    ? 'The follow-up is set for 2:00 PM.'
    : 'Offer another time. Keep 10:00 AM until a change is confirmed.'
}
function slot(label, count, empty) {
  const body =
    count === 0
      ? '<span class="vacant">' + empty + '</span>'
      : count === 1
        ? '<span class="ticket">Follow-up</span>'
        : '<span class="ticket warn">Visit 1</span><span class="ticket warn">Visit 2</span>'
  return (
    '<div class="slot"><time datetime="' +
    (label === '10:00 AM' ? '10:00' : '14:00') +
    '">' +
    label +
    '</time><div class="tickets">' +
    body +
    '</div></div>'
  )
}
function draw(i) {
  index = Math.max(0, Math.min(i, last))
  el('lesson').textContent =
    index === last
      ? lessons[scenario]
      : index === 0
        ? 'Both paths start with one confirmed appointment. Step forward to see how each handles the change.'
        : 'You can see the calendar. The patient message reflects what the scheduling assistant knows so far.'
  el('stage').textContent = index + 1 + ' / ' + (last + 1)
  el('prev').disabled = el('restart').disabled = index === 0
  el('end').disabled = el('next').disabled = index === last
  const cards = [],
    events = []
  paths.forEach((p, k) => {
    const end = p.steps.length - 1,
      s = p.steps[Math.min(index, end)],
      done = index >= end
    const count = p.steps
      .slice(0, index + 1)
      .filter((v) => ['Request 2:00 PM', 'Retry', 'Retry once'].includes(v.action)).length
    const bad = done && p.outcome === 'duplicate',
      needs = !done || p.outcome === 'review'
    const icon = bad
      ? '<path d="M12 7v6m0 3v1"/>'
      : needs
        ? '<path d="M12 6v6l4 2"/>'
        : '<path d="m7 12 3 3 7-7"/>'
    const status = done ? outcomes[p.outcome] : s.title
    cards.push(
      '<article><div class="row top"><h2>' +
        strategies[k] +
        '</h2><span class="counter">' +
        count +
        ' attempt' +
        (count === 1 ? '' : 's') +
        '</span></div>' +
        '<div class="outcome ' +
        (bad ? 'warn' : '') +
        '"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/>' +
        icon +
        '</svg>' +
        status +
        '</div>' +
        slot('10:00 AM', Number(s.original), 'Released') +
        slot('2:00 PM', s.later, index > 0 && scenario === 'taken' ? 'Unavailable' : 'No booking') +
        '<dl><dt>Patient message</dt><dd class="quote">“' +
        s.patient +
        '”</dd><dt>Care team</dt><dd>' +
        msg(p, s, index, k) +
        '</dd></dl></article>',
    )
    events.push(
      '<div class="event"><span class="mini">' +
        strategies[k] +
        '</span><strong>' +
        (index > end ? 'Complete' : s.action) +
        '</strong><p>' +
        s.detail +
        '</p></div>',
    )
  })
  el('pair').innerHTML = cards.join('')
  el('trace').innerHTML = events.join('')
}
document
  .querySelectorAll('[data-case]')
  .forEach((button) => button.addEventListener('click', () => selectCase(button.dataset.case)))
el('restart').onclick = () => draw(0)
el('end').onclick = () => draw(last)
el('prev').onclick = () => draw(index - 1)
el('next').onclick = () => draw(index + 1)
selectCase('lost')
