importScripts('lib/messages.js', 'lib/i18n.js', 'lib/settings.js', 'lib/logic.js')

const LIST_URL = 'https://raw.githubusercontent.com/Override92/AiSList/main/AiSList/aislist_blocklist_channelids.txt'
const store = chrome.storage.local
const getSettings = async () => YTC.cleanSettings((await store.get('settings')).settings)

// --- Thumbnails -------------------------------------------------------------------------------
const RULESETS = ['frame1', 'frame2', 'frame3', 'blank']
const syncRules = async () => {
  // The Safari package handles thumbnails in the page, without network rules.
  if (!chrome.declarativeNetRequest) return
  const s = await getSettings()
  const on = s.enabled && s.thumbs !== 'off' ? [s.thumbs] : []
  await chrome.declarativeNetRequest.updateEnabledRulesets({
    enableRulesetIds: on,
    disableRulesetIds: RULESETS.filter(id => !on.includes(id)),
  })
}

// --- Channel list -----------------------------------------------------------------------------
let packed = null
const getList = async () => (packed ??= (await store.get('listIds')).listIds || '')

let updating = null
const updateList = manual => (updating ??= fetchList(manual).finally(() => { updating = null }))
const fetchList = async manual => {
  const { listMeta: old = {} } = await store.get('listMeta')
  const before = await getList()
  const have = YTC.packedCount(before)
  const now = Date.now()
  // The browser stops an idle worker after 30 seconds, even in the middle of a slow download.
  const awake = setInterval(() => chrome.runtime.getPlatformInfo(), 20e3)
  try {
    // no-cache lets the browser ask whether its copy is still valid, so an unchanged list is not sent again.
    const res = await fetch(LIST_URL, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-cache', signal: AbortSignal.timeout(5 * 60e3) })
    if (!res.ok) throw { code: 'network', detail: 'HTTP ' + res.status }
    const ids = YTC.packIds(await res.text())
    const count = YTC.packedCount(ids)
    if (count < 1000) throw { code: 'badList' }
    // A sudden drop is more likely a broken file than a real clean-up. The user can still accept it.
    if (!manual && count < have * 0.9) throw { code: 'shrunk' }
    const listMeta = { count, checked: now, error: null }
    await store.set(ids === before ? { listMeta } : { listIds: ids, listMeta })
    packed = ids
  } catch (e) {
    await store.set({ listMeta: { ...old, checked: now, error: e.code && YTC.hasText('error.' + e.code) ? e : { code: 'network', detail: String(e.message || e) } } })
  } finally {
    clearInterval(awake)
  }
}
const updateListIfDue = async () => {
  const [{ aiList, enabled }, { listMeta }] = [await getSettings(), await store.get('listMeta')]
  if (!aiList || !enabled) return
  const age = Date.now() - (listMeta?.checked || 0)
  if (age > (listMeta?.error || !listMeta?.count ? 3600e3 : 23 * 3600e3)) await updateList(false)
}

// --- Remembered AI labels ---------------------------------------------------------------------
// One storage key per day, so old answers can be dropped by day.
// Raise the version if YouTube changes the label's format and stored answers become wrong.
const PREFIX = 'labels1:'
const DAY = 864e5
const KEEP_AI = 30, KEEP_CLEAN = 7 // a label can be added to a video later
const dayKey = t => PREFIX + new Date(t).toISOString().slice(0, 10)
let labelsPromise = null
const labelDays = async () => {
  const all = await store.get(null)
  return Object.keys(all).filter(k => k.startsWith('labels')).sort().map(key => {
    const age = key.startsWith(PREFIX) ? (Date.now() - Date.parse(key.slice(PREFIX.length))) / DAY : Infinity
    const kept = age < KEEP_AI ? Object.entries(all[key]).filter(([, ai]) => ai || age < KEEP_CLEAN) : []
    return { key, kept, stale: kept.length < Object.keys(all[key]).length }
  })
}
const loadLabels = async () => new Map((await labelDays()).flatMap(day => day.kept.map(([id, ai]) => [id, !!ai])))
// A failed read is forgotten, so the next lookup tries again and the channel list works meanwhile.
const getLabels = () => (labelsPromise ??= loadLabels().catch(() => { labelsPromise = null; return new Map() }))
const pruneLabels = async () => {
  for (const { key, kept, stale } of await labelDays()) {
    if (!stale) continue
    if (kept.length) await store.set({ [key]: Object.fromEntries(kept) })
    else await store.remove(key)
  }
  labelsPromise = null
}

let unsaved = {}, saving = Promise.resolve()
const saveLabel = (id, ai) => {
  unsaved[id] = ai ? 1 : 0
  saving = saving.then(async () => {
    const batch = unsaved
    if (!Object.keys(batch).length) return
    unsaved = {}
    const key = dayKey(Date.now())
    await store.set({ [key]: { ...(await store.get(key))[key], ...batch } })
  }).catch(() => {})
  return saving
}

// --- Sponsor segments --------------------------------------------------------------------------
// Only the first characters of the id's hash are sent, which fit many videos.
const fetchSegments = async id => {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id)))
  const prefix = [...hash.slice(0, 3)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 5)
  const query = new URLSearchParams({ categories: '["sponsor","selfpromo","interaction"]', actionTypes: '["skip"]' })
  const res = await fetch(`https://sponsor.ajay.app/api/skipSegments/${prefix}?${query}`, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10e3) })
  if (res.status === 404) return []
  if (!res.ok) throw new Error('HTTP ' + res.status)
  return YTC.readSegments(await res.json(), id)
}

