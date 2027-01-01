// Runs background.js with a stubbed browser. Run: node --test tests/worker.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path')
const DIR = path.join(__dirname, '../extension')
const DAY = 864e5

const startWorker = ({ data = {}, fail = {}, target = null, safari = false } = {}) => {
  const on = {}, calls = [], sent = []
  const event = name => ({ addListener: f => { on[name] = f } })
  const local = {
    get: async keys => {
      if (fail.get?.()) throw new Error('read failed')
      const all = structuredClone(data)
      return keys === null ? all : Object.fromEntries([keys].flat().filter(k => k in all).map(k => [k, all[k]]))
    },
    set: async o => { Object.assign(data, structuredClone(o)) },
    remove: async keys => { for (const k of [keys].flat()) delete data[k] },
    onChanged: event('changed'),
  }
  const chrome = {
    storage: { local },
    i18n: { getUILanguage: () => 'en' },
    runtime: { onMessage: event('message'), onInstalled: event('installed'), onStartup: event('startup'), getPlatformInfo() {} },
    alarms: { create: async () => { calls.push('alarm') }, onAlarm: event('alarm') },
    contextMenus: { onClicked: event('menu'), update: async () => {}, removeAll() {}, create() {} },
    declarativeNetRequest: { updateEnabledRulesets: async () => { if (fail.rules) throw new Error('rules failed') } },
    tabs: { create: async ({ url }) => { calls.push(url) }, sendMessage: async (tab, message) => { if (message.type === 'menuTarget') return target; sent.push(message) } },
  }
  const world = vm.createContext({
    chrome, console: { warn() {} }, setInterval: () => 0, clearInterval() {}, structuredClone, URLSearchParams, AbortSignal, TextEncoder, crypto,
    navigator: { locks: { request: async (name, task) => task() } },
    fetch: async url => { calls.push(url); return { ok: true, status: 200, headers: new Map(), text: async () => Array.from({ length: 1500 }, (_, i) => 'UC' + String(i).padStart(22, '0')).join('\n') } },
  })
  if (safari) {
    world.location = { protocol: 'safari-web-extension:' }
    chrome.runtime.getURL = path => 'safari-web-extension://siisti/' + path
    delete world.navigator.locks
    delete chrome.declarativeNetRequest
  }
  world.importScripts = (...files) => { for (const f of files) vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), world) }
  vm.runInContext(fs.readFileSync(path.join(DIR, 'background.js'), 'utf8'), world)
  const ask = (message, sender = {}) => new Promise(reply => on.message(message, sender, reply))
  return { on, calls, sent, data, ask }
}
const settle = () => new Promise(r => setTimeout(r, 30))
const day = ago => 'labels1:' + new Date(Date.now() - ago * DAY).toISOString().slice(0, 10)

test('Safari serializes simultaneous UI changes without Web Locks or network rules', async () => {
  const w = startWorker({ safari: true })
  const write = (...args) => w.ask({ type: 'write', method: 'changeSetting', args },
    { url: 'safari-web-extension://siisti/ui/popup.html' })
  await Promise.all([write('lang', 'fi'), write('thumbs', 'frame1'), write('enabled', false)])
  assert.equal(w.data.settings.lang, 'fi')
  assert.equal(w.data.settings.thumbs, 'frame1')
  assert.equal(w.data.settings.enabled, false)
  assert.equal(w.data.settings.sponsors, false)
  await w.ask({ type: 'write', method: 'changeSetting', args: ['sponsors', true] },
    { url: 'https://www.youtube.com/' })
  assert.equal(w.data.settings.sponsors, false)
})

test('the hourly alarm drops old labels even when Siisti is switched off', async () => {
  const w = startWorker({ data: {
    settings: { enabled: false },
    [day(1)]: { aaaaaaaaaaa: 0, bbbbbbbbbbb: 1 },
    [day(9)]: { ccccccccccc: 0, ddddddddddd: 1 },
    [day(10)]: { eeeeeeeeeee: 0 },
    [day(32)]: { fffffffffff: 1 },
  } })
  w.on.alarm()
  await settle()
  assert.deepEqual(w.data[day(1)], { aaaaaaaaaaa: 0, bbbbbbbbbbb: 1 })
  assert.deepEqual(w.data[day(9)], { ddddddddddd: 1 })
  assert.ok(!(day(10) in w.data) && !(day(32) in w.data))
  assert.ok(!w.calls.some(c => c.startsWith('http')), 'nothing is downloaded while switched off')
})

test('one failing task does not stop the others at start', async () => {
  const w = startWorker({ fail: { rules: true } })
  w.on.startup()
  await settle()
  assert.ok(w.calls.includes('alarm'))
  assert.equal(w.data.listMeta.count, 1500)
})

test('a failed read of the labels is tried again and does not stop the channel list', async () => {
  let failures = 0
  const w = startWorker({ data: { [day(0)]: { aaaaaaaaaaa: 1 } } })
  w.on.startup()
  await settle()
  const listed = 'UC' + '0'.repeat(22)
  assert.deepEqual([...(await w.ask({ type: 'lookup', videos: ['aaaaaaaaaaa'], channels: [listed, 'UC' + 'z'.repeat(22)] })).listed], [listed])

  const broken = startWorker({ data: w.data, fail: { get: () => failures++ === 0 } })
  const first = await broken.ask({ type: 'lookup', videos: ['aaaaaaaaaaa'], channels: [listed] })
  assert.deepEqual([...first.listed], [listed])
  const second = await broken.ask({ type: 'lookup', videos: ['aaaaaaaaaaa'], channels: [] })
  assert.equal(second.labels.aaaaaaaaaaa, true)
})

test('the welcome page opens once', async () => {
  const w = startWorker()
  w.on.installed({ reason: 'install' })
  await settle()
  w.on.installed({ reason: 'update' })
  await settle()
  assert.equal(w.calls.filter(c => c === 'ui/welcome.html').length, 1)
})

test('the right-click menu marks videos and blocks channels', async () => {
  const channel = 'UC' + 'a'.repeat(22)
  const target = { channel: { id: channel, name: 'Chan' }, video: { id: 'aaaaaaaaaaa', title: 'T', name: 'Chan', channel } }
  const w = startWorker({ target, data: { marked: [{ id: 'bbbbbbbbbbb', channel }, { id: 'ccccccccccc', channel }], allowed: [{ id: channel, name: 'Chan' }] } })
  await w.on.menu({ menuItemId: 'mark' }, { id: 1 })
  assert.deepEqual(w.data.marked.map(v => v.id), ['bbbbbbbbbbb', 'ccccccccccc', 'aaaaaaaaaaa'])
  assert.equal(w.sent.at(-1).count, 3)
  await w.ask({ type: 'unmark', video: target.video })
  assert.equal(w.data.marked.length, 2)
  await w.on.menu({ menuItemId: 'block' }, { id: 1 })
  assert.equal(w.data.blocked[0].id, channel)
  assert.equal(w.data.allowed.length, 0)
  await w.ask({ type: 'unblock', channel: target.channel })
  assert.equal(w.data.blocked.length, 0)
})

test('nothing happens when the clicked thing has no video or channel', async () => {
  const w = startWorker({ target: { channel: null, video: null } })
  await w.on.menu({ menuItemId: 'mark' }, { id: 1 })
  await w.on.menu({ menuItemId: 'block' }, { id: 1 })
  assert.equal(w.sent.length, 0)
  assert.ok(!('marked' in w.data) && !('blocked' in w.data))
})
