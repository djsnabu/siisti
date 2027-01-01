<img src="assets/icon.svg" width="64" height="64" alt="">

# Siisti

Bravelle tehty selainlisäosa, joka siivoaa YouTuben tietokoneella. Ei Shortseja, ei AI-videoita, ei klikkikansikuvia. [In English](README.md)

Siisti käyttää oletuksena selaimen kieltä. Voit vaihtaa kielen valikon lopusta kohdasta **Kieli**. Vaihtoehdot ovat suomi, englanti, ruotsi, saksa, ranska, espanja, brasilianportugali, hindi, indonesia ja japani. Jos selaimen kieltä ei ole tarjolla, Siisti käyttää englantia.

**[Asenna Siisti Braveen tai Chromeen](https://chromewebstore.google.com/detail/dbmbmaomfkfcohgldiaggacmondklbcm)** Chrome Web Storesta. Lisäosa päivittyy automaattisesti. Lataa avoimet YouTube-välilehdet uudelleen asennuksen jälkeen.

![YouTuben etusivu ennen ja jälkeen: vasemmalla klikkikansikuvia, oikealla rauhallisia ruutuja videoista](store/images/screenshot-1-fi.png)

<sub>Kuvien videot ovat keksittyjä.</sub>

## Asennus käsin GitHubista

1. Lataa `siisti.zip` [uusimmasta julkaisusta](https://github.com/djsnabu/siisti/releases/latest) ja pura se pysyvään paikkaan.
2. Avaa `brave://extensions` (Chromessa `chrome://extensions`) ja laita **Kehittäjätila** päälle.
3. Valitse **Lataa pakkaamaton** ja osoita purettu `siisti`-kansio.
4. Lataa jo auki olevat YouTube-välilehdet uudelleen.
5. Napsauta osoiterivin vieressä olevaa palapelin palaa ja kiinnitä Siisti näkyviin. Valikko aukeaa kuvakkeesta.

Säilytä kansio, koska selain käyttää lisäosaa siitä.

**Päivitys:** pura uusi versio vanhan kansion päälle, paina lisäosan kortissa olevaa päivitysnuolta ja lataa YouTube-välilehdet uudelleen. Asetukset säilyvät.

**Poistaminen:** paina lisäosan kortissa **Poista** ja poista kansio. Myös asetukset katoavat, joten vie ne ensin tiedostoon, jos haluat säilyttää ne.

Myös muiden Chromium-selainten, kuten Chromen, pitäisi toimia (versio 128 tai uudempi), mutta Siistiä testataan lähinnä Bravessa. Se ei estä mainoksia: Brave tekee sen itse, ja Chromessa voit käyttää uBlock Origin Litea.

Pidä Braven omissa suodatinlistoissa (`brave://settings/shields/filters`) **YouTube thumbnail image blocker** pois päältä. Se poistaa myös liikkuvan esikatselun.

## Mitä se tekee

Oletuksena päällä:

- **Shortsit** katoavat etusivulta, hausta, sivupalkista, kanavilta ja valikosta. Shorts-linkki avautuu tavallisena videona.
- **AI-videot** piilotetaan, jos kanava on yhteisön [AiSList](https://github.com/Override92/AiSList)-listalla tai otsikon mukaan video on tehty tekoälyllä.
- **Kansikuvan** tilalle tulee oikea ruutu videosta. Liikkuva esikatselu toimii edelleen, kun viet hiiren videon päälle.
- **Etusivu:** enintään kaksi videota samalta kanavalta. Voit muuttaa rajaa.
- **Toisto:** automaattinen toisto menee pois, loppuruudun ehdotukset piilotetaan ja dubatut videot soivat alkuperäisellä kielellä.
- **Muuta:** YouTuben Kysy-painike, tekoälytiivistelmät, pelit, tuotteet ja bannerit piilotetaan.

Asennuksen jälkeen aukeava sivu kysyy, haluatko myös nämä, koska ne lähettävät jotain näkemistäsi videoista:

- **YouTuben AI-merkintä:** piilottaa videot, jotka YouTube on itse merkinnyt tekoälyllä tehdyiksi.
- **Sponsoripätkät** ohitetaan, ja ohituksen voi perua. Ne näkyvät vihreinä soittimen aikajanalla. Tiedot tulevat [SponsorBlock](https://sponsor.ajay.app/)-yhteisöltä.

Oletuksena pois: vanhojen videoiden piilotus etusivulta, tekijän oman mainonnan ohitus, katsottujen videoiden, Mix-soittolistojen, hyllyjen, ehdotusten, kommenttien ja livechatin piilotus sekä HUUTAVIEN otsikoiden rauhoitus.

Napsauta videota hiiren oikealla painikkeella, kun haluat estää sen kanavan tai merkitä videon AI-videoksi. Merkitty video katoaa, ja kolmen merkinnän jälkeen Siisti ehdottaa kanavan estämistä. Merkinnät pysyvät koneellasi. Voit myös ilmoittaa kanavan AiSListille: Siisti avaa heidän lomakkeensa, jossa kanava ja merkitsemäsi videot ovat valmiina, ja päätät itse, lähetätkö sen. Lisäosan valikko näyttää, mitä sivulta suodatettiin, ja siitä voit sallia kanavan pysyvästi. Estetyt sanat, kanavalistat ja varmuuskopio ovat asetussivulla.

| Näet, miksi video suodatettiin | Sponsori ohi, video jatkuu |
|---|---|
| ![AI-videot himmennettyinä etusivulla, syy näkyy jokaisessa](store/images/screenshot-3-fi.png) | ![Sponsoripätkä ohitettiin, ja vieressä on Peru-painike](store/images/screenshot-4-fi.png) |

## Rajoitukset

- AI-video pääsee läpi, jos kukaan ei ole merkinnyt tai listannut sitä. Yhteisön listalla on myös virheitä, joita varten on **Näytä aina**.
- Livelähetyksistä ei ole valmiita ruutuja, joten niissä näkyy harmaa kuva.
- Kanavasivuilta, soittolistoilta ja historiasta ei suodateta AI-videoita, koska olet itse avannut ne. Shortsit poistetaan silti kanavasivuilta.
- Vanhojen videoiden raja lukee YouTuben tekstiä, joten se toimii suomeksi, englanniksi ja yleisimmillä muilla kielillä. Muilla kielillä vanhat videot jäävät näkyviin.
- YouTube muuttaa sivujaan usein. Jos jokin palaa näkyviin, `extension/content/`-kansion valitsin kaipaa luultavasti päivitystä.

## Yksityisyys

Koko teksti on [tietosuojaselosteessa](PRIVACY.md) (englanniksi ja suomeksi). Lyhyesti: lisäosalla ei ole omaa palvelinta, eikä sen tekijä saa mitään tietoja. Se tekee itse kolmenlaisia pyyntöjä:

- YouTubelle: ruudulla ja sen lähellä olevien videoiden tunnisteet, joilla luetaan AI-merkintä. Ne lähtevät ilman evästeitä ja sivun osoitetta ja vain, jos laitat tämän päälle.
- GitHubille: AiSList-kanavalistan lataus kerran päivässä.
- SponsorBlockille: viisi ensimmäistä merkkiä katsomasi videon tunnisteen tiivisteestä. Ne sopivat moneen videoon, joten vastaus koskee niitä kaikkia eikä palvelulle kerrota, mitä niistä katsot. Lähetetään vain, jos laitat tämän päälle.

Palvelut näkevät IP-osoitteesi kuten mikä tahansa verkkosivu.

Siisti tallentaa koneellesi asetuksesi, AI-videoiksi merkitsemäsi videot, kanavalistan ja tarkistamiensa videoiden tunnisteet: AI-videot 30 päiväksi ja muut 7 päiväksi. Yksityisissä ikkunoissa näkyneitä videoita ei tallenneta. Kaikki tämä poistuu, kun poistat lisäosan. YouTuben oma sivu voi huomata, että Siisti on käytössä, koska lisäosa muuttaa sivua.

## Tuki

Siisti on ilmainen, ja kaikki ominaisuudet ovat kaikille avoimia. Jos pidät siitä, voit [tarjota minulle kahvin](https://buymeacoffee.com/snabu). ☕

## Ongelmat ja lisenssi

Ilmoita viasta [GitHubissa](https://github.com/djsnabu/siisti/issues). Kerro, millä sivulla se tapahtui, mikä kieli YouTubessa on ja mitä odotit. Kuvakaappaus auttaa.

Koodin lisenssi on [MIT](LICENSE). AiSListin tietojen lisenssi on CC BY-NC 4.0. Tiedot ladataan käytön aikana, eivätkä ne ole mukana tässä. SponsorBlockin tietojen lisenssi on CC BY-NC-SA 4.0, ja ne tulevat osoitteesta https://sponsor.ajay.app/. Siisti on itsenäinen projekti, eikä sillä ole yhteyttä YouTubeen, Googleen, Braveen, AiSListiin tai SponsorBlockiin.
