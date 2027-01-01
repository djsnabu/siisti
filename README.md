<img src="assets/icon.svg" width="64" height="64" alt="">

# Siisti

A browser extension that cleans up YouTube on the desktop: no Shorts, no AI videos, no clickbait thumbnails. *Siisti* is Finnish for "tidy", and also for "cool".

Made for Brave. [Ohjeet suomeksi](README.fi.md)

Siisti follows your browser language by default. To switch, open **Language** at the bottom of the menu. Choose from English, Finnish, Swedish, German, French, Spanish, Brazilian Portuguese, Hindi, Indonesian and Japanese. If your browser language is unavailable, Siisti uses English.

**[Install Siisti in Brave or Chrome](https://chromewebstore.google.com/detail/dbmbmaomfkfcohgldiaggacmondklbcm)** from the Chrome Web Store. Updates are automatic. Reload any open YouTube tabs after installing.

![The YouTube home page before and after: clickbait thumbnails on the left, calm frames from the videos on the right](store/images/screenshot-1-en.png)

<sub>The videos in the pictures are made up.</sub>

## Manual installation from GitHub

1. Download `siisti.zip` from the [latest release](https://github.com/djsnabu/siisti/releases/latest) and extract it somewhere permanent.
2. Open `brave://extensions` (in Chrome `chrome://extensions`) and turn on **Developer mode**.
3. Choose **Load unpacked** and pick the extracted `siisti` folder.
4. Reload any YouTube tabs that were already open.
5. Click the puzzle piece next to the address bar and pin Siisti. Its menu opens from the icon.

Keep the folder: the browser runs the extension from it.

**Update:** extract the new version over the old folder, press the reload arrow on the extension's card and reload your YouTube tabs. Your settings stay.

**Remove:** press **Remove** on the extension's card and delete the folder. This also deletes the settings, so export a backup first if you want to keep them.

Other Chromium browsers, such as Chrome, should work too (version 128 or newer), but Siisti is tested mainly in Brave. It does not block ads: Brave does that itself, and in Chrome you can use uBlock Origin Lite.

In Brave's own filter lists (`brave://settings/shields/filters`), leave **YouTube thumbnail image blocker** off. It also removes the moving preview.

## What it does

On by default:

- **Shorts** disappear from Home, search, the sidebar, channels and the menu. A Shorts link opens as a normal video.
- **AI videos** are hidden when the channel is on the community list [AiSList](https://github.com/Override92/AiSList) or when the title says so.
- **Thumbnails** are replaced with a real frame from the video. The moving preview still plays when you point at a video.
- **Home page:** at most two videos from one channel. You can change the limit.
- **Playback:** autoplay goes off, end screen suggestions are hidden, and dubbed videos play in their original language.
- **Extras:** YouTube's Ask button and AI summaries, games, products and banners are hidden.

The page that opens after installing asks if you also want these, because they send something about the videos you see:

- **YouTube's AI label:** hides videos that YouTube itself has labelled as AI.
- **Sponsor segments** are skipped, with an Undo button. They are marked in green on the player's timeline. The data comes from the [SponsorBlock](https://sponsor.ajay.app/) community.

Off by default: hiding old videos on the home page, skipping self-promotion, hiding watched videos, Mix playlists, shelves, suggestions, comments and live chat, and calming down SHOUTING titles.

Right-click a video to block its channel or to mark the video as AI. A marked video disappears, and after three marks Siisti offers to block the channel. Marks stay on your computer. You can also report a channel to AiSList: Siisti opens their form with the channel and your marked videos filled in, and you decide whether to submit it. The popup lists what was filtered on the page and lets you always show a channel. Blocked words, the channel lists and backup are on the settings page.

| See why a video was filtered | Skip the sponsor, keep the video |
|---|---|
| ![AI videos dimmed on the home page, with the reason on each](store/images/screenshot-3-en.png) | ![A sponsor segment was skipped, with an Undo button](store/images/screenshot-4-en.png) |

## Limits

- AI videos that nobody has labelled or listed get through. The community list also has mistakes; use **Always show** for those.
- Live streams have no frames to show, so they get a grey image.
- Channel pages, playlists and history are not filtered for AI, because you chose to open them. Shorts are still removed from channel pages.
- The age limit reads YouTube's text, so it works in English, Finnish and the most common other languages. In the rest, old videos stay visible.
- YouTube changes its pages often. If something reappears, a selector in `extension/content/` probably needs updating.

## Privacy

The full text is in the [privacy policy](PRIVACY.md). In short: there is no server behind this extension, and its maker receives nothing. It makes three kinds of requests of its own:

- To YouTube: the ids of the videos on and near your screen, to read their AI label. Sent without cookies or the page address, and only if you turn this on.
- To GitHub: a daily download of the AiSList channel list.
- To SponsorBlock: the first five characters of the hashed id of the video you are watching. They match many videos, so the answer covers all of them and the service is not told which one you watch. Sent only if you turn this on.

Like any website, these services see your IP address.

On your computer, Siisti stores your settings, the videos you marked as AI, the channel list and the ids of the videos it has checked: AI videos for 30 days, others for 7. Videos seen in private windows are not stored. Removing the extension deletes all of this. YouTube's own page can notice that Siisti is in use, because it changes the page.

## Reporting a problem

Open an [issue](https://github.com/djsnabu/siisti/issues) and say which page it happened on, which language YouTube is in and what you expected. A screenshot helps.

## Support

Siisti is free, and every feature is open to everyone. If you like it, you can [buy me a coffee](https://buymeacoffee.com/snabu). ☕

## Development

There is no build step. `tools/build-rules.mjs` writes the thumbnail rules in `extension/rules/`.

```sh
node --test tests/*.test.js
node tools/build-rules.mjs
```

## Licence

The code is under the [MIT licence](LICENSE). The AiSList data is licensed CC BY-NC 4.0 and is downloaded at run time, not included here. Uses SponsorBlock data licensed under CC BY-NC-SA 4.0 from https://sponsor.ajay.app/.

Siisti is an independent project. It is not affiliated with or endorsed by YouTube, Google, Brave, AiSList or SponsorBlock.
