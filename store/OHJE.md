# Näin viet Siistin Chrome Web Storeen

1. **Kehittäjätili.** Kirjaudu osoitteessa https://chrome.google.com/webstore/devconsole Google-tilillä, jota haluat käyttää. Maksa kertamaksu (noin 5 dollaria), vahvista yhteyssähköposti ja laita kaksivaiheinen vahvistus päälle. Sähköposti voi näkyä kauppasivulla, joten käytä osoitetta, jonka voit julkaista.
2. **Kauppias vai ei.** EU:n sääntöjen takia Google kysyy, oletko elinkeinonharjoittaja (trader). Kauppiaan yhteystiedot näytetään julkisesti. Ilmainen harrastusprojekti on yleensä non-trader, mutta tukilinkki ja mahdollinen toiminimi voivat vaikuttaa. Päätös on sinun.
3. **Paketti.** Valitse **New item** ja lataa `dist/siisti-chrome-web-store.zip`.
4. **Store listing.** Kopioi kuvaukset tiedostosta `listing.md` molemmille kielille. Lisää kuvat kansiosta `images/`.
5. **Privacy practices.** Kopioi vastaukset samasta tiedostosta. Vastaa itse tietojen käytön vakuutuksiin, koska ne ovat sinun nimissäsi.
6. **Test instructions.** Kopioi tarkastajan ohjeet.
7. **Submit for review.** Tarkastus kestää yleensä muutaman päivän. Voit valita, julkaistaanko lisäosa heti vai vasta, kun painat itse.

Ennen lähettämistä: tietosuojaselosteen pitää olla GitHubissa, joten versio 1.3.0 viedään sinne ensin.

**Päivitys myöhemmin:** nosta `version`-numeroa tiedostossa `extension/manifest.json` ja lataa uusi paketti samaan tuotteeseen.