// --- Messages from YouTube tabs and the UI ----------------------------------------------------
const VIDEO = /^[\w-]{11}$/, CHANNEL = /^UC[\w-]{22}$/
const handlers = {
  async lookup({ videos, channels }) {
    const known = await getLabels()
    const list = await getList()
    const labels = {}
    for (const id of videos) if (known.has(id)) labels[id] = known.get(id)
    return { labels, listed: channels.filter(id => CHANNEL.test(id) && YTC.packedHas(list, id)) }
  },
  async label({ id, ai }, sender) {
    if (!VIDEO.test(id)) return
    ;(await getLabels()).set(id, !!ai)
    if (!sender.tab?.incognito) await saveLabel(id, ai) // private windows leave nothing on disk
  },
  async segments({ id }) { return VIDEO.test(id) ? fetchSegments(id) : [] },
  async updateList() { await updateList(true) },
  // The buttons of the notices on the page.
  async block({ channel }, sender) { await block(channel, sender.tab?.id) },
  async unblock({ channel }) { if (CHANNEL.test(channel?.id)) await YTC.setChannel(channel, null) },
  async unmark({ video }) { if (VIDEO.test(video?.id)) await YTC.setMarked(video, false) },
}
if (YTC.safari) {
  handlers.write = async ({ method, args }, sender) => {
    if (!sender.url?.startsWith(chrome.runtime.getURL('ui/'))) return
    if (!['changeSetting', 'restoreBackup', 'setChannel', 'setMarked'].includes(method)) return
    return { value: await YTC[method](...args) ?? null }
  }
}
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const handler = Object.hasOwn(handlers, message?.type) && handlers[message.type]
  if (!handler) return false
  handler(message, sender).then(r => reply(r ?? null), () => reply(null))
  return true
})

// --- Context menu -----------------------------------------------------------------------------
const MENU = { block: 'menu.block', mark: 'menu.mark' }
const syncMenu = async () => {
  YTC.setLanguage((await getSettings()).lang)
  for (const [id, text] of Object.entries(MENU)) await chrome.contextMenus.update(id, { title: YTC.t(text) }).catch(() => {})
}
const block = async (channel, tabId) => {
  if (!CHANNEL.test(channel?.id)) return
  await YTC.setChannel(channel, 'blocked')
  await chrome.tabs.sendMessage(tabId, { type: 'done', done: 'block', target: channel }).catch(() => {})
}
const mark = async (video, tabId) => {
  if (!VIDEO.test(video?.id)) return
  const count = await YTC.setMarked(video, true)
  await chrome.tabs.sendMessage(tabId, { type: 'done', done: 'mark', target: video, count }).catch(() => {})
}
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const target = await chrome.tabs.sendMessage(tab.id, { type: 'menuTarget' }).catch(() => null)
  if (info.menuItemId === 'block') await block(target?.channel, tab.id)
  if (info.menuItemId === 'mark') await mark(target?.video, tab.id)
})

// --- Lifecycle --------------------------------------------------------------------------------
// Each task on its own, so that one failure does not stop the others. The hourly alarm repeats them.
const attempt = task => task().catch(e => console.warn('Siisti:', task.name, e))
const upkeep = () => {
  attempt(syncRules) // an update resets the rulesets to the manifest defaults
  attempt(pruneLabels)
  attempt(updateListIfDue)
}
const start = () => {
  chrome.alarms.create('list', { periodInMinutes: 60 })
  attempt(syncMenu) // the browser language may have changed
  upkeep()
}
// Opened once: after installing, or after updating from a version that did not have it.
const welcome = async () => {
  if ((await store.get('welcomed')).welcomed) return
  await store.set({ welcomed: true })
  await chrome.tabs.create({ url: 'ui/welcome.html' })
}
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install' || reason === 'update') attempt(welcome)
  chrome.contextMenus.removeAll(() => {
    for (const [id, text] of Object.entries(MENU)) {
      chrome.contextMenus.create({
        id, title: YTC.t(text), contexts: ['page', 'link', 'image', 'video'], documentUrlPatterns: ['https://www.youtube.com/*'],
      })
    }
    syncMenu()
  })
  start()
})
chrome.runtime.onStartup.addListener(start)
chrome.alarms.onAlarm.addListener(upkeep)
store.onChanged.addListener(changes => {
  if (!changes.settings) return
  attempt(syncRules)
  attempt(syncMenu)
  attempt(updateListIfDue)
})
