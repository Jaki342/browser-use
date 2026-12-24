# Balkan Road Trip 2027

Interaktivno božično darilo: Božička raztrgata paket, iz njega priletita vozovnici, nato pa se v 3D začne približno štiriminutni film o sedemdnevnem potovanju.

## Zagon

Potrebuješ Node.js 20.19 ali novejši.

```bash
npm install
cp .env.example .env   # neobvezno
npm run dev            # razvoj, odpri izpisani naslov
npm run build          # končna različica v mapi dist/
npm run preview        # ogled končne različice
```

Mapo `dist/` lahko naložiš na katerokoli gostovanje statičnih strani. Datoteke `index.html` ne odpiraj neposredno z dvoklikom, ker brskalnik tako ne naloži zemljevida.

## Upravljanje

- Tapni prizor ali pritisni preslednico: ustavi ali nadaljuj.
- Številke 1–7: skok na izbrani dan. Puščici levo in desno: prejšnji ali naslednji prizor.
- »Vozovnici«: prenos PNG (2400 × 1040) in tisk.
- »Dnevnik poti«: podrobnosti posameznega dne.

## Kaj kje spremeniš

| Kaj | Kje |
| --- | --- |
| Besedila, dnevi, hrana, pismo, vozovnici | `src/data/trip.js` |
| Traso in koordinate | `src/data/geo.js` |
| Fotografije | `public/photos/<kraj>.jpg`, razmerje 3 : 2, ista imena datotek |
| Videz štirih likov | `LOOKS` v `src/world/characters.js` |
| Avto | `src/world/car.js` |
| Trajanje prizorov in obvestila | `src/film/timeline.js` |
| Glasba | `src/audio.js` |

## Zgradba

- `src/scenes/opening.js`: Božička in darilo
- `src/film/`: časovnica, kamera, luč
- `src/world/`: avto, zemljevid, znamenitosti, liki
- `src/ui/`: besedila, vozovnici, jedi
- `scripts/bake-map.mjs`: priprava višinskih podatkov (`npm run bake:map`, le ob spremembi območja)

## Viri

- Višine: [Terrain Tiles na AWS](https://registry.opendata.aws/terrain-tiles/) (Mapzen; med viri SRTM, GMTED2010, ETOPO1 in EU-DEM, izdelan s financiranjem Evropske unije).
- Meje: Natural Earth, javna last.
- Glasba: balkanska in zaključna tema sta izvirni in nastajata sproti v brskalniku, božična je ljudska »We Wish You a Merry Christmas«.
- Fotografije: Wikimedia Commons, večinoma licence CC BY in CC BY-SA; avtorji in povezave so v `src/data/credits.json` in v dnevniku poti. Ob menjavi fotografije popravi tudi to datoteko. Domača vas je ilustracija.
- Pisavi: Oleo Script in Alegreya Sans, SIL Open Font License.
