# Siisti

Selainlisäosa, joka siivoaa YouTuben tietokoneella: ei Shortseja, ei AI-videoita, ei klikkikansikuvia. Se on tehty Bravelle, ja käyttöliittymä on suomeksi ja englanniksi. [In English](README.md)

## Asennus

1. Lataa `siisti.zip` [uusimmasta julkaisusta](https://github.com/djsnabu/siisti/releases/latest) ja pura se pysyvään paikkaan.
2. Avaa `brave://extensions` ja laita **Kehittäjätila** päälle.
3. Valitse **Lataa pakkaamaton** ja osoita purettu `siisti`-kansio.
4. Lataa jo auki olevat YouTube-välilehdet uudelleen.

Säilytä kansio, koska selain käyttää lisäosaa siitä. Kun päivität, pura uusi versio vanhan kansion päälle ja paina lisäosan kortissa olevaa päivitysnuolta.

Myös muiden Chromium-selainten, kuten Chromen, pitäisi toimia (versio 128 tai uudempi), mutta Siistiä testataan lähinnä Bravessa. Se ei estä mainoksia: Brave tekee sen itse, ja Chromessa voit käyttää uBlock Origin Litea.

Pidä Braven omissa suodatinlistoissa (`brave://settings/shields/filters`) **YouTube thumbnail image blocker** pois päältä. Se poistaa myös liikkuvan esikatselun.

## Mitä se tekee

Oletuksena päällä:

- **Shortsit** katoavat etusivulta, hausta, sivupalkista, kanavilta ja valikosta. Shorts-linkki avautuu tavallisena videona.
- **AI-videot** piilotetaan, jos YouTube on merkinnyt ne tekoälyllä tehdyiksi, kanava on yhteisön [AiSList](https://github.com/Override92/AiSList)-listalla tai otsikko kertoo sen.
- **Kansikuvan** tilalle tulee oikea ruutu videosta. Liikkuva esikatselu toimii edelleen, kun viet hiiren videon päälle.
- **Etusivu:** enintään kaksi videota samalta kanavalta, eikä yhtään vähintään kaksi vuotta vanhaa. Voit muuttaa molempia rajoja.
- **Sponsoripätkät** ohitetaan videoista, ja ohituksen voi perua. Tiedot tulevat [SponsorBlock](https://sponsor.ajay.app/)-yhteisöltä.
- **Toisto:** automaattinen toisto menee pois, loppuruudun ehdotukset piilotetaan ja dubatut videot soivat alkuperäisellä kielellä.
- **Muuta:** YouTuben Kysy-painike, tekoälytiivistelmät, pelit, tuotteet ja ilmoitukset piilotetaan.

Oletuksena pois: tekijän oman mainonnan ohitus, katsottujen videoiden, Mix-soittolistojen, hyllyjen, ehdotusten, kommenttien ja livechatin piilotus sekä HUUTAVIEN otsikoiden rauhoitus.

Estä kanava napsauttamalla sen videota hiiren oikealla painikkeella. Lisäosan valikko näyttää, mitä sivulta suodatettiin, ja siitä voit sallia kanavan pysyvästi. Estetyt sanat, kanavalistat ja varmuuskopio ovat asetussivulla.

## Rajoitukset

- AI-video pääsee läpi, jos kukaan ei ole merkinnyt tai listannut sitä. Yhteisön listalla on myös virheitä, joita varten on **Näytä aina**.
- Livelähetyksistä ei ole valmiita ruutuja, joten niissä näkyy harmaa kuva.
- Kanavasivuilta, soittolistoilta ja historiasta ei suodateta AI-videoita, koska olet itse avannut ne. Shortsit poistetaan silti kanavasivuilta.
- YouTube muuttaa sivujaan usein. Jos jokin palaa näkyviin, `extension/content/`-kansion valitsin kaipaa luultavasti päivitystä.

## Yksityisyys

Lisäosalla ei ole omaa palvelinta. Se tekee itse kolmenlaisia pyyntöjä:

- YouTubelle: ruudulla olevien videoiden tunnisteet, joilla luetaan AI-merkintä. Ne lähtevät ilman evästeitä.
- GitHubille: AiSList-kanavalistan lataus kerran päivässä. Sinusta ei lähetetä tietoja.
- SponsorBlockille: viisi ensimmäistä merkkiä katsomasi videon tunnisteen tiivisteestä. Ne sopivat moneen videoon, joten palvelu ei tiedä, mikä niistä oli kyseessä.

## Ongelmat ja lisenssi

Ilmoita viasta [GitHubissa](https://github.com/djsnabu/siisti/issues). Kerro, millä sivulla se tapahtui, mikä kieli YouTubessa on ja mitä odotit. Kuvakaappaus auttaa.

Koodin lisenssi on [MIT](LICENSE). AiSListin tietojen lisenssi on CC BY-NC 4.0 ja SponsorBlockin CC BY-NC-SA 4.0. Siisti on itsenäinen projekti, eikä sillä ole yhteyttä YouTubeen, Googleen, Braveen, AiSListiin tai SponsorBlockiin.
