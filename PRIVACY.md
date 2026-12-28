# Siisti: privacy policy

Last updated: 28 December 2026. [Suomeksi](#tietosuojaseloste)

Siisti is a browser extension that tidies up YouTube. It has no server, no accounts, no ads and no analytics. **The maker of Siisti does not receive any information about you or what you watch.**

## What Siisti reads

On www.youtube.com, Siisti reads the page you have open: video titles, channel names and ids, video ids, how old a video is and how much of it you have watched. It uses these only in your browser, to decide what to hide, replace or skip.

## What Siisti sends, and to whom

| To | What | Why | When |
|---|---|---|---|
| YouTube (Google) | Ids of the videos on and near your screen. No cookies, no page address | To find out if YouTube has labelled them as AI | Only if you turn on **YouTube's AI label** |
| SponsorBlock (sponsor.ajay.app) | The first 5 characters of the SHA-256 hash of the id of the video you are watching. They match many videos | To find out which parts are sponsor segments | Only if you turn on **Skip sponsor segments** or **Skip self-promotion too** |
| GitHub (raw.githubusercontent.com) | A request for the public AiSList file. Nothing about you or your videos | To know which channels publish AI videos | About once a day, while the community list is on |

Both settings that send something about videos are off until you turn them on. All requests use HTTPS. Like every website, these services see your IP address and browser version, and may see that the request comes from this extension. Their own privacy policies apply: [Google](https://policies.google.com/privacy), [SponsorBlock](https://gist.github.com/ajayyy/aa9f8ded2b573d4f73a3ffa0ef74f796), [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

**Reports are up to you.** If you choose **Report channel to AiSList**, a GitHub page opens with the channel and up to five videos you marked in the address, so GitHub sees them. The report becomes public only if you submit it there with your own GitHub account.

Siisti also makes YouTube's own image requests load another picture of the same video. No new party is involved.

## What stays on your computer

- your settings, blocked and allowed channels and blocked words
- the videos you marked as AI yourself: id, title and channel. They stay until you remove the mark
- the list of AI channels
- if YouTube's AI label is on: the ids of the videos that were checked and the result, for 30 days if the video is AI and 7 days if it is not. Videos seen in private windows are not stored

This is kept in the browser's extension storage and is not encrypted separately. Removing the extension deletes all of it. **Export to file** creates a copy only when you ask for one.

## Limited use

Siisti's use of information complies with the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies), including the Limited Use requirements. Information is used only for tidying up YouTube as described here. It is never sold, used for advertising or credit decisions, or read by people.

## Changes and contact

If this policy changes, the new version is published here, and Siisti tells you before it starts to use information in a new way. Questions: [GitHub issues](https://github.com/djsnabu/siisti/issues).

---

# Tietosuojaseloste

Päivitetty 28.12.2026.

Siisti on selainlisäosa, joka siivoaa YouTuben. Sillä ei ole palvelinta, käyttäjätilejä, mainoksia eikä kävijäseurantaa. **Siistin tekijä ei saa mitään tietoja sinusta tai siitä, mitä katsot.**

## Mitä Siisti lukee

Siisti lukee osoitteessa www.youtube.com avoinna olevasta sivusta videoiden otsikot, kanavien nimet ja tunnisteet, videoiden tunnisteet, videon iän ja sen, kuinka paljon videosta on katsottu. Se käyttää näitä vain selaimessasi päättääkseen, mitä piilotetaan, vaihdetaan tai ohitetaan.

## Mitä Siisti lähettää ja kenelle

| Kenelle | Mitä | Miksi | Milloin |
|---|---|---|---|
| YouTube (Google) | Ruudulla ja sen lähellä olevien videoiden tunnisteet. Ei evästeitä eikä sivun osoitetta | Selvittää, onko YouTube merkinnyt ne tekoälyllä tehdyiksi | Vain jos laitat päälle asetuksen **YouTuben AI-merkintä** |
| SponsorBlock (sponsor.ajay.app) | 5 ensimmäistä merkkiä katsomasi videon tunnisteen SHA-256-tiivisteestä. Ne sopivat moneen videoon | Selvittää, mitkä kohdat ovat sponsoripätkiä | Vain jos laitat päälle asetuksen **Ohita sponsoripätkät** tai **Ohita myös oma mainonta** |
| GitHub (raw.githubusercontent.com) | Pyyntö ladata julkinen AiSList-tiedosto. Ei mitään sinusta tai videoistasi | Tietää, mitkä kanavat julkaisevat AI-videoita | Noin kerran päivässä, kun yhteisön kanavalista on päällä |

Molemmat asetukset, jotka lähettävät jotain videoista, ovat pois päältä, kunnes laitat ne päälle. Kaikki pyynnöt käyttävät HTTPS-yhteyttä. Palvelut näkevät IP-osoitteesi ja selaimesi version kuten mikä tahansa verkkosivu, ja ne voivat nähdä, että pyyntö tulee tästä lisäosasta. Niillä on omat tietosuojaselosteensa: [Google](https://policies.google.com/privacy), [SponsorBlock](https://gist.github.com/ajayyy/aa9f8ded2b573d4f73a3ffa0ef74f796), [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

**Ilmoituksista päätät itse.** Jos valitset **Ilmoita kanava AiSListille**, GitHubin sivu avautuu niin, että kanava ja enintään viisi merkitsemääsi videota ovat osoitteessa, joten GitHub näkee ne. Ilmoitus tulee julkiseksi vain, jos lähetät sen siellä omalla GitHub-tunnuksellasi.

Lisäksi Siisti ohjaa YouTuben omat kuvapyynnöt lataamaan saman videon toisen kuvan. Siihen ei liity uusia osapuolia.

## Mitä koneellesi jää

- asetuksesi, estetyt ja sallitut kanavat ja estetyt sanat
- itse AI-videoiksi merkitsemäsi videot: tunniste, otsikko ja kanava. Ne säilyvät, kunnes poistat merkinnän
- lista AI-kanavista
- jos YouTuben AI-merkintä on päällä: tarkistettujen videoiden tunnisteet ja tulos, AI-videoista 30 päivää ja muista 7 päivää. Yksityisissä ikkunoissa näkyneitä videoita ei tallenneta

Tiedot ovat selaimen lisäosille varatussa tallennustilassa, eikä niitä salata erikseen. Kaikki poistuu, kun poistat lisäosan. **Vie tiedostoon** tekee kopion vain, kun pyydät sitä.

## Rajoitettu käyttö

Siisti noudattaa [Chrome Web Storen käyttäjätietokäytäntöä](https://developer.chrome.com/docs/webstore/program-policies/policies) ja sen Limited Use -vaatimuksia. Tietoja käytetään vain YouTuben siivoamiseen tässä kuvatulla tavalla. Niitä ei myydä, käytetä mainontaan tai luottopäätöksiin, eivätkä ihmiset lue niitä.

## Muutokset ja yhteys

Jos seloste muuttuu, uusi versio julkaistaan tässä, ja Siisti kertoo siitä sinulle ennen kuin se alkaa käyttää tietoja uudella tavalla. Kysymykset: [GitHub](https://github.com/djsnabu/siisti/issues).
