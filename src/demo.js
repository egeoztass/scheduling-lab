const names = ['Retry with a new key', 'Check status first']
const stages = {
  lost: ['Request', 'No reply', 'Recovery', 'Result'],
  missed: ['Request', 'No reply', 'Recovery', 'Retry', 'Result'],
  pending: ['Request', 'No reply', 'Recovery', 'Review'],
  taken: ['Request', 'Slot taken', 'Result'],
}
const reasons = {
  lost: [
    'After the reply was lost, retrying with a new key created a duplicate.',
    'The calendar had saved 2 PM. One check confirmed it.',
  ],
  missed: [
    'The first attempt had already closed, so the retry worked.',
    'The first attempt closed. Reusing its key booked 2 PM.',
  ],
  pending: [
    'Either request could still book 2 PM. Staff must check both.',
    'Staff can check the pending request. No retry was sent.',
  ],
  taken: [
    'The slot was full. The original visit stays booked.',
    'The calendar declined the change. No status check was needed.',
  ],
}
const choices = evaluationCases.map(([, label], i) => {
  const b = document.createElement('button')
  b.type = 'button'
  b.innerHTML = '<span>' + caseNumbers[i] + '</span>' + label
  b.setAttribute('aria-controls', 'pair')
  b.addEventListener('click', () => choose(i))
  el('scenarios').append(b)
  return b
})
let key,
  runs,
  titles,
  current = 0,
  timer = null
function choose(i) {
  pause()
  key = evaluationCases[i][0]
  titles = stages[key]
  runs = ['blind', 'checked'].map((policy) => simulate(key, policy))
  choices.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)))
  linkCase(i)
  el('track').replaceChildren(
    ...titles.map((title, index) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.title = title
      b.setAttribute('aria-label', 'Step ' + (index + 1) + ' of ' + titles.length + ', ' + title)
      b.innerHTML =
        '<span class="dot">' + (index + 1) + '</span><span class="stepname">' + title + '</span>'
      b.addEventListener('click', () => seek(index))
      return b
    }),
  )
  draw(titles.length - 1)
}
function visitBlock(time, count, empty) {
  const slot = (label, cls = '') =>
    '<span class="visit ' + cls + '">' + icon('calendar') + label + '</span>'
  return (
    '<div class="slot"><time datetime="' +
    (time === 10 ? '10:00' : '14:00') +
    '">' +
    time +
    (time === 10 ? ' AM' : ' PM') +
    '</time><div class="tickets">' +
    (count === 0
      ? '<span class="empty">' + empty + '</span>'
      : count === 1
        ? slot('Follow-up')
        : slot('Visit 1', 'double') + slot('Visit 2', 'double')) +
    '</div></div>'
  )
}
function status(run, done, s) {
  if (!done) {
    if (!current) return ['Original visit', 'neutral']
    if (key === 'taken') return ['Slot full', 'neutral']
    if (s.later > 1) return ['2 bookings', 'bad']
    if (s.action === 'Check status' && key === 'missed') return ['No booking yet', 'neutral']
    if (
      s.action === 'Retry once' ||
      (s.action === 'Check status' && key === 'lost') ||
      (s.action === 'Retry' && key !== 'pending')
    )
      return ['2 PM confirmed', 'neutral']
    return [current === 1 ? 'No reply' : 'Still pending', 'neutral']
  }
  if (run.outcome === 'duplicate') return ['2 bookings', 'bad']
  if (run.outcome === 'review')
    return [
      run.writes === 1 ? '1 pending request' : '2 pending requests',
      run.writes === 1 ? 'neutral' : 'bad',
    ]
  if (run.outcome === 'unchanged') return ['10 AM kept', 'good']
  return ['1 booking', 'good']
}
function staffNote(run) {
  if (run.outcome === 'review')
    return run.writes === 1
      ? 'Check the pending change before moving the visit.'
      : 'Review both pending requests before changing the schedule.'
  if (run.outcome === 'unchanged') return 'Keep 10 AM and offer a different time.'
  if (run.outcome === 'duplicate') return 'Check for duplicate records before sending reminders.'
  return 'The calendar shows one visit at 2 PM.'
}
function draw(step) {
  current = step
  const final = step === titles.length - 1
  if (final) pause()
  const view = runs.map((run, i) => {
    const s = run.steps[Math.min(step, run.steps.length - 1)]
    const done = step >= run.steps.length - 1
    const [heading, tone] = status(run, done, s)
    const text = done ? reasons[key][i] : s.detail
    const book =
      visitBlock(10, Number(s.original), 'Released') +
      visitBlock(2, s.later, key === 'taken' && step > 0 ? 'Unavailable' : 'No booking')
    const title = names[i]
    const calendar =
      (s.original ? '10 AM kept. ' : '10 AM released. ') +
      ['No 2 PM booking.', 'One 2 PM booking.', 'Two 2 PM bookings.'][s.later]
    const result =
      '<div class="outcome ' +
      tone +
      '">' +
      icon(tone === 'bad' ? 'warn' : tone === 'good' ? 'check' : 'clock') +
      heading +
      '</div>'
    const column =
      '<article><h2>' +
      title +
      '</h2>' +
      result +
      '<div class="schedule">' +
      book +
      '</div><p class="explain">' +
      text +
      '</p></article>'
    const history = run.steps
      .slice(0, step + 1)
      .map((event) => '<li><b>' + event.action + '</b><p>' + event.detail + '</p></li>')
      .join('')
    const note = done ? '<p><strong>Staff</strong> · ' + staffNote(run) + '</p>' : ''
    return {
      column,
      patient: s.patient,
      notice: title + ' · ' + heading + '. ' + calendar,
      trace: '<article><h3>' + title + '</h3><ol>' + history + '</ol>' + note + '</article>',
    }
  })
  const same = view[0].patient === view[1].patient
  const quotes = same
    ? '<q>' + view[0].patient + '</q>'
    : view.map((v, i) => '<div><b>' + names[i] + '</b><q>' + v.patient + '</q></div>').join('')
  el('message').classList.toggle('split', !same)
  el('message').innerHTML =
    (same
      ? '<span class="messageLabel">' + icon('message') + 'Patient message</span>'
      : '<span class="sr">Patient messages</span>') + quotes
  el('pair').innerHTML = view.map((v) => v.column).join('')
  el('trace').innerHTML = view.map((v) => v.trace).join('')
  el('prev').disabled = step === 0
  el('next').disabled = final
  Array.from(el('track').children).forEach((b, i) => {
    if (i === step) b.setAttribute('aria-current', 'step')
    else b.removeAttribute('aria-current')
    b.classList.toggle('past', i < step)
  })
  const action = timer ? 'Pause' : final ? 'Replay' : 'Play'
  el('play').innerHTML = icon(action.toLowerCase()) + action
  el('announcer').textContent =
    titles[step] +
    '. ' +
    (same ? view[0].patient + ' ' : '') +
    view.map((v) => v.notice + (same ? '' : ' ' + v.patient)).join(' ')
}
function pause() {
  if (timer !== null) clearInterval(timer)
  timer = null
}
function seek(i) {
  pause()
  draw(i)
}
el('prev').onclick = () => seek(current - 1)
el('next').onclick = () => seek(current + 1)
el('play').onclick = () => {
  if (timer !== null) {
    seek(current)
    return
  }
  timer = setInterval(() => draw(current + 1), 2600)
  draw(current === titles.length - 1 ? 0 : current)
}
window.addEventListener('pagehide', () => {
  if (timer) seek(current)
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && timer) seek(current)
})
startCases(choose)
