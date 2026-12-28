<img src="assets/icon.svg" width="64" height="64" alt="">

# Siisti

A browser extension that cleans up YouTube on the desktop: no Shorts, no AI videos, no clickbait thumbnails. *Siisti* is Finnish for "tidy", and also for "cool".

It is made for Brave, and the interface is in English and Finnish. [Ohjeet suomeksi](README.fi.md)

<img src="assets/popup.png" width="300" alt="The extension's menu with switches for Shorts, AI videos and the home page">

## Install

1. Download `siisti.zip` from the [latest release](https://github.com/djsnabu/siisti/releases/latest) and extract it somewhere permanent.
2. Open `brave://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and pick the extracted `siisti` folder.
4. Reload any YouTube tabs that were already open.

Keep the folder: the browser runs the extension from it. To update, extract the new version over the old folder and press the reload arrow on the extension's card.

Other Chromium browsers, such as Chrome, should work too (version 128 or newer), but Siisti is tested mainly in Brave. It does not block ads: Brave does that itself, and in Chrome you can use uBlock Origin Lite.

In Brave's own filter lists (`brave://settings/shields/filters`), leave **YouTube thumbnail image blocker** off. It also removes the moving preview.

## What it does

On by default:

- **Shorts** disappear from Home, search, the sidebar, channels and the menu. A Shorts link opens as a normal video.
- **AI videos** are hidden when YouTube has labelled them as AI, when the channel is on the community list [AiSList](https://github.com/Override92/AiSList), or when the title says so.
- **Thumbnails** are replaced with a real frame from the video. The moving preview still plays when you point at a video.
- **Home page:** at most two videos from one channel, and nothing that is two years old or older. You can change both limits.
- **Sponsor segments** in videos are skipped, with an Undo button. The data comes from the [SponsorBlock](https://sponsor.ajay.app/) community.
- **Playback:** autoplay goes off, end screen suggestions are hidden, and dubbed videos play in their original language.
- **Extras:** YouTube's Ask button and AI summaries, games, products and notices are hidden.

Off by default: skipping self-promotion, hiding watched videos, Mix playlists, shelves, suggestions, comments and live chat, and calming down SHOUTING titles.

Right-click a video to block its channel. The popup lists what was filtered on the page and lets you always show a channel. Blocked words, the channel lists and backup are on the settings page.

## Limits

- AI videos that nobody has labelled or listed get through. The community list also has mistakes; use **Always show** for those.
- Live streams have no frames to show, so they get a grey image.
- Channel pages, playlists and history are not filtered for AI, because you chose to open them. Shorts are still removed from channel pages.
- YouTube changes its pages often. If something reappears, a selector in `extension/content/` probably needs updating.

## Privacy

There is no server behind this extension. It makes three kinds of requests of its own:

- To YouTube: the ids of the videos on your screen, to read their AI label. Sent without cookies.
- To GitHub: a daily download of the AiSList channel list. Nothing about you is sent.
- To SponsorBlock: the first five characters of the hashed id of the video you are watching. They match many videos, so the service cannot tell which one it was.

## Reporting a problem

Open an [issue](https://github.com/djsnabu/siisti/issues) and say which page it happened on, which language YouTube is in and what you expected. A screenshot helps.

## Development

There is no build step. `tools/build-rules.mjs` writes the thumbnail rules in `extension/rules/`.

```sh
node --test tests/logic.test.js
node tools/build-rules.mjs
```

## Licence

The code is under the [MIT licence](LICENSE). The AiSList data is licensed CC BY-NC 4.0 and is downloaded at run time, not included here. Uses SponsorBlock data licensed under CC BY-NC-SA 4.0 from https://sponsor.ajay.app/.

Siisti is an independent project. It is not affiliated with or endorsed by YouTube, Google, Brave, AiSList or SponsorBlock.
