// The first page after installing. It asks before anything about the user's videos is sent.
const ASKED = { ask: Object.fromEntries(YTC.ASK_FIRST.map(key => [key, false])) }
if (YTC.safari) {
  document.querySelector('[data-text="welcome.pin"]').dataset.text = 'welcome.safari'
}

const answer = async () => {
  const s = await readSettings()
  const on = YTC.ASK_FIRST.filter(key => s[key]).length
  $('answer').textContent = t(on === YTC.ASK_FIRST.length ? 'welcome.bothOn' : on ? 'welcome.oneOn' : 'welcome.bothOff')
}
const choose = async value => {
  for (const key of YTC.ASK_FIRST) await changeSetting(key, value)
  await showSettings(answer, ASKED)
  await answer()
}
$('allow').onclick = () => choose(true)
$('skip').onclick = () => choose(false)
showSettings(answer, ASKED)
