const report = comparePolicies()
const headers = report.map((p) => p.title)
const shortTitles = ['Retry', 'Defer', 'Check']
const compact = (full, mini) =>
  '<span class="wide">' + full + '</span><span class="small">' + mini + '</span>'
const tag = (r) =>
  '<span class="verdict ' +
  (r.pass ? 'good' : 'bad') +
  '">' +
  icon(r.pass ? 'check' : 'warn') +
  (r.issue || 'Pass') +
  '</span>'
const header = report
  .map((p, i) => {
    const marks = p.results.map((r) => '<i class="' + (r.pass ? 'hit' : 'miss') + '"></i>').join('')
    return (
      '<th scope="col">' +
      compact(headers[i], shortTitles[i]) +
      '<div class="score"><b>' +
      p.passed +
      '<small> / ' +
      p.results.length +
      '</small></b><span class="marks" aria-hidden="true">' +
      marks +
      '</span></div></th>'
    )
  })
  .join('')
const rows = evaluationCases
  .map(([, label], i) => {
    const cells = report.map((p) => '<td>' + tag(p.results[i]) + '</td>').join('')
    return (
      '<tr><th scope="row"><button type="button" aria-controls="view"><span class="caseNo">' +
      caseNumbers[i] +
      '</span>' +
      label +
      icon('next') +
      '</button></th>' +
      cells +
      '</tr>'
    )
  })
  .join('')
const totals = [
  ['Booking requests', 'Requests', 'creates'],
  ['Status lookups', 'Lookups', 'reads'],
  ['Staff reviews', 'Reviews', 'reviews'],
]
  .map(
    ([full, mini, k]) =>
      '<tr><th scope="row">' +
      compact(full, mini) +
      '</th>' +
      report.map((p) => '<td>' + p[k] + '</td>').join('') +
      '</tr>',
  )
  .join('')
el('matrix').innerHTML =
  '<table><caption class="sr">Cases passed and total actions for each policy</caption><thead><tr><th scope="col">Cases passed</th>' +
  header +
  '</tr></thead><tbody>' +
  rows +
  '</tbody><tfoot>' +
  totals +
  '</tfoot></table>'
const rowsUI = Array.from(el('matrix').querySelectorAll('tbody tr'))
rowsUI.forEach((row, i) => row.addEventListener('click', () => select(i)))
function select(i) {
  rowsUI.forEach((r, j) => {
    r.classList.toggle('selected', i === j)
    r.querySelector('button').setAttribute('aria-pressed', String(i === j))
  })
  linkCase(i)
  const [key, , what, goal] = evaluationCases[i]
  el('view').innerHTML =
    '<div class="caseInfo"><div><h2>' +
    what +
    '</h2><p>' +
    goal +
    '</p></div><a href="./index.html#' +
    key +
    '">Walk through this case ' +
    icon('arrow') +
    '</a></div>' +
    '<div class="caseRows">' +
    report
      .map((p, j) => {
        const r = p.results[i],
          s = r.last
        const booking =
          (s.original ? '10 AM kept' : '10 AM released') +
          ' · ' +
          ['No 2 PM booking', 'One 2 PM booking', 'Two 2 PM bookings'][s.later]
        const follow = r.reviews ? 'Staff review' : 'No staff review'
        return (
          '<article><div><h3>' +
          headers[j] +
          '</h3>' +
          tag(r) +
          '</div><q>' +
          s.patient +
          '</q><p>' +
          booking +
          '<br>' +
          follow +
          ' · ' +
          r.creates +
          (r.creates === 1 ? ' request' : ' requests') +
          '</p></article>'
        )
      })
      .join('') +
    '</div>'
}
startCases(select)
