const el = (id) => document.getElementById(id)
const symbols = {
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  message:
    'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm3 5h8m-8 4h5',
  check: 'M4 12l5 5L20 6',
  warn: 'M12 7v6m0 3v.4M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  clock: 'M12 6v6l4 2m6-2a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  down: 'M5 9l7 7 7-7',
  replay: 'M4 4v6h6M4.5 10a8.5 8.5 0 1 1 .8 7',
  play: 'M6 4l13 8-13 8Z',
  pause: 'M8 5v14M16 5v14',
  trace: 'M9 5h12M9 12h12M9 19h12M3 5h1m-1 7h1m-1 7h1',
  info: 'M12 11v6m0-10v.3M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  calendar:
    'M3 9h18M7 3v4M17 3v4M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M8 14h3',
}
const icon = (name) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + symbols[name] + '"/></svg>'
function startCases(choose) {
  const readCase = () => evaluationCases.findIndex(([key]) => location.hash === '#' + key)
  window.addEventListener('hashchange', () => {
    const next = readCase()
    if (next >= 0 || !location.hash) choose(Math.max(0, next))
  })
  choose(Math.max(0, readCase()))
}
function linkCase(i) {
  const hash = '#' + evaluationCases[i][0]
  if (location.hash !== hash && (location.hash || i !== 0)) {
    // The selected case stays shareable. Some local file viewers restrict history changes.
    try {
      history.replaceState(null, '', hash)
    } catch {
      /* The cross-page links still work offline. */
    }
  }
  for (const link of [el('related'), document.querySelector('.mast nav a:not([aria-current])')]) {
    link.hash = hash
  }
}
document.querySelectorAll('[data-icon]').forEach((node) => {
  node.innerHTML = icon(node.dataset.icon)
})
const caseNumbers = ['01', '02', '03', '04']
