// Skips segments that the SponsorBlock community has marked in the video being watched.
(() => {
  const { segmentAt, cleanSettings, t } = YTC
  const root = document.documentElement
  let kinds = []
  let video = '', segments = [], tries = 0, retryAt = 0
  let visit = 0 // changes with every video, also when the same one comes back

  const load = async id => {
    tries++
    retryAt = Infinity
    const current = visit
    let answer = null
    try { answer = await chrome.runtime.sendMessage({ type: 'segments', id }) } catch { /* the extension was reloaded */ }
    if (current !== visit) return
    if (answer) segments = answer
    else if (tries < 3) retryAt = performance.now() + 15e3
  }

  document.addEventListener('timeupdate', event => {
    if (!kinds.length) return
    const player = event.target.closest?.('#movie_player')
    if (!player) return
    if (player.classList.contains('ad-showing')) return hideNotice()
    const id = root.getAttribute('data-ytc-video') || ''
    if (id !== video) { video = id; visit++; segments = []; tries = 0; retryAt = 0; hideNotice() }
    if (id && performance.now() >= retryAt) load(id)
    const media = event.target
    const segment = segmentAt(segments, media.currentTime, media.duration, kinds)
    if (!segment) return
    // Segments can overlap or follow each other: jump over all of them at once, and undo them together.
    const from = media.currentTime
    let to = from
    for (let s = segment; s; s = segmentAt(segments, to, media.duration, kinds)) to = Math.min(s.end, media.duration)
    media.currentTime = to
    showNotice(player, segment, () => {
      for (const s of segments) if (s.start < to && s.end > from) s.undone = true
      media.currentTime = from
    })
  }, true)

  // The player is loading something else, so Undo would move the wrong video.
  document.addEventListener('emptied', event => { if (event.target.closest?.('#movie_player')) hideNotice() }, true)

  // --- Notice with an undo button ---------------------------------------------------------------
  let notice = null, timer = 0
  const hideNotice = () => { clearTimeout(timer); notice?.remove(); notice = null }
  const showNotice = (player, segment, undo) => {
    hideNotice()
    const text = document.createElement('span')
    text.textContent = t('skip.' + segment.kind)
    const button = document.createElement('button')
    button.textContent = t('skip.undo')
    button.addEventListener('click', () => { undo(); hideNotice() })
    notice = document.createElement('div')
    notice.className = 'ytc-notice'
    notice.setAttribute('role', 'status')
    notice.append(text, button)
    // The player would take these as play, pause and fullscreen.
    for (const type of ['click', 'dblclick', 'mousedown', 'pointerdown', 'keydown', 'keyup']) notice.addEventListener(type, e => e.stopPropagation())
    player.prepend(notice) // first, so that Tab reaches it at once
    // Stays while it is being pointed at or focused.
    const expire = () => { if (notice?.matches(':hover, :focus-within')) timer = setTimeout(expire, 2000); else hideNotice() }
    timer = setTimeout(expire, 6000)
  }

  const read = async () => {
    const s = cleanSettings((await chrome.storage.local.get('settings')).settings)
    kinds = !s.enabled ? [] : [...(s.sponsors ? ['sponsor'] : []), ...(s.selfPromo ? ['selfpromo', 'interaction'] : [])]
    if (!kinds.length) hideNotice()
  }
  chrome.storage.local.onChanged.addListener(changes => { if (changes.settings) read() })
  read()
})()
