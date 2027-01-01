// Shared by the popup and the options page.
const { t, reportUrl } = YTC
const store = chrome.storage.local
const $ = id => document.getElementById(id)

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...children)
  return node
}

const readSettings = async () => YTC.cleanSettings((await store.get('settings')).settings)
const writer = method => !YTC.safari ? YTC[method] : async (...args) => {
  const result = await chrome.runtime.sendMessage({ type: 'write', method, args })
  if (!result) throw new Error('Siisti could not save ' + method)
  return result.value
}
const changeSetting = writer('changeSetting')
const setChannel = writer('setChannel')
const setMarked = writer('setMarked')
const restoreBackup = writer('restoreBackup')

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
const showSettings = async (onChange, groups = YTC.GROUPS) => {
  const settings = await readSettings()
  document.documentElement.lang = YTC.setLanguage(settings.lang)
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t(node.dataset.text)
  if ($('enabled')) {
    $('enabled').checked = settings.enabled
    $('enabled').setAttribute('aria-label', t('main.switch'))
    $('paused').hidden = settings.enabled
    $('enabled').onchange = async () => {
      await changeSetting('enabled', $('enabled').checked)
      $('paused').hidden = $('enabled').checked
      onChange('enabled')
    }
  }
  const focused = document.activeElement?.id
  const open = [...document.querySelectorAll('.settings details[open]')].map(d => d.id)
  document.querySelector('.settings').replaceChildren(...Object.entries(groups).map(([group, items]) => {
    const rows = Object.entries(items).map(([key, kind]) => settingRow(key, kind, settings[key], onChange))
    const id = 'group-' + group
    if (group === 'ask') return el('div', {}, ...rows) // the welcome page has its own heading
    // The popup is short, so the groups that are needed least start closed there.
    return document.body.classList.contains('popup') && ['more', 'language'].includes(group)
      ? el('details', { id, open: open.includes(id) }, el('summary', { textContent: t('group.' + group) }), ...rows)
      : el('section', { id }, el('h2', { textContent: t('group.' + group) }), ...rows)
  }))
  if (focused) $(focused)?.focus()
}

// Of these channels, the ones that are already on the AI channel list.
const listedChannels = async ids => new Set((await chrome.runtime.sendMessage({ type: 'lookup', videos: [], channels: ids }).catch(() => null))?.listed || [])
const reportLink = (channel, videos) => el('a', {
  href: reportUrl(channel, videos), target: '_blank', rel: 'noreferrer', textContent: t('report.link'), title: t('report.help'),
})
