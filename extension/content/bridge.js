// Runs in the page's own world (MAIN). The isolated content script cannot see YouTube's
// element data or player API, so this copies the few facts it needs into attributes.
// Everything here touches undocumented internals: fail quietly, never throw into the page.
(() => {
  const CHANNEL = /^UC[\w-]{22}$/
  const attempt = fn => { try { return fn() } catch { return undefined } }
  const isOn = name => (document.documentElement.getAttribute('data-ytc-on') || '').split(' ').includes(name)

  // --- Card data ----------------------------------------------------------------------------
  // Collects browseEndpoint ids in order. A plain text search for "UC..." would also hit tracking tokens.
  const channelsIn = (node, out = [], depth = 0) => {
    if (!node || typeof node !== 'object' || depth > 30) return out
    const id = node.browseEndpoint?.browseId
    if (typeof id === 'string' && CHANNEL.test(id) && !out.includes(id)) out.push(id)
    for (const key in node) channelsIn(node[key], out, depth + 1)
    return out
  }

  // Older elements keep their data in .data. On newer ones .data exists but is not the card's
  // content, which is behind the rawProps signal instead.
  const rawData = card => {
    for (const own of [card.data, attempt(() => card.rawProps.data())]) {
      const content = own?.content || own
      const data = content?.lockupViewModel || content?.videoRenderer || content
      if (data?.contentId || data?.videoId) return data
    }
    // The artist box at the top of search results keeps the data of all its cards itself.
    const box = card.closest('yt-official-card-view-model')
    const id = box && /[?&]v=([\w-]{11})/.exec(card.querySelector('a[href*="/watch"]')?.getAttribute('href'))?.[1]
    return id ? findLockup(attempt(() => box.rawProps.data()), id) : null
  }
  const findLockup = (node, id, depth = 0) => {
    if (!node || typeof node !== 'object' || depth > 14) return null
    if (node.lockupViewModel?.contentId === id) return node.lockupViewModel
    for (const key in node) {
      const found = findLockup(node[key], id, depth + 1)
      if (found) return found
    }
    return null
  }

  const describe = data => {
    if (data.contentId) {
      const meta = data.metadata?.lockupMetadataViewModel
      return {
        v: data.contentId,
        type: String(data.contentType || '').replace('LOCKUP_CONTENT_TYPE_', ''),
        channels: channelsIn(meta?.image).concat(channelsIn(meta?.metadata)).filter((id, i, all) => all.indexOf(id) === i),
        name: meta?.metadata?.contentMetadataViewModel?.metadataRows?.[0]?.metadataParts?.[0]?.text?.content || '',
        meta: (meta?.metadata?.contentMetadataViewModel?.metadataRows || [])
          .flatMap(row => row.metadataParts || []).map(part => part.text?.content).filter(Boolean),
      }
    }
    if (data.videoId) {
      const owner = data.ownerText || data.shortBylineText || data.longBylineText
      return {
        v: data.videoId,
        type: 'VIDEO',
        channels: channelsIn([owner, data.channelThumbnailSupportedRenderers]),
        name: owner?.runs?.[0]?.text || '',
        meta: [data.publishedTimeText?.simpleText || ''],
      }
    }
    return null
  }

  const seen = new WeakMap()
  document.addEventListener('ytc-annotate', event => {
    const cards = event.target === document ? document.querySelectorAll(event.detail)
      : [event.target, ...event.target.querySelectorAll(event.detail)]
    for (const card of cards) {
      attempt(() => {
        const data = rawData(card)
        if (!data) return
        const before = seen.get(card), id = data.contentId || data.videoId
        if (before?.data === data && before.id === id) return
        const info = describe(data)
        if (!info) return
        seen.set(card, { data, id })
        card.setAttribute('data-ytc-info', JSON.stringify(info))
      })
    }
  })

  // --- Current channel, for the popup's block button -----------------------------------------
  // window.ytInitialData still describes the first page after in-page navigation, so it is not used.
  document.addEventListener('ytc-page', () => {
    const page = attempt(() => {
      const video = location.pathname === '/watch' ? new URLSearchParams(location.search).get('v')
        : /^\/live\/([\w-]{11})/.exec(location.pathname)?.[1]
      if (video) {
        const d = document.getElementById('movie_player').getPlayerResponse().videoDetails
        return d.videoId === video && { id: d.channelId, name: d.author, video: d.videoId, title: d.title }
      }
      const d = document.querySelector('ytd-browse:not([hidden])').data.metadata.channelMetadataRenderer
      return { id: d.externalId, name: d.title }
    })
    document.documentElement.setAttribute('data-ytc-page', page && CHANNEL.test(page.id) ? JSON.stringify(page) : '')
  })

  // --- Which video is in the player -----------------------------------------------------------
  // The address changes before the player does, so skipping segments needs the player's own answer.
  const noteVideo = () => {
    const id = document.getElementById('movie_player')?.getVideoData?.().video_id || ''
    if (document.documentElement.getAttribute('data-ytc-video') !== id) document.documentElement.setAttribute('data-ytc-video', id)
  }

  // --- Original audio track -------------------------------------------------------------------
  // The id suffix gives the kind: .4 original, .3 human dub, .10 auto-dub. isDefault only means
  // "matches the UI language", so it points at the dub.
  const trackId = track => track?.getLanguageInfo?.()?.id || ''
  const isOriginal = track => /\.4$/.test(trackId(track)) || attempt(() => atob(track.id.split(';')[1]).includes('original')) === true
  let video = '', heldSince = null, settled = false, menu = null

  const checkAudio = () => {
    if (!isOn('originalAudio')) { video = ''; return } // start over if it is switched on again
    const player = document.getElementById('movie_player')
    if (!player?.getAvailableAudioTracks) return
    const id = player.getVideoData?.().video_id
    if (id !== video) { video = id; settled = false; heldSince = null; menu = null }
    if (settled || !id || player.classList.contains('ad-showing')) return
    const tracks = player.getAvailableAudioTracks()
    if (tracks.length < 2) return
    const current = player.getAudioTrack()
    // While the track is 'und' a change looks successful but the player silently reverts it.
    if (['', 'und'].includes(trackId(current))) return
    if (menu) {
      if (performance.now() < menu.until) return
      const changed = trackId(current) !== menu.track
      menu = null
      if (changed) { settled = true; return }
    }
    if (isOriginal(current)) {
      const now = player.getCurrentTime()
      if (heldSince === null) heldSince = now
      else if (now - heldSince > 3) settled = true
      return
    }
    heldSince = null
    const original = tracks.find(isOriginal)
    if (original) player.setAudioTrack(original)
    else settled = true
  }
  for (const type of ['loadstart', 'loadedmetadata', 'canplay', 'playing', 'timeupdate']) {
    document.addEventListener(type, () => { attempt(noteVideo); attempt(checkAudio) }, true)
  }
  // A track the user picks from the player menu wins for that video. Other menu choices, such as
  // quality, leave the track as it was, so compare it once the player has had time to switch.
  document.addEventListener('click', event => {
    if (!event.isTrusted || !event.target.closest?.('.ytp-settings-menu')) return
    const now = attempt(() => trackId(document.getElementById('movie_player').getAudioTrack()))
    if (!now || now === 'und') return
    menu = { track: menu ? menu.track : now, until: performance.now() + 1000 }
  }, true)
})()
