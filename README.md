# Drone

Yhden pelaajan pulmapeli PC:lle ja iPadille. Paikanna kuusi kadonnutta droonia niiden lähettämien viestien perusteella.

**[Pelaa selaimessa](https://ymouse91.github.io/drone/peli/)**

- 24 valmista raporttia ja uusien raporttien arvonta.
- Neljä tasoa: Helppo, Keskitaso, Haastava ja Vaikea.
- Lentokieltoalueet, portaalit, Karttavirhe ja Häiriösignaali.
- Keskeneräinen peli tallentuu samaan selaimeen.
- Pelin voi asentaa kotinäytölle. Ensimmäisen latauksen ja offline-aineiston tallentumisen jälkeen myös raporttien arvonta toimii ilman verkkoyhteyttä.

iPadin Safarissa: **Jaa → Lisää Koti-valikkoon**. PC:llä käytä selaimen asennustoimintoa.

## Paikallinen käyttö

Käynnistä repositorion juuresta esimerkiksi `python -m http.server 8772` ja avaa `http://localhost:8772/peli/`. Sovellus on staattinen eikä tarvitse palvelinpuolen ohjelmistoa tai asennettavia JavaScript-kirjastoja.

## Rakenne ja julkaisu

`peli/` sisältää käyttöliittymän, manifestin ja offline-palvelutyöntekijän. Juuren JavaScript-tiedostot, raporttiaineisto ja `icons/` ovat pelin yhteisiä aineistoja. Säilytä tämä hakemistorakenne. Juuren `index.html` ohjaa peliin ja säilyttää raporttilinkin parametrit.

GitHub Pages julkaisee `main`-haaran juuren. `.nojekyll` säilyttää tiedostot sellaisinaan. Peli ja sen offline-välimuisti on rajattu tämän julkaisun `peli/`-hakemistoon.

Päivitä `peli/sw.js`-tiedoston välimuistin versionumero aina, kun julkaiset muuttuneita pelitiedostoja tai raporttiaineistoa.

## Tarkistus

`node peli/test.cjs` tarkistaa kaikkien 24 raportin 144 etsinnän yksikäsitteiset ratkaisut riippumattomalla reittilaskennalla sekä vastausten tarkistuksen, kielletyt sijainnit ja tallenteiden palautuksen.

Tämä repositorio sisältää vain Drone-verkkopelin tarvitsemat tiedostot. Painotuotteet ja alkuperäinen Aarrejahti ylläpidetään erikseen.
