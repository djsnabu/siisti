// The manifest follows the browser. The UI can use a different language.
;(() => {
  const { messages } = YTC
  const languages = Object.keys(messages)
  YTC.languages = languages
  for (const texts of Object.values(messages)) {
    texts['why.shorts'] = texts['group.shorts']
    texts['why.label'] = texts['set.aiLabel']
    texts['why.title'] = texts['set.aiTitle']
    for (const code of languages) texts['set.lang=' + code] = messages[code].name
  }

  let locale = 'en'
  YTC.locale = () => locale
  YTC.setLanguage = lang => {
    const chosen = lang === 'auto' ? chrome.i18n.getUILanguage() : lang
    const tag = String(chosen).replaceAll('_', '-').toLowerCase()
    const base = tag.split('-')[0]
    locale = languages.find(code => code.toLowerCase() === tag)
      || languages.find(code => code.split('-')[0] === base) || 'en'
    return locale
  }
  YTC.hasText = key => Object.hasOwn(messages.en, key)
  YTC.t = (key, ...args) => {
    const text = YTC.hasText(key) ? messages[locale][key] ?? messages.en[key] : key
    return text.replace(/\{(\d)\}/g, (m, i) => args[i] ?? '')
  }
})()

if (typeof module !== 'undefined') module.exports = globalThis.YTC
