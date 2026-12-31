const $ = (s) => document.querySelector(s)
const $$ = (s) => [...document.querySelectorAll(s)]
const { rows, extra, sources, totals } = evidence
const modes = {
  flow: extra,
  seller: rows.filter((r) => r.site === 'seller'),
  store: rows.filter((r) => r.site === 'store'),
}
const $choose = $('#choose')
const names = { store: '고객 스토어', seller: '셀러센터' }
const el = (type, text) => {
  const node = document.createElement(type)
  node.textContent = text
  return node
}
const link = (title, href) => {
  const a = el('a', title + ' ↗')
  a.href = href
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  return a
}
let mode, current, width
const after = $('#after')
function update(setHash = true) {
  const items = modes[mode]
  const item = items[current]
  const isFlow = mode === 'flow'
  const size = item.images[width] ? width : isFlow ? 320 : 375
  for (const btn of $$('[data-tab]')) btn.setAttribute('aria-pressed', btn.dataset.tab === mode)
  for (const btn of $$('[data-width]')) {
    btn.hidden = !item.images[btn.dataset.width]
    btn.setAttribute('aria-pressed', btn.dataset.width === String(size))
  }
  $('.sizes').hidden = Object.keys(item.images).length === 1
  if ($choose.dataset.active !== mode) {
    $choose.replaceChildren(
      ...items.map((entry, i) => new Option(String(i + 1).padStart(2, '0') + '  ' + entry.name, String(i))),
    )
    $choose.dataset.active = mode
  }
  $choose.value = String(current)
  const [a, b] = item.images[size]
  $('.canvas').style.setProperty('--frame', size + 'px')
  $('#oldLink').href = $('#oldPhoto').href = $('#before').src = a
  $('#newLink').href = $('#newPhoto').href = after.src = b
  $('#before').alt = item.name + ' 수정 전 ' + size + 'px 확대'
  after.alt = item.name + ' 수정 후 ' + size + 'px 확대'
  const [query, route] = item.path.startsWith('?') ? item.path.split('#') : ['', item.path]
  $('#open').href = '../' + item.site + '/' + (query ? query + '&' : '?') + 'v=ux31#' + route
  $('#summary').textContent = names[item.site] + ' · ' + item.why
  $('#context').textContent =
    size +
    'px 화면 · ' +
    (isFlow
      ? '진행 중 캡처로, 메뉴를 새로 열면 저장 상태에 따라 다를 수 있습니다.'
      : '첫 화면의 동일 구간을 캡처했습니다. 공통 동작만 달라진 화면은 겉모습이 같을 수 있습니다.') +
    '  확인한 테스트 — ' +
    item.tests
  $('#ref').replaceChildren(...item.refs.map((k) => link(sources[k][0], sources[k][2])))
  document.title = item.name + ' · CARTIFY UX 검수'
  if (setHash) history.replaceState(null, '', '#' + mode + '-' + (current + 1) + '-' + size)
}
function restore(initial = false) {
  const hit = /^#(store|seller|flow)-(\d+)-(320|375|1280)$/.exec(location.hash)
  if (hit && modes[hit[1]][Number(hit[2]) - 1]) {
    mode = hit[1]
    current = Number(hit[2]) - 1
    width = Number(hit[3])
  } else if (initial) {
    mode = 'flow'
    current = 6
    width = 320
  } else return
  update(false)
}
for (const btn of $$('[data-tab]'))
  btn.onclick = () => {
    if (mode === btn.dataset.tab) return
    mode = btn.dataset.tab
    current = 0
    width = mode === 'flow' ? 320 : mode === 'seller' && innerWidth >= 900 ? 1280 : 375
    update()
  }
for (const btn of $$('[data-width]'))
  btn.onclick = () => {
    width = Number(btn.dataset.width)
    update()
  }
$choose.onchange = () => {
  current = Number($choose.value)
  update()
}
$('#prev').onclick = () => {
  current = (current + modes[mode].length - 1) % modes[mode].length
  update()
}
$('#next').onclick = () => {
  current = (current + 1) % modes[mode].length
  update()
}
window.addEventListener('hashchange', () => restore())
restore(true)
const labels = {
  tiny: '가로 또는 세로 24px 미만 조작 영역 후보',
  inputs: '글자 크기 16px 미만 입력칸',
  wrap: '영역 밖으로 내용이 넘친 조작 요소',
  overflow: '문서 전체의 가로 넘침',
  broken: '불러오지 못한 이미지',
  axe: '자동 접근성 검사에서 문제 감지',
}
for (const [key, name] of Object.entries(labels)) {
  const tr = document.createElement('tr')
  const th = el('th', name)
  th.scope = 'row'
  tr.append(th, el('td', totals.before[key]), el('td', totals.after[key]))
  $('#metrics').append(tr)
}
for (const [label, text, url] of Object.values(sources)) {
  const row = document.createElement('div')
  row.append(link(label, url), el('p', text))
  $('#reading').append(row)
}
for (const [id, text] of Object.entries({
  'A-search': '검색 수정 우선',
  'B-search': '기존 필터 유지',
  'A-leave': '이탈 확인창',
  'B-leave': '하단 안내 패널',
})) {
  const div = document.createElement('div')
  div.append(
    el('strong', text),
    document.createElement('br'),
    ...[320, 375, 1280].map((size) => link(String(size), 'design/' + id + '-' + size + '.png')),
  )
  $('#variants').append(div)
}

for (const button of $$('.mode button')) {
  button.onclick = () => {
    for (const option of $$('.mode button')) option.setAttribute('aria-pressed', option === button)
    $('.canvas').dataset.mode = button.dataset.mode
  }
}
