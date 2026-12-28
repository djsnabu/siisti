// A small message with an optional button, inside the page. Returns a function that removes it.
globalThis.YTC = globalThis.YTC || {}
YTC.notice = (parent, className, text, label, action) => {
  let timer = 0
  const box = document.createElement('div')
  const remove = () => { clearTimeout(timer); box.remove() }
  box.className = 'ytc-notice ' + className
  box.setAttribute('role', 'status')
  const span = document.createElement('span')
  span.textContent = text
  box.append(span)
  if (label) {
    const button = document.createElement('button')
    button.textContent = label
    button.addEventListener('click', () => { remove(); action() })
    box.append(button)
  }
  // The page, and above all the player, would take these as its own shortcuts.
  for (const type of ['click', 'dblclick', 'mousedown', 'pointerdown', 'keydown', 'keyup']) box.addEventListener(type, e => e.stopPropagation())
  parent.prepend(box) // first, so that Tab reaches it at once
  // Stays while it is being pointed at or focused.
  const expire = () => { if (box.matches(':hover, :focus-within')) timer = setTimeout(expire, 2000); else remove() }
  timer = setTimeout(expire, 6000)
  return remove
}
