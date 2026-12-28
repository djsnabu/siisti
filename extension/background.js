importScripts('lib/i18n.js', 'lib/settings.js', 'lib/logic.js')

const LIST_URL = 'https://raw.githubusercontent.com/Override92/AiSList/main/AiSList/aislist_blocklist_channelids.txt'
const store = chrome.storage.local
const getSettings = async () => YTC.cleanSettings((await store.get('settings')).settings)

// --- Thumbnails -------------------------------------------------------------------------------
const RULESETS = ['frame1', 'frame2', 'frame3', 'blank']
const syncRules = async () => {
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
  const have = YTC.packedCount(await getList())
  const now = Date.now()
  // The browser stops an idle worker after 30 seconds, even in the middle of a slow download.
  const awake = setInterval(() => chrome.runtime.getPlatformInfo(), 20e3)
  try {
    const res = await fetch(LIST_URL, { credentials: 'omit', signal: AbortSignal.timeout(5 * 60e3), headers: have && old.etag ? { 'if-none-match': old.etag } : {} })
    if (res.status === 304) return await store.set({ listMeta: { ...old, checked: now, error: null } })
    if (!res.ok) throw { code: 'network', detail: 'HTTP ' + res.status }
    const ids = YTC.packIds(await res.text())
    const count = YTC.packedCount(ids)
    if (count < 1000) throw { code: 'badList' }
    // A sudden drop is more likely a broken file than a real clean-up. The user can still accept it.
    if (!manual && count < have * 0.9) throw { code: 'shrunk' }
    await store.set({ listIds: ids, listMeta: { etag: res.headers.get('etag'), count, checked: now, updated: now, error: null } })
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
// One storage key per day, so old answers expire by deleting whole keys.
// Raise the version if YouTube changes the label's format and stored answers become wrong.
const PREFIX = 'labels1:'
const DAY = 864e5
const KEEP_AI = 30, KEEP_CLEAN = 7 // a label can be added to a video later
const dayKey = t => PREFIX + new Date(t).toISOString().slice(0, 10)
let labelsPromise = null
const loadLabels = async () => {
  const all = await store.get(null)
  const map = new Map(), old = []
  for (const key of Object.keys(all).filter(k => k.startsWith('labels')).sort()) {
    const age = key.startsWith(PREFIX) ? (Date.now() - Date.parse(key.slice(PREFIX.length))) / DAY : Infinity
    if (!(age < KEEP_AI)) { old.push(key); continue }
    for (const [id, ai] of Object.entries(all[key])) if (ai || age < KEEP_CLEAN) map.set(id, !!ai)
  }
  if (old.length) await store.remove(old)
  return map
}
const getLabels = () => (labelsPromise ??= loadLabels())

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
// Only the first characters of the id's hash are sent, so the service cannot tell which video it was.
const fetchSegments = async id => {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id)))
  const prefix = [...hash.slice(0, 3)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 5)
  const query = new URLSearchParams({ categories: '["sponsor","selfpromo","interaction"]', actionTypes: '["skip"]' })
  const res = await fetch(`https://sponsor.ajay.app/api/skipSegments/${prefix}?${query}`, { credentials: 'omit', signal: AbortSignal.timeout(10e3) })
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
}
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const handler = Object.hasOwn(handlers, message?.type) && handlers[message.type]
  if (!handler) return false
  handler(message, sender).then(r => reply(r ?? null), () => reply(null))
  return true
})

// --- Context menu -----------------------------------------------------------------------------
const syncMenu = async () => {
  YTC.setLanguage((await getSettings()).lang)
  await chrome.contextMenus.update('block', { title: YTC.t('menu.block') }).catch(() => {})
}
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const channel = await chrome.tabs.sendMessage(tab.id, { type: 'menuChannel' }).catch(() => null)
  if (!CHANNEL.test(channel?.id)) return
  const { blocked, allowed } = await store.get(['blocked', 'allowed'])
  await store.set({
    blocked: YTC.cleanChannels([...(blocked || []), channel]),
    allowed: YTC.cleanChannels(allowed).filter(c => c.id !== channel.id),
  })
})

// --- Lifecycle --------------------------------------------------------------------------------
const start = async () => {
  await syncMenu() // the browser language may have changed
  await syncRules() // an update resets the rulesets to the manifest defaults
  await chrome.alarms.create('list', { periodInMinutes: 60 })
  await updateListIfDue()
}
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => chrome.contextMenus.create({
    id: 'block', title: YTC.t('menu.block'), contexts: ['page', 'link', 'image', 'video'],
    documentUrlPatterns: ['https://www.youtube.com/*'],
  }, syncMenu))
  start()
})
chrome.runtime.onStartup.addListener(start)
chrome.alarms.onAlarm.addListener(updateListIfDue)
store.onChanged.addListener(changes => {
  if (!changes.settings) return
  syncRules()
  syncMenu()
  updateListIfDue()
})
