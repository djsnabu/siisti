// Generates the declarativeNetRequest rulesets in extension/rules/.
// Run after editing: node tools/build-rules.mjs
import { writeFileSync } from 'node:fs'

const OUT = new URL('../extension/rules/', import.meta.url)
const LARGE = 'hq720|maxresdefault|sddefault'
const SMALL = 'hqdefault|mqdefault|default|0'
// Vertical Shorts covers. The 16:9 frame has the video in its centre, so YouTube's own crop fits.
const VERTICAL = 'oardefault|sardefault'
const VARIANT = '(?:_custom_\\d+|_live)?'

// [^/]+ and not {11}: a counted repeat exceeds the regex memory limit and the rule then silently does nothing.
const original = names => `^https://i[0-9]?\\.ytimg\\.com/vi(?:_webp)?/([^/]+)/(?:${names})${VARIANT}\\.(?:jpg|webp)(?:\\?.*)?$`
const localized = names => `^https://i[0-9]?\\.ytimg\\.com/vi_lc(?:_webp)?/([^/]+)/(?:${names})[^/]*$`
const frame = name => ({ regexSubstitution: `https://i.ytimg.com/vi_webp/\\1/${name}.webp` })
const BLANK = { extensionPath: '/rules/blank.svg' }

// DNR cannot match a 404 status, but i.ytimg.com's "no such image" answers have these headers.
const MISSING = [
  { header: 'content-length', values: ['552', '1097'] },
  { header: 'cache-control', values: ['*max-age=30'] },
]

const ruleset = list => list.map(([regexFilter, redirect, responseHeaders], i) => ({
  id: i + 1,
  priority: 1,
  action: { type: 'redirect', redirect },
  condition: {
    regexFilter,
    resourceTypes: ['image'],
    initiatorDomains: ['youtube.com'],
    excludedInitiatorDomains: ['studio.youtube.com', 'music.youtube.com'],
    ...(responseHeaders && { responseHeaders }),
  },
}))

const frames = n => ruleset([
  [original(LARGE), frame(`hq720_${n}`)],
  [original(VERTICAL), frame(`hq720_${n}`)],
  [original(SMALL), frame(`hq${n}`)],
  [localized(LARGE), frame(`hq720_${n}`)],
  [localized(SMALL), frame(`hq${n}`)],
  // Old low-resolution videos have only the small frame, live streams have none.
  [`^https://i\\.ytimg\\.com/vi_webp/([^/]+)/hq720_${n}\\.webp$`, frame(`hq${n}`), MISSING],
  [`^https://i\\.ytimg\\.com/vi_webp/[^/]+/hq${n}\\.webp$`, BLANK, MISSING],
])

const blank = ruleset([
  // Separate rules: one regex with all the names exceeds the memory limit.
  ...[LARGE, SMALL, VERTICAL].map(names => [original(names), BLANK]),
  ...[LARGE, SMALL].map(names => [localized(names), BLANK]),
  // YouTube sometimes serves the numbered frames itself.
  [`^https://i[0-9]?\\.ytimg\\.com/vi(?:_webp)?/[^/]+/(?:hq720|hq|mq|sd|maxres|oar)_?[123]\\.(?:jpg|webp)(?:\\?.*)?$`, BLANK],
])

const save = (name, rules) => writeFileSync(new URL(name, OUT), JSON.stringify(rules, null, 2) + '\n')
for (const n of [1, 2, 3]) save(`frame${n}.json`, frames(n))
save('blank.json', blank)
