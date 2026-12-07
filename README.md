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

### Lokálne spustenie

V koreňovom priečinku projektu nainštaluj závislosti a vytvor si súbor `.env` zo šablóny, ak ho ešte nemáš:

```bash
pnpm install
cp .env.example .env
```

V PowerShelli použi `Copy-Item .env.example .env` namiesto `cp`. Vygeneruj tajný kľúč:

```bash
node -p "require('node:crypto').randomBytes(32).toString('base64')"
```

Pre bezpečný lokálny test nastav v `.env` nasledujúce hodnoty. Databáza bude v súbore vedľa priečinka repozitára a nepotrebuje bežiaci server Turso.

```dotenv
TURSO_DATABASE_URL=file:../timelineinsert-auth-local.db
TURSO_AUTH_TOKEN=
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=
OWNER_USER_ID=
```

- `TURSO_DATABASE_URL` je povinná adresa databázy. Túto lokálnu adresu použi aj pri migrácii, aby sa zmeny nedostali do zdieľanej databázy.
- `TURSO_AUTH_TOKEN` je potrebný pre Turso Cloud. Pri lokálnom súbore ho nechaj prázdny.
- `BETTER_AUTH_URL` je povinná základná adresa aplikácie. V prehliadači použi rovnaký protokol, hostiteľa a port.
- `BETTER_AUTH_SECRET` je povinný tajný kľúč pre Better Auth. Vlož výstup z príkazu vyššie a súbor `.env` nepridávaj do Gitu.
- `OWNER_USER_ID` je voliteľné ID registrovaného účtu vlastníka. Pri prvom spustení ho nechaj prázdne.

Pred migráciou nastav lokálnu adresu aj v termináli, z ktorého spustíš Drizzle a Next.js:

```bash
export TURSO_DATABASE_URL=file:../timelineinsert-auth-local.db
pnpm run database:migrate
pnpm dev
```

V PowerShelli:

```powershell
$env:TURSO_DATABASE_URL = 'file:../timelineinsert-auth-local.db'
pnpm run database:migrate
pnpm dev
```

### Test správy používateľov

1. Na [stránke prihlásenia](http://localhost:3000/sign-in) vyber **Create an account** a zaregistruj účet vlastníka.
2. V rovnakom prehliadači otvor [aktuálnu reláciu](http://localhost:3000/api/auth/get-session) a skopíruj hodnotu `user.id` do `OWNER_USER_ID` v súbore `.env`. Reštartuj `pnpm dev` s rovnakou databázou a tajným kľúčom.
3. Ako vlastník otvor [správu rolí](http://localhost:3000/admin/roles) cez **Manage roles**. V druhom profile prehliadača alebo anonymnom okne zaregistruj iný účet a over, že tento účet stránku rolí nevidí.
4. V relácii vlastníka klikni pri druhom účte na **Grant admin**. V druhom prehliadači obnov stránku `/admin/roles`. Správca vidí zobrazované mená a roly, e-mailové adresy a ovládanie rolí vidí iba vlastník.
5. Ako vlastník klikni pri druhom účte na **Revoke admin**. Po ďalšom obnovení stránky druhý účet stratí prístup aj bez odhlásenia.

Ďalšie príkazy:

- `pnpm build` – produkčný build
- `pnpm fmt-lint` – formátovanie (oxfmt) a lint (oxlint)
- `pnpm test` – testy (vitest)
- `pnpm cards:import` – naplní banku kariet z `data/cards.json` (pridá nové karty, admin úpravy neprepíše)
- `pnpm puzzle:seed-local` – po `pnpm cards:import` vytvorí lokálnu dennú demo hru z aspoň šiestich aktívnych kariet s obrázkami; odmietne vzdialenú databázu

### Admin kariet (demo)

Správa kariet beží na `/admin/cards` (zoznam s filtrami, úprava názvu, oblasti a obrázka, vyradenie a obnovenie). Stránky aj akcie vyžadujú rolu správcu (`requireAdmin`). Návrh je v [docs/admin-cards-design.md](docs/admin-cards-design.md).

Správa puzzle beží na `/admin/puzzles`. Správca môže vytvoriť alebo pregenerovať budúcu dennú či týždennú výzvu z aktívnych kariet s obrázkami, alebo ju zostaviť a zoradiť ručne.
