# Chrome Web Store: texts and form answers

Copy these into the [Developer Dashboard](https://chrome.google.com/webstore/devconsole). The name and the short description come from the package.

## Store listing

- **Category:** Functionality & UI
- **Languages in the package** include English (default), Finnish, Swedish, German, French, Spanish, Brazilian Portuguese, Hindi, Indonesian and Japanese. The detailed descriptions below are in English and Finnish.
- **Homepage URL:** https://github.com/djsnabu/siisti
- **Support URL:** https://github.com/djsnabu/siisti/issues
- **Mature content:** No
- **Images:** `images/`. Icon: `../extension/icons/128.png`. Screenshots 1 to 5 in order, `-en` for English and `-fi` for Finnish. Promo tiles are shared by all languages.

### Detailed description, English

```
Siisti tidies up YouTube on your computer, so you see the videos you came for. "Siisti" is Finnish for "tidy".

WHAT IT DOES RIGHT AWAY
• Removes Shorts from the home page, search, sidebar, channels and menu. A Shorts link opens as a normal video.
• Hides AI videos from channels on the community list AiSList, and videos whose title says they are made with AI.
• Shows a real frame from the video instead of a clickbait thumbnail. The moving preview still plays when you point at a video.
• Shows at most two videos from the same channel on the home page. You can change the limit.
• Turns autoplay off, hides end screen suggestions and plays dubbed videos in their original language.

WHAT IT ASKS ABOUT FIRST
Two features need to ask another service about the videos you see. They are off until you turn them on:
• Hide videos that YouTube itself has labelled as AI. Sends the ids of videos on and near your screen to YouTube, without cookies.
• Skip sponsor segments, with an Undo button. Sends the first 5 characters of the hashed id of the video you are watching to SponsorBlock.

IF YOU WANT MORE
Hide old or already watched videos, comments, live chat, suggestions or Mix playlists. Calm down SHOUTING titles. Block channels and words, and mark videos as AI yourself. Every feature has its own switch.

GOOD TO KNOW
• No filter finds every AI video, and the community list has mistakes. The menu shows what was hidden and why, and you can always show a channel.
• Siisti does not block ads.
• The menu follows your browser language. You can also choose English, Finnish, Swedish, German, French, Spanish, Brazilian Portuguese, Hindi, Indonesian or Japanese.

PRIVACY
No account, no ads, no tracking. The maker of Siisti receives nothing about you. Settings and checked video ids stay on your computer.

Siisti is free and open source: https://github.com/djsnabu/siisti

Uses AiSList data (CC BY-NC 4.0) and SponsorBlock data licensed under CC BY-NC-SA 4.0 from https://sponsor.ajay.app/.
Siisti is an independent project. It is not affiliated with or endorsed by YouTube, Google, AiSList or SponsorBlock.
```

### Detailed description, Finnish

```
Siisti siivoaa YouTuben tietokoneellasi, jotta näet ne videot, joita tulit katsomaan.

MITÄ SE TEKEE HETI
• Poistaa Shortsit etusivulta, hausta, sivupalkista, kanavilta ja valikosta. Shorts-linkki avautuu tavallisena videona.
• Piilottaa AI-videot kanavilta, jotka ovat yhteisön AiSList-listalla, ja videot, jotka on otsikon mukaan tehty tekoälyllä.
• Näyttää klikkikansikuvan tilalla oikean ruudun videosta. Liikkuva esikatselu toimii edelleen, kun viet hiiren videon päälle.
• Näyttää etusivulla enintään kaksi videota samalta kanavalta. Voit muuttaa rajaa.
• Ottaa automaattisen toiston pois, piilottaa loppuruudun ehdotukset ja soittaa dubatut videot alkuperäisellä kielellä.

MISTÄ SE KYSYY ENSIN
Kaksi toimintoa kysyy näkemistäsi videoista toiselta palvelulta. Ne ovat pois päältä, kunnes laitat ne päälle:
• Piilota videot, jotka YouTube on itse merkinnyt tekoälyllä tehdyiksi. Lähettää ruudulla ja sen lähellä olevien videoiden tunnisteet YouTubelle ilman evästeitä.
• Ohita sponsoripätkät. Ohituksen voi perua. Lähettää SponsorBlockille 5 ensimmäistä merkkiä katsomasi videon tunnisteen tiivisteestä.

JOS HALUAT ENEMMÄN
Piilota vanhat tai jo katsotut videot, kommentit, livechat, ehdotukset tai Mix-soittolistat. Rauhoita HUUTAVAT otsikot. Estä kanavia ja sanoja ja merkitse AI-videoita itse. Joka toiminnolla on oma kytkin.

HYVÄ TIETÄÄ
• Mikään suodatin ei löydä kaikkia AI-videoita, ja yhteisön listalla on virheitä. Valikko näyttää, mitä piilotettiin ja miksi, ja voit sallia kanavan pysyvästi.
• Siisti ei estä mainoksia.
• Valikko käyttää selaimen kieltä. Voit myös valita kieleksi suomen, englannin, ruotsin, saksan, ranskan, espanjan, brasilianportugalin, hindin, indonesian tai japanin.

YKSITYISYYS
Ei tiliä, ei mainoksia, ei seurantaa. Siistin tekijä ei saa sinusta mitään tietoja. Asetukset ja tarkistettujen videoiden tunnisteet pysyvät koneellasi.

Siisti on ilmainen ja avointa lähdekoodia: https://github.com/djsnabu/siisti

Käyttää AiSListin tietoja (CC BY-NC 4.0) ja SponsorBlockin tietoja (CC BY-NC-SA 4.0, https://sponsor.ajay.app/).
Siisti on itsenäinen projekti. Sillä ei ole yhteyttä YouTubeen, Googleen, AiSListiin tai SponsorBlockiin.
```

## Privacy practices

**Single purpose**

> Siisti tidies up www.youtube.com: it hides, replaces or skips content the user does not want to see there, such as Shorts, AI-generated videos, clickbait thumbnails and sponsor segments.

**Permission justifications**

| Permission | Text |
|---|---|
| `storage` | Saves the user's settings, blocked and allowed channels and words, the public list of AI channels and, if the user turns that check on, which videos were already checked for an AI label. |
| `alarms` | Once an hour, checks if the public AI channel list is due for its daily update and deletes old checked video ids. |
| `contextMenus` | Adds two items, "Block this channel" and "Mark as AI video", to the right-click menu on www.youtube.com. |
| `declarativeNetRequest` | Redirects YouTube's thumbnail image requests to a real frame of the same video, or to a plain image inside the extension. The rules are static and part of the package. No request is read or blocked. |
| Host `https://www.youtube.com/*` | The extension works only here. It reads the video cards on the page to decide what to hide, and changes how the page looks. Also needed for the thumbnail rules to apply to requests made by this site. |
| Host `https://*.ytimg.com/*` | YouTube's image servers. The thumbnail rules can redirect image requests only if the extension has access to them. |

**Remote code:** No, I am not using remote code. The channel list and the sponsor times are plain data: channel ids and numbers.

**Data usage.** Tick these:

- **Web history:** the ids of videos on the page and of the video being watched
- **Website content:** video titles and channel names, read only in the browser

Leave the others unticked. Tick all three certifications: data is not sold, not used for unrelated purposes, and not used for creditworthiness or lending.

**Privacy policy URL:** https://github.com/djsnabu/siisti/blob/main/PRIVACY.md

## Distribution

- **Price:** Free
- **Visibility:** Public
- **Regions:** All

## Notes for the reviewer (test instructions)

```
No account is needed. After installing, a welcome page opens and asks about the two features that contact another service. Both are off by default.

1. Open https://www.youtube.com/results?search_query=funny+cats . Shorts shelves are gone and thumbnails are frames from the videos.
2. Open the extension's menu to see what was filtered and why.
3. On the welcome page press "Turn both on". Then open https://www.youtube.com/watch?v=_ezp5C9DzNs and let it play: a sponsor segment starting at about 3 seconds is skipped and an Undo button appears.
```
