// Safari does not apply the Chromium response-header redirects. Override only
// the image candidate, leaving YouTube's src, links and hover player alone.
(() => {
  const blank = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="100%" height="100%" fill="gray" opacity=".22"/></svg>')
  const cover = /^https:\/\/i\d?\.ytimg\.com\/vi(?:_lc)?(?:_webp)?\/([\w-]{11})\/(hq720|maxresdefault|sddefault|oardefault|sardefault|hqdefault|mqdefault|default|0)[\w-]*\.(?:jpg|webp)(?:[?#]|$)/
  const originals = new WeakMap()
  let mode = 'off'

  const restore = (img, state) => {
    originals.delete(img)
    if (state.srcset === null) img.removeAttribute('srcset')
    else img.setAttribute('srcset', state.srcset)
  }
  const apply = img => {
    const current = img.getAttribute('srcset')
    let state = originals.get(img)
    // A recycled card can get a completely new set of candidates.
    if (state && current !== state.applied) {
      originals.delete(img)
      state = null
    }
    const srcset = state ? state.srcset : current
    const src = img.src
    if (state && state.mode === mode && state.src === src) return
    const match = cover.exec(src) || (srcset && cover.exec(srcset.trim()))
    if (mode === 'off' || !match) {
      if (state) restore(img, state)
      return
    }
    const [, id, size] = match
    const base = 'https://i.ytimg.com/vi_webp/' + id + '/'
    const n = mode.slice(-1)
    const candidates = [blank]
    if (mode !== 'blank') {
      candidates.unshift(base + 'hq' + n + '.webp')
      if (!['hqdefault', 'mqdefault', 'default', '0'].includes(size)) {
        candidates.unshift(base + 'hq720_' + n + '.webp')
      }
    }
    const applied = candidates.shift()
    originals.set(img, { src, srcset, mode, applied, candidates })
    if (applied !== current) img.setAttribute('srcset', applied)
  }

  // WebKit can decode YouTube's 120 px placeholder even on a 404 response.
  // Try the smaller frame, then a blank image if this is e.g. a live stream.
  const fallback = ({ type, target }) => {
    const state = originals.get(target)
    if (!state?.candidates.length || target.getAttribute('srcset') !== state.applied ||
        target.src !== state.src || target.currentSrc !== state.applied) return
    if (type === 'load' && target.naturalWidth > 120) return
    state.applied = state.candidates.shift()
    target.setAttribute('srcset', state.applied)
  }
  document.addEventListener('error', fallback, true)
  document.addEventListener('load', fallback, true)

  const observer = new MutationObserver(records => {
    const images = new Set()
    for (const { type, target, addedNodes } of records) {
      if (type === 'attributes' && target.localName === 'img') images.add(target)
      for (const node of addedNodes) {
        if (node.localName === 'img') images.add(node)
        else if (node.nodeType === 1) node.querySelectorAll('img').forEach(img => images.add(img))
      }
    }
    for (const img of images) apply(img)
  })

  YTC.setThumbnailMode = next => {
    if (mode === next) return
    mode = next
    observer.disconnect()
    for (const img of document.images) apply(img)
    if (mode !== 'off') observer.observe(document, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'srcset'],
    })
  }
})()
