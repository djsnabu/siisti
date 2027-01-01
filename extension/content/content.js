(() => {
  const { videoId, shortId, isFeedPage, ageInYears, isAiTitle, isAboutAi, readAiLabel, keywordMatcher, calmTitle } = YTC
  const root = document.documentElement
  const SLOW = 10 * 60e3
  const CARDS = 'ytd-rich-item-renderer, ytd-video-renderer, ytd-grid-video-renderer, ytd-compact-video-renderer, yt-lockup-view-model'
  const THUMB_LINK = 'a#thumbnail[href], a.ytLockupViewModelContentImage[href], a.shortsLockupViewModelHostEndpoint[href]'
  const SHORTS_CARD = 'ytm-shorts-lockup-view-model'
  const TITLES = 'h3 a[href*="/watch"], a#video-title, #video-title, ytd-watch-metadata h1 yt-formatted-string'

  let settings = null
  let blocked = new Set(), allowed = new Set(), marked = new Set(), hasKeyword = () => false

  // Answers that arrive later. A missing key means "not asked yet".
  const labels = new Map() // video id -> true | false | null (unknown)
  const listed = new Map() // channel id -> boolean
  const hiddenHere = new Map() // video id -> what the popup shows

  const attempt = fn => { try { return fn() } catch { return undefined } }
  // Fails when the extension was reloaded under an open tab; the page then just stays as it is.
  const send = message => { try { return chrome.runtime.sendMessage(message).catch(() => undefined) } catch { return Promise.resolve(undefined) } }

  // --- Reading a card -------------------------------------------------------------------------
  const originals = new WeakMap() // text node -> { from, to } while its text is calmed

  const textOf = el => {
    let out = ''
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let n; (n = walker.nextNode());) {
      const o = originals.get(n)
      out += o && o.to === n.nodeValue ? o.from : n.nodeValue
    }
    return out.trim()
  }

  const readCard = card => {
    const link = card.querySelector(THUMB_LINK)
    const id = link && videoId(link.getAttribute('href'))
    if (!id) return null
    const infoEl = card.hasAttribute('data-ytc-info') ? card : card.querySelector('[data-ytc-info]')
    const href = link.getAttribute('href')
    let info = infoEl && attempt(() => JSON.parse(infoEl.getAttribute('data-ytc-info')))
    const collection = info && !['VIDEO', 'SHORT', ''].includes(info.type)
    // YouTube reuses elements, so data that belongs to the previous video must not be used.
    if (info && (collection ? !href.includes(info.v) : info.v !== id)) info = null
    const titleEl = card.querySelector('#video-title, h3 a, h3')
    return {
      id,
      title: titleEl ? textOf(titleEl) : '',
      channels: info?.channels || [],
      name: info?.name || '',
      type: shortId(href) ? 'SHORT' : info?.type || '',
      years: Math.max(0, ...(info?.meta || []).map(ageInYears)),
      collection: !!info && !!collection,
      ready: !!info,
    }
  }

  const watchedPercent = card => {
    const bar = card.querySelector('.ytThumbnailOverlayProgressBarHostWatchedProgressBarSegment, ytd-thumbnail-overlay-resume-playback-renderer #progress')
    return bar ? parseFloat(bar.style.width) || 0 : 0
  }

  // --- Deciding -------------------------------------------------------------------------------
  // The page a card is on. The address alone is wrong while YouTube is switching pages.
  const HOME = 'ytd-browse[page-subtype="home"]'
  const pageOf = card => {
    const page = card.closest(`${HOME}, ytd-search, ytd-watch-flexy`)
    if (!page) return location.pathname
    return page.localName === 'ytd-search' ? '/results' : page.localName === 'ytd-watch-flexy' ? '/watch' : '/'
  }

  const judge = (card, item) => {
    const path = pageOf(card)
    if (settings.shorts && item.type === 'SHORT' && path !== '/playlist' && path !== '/feed/history') return { why: 'shorts' }
    if (!isFeedPage(path)) return null
    const blocker = item.channels.find(c => blocked.has(c))
    if (blocker) return { why: 'channel', channel: blocker, log: true }
    if (!item.collection && marked.has(item.id)) return { why: 'marked', log: true }
    if (settings.watched && path !== '/results' && watchedPercent(card) >= 85) return { why: 'watched' }
    if (item.channels.some(c => allowed.has(c))) return null
    if (hasKeyword(item.title)) return { why: 'word', log: true }
    const ai = aiReason(item, path)
    if (ai && settings.aiAction === 'hide') return { why: ai, log: true }
    const limit = path === '/' && homeLimit(card, item)
    if (limit) return { why: limit, log: true }
    return ai ? { why: ai, dim: true, log: true } : null
  }

  const aiReason = (item, path) => {
    if (settings.aiLabel && labels.get(item.id) === true) return 'label'
    if (settings.aiTitle && isAiTitle(item.title)) return 'title'
    // The community list is wrong at times, so it does not override the user's own subscriptions.
    // On collaborations only the first channel counts.
    if (settings.aiList && path !== '/feed/subscriptions' && listed.get(item.channels[0]) && !isAboutAi(item.title)) return 'list'
    return null
  }

  const homeLimit = (card, item) => {
    if (settings.homeShelves && card.closest('ytd-rich-section-renderer')) return null // hidden as a whole
    if (settings.maxAge !== 'off' && item.years >= +settings.maxAge) return 'old'
    return !item.collection && isOverLimit(card, item.channels[0]) ? 'many' : null
  }

  // Videos already shown on Home per channel. Counted again from the top on every full scan,
  // so videos hidden for another reason do not use up a place.
  let shown = new Map() // channel id -> Set of cards
  const isOverLimit = (card, channel) => {
    if (settings.channelLimit === 'off' || !channel) return false
    if (!shown.has(channel)) shown.set(channel, new Set())
    const cards = shown.get(channel)
    if (!cards.has(card) && cards.size >= +settings.channelLimit) return true
    cards.add(card)
    return false
  }

  const mark = (el, state, reason) => {
    const why = reason && YTC.t('why.' + reason)
    if (el.getAttribute('data-ytc') === state && el.getAttribute('data-ytc-why') === why) return
    if (state) { el.setAttribute('data-ytc', state); el.setAttribute('data-ytc-why', why) }
    else { el.removeAttribute('data-ytc'); el.removeAttribute('data-ytc-why') }
  }

  // --- Scanning -------------------------------------------------------------------------------
  const near = new Set() // cards in or close to the viewport
  const nearObserver = new IntersectionObserver(entries => {
    let added = false
    for (const e of entries) {
      if (e.isIntersecting) { near.add(e.target); added = true }
      else near.delete(e.target)
    }
    if (added) schedule()
  }, { rootMargin: '1500px 0px' })
  const observed = new WeakSet()

  let retries = 0
  const markCard = card => {
    const item = readCard(card)
    const verdict = item && judge(card, item)
    mark(card, verdict ? (verdict.dim ? 'dim' : 'hide') : null, verdict ? verdict.why : null)
    return { item, verdict }
  }
  const outerCard = card => card.parentElement?.closest('ytd-rich-item-renderer') || card

  const scan = () => {
    if (!settings?.enabled) return
    leaveShorts()
    document.dispatchEvent(new CustomEvent('ytc-annotate', { detail: CARDS }))
    shown = new Map()
    const askVideos = new Set(), askChannels = new Set()
    let waiting = false
    for (const card of document.querySelectorAll(CARDS)) {
      if (outerCard(card) !== card) continue
      const { item, verdict } = markCard(card)
      if (!item) continue
      // YouTube keeps the previous page in the document with [hidden].
      if (verdict?.log && !card.closest('[hidden]')) {
        const channel = verdict.channel || item.channels[0] || null
        const name = channel === item.channels[0] ? item.name : channel
        hiddenHere.set(item.id, { id: item.id, title: item.title, name, channel, why: verdict.why })
      }
      if (!verdict && !card.closest('[hidden]')) hiddenHere.delete(item.id) // a place under the limit was freed
      if (!item.ready) waiting = true
      if (verdict && !verdict.dim) continue
      if (!isFeedPage(pageOf(card))) continue
      if (settings.aiList && item.channels[0] && !listed.has(item.channels[0])) askChannels.add(item.channels[0])
      if (settings.aiLabel && !item.collection && !labels.has(item.id) && !shortId(card.querySelector(THUMB_LINK).getAttribute('href'))) {
        if (!observed.has(card)) { observed.add(card); nearObserver.observe(card) }
        if (near.has(card)) askVideos.add(item.id)
      }
    }
    hideEmptyShelves()
    stopEmptyLoading()
    hideShortsButtons()
    calmAll()
    turnAutoplayOff()
    if (askVideos.size || askChannels.size) ask(askVideos, askChannels)
    // Element data can arrive a moment after the element itself.
    if (waiting && retries < 8) { retries++; setTimeout(schedule, 250) }
  }

  // Runs at once when idle; bursts are merged. New cards are also judged one by one below.
  let lastScan = 0, timer = 0
  const schedule = () => {
    if (timer) return
    const wait = 120 - (performance.now() - lastScan)
    if (wait <= 0) return runScan()
    timer = setTimeout(runScan, wait)
  }
  const runScan = () => {
    clearTimeout(timer)
    timer = 0
    scan()
    lastScan = performance.now()
  }

  const hideEmptyShelves = () => {
    for (const shelf of document.querySelectorAll('ytd-shelf-renderer, ytd-rich-section-renderer')) {
      const cards = [...shelf.querySelectorAll(`${CARDS}, ${SHORTS_CARD}`)].filter(c => !c.parentElement.closest('ytd-rich-item-renderer'))
      const gone = c => c.getAttribute('data-ytc') === 'hide' || (settings.shorts && (c.matches(SHORTS_CARD) || !!c.querySelector(SHORTS_CARD)))
      shelf.toggleAttribute('data-ytc-empty', cards.length > 0 && cards.every(gone))
    }
  }

  // Hidden cards take no space, so Home would keep asking for more without any scrolling.
  // Once this many in a row were all hidden, the rest of the feed is not worth loading.
  const FUTILE = 60
  const stopEmptyLoading = () => {
    const grid = document.querySelector(`${HOME}:not([hidden]) ytd-rich-grid-renderer`)
    if (!grid) return
    const last = [...grid.querySelectorAll(':scope > #contents > ytd-rich-item-renderer')].slice(-FUTILE)
    grid.toggleAttribute('data-ytc-full', last.length === FUTILE && last.every(c => c.getAttribute('data-ytc') === 'hide'))
  }

  // The Shorts chip and search filter have nothing but their text to tell them apart.
  const hideShortsButtons = () => {
    for (const el of document.querySelectorAll('yt-chip-cloud-chip-renderer, ytd-search-filter-renderer')) {
      const hide = settings.shorts && /^(?:shorts|ショート(?:動画)?|शॉर्ट्स)(?:$|[^\p{L}\p{M}])/iu.test(el.textContent.trim())
      mark(el, hide ? 'hide' : null, hide ? 'shorts' : null)
    }
  }

  // --- Asking for facts -----------------------------------------------------------------------
  const asked = new Set() // sent to the service worker, no answer yet
  const queue = new Set() // waiting for a check
  const fetching = new Set()
  const failures = new Map() // video id -> failed checks
  const retryAt = new Map() // video id -> when an unanswered check may be tried again
  let pausedUntil = 0
  let listVersion = 0
  let factsSince = Date.now()
  const forget = () => { labels.clear(); listed.clear(); failures.clear(); retryAt.clear(); factsSince = Date.now() }
  const ask = async (videos, channels) => {
    const now = Date.now()
    const v = now < pausedUntil ? [] : [...videos].filter(id => !asked.has(id) && !queue.has(id) && !fetching.has(id) && !(retryAt.get(id) > now))
    const c = [...channels].filter(id => !asked.has(id))
    if (!v.length && !c.length) return
    for (const id of [...v, ...c]) asked.add(id)
    const version = listVersion
    const answer = await send({ type: 'lookup', videos: v, channels: c })
    for (const id of [...v, ...c]) asked.delete(id)
    if (!answer) return
    if (version === listVersion) for (const id of c) listed.set(id, answer.listed.includes(id))
    for (const id of v) {
      if (id in answer.labels) labels.set(id, answer.labels[id])
      else queue.add(id)
    }
    // Only when something changed: scanning again just because checks are pending would never stop.
    if (c.length || v.some(id => labels.get(id))) schedule()
    for (let i = workers; i < 2; i++) work()
  }

  // Feed data does not say which videos are AI, so each one is checked from its own page data.
  // No cookies are sent, so the checks are not tied to the user's account.
  const MASKS = [
    'contents.twoColumnWatchNextResults.results.results.contents.videoPrimaryInfoRenderer.badges.metadataBadgeRenderer(icon,style),engagementPanels.engagementPanelSectionListRenderer.content.structuredDescriptionContentRenderer.items(howThisWasMadeSectionViewModel.bodyText.commandRuns.onTap.innertubeCommand.urlEndpoint.url,itemSectionRenderer.contents.linearLayoutViewModel.items.listViewModel.listItems.listItemViewModel.trailingLabel.commandRuns.onTap.innertubeCommand.showSheetCommand.panelLoadingStrategy.inlineContent.sheetViewModel.content.linearLayoutViewModel.items.basicContentViewModel.paragraphs.text.commandRuns.onTap.innertubeCommand.urlEndpoint.url)',
    'engagementPanels.engagementPanelSectionListRenderer.content.structuredDescriptionContentRenderer',
    '',
  ]
  let mask = 0 // one renamed field makes YouTube reject a whole mask, so fall back to a wider one
  let workers = 0
  const sleep = ms => new Promise(r => setTimeout(r, ms))

  const fetchLabel = async id => {
    const used = mask
    const fields = MASKS[used] && '&fields=' + encodeURIComponent(MASKS[used])
    const res = await fetch('/youtubei/v1/next?prettyPrint=false' + fields, {
      method: 'POST',
      credentials: 'omit',
      referrerPolicy: 'no-referrer', // it would contain the search words
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: '2.20261222.00.00', hl: 'en' } }, videoId: id }),
      signal: AbortSignal.timeout(6000),
    })
    if (res.status === 400 && used < MASKS.length - 1) { mask = Math.max(mask, used + 1); return fetchLabel(id) }
    if (!res.ok) { pausedUntil = Date.now() + SLOW; return undefined }
    return readAiLabel(await res.json())
  }

  // Next video to check: what is on the screen first, then what is close to it.
  const nextId = () => {
    let close = null
    for (const card of near) {
      const id = card.isConnected && videoId(card.querySelector(THUMB_LINK)?.getAttribute('href') || '')
      if (!id || !queue.has(id)) continue
      const box = card.getBoundingClientRect()
      if (box.bottom > 0 && box.top < innerHeight) return id
      close ??= id
    }
    return close
  }

  const work = async () => {
    workers++
    try {
      while (settings?.enabled && settings.aiLabel && Date.now() > pausedUntil) {
        const id = nextId()
        // What is left has scrolled away. It is asked about again if it comes back.
        if (!id) { queue.clear(); break }
        queue.delete(id)
        fetching.add(id)
        let label = null, failed = false
        try { label = await fetchLabel(id) } catch { failed = true } finally { fetching.delete(id) }
        if (label === undefined) break
        if (label === null) {
          // No answer, or one that does not tell: try soon at first, then rarely.
          const count = (failures.get(id) || 0) + 1
          failures.set(id, count)
          const soon = failed && count < 3
          retryAt.set(id, Date.now() + (soon ? 4000 : SLOW))
          if (soon) setTimeout(schedule, 5000)
          await sleep(soon ? 1000 : 250)
          continue
        }
        labels.set(id, label)
        send({ type: 'label', id, ai: label })
        if (label) schedule()
        await sleep(250)
      }
      if (Date.now() <= pausedUntil) {
        queue.clear()
        if (workers === 1) setTimeout(schedule, pausedUntil - Date.now() + 1000)
      }
    } finally { workers-- }
  }

  // --- Page behaviour -------------------------------------------------------------------------
  const watchUrl = id => '/watch?v=' + id
  let leaving = false // asking again would cancel the first request
  const leaveShorts = () => {
    if (leaving) return
    const path = location.pathname
    const channel = settings.shorts && /^(\/(?:@[^/]+|(?:channel|c|user)\/[^/]+))\/shorts\/?$/.exec(path)?.[1]
    const isShort = settings.shortsRedirect && /^\/shorts(?:\/|$)/.test(path)
    if (!channel && !isShort) return
    leaving = true
    const id = shortId(path)
    location.replace(channel ? channel + '/videos' : id ? watchUrl(id) : '/')
  }
  // On window, because YouTube's own click handler would otherwise run first.
  window.addEventListener('click', event => {
    if (!settings?.enabled || !settings.shortsRedirect || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    const id = shortId(event.target.closest?.('a[href^="/shorts/"]')?.getAttribute('href') || '')
    if (!id) return
    event.preventDefault()
    event.stopImmediatePropagation()
    location.assign(watchUrl(id))
  }, true)

  // Clicked once per page load. If the user turns autoplay back on, it stays on.
  let autoplayDone = false
  const turnAutoplayOff = () => {
    if (autoplayDone || !settings.autoplayOff) return
    const button = document.querySelector('#movie_player button.ytp-autonav-toggle')
    if (!button || button.style.display === 'none' || !button.querySelector('[aria-checked="true"]')) return
    autoplayDone = true
    button.click()
  }
  document.addEventListener('click', event => {
    if (event.isTrusted && event.target.closest?.('.ytp-autonav-toggle')) autoplayDone = true
  }, true)
  // The button stays hidden during an opening ad and appears without any change a scan would notice.
  document.addEventListener('timeupdate', () => { if (!autoplayDone && settings?.enabled) turnAutoplayOff() }, true)

  // Changes only existing text nodes: replacing them breaks YouTube's later updates of the same title.
  const calmAll = () => {
    for (const el of document.querySelectorAll(TITLES)) {
      const nodes = []
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      for (let n; (n = walker.nextNode());) if (n.nodeValue.trim()) nodes.push(n)
      if (nodes.length !== 1) continue
      const node = nodes[0], known = originals.get(node)
      const from = known && known.to === node.nodeValue ? known.from : node.nodeValue
      const to = settings.enabled && settings.calmTitles ? calmTitle(from) : from
      if (to === node.nodeValue) continue
      if (to === from) originals.delete(node)
      else originals.set(node, { from, to })
      node.nodeValue = to
    }
  }

  // --- Settings -------------------------------------------------------------------------------
  const SHARED = ['shorts', 'endscreen', 'originalAudio', 'ytAi', 'promos', 'mixes', 'homeShelves', 'searchShelves', 'related', 'comments', 'liveChat']
  const applySettings = () => {
    YTC.setLanguage(settings.lang)
    // The page can read this attribute, so it names only what clean.css and bridge.js need.
    const on = !settings.enabled ? [] : SHARED.filter(k => settings[k] === true)
    if (settings.enabled && settings.thumbs !== 'off') on.push('thumbs')
    root.setAttribute('data-ytc-on', on.join(' '))
    YTC.setThumbnailMode?.(settings.enabled ? settings.thumbs : 'off')
    hiddenHere.clear()
    queue.clear() // checks left over from before the change are asked for again
    if (settings.enabled) return runScan()
    for (const el of document.querySelectorAll('[data-ytc], [data-ytc-empty], [data-ytc-full]')) {
      mark(el, null, null)
      el.removeAttribute('data-ytc-empty')
      el.removeAttribute('data-ytc-full')
    }
    calmAll()
  }

  const KEYS = ['settings', 'blocked', 'allowed', 'keywords', 'marked']
  const load = async () => {
    const s = await chrome.storage.local.get(KEYS)
    settings = YTC.cleanSettings(s.settings)
    blocked = new Set(YTC.cleanChannels(s.blocked).map(c => c.id))
    allowed = new Set(YTC.cleanChannels(s.allowed).map(c => c.id))
    marked = new Set(YTC.cleanVideos(s.marked).map(v => v.id))
    hasKeyword = keywordMatcher(YTC.cleanKeywords(s.keywords))
    applySettings()
  }
  chrome.storage.local.onChanged.addListener(changes => {
    if (changes.listIds) { listVersion++; listed.clear(); schedule() }
    if (KEYS.some(k => k in changes)) load()
  })

  // --- Popup and context menu -----------------------------------------------------------------
  // What the page itself is about: { channel, video }, either of which can be null.
  const pageTarget = () => {
    document.dispatchEvent(new CustomEvent('ytc-page'))
    const page = attempt(() => JSON.parse(root.getAttribute('data-ytc-page')))
    if (!page) return { channel: null, video: null }
    const { id, name, video, title } = page
    return { channel: { id, name }, video: video ? { id: video, title, name, channel: id, marked: marked.has(video) } : null }
  }
  // The queue next to a playlist video is not filtered, but its videos can be blocked from the menu.
  const MENU_CARDS = `${CARDS}, ytd-playlist-panel-video-renderer`
  const NOT_THIS_CHANNEL = `${SHORTS_CARD}, ytd-comments, a[href^="/watch"], a[href^="/shorts/"]`
  let menuTarget = null
  document.addEventListener('contextmenu', event => {
    // The hover preview lies on top of the card, so look at everything under the pointer.
    const under = document.elementsFromPoint(event.clientX, event.clientY)
    const found = under.map(el => el.closest(MENU_CARDS)).find(Boolean)
    const card = found && outerCard(found)
    card?.dispatchEvent(new CustomEvent('ytc-annotate', { bubbles: true, detail: MENU_CARDS }))
    const item = card && readCard(card)
    // Something that belongs to an unknown channel, such as a mix or a comment, must not fall back
    // to the channel or video of the page.
    const [channel] = item?.channels || []
    menuTarget = card || under.some(el => el.closest(NOT_THIS_CHANNEL)) ? {
      channel: channel ? { id: channel, name: item.name || channel } : null,
      video: item && !item.collection ? { id: item.id, title: item.title, name: item.name, channel: channel || null } : null,
    } : null
  }, true)
  // Says what the menu did, with a way back.
  let removeNotice = null
  const tell = ({ done, target, count }) => {
    removeNotice?.()
    const say = (text, label, action) => { removeNotice = YTC.notice(document.body, 'ytc-notice-page', text, YTC.t(label), () => send(action)) }
    if (done === 'block') say(YTC.t('notice.blocked', target.name), 'notice.undo', { type: 'unblock', channel: target })
    else if (count >= 3 && !blocked.has(target.channel)) {
      say(YTC.t('notice.many', count, target.name), 'popup.block', { type: 'block', channel: { id: target.channel, name: target.name } })
    } else say(YTC.t('notice.marked'), 'notice.undo', { type: 'unmark', video: target })
  }
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (message.type === 'page') reply({ ...pageTarget(), hidden: [...hiddenHere.values()] })
    if (message.type === 'menuTarget') reply(menuTarget ?? pageTarget())
    if (message.type === 'done') tell(message)
  })

  // A tab can stay open for weeks: ask again now and then, and as soon as the connection is back.
  setInterval(() => { if (Date.now() - factsSince > 864e5) { forget(); schedule() } }, 3600e3)
  window.addEventListener('online', () => { failures.clear(); retryAt.clear(); pausedUntil = 0; schedule() })

  // --- Start ----------------------------------------------------------------------------------
  new MutationObserver(records => {
    const fresh = new Set()
    let relevant = false
    for (const { target, addedNodes } of records) {
      if (target.closest?.('.html5-video-player')) continue // the clock changes every second
      relevant = true
      const own = target.closest?.(CARDS)
      if (own) fresh.add(outerCard(own))
      for (const node of addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue
        if (node.matches(CARDS)) fresh.add(outerCard(node))
        for (const card of node.querySelectorAll(CARDS)) fresh.add(outerCard(card))
      }
    }
    if (!relevant) return
    // While the full scan waits its turn, judge new cards now so they are not painted first.
    if (settings?.enabled && performance.now() - lastScan < 120) {
      for (const card of fresh) {
        card.dispatchEvent(new CustomEvent('ytc-annotate', { bubbles: true, detail: CARDS }))
        markCard(card)
      }
    }
    schedule()
  }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] })
  document.addEventListener('yt-navigate-start', () => { hiddenHere.clear(); retries = 0 })
  document.addEventListener('yt-navigate-finish', () => { hiddenHere.clear(); retries = 0; schedule() })
  load()
})()
