const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const script = fs.readFileSync(require.resolve('../safari/thumbnails.js'), 'utf8')

function fixture() {
  const events = {}, images = [], YTC = {}
  let changed
  class MutationObserver {
    constructor(callback) { changed = callback }
    observe() {}
    disconnect() {}
  }
  const document = { images, addEventListener(type, fn) { events[type] = fn } }
  vm.runInNewContext(script, { document, MutationObserver, YTC })
  function add(src, srcset = null) {
    const img = {
      localName: 'img', src, srcset,
      get currentSrc() { return this.srcset || this.src },
      getAttribute(key) { return this[key] },
      setAttribute(key, value) { this[key] = value },
      removeAttribute(key) { this[key] = null },
      update() { changed([{ type: 'attributes', target: this, addedNodes: [] }]) },
      emit(type, naturalWidth) {
        this.naturalWidth = naturalWidth
        events[type]({ target: this, type })
      },
    }
    images.push(img)
    changed([{ type: 'childList', addedNodes: [img] }])
    return img
  }
  return { add, mode: YTC.setThumbnailMode }
}

const src = 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg?x=1'
const frames = 'https://i.ytimg.com/vi_webp/abcdefghijk/'

test('Safari switches frames and restores the original responsive image on pause', () => {
  const { add, mode } = fixture()
  mode('frame2')
  const original = src + ' 1x, ' + src + ' 2x'
  const img = add(src, original)
  assert.equal(img.currentSrc, frames + 'hq2.webp')
  mode('frame3')
  assert.equal(img.currentSrc, frames + 'hq3.webp')
  mode('blank')
  assert.match(img.currentSrc, /^data:image\/svg/)
  mode('off')
  assert.equal(img.srcset, original)
  assert.equal(img.src, src)
})

test('Safari falls back from HD to SD to blank, without restarting on its own mutations', () => {
  const { add, mode } = fixture()
  mode('frame1')
  const img = add('https://i2.ytimg.com/vi_lc_webp/abcdefghijk/hq720_custom_3.webp')
  assert.equal(img.currentSrc, frames + 'hq720_1.webp')
  img.emit('load', 120)
  img.update()
  assert.equal(img.currentSrc, frames + 'hq1.webp')
  img.emit('load', 480)
  assert.equal(img.currentSrc, frames + 'hq1.webp')
  img.emit('error', 0)
  img.update()
  assert.match(img.currentSrc, /^data:image\/svg/)
  mode('off')
  assert.equal(img.srcset, null)
})

test('Safari follows reused images and leaves unrelated images alone', () => {
  const { add, mode } = fixture()
  mode('frame2')
  const img = add(src)
  img.src = src.replace('abcdefghijk', '0123456789_')
  img.update()
  assert.equal(img.currentSrc, frames.replace('abcdefghijk', '0123456789_') + 'hq2.webp')
  img.src = 'https://i.ytimg.com/avatar.jpg'
  img.update()
  assert.equal(img.srcset, null)
  for (const other of [src.replace('i.ytimg.com', 'other.test'), frames + 'hq2.webp', frames + 'storyboard.jpg']) {
    assert.equal(add(other).srcset, null)
  }
})
