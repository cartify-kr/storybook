'use strict'
const { parts, groups, pics, inventory, fixes, experiences, skills } = window.CT_AUDIT
const $ = (selector) => document.querySelector(selector)
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const open = (url, label, cls = '') =>
  '<a target="_blank" rel="noopener" class="' +
  cls +
  '" href="' +
  escape(url) +
  '">' +
  escape(label) +
  ' ↗</a>'
const option = (id, name, selected) =>
  '<option ' + (selected ? 'selected ' : '') + 'value="' + escape(id) + '">' + escape(name) + '</option>'
const tag = (text) => '<span>' + escape(text) + '</span>'
const button = (id, text, current) =>
  '<button type="button" data-key="' +
  id +
  '" aria-pressed="' +
  (id === current) +
  '">' +
  escape(text) +
  '</button>'
const widths = () =>
  '<div class="toggle" role="group" aria-label="화면 너비">' +
  [320, 375, 1280].map((w) => button(w, w + 'px', width)).join('') +
  '</div>'
const names = { screen: '서비스 화면', design: '디자인 문서', related: '관련 사례' }
let width = 375,
  active = 'ProductCard',
  current = 0,
  ref = 0,
  view = 'lab',
  fix = 0,
  frameObserver
const link = () => active + (current ? '/' + current : '')
function directory() {
  const term = $('#search').value.trim().toLowerCase()
  const ok = (p) =>
    [p.label, p.group, p.k, ...p.states.map((s) => s.name)].some((s) => s.toLowerCase().includes(term))
  let html = '',
    opts = ''
  for (const group of groups) {
    const list = group.parts.map((k) => parts[k]).filter(ok)
    if (!list.length) continue
    html +=
      '<h2>' +
      escape(group.group) +
      '</h2>' +
      list
        .map(
          (p) =>
            '<a data-part="' +
            p.k +
            '" href="#' +
            p.k +
            '" ' +
            (p.k === active ? 'aria-current="page"' : '') +
            '>' +
            escape(p.label) +
            '<span>' +
            p.states.length +
            '</span></a>',
        )
        .join('')
    opts +=
      '<optgroup label="' +
      escape(group.group) +
      '">' +
      list.map((p) => option(p.k, p.label, p.k === active)).join('') +
      '</optgroup>'
  }
  $('#directory').innerHTML = html || '<p>찾는 부품이 없습니다.</p>'
  $('#mobileList').innerHTML = (term ? option('', opts ? '검색 결과 선택' : '결과 없음', true) : '') + opts
  $('#mobileList').disabled = !opts
}
function buttonGroup(parent, fn) {
  parent.onclick = (e) => {
    const target = e.target.closest('button[data-key]')
    if (!target) return
    fn(Number(target.dataset.key))
  }
}
function setRef() {
  const item = pics[parts[active].refs[ref]]
  $('#sourcePic').innerHTML =
    '<a class="capture" aria-label="캡처를 원본 크기로 열기" target="_blank" rel="noopener" href="../' +
    escape(item.src) +
    '"><img alt="' +
    escape(item.brand + ' ' + item.title) +
    '" src="../' +
    escape(item.src) +
    '"></a><div class="foot"><div class="row"><strong>' +
    escape(item.brand) +
    '</strong>' +
    open(item.url, '출처') +
    '</div><p class="note">' +
    escape(item.note) +
    '</p><p>' +
    names[item.kind] +
    ' · ' +
    escape(item.date) +
    '</p></div>'
}
function fit() {
  const frame = $('#demo')
  if (!frame || view !== 'lab') return
  const box = frame.parentNode
  const scale = Math.min(1, box.clientWidth / width)
  frame.width = width
  frame.height = Math.round(box.clientHeight / scale)
  frame.style.transform = 'scale(' + scale + ')'
  $('#scale').textContent = scale < 0.995 ? Math.round(scale * 100) + '% 크기 · ' : ''
}
function gallery(reset = false) {
  const p = parts[active],
    state = p.states[current],
    m = state.widths[width]
  const demo = './frame.html#' + encodeURIComponent(state.id)
  const direct = '../compare.html#' + encodeURIComponent(state.id)
  const all = '../?path=/story/' + encodeURIComponent(state.id)
  const flags = [
    '조작 요소 ' + m.controls + '개',
    m.disabled ? '비활성 ' + m.disabled + '개' : '',
    m.open ? '대화창 열림' : '',
    m.error ? '오류 표시' : '',
    m.loading ? '로딩 표시' : '',
    m.motion.length ? '동작 줄이기 확인' : '',
    m.test ? '초점 · 호버 · 누르기 · 클릭' : '',
  ].filter(Boolean)
  $('#labLink').href = '#' + link()
  $('#work').innerHTML =
    '<div class="row"><div class="tagline">' +
    escape(p.group) +
    '</div><span class="count">컴포넌트 74개 · 상태 314개</span></div><div class="row"><h1>' +
    escape(p.label) +
    '</h1>' +
    widths() +
    '</div>' +
    '<div class="states" role="group" aria-label="표시할 상태">' +
    p.states.map((s, i) => button(i, s.name, current)).join('') +
    '</div>' +
    '<div class="cols ' +
    (width === 1280 ? 'wide' : '') +
    '"><section class="surface demo"><div class="row panelhead"><h2>CARTIFY</h2><div class="actions"><button id="reset">초기화</button>' +
    open(demo, '크게 보기') +
    '</div></div>' +
    '<div class="canvas"><iframe id="demo" title="카티파이 ' +
    escape(p.label + ' · ' + state.name) +
    '" width="' +
    width +
    '" src="' +
    demo +
    '"></iframe></div><div class="foot"><div class="row"><strong>' +
    escape(state.name) +
    '</strong><small class="sub"><span id="scale"></span>' +
    width +
    'px</small></div><div class="stats">' +
    flags.map(tag).join('') +
    '</div><p>' +
    (m.test
      ? '조작할 수 있는 요소 한 곳을 골라 초점과 마우스 동작을 확인했습니다.'
      : '이 상태에는 바로 조작할 수 있는 요소가 없습니다.') +
    (m.arrow ? ' 선택된 라디오 버튼에서 방향키로 이동했습니다.' : '') +
    '</p></div></section>' +
    '<section class="surface ref"><div class="row panelhead"><h2>참고 화면</h2><span class="count">' +
    p.refs.length +
    '건</span></div><div class="choice"><select id="pick" aria-label="참고 화면 선택">' +
    p.refs.map((id, i) => option(i, pics[id].brand + ' · ' + pics[id].title, i === ref)).join('') +
    '</select></div><div id="sourcePic"></div></section></div>' +
    '<div class="block"><h2>이 상태의 검사 결과</h2><p>320·375·1280px에서 가로 넘침, 이미지 누락, 자동 접근성 검사 위반이 발견되지 않았습니다. 위 결과는 상태를 처음 열었을 때의 기록입니다.</p><div class="actions">' +
    open(direct, '기존 디자인 비교') +
    open(all, '기존 스토리북') +
    '<a href="#method">검사 범위 보기</a></div></div>'
  const card = $('#demo')
  if (
    [
      'Icons',
      'Button',
      'Input',
      'Drop',
      'Badge',
      'OptionPicker',
      'QuantityStepper',
      'ProductPrice',
      'Progress',
      'Skeleton',
      'TypingDots',
      'Checkbox',
      'Radio',
      'Switch',
      'Wordmark',
      'Chip',
      'Pager',
    ].includes(p.k)
  )
    card.parentElement.classList.add('compact')
  $('#reset').onclick = () => {
    card.contentWindow.location.reload()
    card.focus()
  }
  $('#pick').onchange = (e) => {
    ref = Number(e.target.value)
    setRef()
  }
  setRef()
  buttonGroup($('.states'), (i) => {
    current = i
    history.replaceState(null, '', '#' + link())
    gallery()
    $('.states [aria-pressed=true]').focus({ preventScroll: true })
  })
  buttonGroup($('#work .toggle'), (n) => {
    width = n
    gallery()
    $('.toggle [aria-pressed=true]').focus({ preventScroll: true })
  })
  frameObserver?.disconnect()
  frameObserver = new ResizeObserver(fit)
  frameObserver.observe($('.canvas'))
  fit()
  if (reset) directory()
}
const figure = (src, title) =>
  '<figure><figcaption>' +
  escape(title) +
  '</figcaption><a href="./media/' +
  src +
  '" target="_blank" rel="noopener"><img src="./media/' +
  src +
  '" alt="' +
  escape(title) +
  ' 전체 화면"></a></figure>'
