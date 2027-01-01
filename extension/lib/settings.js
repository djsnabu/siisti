// Settings shared by the content script, the service worker and the UI pages.
// Their texts are in messages.js under "set.<key>".
globalThis.YTC = globalThis.YTC || {}

const YTC_MENU = (value, ...options) => ({ value, options })

// Settings that send something about the videos the user sees. They stay off until the user
// turns them on, on the welcome page or in the settings, next to a text that says what is sent.
YTC.ASK_FIRST = ['aiLabel', 'sponsors']

// Each group is one section in the popup: setting -> default. A menu has its default first,
// then its options in the order they are shown.
YTC.GROUPS = {
  shorts: { shorts: true, shortsRedirect: true },
  ai: { aiLabel: false, aiList: true, aiTitle: true, aiAction: YTC_MENU('hide', 'hide', 'dim') },
  home: { channelLimit: YTC_MENU('2', '1', '2', '3', '5', 'off'), maxAge: YTC_MENU('off', '1', '2', '5', 'off'), homeShelves: false },
  thumbs: { thumbs: YTC_MENU('frame2', 'frame1', 'frame2', 'frame3', 'blank', 'off'), calmTitles: false },
  playback: { sponsors: false, selfPromo: false, autoplayOff: true, endscreen: true, originalAudio: true },
  more: {
    ytAi: true, promos: true, watched: false, mixes: false,
    searchShelves: false, related: false, comments: false, liveChat: false,
  },
  language: { lang: YTC_MENU('auto', 'auto', ...YTC.languages) },
}

const YTC_KINDS = { enabled: true, ...Object.assign({}, ...Object.values(YTC.GROUPS)) }
YTC.DEFAULTS = Object.fromEntries(Object.entries(YTC_KINDS).map(([key, kind]) => [key, kind.options ? kind.value : kind]))

// Drops unknown keys and values of the wrong kind, so imported files cannot break anything.
YTC.cleanSettings = raw => {
  const out = { ...YTC.DEFAULTS }
  if (!raw || typeof raw !== 'object') return out
  for (const [key, kind] of Object.entries(YTC_KINDS)) {
    if (kind.options ? kind.options.includes(raw[key]) : typeof raw[key] === 'boolean') out[key] = raw[key]
  }
  return out
}

YTC.cleanChannels = raw => {
  const seen = new Map()
  for (const c of Array.isArray(raw) ? raw : []) {
    if (/^UC[\w-]{22}$/.test(c?.id)) seen.set(c.id, { id: c.id, name: String(c.name || c.id).slice(0, 200) })
  }
  return [...seen.values()]
}

// Videos the user has marked as AI: { id, title, name (of the channel), channel }. Newest last.
YTC.cleanVideos = raw => {
  const seen = new Map()
  for (const v of Array.isArray(raw) ? raw : []) {
    if (!/^[\w-]{11}$/.test(v?.id)) continue
    seen.delete(v.id)
    seen.set(v.id, {
      id: v.id, title: String(v.title || v.id).slice(0, 300), name: String(v.name || '').slice(0, 200),
      channel: /^UC[\w-]{22}$/.test(v.channel) ? v.channel : null,
    })
  }
  return [...seen.values()].slice(-5000)
}

YTC.cleanKeywords = raw => [...new Set((Array.isArray(raw) ? raw : [])
  .filter(w => typeof w === 'string').map(w => w.trim().slice(0, 100)).filter(w => /[\p{L}\p{N}]/u.test(w)))]

// A complete backup, or null. Channels on both lists stay blocked.
YTC.readBackup = data => {
  const lists = [data?.blocked, data?.allowed, data?.keywords]
  if (!['siisti', 'youtube-clean'].includes(data?.app) || !data.settings || typeof data.settings !== 'object' || !lists.every(Array.isArray)) return null
  const blocked = YTC.cleanChannels(data.blocked)
  return {
    settings: YTC.cleanSettings(data.settings),
    blocked,
    allowed: YTC.cleanChannels(data.allowed).filter(c => !blocked.some(b => b.id === c.id)),
    keywords: YTC.cleanKeywords(data.keywords),
    marked: YTC.cleanVideos(data.marked), // missing from backups made before 1.5.0
  }
}

// Chromium shares a Web Lock across extension pages. On WebKit, taking a lock
// on an extension URL can terminate the page. Serialize writes in its worker.
YTC.safari = ['safari-web-extension:', 'webkit-extension:'].includes(globalThis.location?.protocol)
let pendingWrite = Promise.resolve()
YTC.locked = task => {
  if (!YTC.safari) return navigator.locks.request('siisti', task)
  const result = pendingWrite.then(task)
  pendingWrite = result.catch(() => {})
  return result
}

YTC.changeSetting = (key, value) => YTC.locked(async () => {
  const { settings } = await chrome.storage.local.get('settings')
  await chrome.storage.local.set({ settings: YTC.cleanSettings({ ...settings, [key]: value }) })
})
YTC.restoreBackup = backup => YTC.locked(() => chrome.storage.local.set(backup))

// A channel is on at most one of the two lists. Without a list it is removed from both.
YTC.setChannel = (channel, list) => YTC.locked(async () => {
  const now = await chrome.storage.local.get(['blocked', 'allowed'])
  const next = {}
  for (const key of ['blocked', 'allowed']) {
    const rest = YTC.cleanChannels(now[key]).filter(c => c.id !== channel.id)
    next[key] = key === list ? YTC.cleanChannels([...rest, channel]) : rest
  }
  await chrome.storage.local.set(next)
})
// Marks or unmarks a video as AI. Returns how many videos of the same channel are marked.
YTC.setMarked = (video, on) => YTC.locked(async () => {
  const rest = YTC.cleanVideos((await chrome.storage.local.get('marked')).marked).filter(v => v.id !== video.id)
  const marked = on ? YTC.cleanVideos([...rest, video]) : rest
  await chrome.storage.local.set({ marked })
  return marked.filter(v => v.channel && v.channel === video.channel).length
})

if (typeof module !== 'undefined') module.exports = YTC
