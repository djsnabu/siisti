// Shared by the popup and the options page.
const { t } = YTC
const store = chrome.storage.local
const $ = id => document.getElementById(id)

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...children)
  return node
}

const readSettings = async () => YTC.cleanSettings((await store.get('settings')).settings)
// One at a time, so that two quick changes cannot overwrite each other.
let writing = Promise.resolve()
const changeSetting = (key, value) => (writing = writing.catch(() => {})
  .then(async () => store.set({ settings: { ...(await readSettings()), [key]: value } })))

const settingRow = (key, kind, value, onChange) => {
  const id = 'set-' + key, text = 'set.' + key
  const isMenu = !!kind.options
  const input = isMenu
    ? el('select', { id }, ...kind.options.map(v => el('option', { value: v, textContent: t(`${text}=${v}`), selected: v === value })))
    : el('input', { id, type: 'checkbox', checked: value })
  input.addEventListener('change', async () => {
    await changeSetting(key, isMenu ? input.value : input.checked)
    onChange(key)
  })
  const row = el('div', { className: isMenu ? 'row wide' : 'row' }, el('label', { htmlFor: id, textContent: t(text) }), input)
  if (YTC.hasText(text + '.hint')) {
    row.append(el('span', { className: 'hint', id: id + '-hint', textContent: t(text + '.hint') }))
    input.setAttribute('aria-describedby', id + '-hint')
  }
  return row
}

// Draws the shared parts. onChange gets the key of a changed setting.
const showSettings = async onChange => {
  const settings = await readSettings()
  document.documentElement.lang = YTC.setLanguage(settings.lang)
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t(node.dataset.text)
  $('enabled').checked = settings.enabled
  $('enabled').onchange = async () => {
    await changeSetting('enabled', $('enabled').checked)
    onChange('enabled')
  }
  const focused = document.activeElement?.id
  document.querySelector('.settings').replaceChildren(...Object.entries(YTC.GROUPS).map(([group, items]) =>
    el('section', {}, el('h2', { textContent: t('group.' + group) }),
      ...Object.entries(items).map(([key, kind]) => settingRow(key, kind, settings[key], onChange)))))
  if (focused) $(focused)?.focus()
}

// A channel is on at most one of the two lists.
const setChannel = async (channel, list) => {
  const now = await store.get(['blocked', 'allowed'])
  const next = {}
  for (const key of ['blocked', 'allowed']) {
    const rest = YTC.cleanChannels(now[key]).filter(c => c.id !== channel.id)
    next[key] = key === list ? YTC.cleanChannels([...rest, channel]) : rest
  }
  await store.set(next)
}
