const KEYS = ['settings', 'blocked', 'allowed', 'keywords']

const clean = data => ({
  settings: YTC.cleanSettings(data.settings),
  blocked: YTC.cleanChannels(data.blocked),
  allowed: YTC.cleanChannels(data.allowed),
  keywords: YTC.cleanKeywords(data.keywords),
})

const showChannels = (key, channels) => {
  if (!channels.length) return $(key).replaceChildren(el('li', { className: 'muted', textContent: t('options.none') }))
  $(key).replaceChildren(...channels.map(channel => {
    const button = el('button', { textContent: t('options.remove') })
    button.setAttribute('aria-label', t('options.removeChannel', channel.name))
    button.onclick = () => setChannel(channel, null)
    return el('li', {}, el('a', { className: 'name', href: 'https://www.youtube.com/channel/' + channel.id, target: '_blank', textContent: channel.name }), button)
  }))
}

const showList = (meta = {}) => {
  const locale = YTC.locale() === 'fi' ? 'fi-FI' : 'en-GB'
  const parts = [meta.count
    ? t('options.listStatus', meta.count.toLocaleString(locale), new Date(meta.checked).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' }))
    : t('options.listMissing')]
  if (meta.error) parts.push(t('options.listError', t('error.' + meta.error.code, meta.error.detail)))
  $('listStatus').textContent = parts.join(' ')
  $('listStatus').classList.toggle('error', !!meta.error)
}

const showLists = async () => {
  const s = await store.get(['blocked', 'allowed', 'listMeta'])
  showChannels('blocked', YTC.cleanChannels(s.blocked))
  showChannels('allowed', YTC.cleanChannels(s.allowed))
  showList(s.listMeta)
}
const showKeywords = async () => { $('keywords').value = YTC.cleanKeywords((await store.get('keywords')).keywords).join('\n') }
const show = async () => {
  await showSettings(key => { if (key === 'lang') show() })
  $('keywordStatus').textContent = ''
  $('backupStatus').textContent = ''
  await showLists()
}

$('saveKeywords').onclick = async () => {
  await store.set({ keywords: YTC.cleanKeywords($('keywords').value.split('\n')) })
  await showKeywords()
  $('keywordStatus').textContent = t('options.saved')
}
$('keywords').oninput = () => { $('keywordStatus').textContent = '' }

$('updateList').onclick = async () => {
  $('updateList').disabled = true
  $('listStatus').textContent = t('options.updating')
  await chrome.runtime.sendMessage({ type: 'updateList' })
  await showLists()
  $('updateList').disabled = false
}

$('export').onclick = async () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'siisti', ...clean(await store.get(KEYS)) }, null, 2)], { type: 'application/json' }))
  el('a', { href: url, download: 'siisti.json' }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10e3)
}
$('import').onclick = () => $('file').click()
$('file').onchange = async () => {
  let message = 'options.imported'
  try {
    const data = JSON.parse(await $('file').files[0].text())
    if (!['siisti', 'youtube-clean'].includes(data?.app)) throw new Error()
    await store.set(clean(data))
    await show()
    await showKeywords()
  } catch {
    message = 'options.importError'
  }
  $('backupStatus').textContent = t(message)
  $('file').value = ''
}

store.onChanged.addListener(changes => {
  if (changes.blocked || changes.allowed || changes.listMeta) showLists()
  if (!changes.settings) return
  // The popup may have changed something. Only the values are updated, so focus stays put.
  const now = YTC.cleanSettings(changes.settings.newValue)
  $('enabled').checked = now.enabled
  for (const [key, value] of Object.entries(now)) {
    const input = $('set-' + key)
    if (input) input[typeof value === 'boolean' ? 'checked' : 'value'] = value
  }
})
show()
showKeywords()
