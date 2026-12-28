// Settings shared by the content script, the service worker and the UI pages.
// Their texts are in i18n.js under "set.<key>".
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
  language: { lang: YTC_MENU('auto', 'auto', 'en', 'fi') },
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
  }
}

// Reading, changing and writing back must not overlap between the popup, the settings page and
// the service worker. The lock is shared by all of them.
YTC.locked = task => navigator.locks.request('siisti', task)

if (typeof module !== 'undefined') module.exports = YTC
