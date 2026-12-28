let tab = null, page = null

const showChannel = async () => {
  const channel = page?.channel
  if (!channel) return
  const { blocked } = await store.get('blocked')
  const isBlocked = YTC.cleanChannels(blocked).some(c => c.id === channel.id)
  const box = $('channel')
  box.hidden = false
  box.querySelector('.name').textContent = channel.name
  const button = box.querySelector('button')
  button.textContent = t(isBlocked ? 'popup.unblock' : 'popup.block')
  button.onclick = async () => { await setChannel(channel, isBlocked ? null : 'blocked'); showChannel() }
}

const showHidden = () => {
  const hidden = page?.hidden || []
  const box = $('hidden')
  box.hidden = !hidden.length
  box.querySelector('summary').textContent = t('popup.filtered', hidden.length)
  box.querySelector('ul').replaceChildren(...hidden.map(item => {
    const li = el('li', {}, el('div', {},
      el('div', { className: 'name', textContent: item.title || item.id, title: item.title }),
      el('div', { className: 'name muted small', textContent: [t('why.' + item.why), item.name].filter(Boolean).join(' · ') })))
    if (item.channel) {
      const done = () => el('span', { className: 'muted small', textContent: t('popup.allowed') })
      const button = el('button', { textContent: t('popup.always'), title: t('popup.alwaysChannel', item.name) })
      button.onclick = async () => {
        await setChannel({ id: item.channel, name: item.name }, 'allowed')
        item.allowed = true
        button.replaceWith(done())
      }
      li.append(item.allowed ? done() : button)
    }
    return li
  }))
}

const show = async () => {
  await showSettings(changed)
  await showChannel()
  showHidden()
}
const askPage = async () => { page = tab && await chrome.tabs.sendMessage(tab.id, { type: 'page' }).catch(() => null) }
const showReload = text => {
  $('reload').querySelector('span').textContent = t(text)
  $('reload').hidden = false
}
const changed = async key => {
  if (key === 'lang') await show()
  if (!page) return
  if (key === 'thumbs' || key === 'enabled') showReload('popup.reload')
  // Give the page a moment to filter again before asking what is hidden.
  await new Promise(r => setTimeout(r, 250))
  await askPage()
  showHidden()
}

$('options').onclick = () => chrome.runtime.openOptionsPage()
$('reload').querySelector('button').onclick = async () => { await chrome.tabs.reload(tab.id); window.close() }

;(async () => {
  await show()
  ;[tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  await askPage()
  await showChannel()
  showHidden()
  // A tab that was open before the extension was installed has no script in it yet.
  if (!page && /^https:\/\/www\.youtube\.com\//.test(tab?.url)) showReload('popup.start')
})()
