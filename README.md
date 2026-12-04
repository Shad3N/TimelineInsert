# TimelineInsert

Webová hra, v ktorej hráč zaraďuje karty s historickými udalosťami na časovú os. Hrať sa dá aj bez účtu, účet slúži na ukladanie výsledkov. Správca spravuje katalóg kariet, audituje systémom generované budúce kvízy. Každý deň sa ukáže nová výzva a je možné hrať aj predošlé dni. Každý deň sa vytvára rebríček odpovedí.

Tímový projekt na predmet PV247 TypeScript Full-Stack Web Development. Nižšie je odovzdaná špecifikácia, ktorú musí projekt splniť; je to záväzný zdroj pravdy. Podrobnejší návrh od Shad3N je v [docs/spec.md](docs/spec.md) a jeho rozpory s touto špecifikáciou sú tam vypísané ako otvorené rozhodnutia.

## Špecifikácia

### Role

- **Guest** – hrá bez prihlásenia, vidí rebríček, úvodnú stránku a verejné stránky výsledkov
- **User** – prihlásený používateľ; jeho denné výzvy sa ukladajú a má na účte štatistiku
- **Admin** – spravuje katalóg kariet

### Pravidlá hry

- Hra začína jednou kartou, ktorá je už na časovej osi aj s dátumom (prípadne iba rokom)
- Postupne prichádzajú ďalšie karty s názvom a obrázkom, ale bez dátumu
- Hráč kartu presunie do medzery na časovej osi, kam podľa neho patrí
- Správne zaradenie: karta sa otočí, ukáže dátum a zostane na osi
- Nesprávne zaradenie: hráčovi sa pripočíta chyba
- Karty s rovnakým rokom/dátumom možno zaradiť pred aj za sebou
- Skóre odvodené z počtu potrebných ťahov a chýb
- Hra končí po vyčerpaní kariet zo sekvencie (prípadne budú aj nastavené „životy“ vo forme maximálneho počtu chýb)

### Účty, profil a história

- Používateľ sa prihlási a vytvorí si zobrazované meno
- Profil zobrazuje osobné štatistiky a achievementy
- História hier zobrazuje dátumy a štatistiky za každú hru
- Ak hosť dohrá hru a potom sa prihlási, môže si jej výsledok uložiť

### Rebríček a komunita

- Celkové globálne štatistiky a zaujímavé údaje
- Štatistiky za posledné obdobie alebo predošlú dennú výzvu

### Katalóg kariet (správca)

- Systém má predgenerované karty z datasetu (veľa)
- Možnosť bulk importovať karty nahratím súboru
- Systém každý deň nachystá vygenerovanú hru – self-sustainable
- Admin môže rozvrhnúť budúce hry vopred a kompletne upraviť ich obsah
- Admin môže upravovať obsah kariet

### Denná výzva

- Každý deň je pre všetkých hráčov rovnaká sada kariet v rovnakom poradí
- Prihlásený hráč môže dennú výzvu odohrať raz za deň
- (možné rozšírenie) Weekly výzva – zložitejšia tematická sekvencia, napr. jednotlivé bitky v americkej občianskej vojne

### Archív

- Užívateľ si po prihlásení môže zahrať aj predošlé dni

### Technické poznámky

- Web sa stará o bezpečné posielanie údajov, backend neprezradí správnu odpoveď v API dotaze
- Server si drží a validuje stav každej hry – užívateľ môže pracovať iba so svojou aktuálnou kartou, nemôže podvádzať
- Hra bude plne adaptovaná aj pre dotykové obrazovky
- Ťahy hráčov sú ukladané do eventovej databázy pre analytiku
- Karty budú generované z datasetu, napr. [Wikidata](https://www.wikidata.org)

## Vývoj

Projekt používa Next.js 16, React 19, TypeScript, Tailwind CSS 4, Drizzle ORM s databázou Turso a pnpm.

```bash
pnpm install
cp .env.example .env   # doplň prístupové údaje k databáze
pnpm dev               # http://localhost:3000
```

Ďalšie príkazy:

- `pnpm build` – produkčný build
- `pnpm fmt-lint` – formátovanie (oxfmt) a lint (oxlint)
- `pnpm test` – testy (vitest)
- `pnpm cards:import` – naplní banku kariet z `data/cards.json` (pridá nové karty, admin úpravy neprepíše)

### Admin kariet (demo)

Správa kariet beží na `/admin/cards` (zoznam s filtrami, úprava názvu, oblasti a obrázka, vyradenie a obnovenie). Zatiaľ nemá prihlásenie, preto je zapnutá len pri `ADMIN_DEMO_ENABLED=true` v `.env`; inak stránky vrátia 404 a akcie nič neurobia. Na produkcii premennú nenastavuj, kým nebude hotové prihlásenie. Návrh je v [docs/admin-cards-design.md](docs/admin-cards-design.md).