function changeView() {
  const [area, title, label, why, url] = fixes[fix]
  $('#changePane').innerHTML =
    '<div class="row grid-head"><select class="full" id="issue" aria-label="수정 항목 선택">' +
    fixes
      .map(([a, k, l], i) => option(i, (a === 'seller' ? '셀러센터' : '스토어') + ' · ' + l, i === fix))
      .join('') +
    '</select>' +
    widths() +
    '</div><div class="change-info"><h2>' +
    escape(label) +
    '</h2><p>' +
    escape(why) +
    '</p>' +
    open(url, '판단 근거', 'source') +
    '</div><div class="frames">' +
    figure('before-' + width + '-' + title + '.png', '수정 전') +
    figure('after-' + width + '-' + title + '.png', '수정 후') +
    '</div>' +
    '<div class="block"><h2>아이콘 도움말</h2><p>마우스를 올리거나 Tab으로 이동하면 설명이 보입니다. Esc로 설명만 닫을 수 있습니다. 상품명이 가려지지 않도록 공간이 충분하면 위로 펼칩니다.</p><div class="visuals">' +
    figure(width + '-tooltip.png', '장바구니') +
    figure('after-' + width + '-like-hint.png', '찜하기') +
    '</div></div>'
  $('#issue').onchange = (e) => {
    fix = +e.target.value
    history.replaceState(null, '', '#changes/' + fix)
    changeView()
    $('#issue').focus({ preventScroll: true })
  }
  buttonGroup($('#changes .toggle'), (n) => {
    width = n
    changeView()
    $('#changes .toggle [aria-pressed=true]').focus({ preventScroll: true })
  })
}
function changes() {
  $('#changes').innerHTML =
    '<div class="tagline">셀러센터와 고객용 스토어</div><h1>수정 전후</h1><p>같은 동작을 너비별로 반복해 셀러센터 101회, 스토어 66회를 비교했습니다. 아래에서 13개 사례를 골라 보세요.</p><div id="changePane"></div><div class="block"><h2>직접 조작한 화면</h2><div class="films">' +
    ['seller', 'buyer']
      .map(
        (a) =>
          '<figure><video playsinline preload="metadata" controls aria-label="' +
          (a === 'seller' ? '셀러센터' : '고객용 스토어') +
          ' 무음 시연" src="./media/' +
          a +
          '-states.mp4"></video><figcaption>' +
          open('./media/' + a + '-states.mp4', a === 'seller' ? '셀러센터 시연' : '고객용 스토어 시연') +
          '</figcaption></figure>',
      )
      .join('') +
    '</div></div>'
  changeView()
}
const columns = {
  focus: '초점',
  hover: '호버',
  press: '누름',
  activate: '클릭',
  key: '키보드',
  input: '입력',
  disabled: '비활성',
  selected: '선택',
  open: '펼침',
  loading: '로딩',
  alert: '오류·알림',
}
const category = { live: '화면에서 확인', lab: '라이브러리', studio: '개발 모드' }
function table() {
  let term = $('#lookup').value.trim().toLowerCase(),
    kind = $('#kind').value
  const list = inventory.filter(
    (m) =>
      (kind === 'all' || m.kind === kind) &&
      [m.path, m.name, m.area, parts[m.part]?.label || ''].join(' ').toLowerCase().includes(term),
  )
  $('#match').textContent = list.length + '개'
  $('#rows').innerHTML = list
    .map(
      (m) =>
        '<tr><th scope="row">' +
        escape(m.name) +
        '<small>' +
        escape(m.area) +
        '</small></th><td class="' +
        (m.sizes.length ? 'ok' : 'na') +
        '">' +
        (m.sizes.length ? 'PC · 모바일' : category[m.kind]) +
        '</td><td>' +
        (m.part ? '<a href="#' + m.part + '">' + escape(parts[m.part].label) + '</a>' : '—') +
        '</td>' +
        Object.keys(columns)
          .map((k) =>
            m.events[k]
              ? '<td class="ok" title="' + m.events[k].join(', ') + 'px">확인</td>'
              : '<td class="na">—</td>',
          )
          .join('') +
        '</tr>',
    )
    .join('')
  $('#empty').hidden = list.length !== 0
}
function listing() {
  $('#inventory').innerHTML =
    '<div class="tagline">구현된 컴포넌트 196개</div><h1>실제 화면에서 확인한 동작</h1><p>배포 화면의 156개는 PC와 모바일 너비에서 모두 표시됐습니다. 이 밖에 라이브러리 부품 24개와 개발 전용 편집기 부품 16개가 있습니다.</p>' +
    '<div class="row grid-head"><label class="find"><input type="search" id="lookup" placeholder="이름 또는 기능 검색" aria-label="이름 또는 기능 검색"></label><select id="kind" aria-label="검수 범위"><option value="all">모두</option><option value="live">사이트에서 확인한 부품</option><option value="lab">라이브러리에서 확인</option><option value="studio">개발 모드 전용</option></select><b id="match" role="status"></b></div><div class="scroll" tabindex="0" role="region" aria-label="컴포넌트별 관찰 기록"><table aria-label="구현 목록"><thead><tr><th scope="col">이름</th><th scope="col">노출 범위</th><th scope="col">관련 예시</th>' +
    Object.values(columns)
      .map((k) => '<th scope="col">' + k + '</th>')
      .join('') +
    '</tr></thead><tbody id="rows"></tbody></table><p id="empty">검색 결과가 없습니다.</p></div><div class="block"><h2>표 읽는 법</h2><p>확인은 해당 부품 안에서 한 번 이상 관찰한 동작입니다. 클릭·초점 등은 하위 요소를 포함합니다. 선택·오류·비활성 등은 그 요소를 직접 그린 부품에 표시합니다. 대시는 해당 기능이 없거나 관찰하지 못한 경우입니다. 관련 예시는 같은 용도의 디자인 시스템 화면입니다.</p><a href="#method">검사 근거와 한계 보기</a></div>'
  $('#lookup').oninput = table
  $('#kind').onchange = table
  table()
}
const list = (items) => '<ul class="list">' + items.map((x) => '<li>' + x + '</li>').join('') + '</ul>'
const block = (title, body) => '<section class="block"><h2>' + title + '</h2>' + body + '</section>'
function methods() {
  const docs = [
    ['https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/', 'WAI · 모달의 초점 복귀와 Esc'],
    ['https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/', 'WAI · 아이콘 도움말'],
    [
      'https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html',
      'WCAG · 포인터와 키보드로 도움말 유지·닫기',
    ],
    ['https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/', 'WAI · 일부 선택'],
    ['https://www.w3.org/WAI/ARIA/apg/patterns/radio/', 'WAI · 라디오 그룹 방향키'],
    ['https://design-system.service.gov.uk/components/error-message/', 'GOV.UK · 고칠 입력란과 오류 메시지'],
    ['https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion', 'MDN · 모션 줄이기'],
  ]
  const uses = [
    '검수 항목 선정',
    '키보드·폼·초점 점검',
    '가로 넘침과 상태별 검수',
    '입력과 가독성 점검',
    '시각적 위계 검토',
    '레이아웃과 표현 점검',
    '터치 대상과 오류 피드백',
  ]
  $('#method').innerHTML =
    '<div class="tagline">2026. 12. 31. · CARTIFY 웹 시안</div><h1>무엇을 어떻게 확인했나요?</h1><p>기준은 ' +
    open(
      'https://github.com/cartify-kr/storybook/commit/ed73ffaab818d82b672de0b11cdf900ba8b992c6',
      '기존 게시본 ed73ffa',
    ) +
    '입니다. 사이트 코드는 브라우저에 저장하는 합성 데이터를 사용합니다.</p>' +
    block(
      '디자인 시스템 74개 · 상태 314개',
      '<p>기존 스토리북의 컴포넌트와 패턴을 같은 예제 코드로 불러왔습니다. 320·375·1280px에서 942회 렌더링하고 가로 넘침, 이미지, 입력 글자 크기, 접근성 규칙을 검사했습니다. 조작 가능한 상태 230개는 너비별로 대표 요소 한 곳씩 총 690회 확인했습니다. 나머지 84개에는 활성화된 대상이 없습니다.</p><p>CSS 애니메이션을 감지한 25개 상태에서 동작 줄이기를 켜면 진행 중인 애니메이션이 남지 않았습니다. 모션을 감지한 수는 페이지를 연 직후 기준입니다. 서비스 캡처 116건, 디자인 문서 71건, 관련 자료 4건은 각 예시에 연결했습니다.</p>',
    ) +
    block(
      '사이트 코드 147개 · 공용 라이브러리 49개',
      '<p>검사용 복사본에서 React 부품이 실제 DOM을 그린 기록과 브라우저 이벤트를 연결했습니다. 사이트 131개와 공용 25개가 두 화면 크기에서 표시됐습니다. 공용 24개는 라이브러리 예제로 확인했고, 고급 상세 편집기 16개는 이 배포에서 열리지 않습니다. 두 목록은 집계 단위가 달라 서로 합산할 수 없습니다.</p><p>고객용 웹과 셀러센터는 239개 화면·너비 조합을 다시 확인했습니다. 접근성 자동 검사는 axe-core의 WCAG A·AA 관련 규칙을 사용했습니다. 모든 사용자 조합, 실제 단말이나 Safari, 운영체제 선택창 내부, 운영 서버, 실결제는 검증 범위에 포함하지 않았습니다.</p><div class="actions">' +
        open('../site-ux/', '이전 화면 검수') +
        open('./records.json', '측정 원자료') +
        '</div>',
    ) +
    block(
      '기존 스토리북의 전체 화면 9개',
      '<p>컴포넌트 상태와 별도로 세 너비에서 열림, 이미지와 가로 넘침을 확인했습니다.</p><div class="actions">' +
        Object.entries(experiences)
          .map(([k, v]) => open('../?path=/story/' + k, v))
          .join('') +
        '</div>',
    ) +
    block('동작을 정할 때 참고한 기준', list(docs.map(([u, n]) => open(u, n)))) +
    block('공개 UX 스킬과 검수 문서', list(skills.map(([n, u], i) => open(u, n + ' · ' + uses[i]))))
}
function render() {
  const [key, n] = location.hash.slice(1).split('/')
  view = ['changes', 'inventory', 'method'].includes(key) ? key : 'lab'
  document.querySelectorAll('main>section').forEach((el) => {
    el.hidden = el.id !== view
  })
  document.querySelectorAll('nav a').forEach((el, i) => {
    if ((i === 0 && view === 'lab') || el.hash === '#' + view) el.setAttribute('aria-current', 'page')
    else el.removeAttribute('aria-current')
  })
  document.querySelectorAll('video').forEach((v) => v.pause())
  if (view !== 'lab') {
    frameObserver?.disconnect()
    $('#work').replaceChildren()
  }
  if (view === 'changes') {
    fix = Number.isInteger(+n) && fixes[+n] ? +n : 0
    changes()
  }
  if (view === 'lab') {
    active = Object.hasOwn(parts, key) ? key : 'ProductCard'
    current = Number.isInteger(+n) && parts[active].states[+n] ? +n : 0
    ref = 0
    if (!$('#search').value || !$('#directory [data-part="' + active + '"]')) $('#search').value = ''
    gallery(true)
    if ($('#directory [aria-current]')) $('#directory [aria-current]').scrollIntoView({ block: 'nearest' })
  }
  if (view === 'inventory') listing()
  if (view === 'method') methods()
  document.title = ($('main>section:not([hidden]) h1')?.textContent || '검수') + ' · CARTIFY'
  scrollTo(0, 0)
  requestAnimationFrame(() => scrollTo(0, 0))
}
$('#search').oninput = directory
$('#search').onkeydown = (e) => {
  if (e.key === 'Enter') {
    const target = $('#directory a')
    if (target) location.hash = target.hash
  }
}
$('#mobileList').onchange = (e) => {
  if (e.target.value) location.hash = e.target.value
}
window.addEventListener('hashchange', render)
render()
