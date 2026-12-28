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
  button.setAttribute('aria-label', `${button.textContent}: ${channel.name}`)
  button.onclick = async () => {
    await setChannel(channel, isBlocked ? null : 'blocked')
    for (const item of page.hidden) if (item.channel === channel.id) item.allowed = false
    await showChannel()
    showHidden()
  }
}

const showVideo = () => {
  const video = page?.video
  $('video').hidden = !video
  if (!video) return
  const button = $('video').querySelector('button')
  button.textContent = t(video.marked ? 'popup.unmark' : 'popup.mark')
  button.onclick = async () => {
    await setMarked(video, !video.marked)
    video.marked = !video.marked
    showVideo()
  }
  showReport(video)
}
// Offered for a marked video whose channel is not on the community list yet.
const showReport = async video => {
  $('report').hidden = true
  if (!video.marked || !video.channel || (await listedChannels([video.channel])).has(video.channel)) return
  const marked = YTC.cleanVideos((await store.get('marked')).marked).filter(v => v.channel === video.channel)
  $('report').replaceChildren(reportLink({ id: video.channel, name: video.name }, marked))
  $('report').hidden = !video.marked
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
    if (item.why === 'marked') {
      const button = el('button', { textContent: t('popup.unmark') })
      button.setAttribute('aria-label', `${button.textContent}: ${item.title}`)
      button.onclick = async () => { await setMarked(item, false); li.remove() }
      li.append(button)
    } else if (item.channel) {
      if (item.allowed) {
        li.append(el('span', { className: 'muted small', textContent: t('popup.allowed') }))
        return li
      }
      const label = t('popup.alwaysChannel', item.name || item.channel)
      const button = el('button', { textContent: t('popup.always'), title: label })
      button.setAttribute('aria-label', label)
      button.onclick = async () => {
        await setChannel({ id: item.channel, name: item.name }, 'allowed')
        for (const other of hidden) if (other.channel === item.channel) other.allowed = true
        await showChannel()
        showHidden()
      }
      li.append(button)
    }
    return li
  }))
}

const show = async () => {
  await showSettings(changed)
  await showChannel()
  showVideo()
  showHidden()
}
const askPage = async () => { page = tab && await chrome.tabs.sendMessage(tab.id, { type: 'page' }).catch(() => null) }
const showReload = text => {
  const span = $('reload').querySelector('span')
  span.dataset.text = text // so that a language change translates it too
  span.textContent = t(text)
  $('reload').hidden = false
}
const changed = async key => {
  if (key === 'lang') await show()
  if (!page) return
  if (key === 'thumbs' || (key === 'enabled' && (await readSettings()).thumbs !== 'off')) showReload('popup.reload')
  // Give the page a moment to filter again before asking what is hidden.
  await new Promise(r => setTimeout(r, 250))
  const allowed = new Set((page.hidden || []).filter(i => i.allowed).map(i => i.channel))
  await askPage()
  for (const item of page?.hidden || []) item.allowed = allowed.has(item.channel)
  showHidden()
}

$('options').onclick = () => chrome.runtime.openOptionsPage()
$('reload').querySelector('button').onclick = async () => { await chrome.tabs.reload(tab.id); window.close() }

;(async () => {
  await show()
  ;[tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  await askPage()
  await showChannel()
  showVideo()
  showHidden()
  // A tab that was open before the extension was installed has no script in it yet.
  if (!page && /^https:\/\/www\.youtube\.com\//.test(tab?.url)) showReload('popup.start')
})()
