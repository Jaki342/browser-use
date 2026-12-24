// Vsa vsebina potovanja. Besedila lahko prosto spreminjaš tukaj.
const env = import.meta.env;
export const DEPARTURE = env.VITE_DEPARTURE || '2027-05-01T08:00:00+02:00';

export const TICKETS = [
  { no: '001', role: 'Potnik', name: 'Boštjan Ozimc', seat: 'zadaj levo', cls: 'Family Premium' },
  { no: '002', role: 'Potnica', name: 'Andrejka Ozimc', seat: 'zadaj desno', cls: 'Family Premium' },
];

export const CAR_FEATURES = [
  ['Izjemno udobni sprednji in zadnji sedeži', 'Dva osebna voznika: Jakob in Nika'],
  ['Panoramski razgledi skozi stranska stekla', 'Klimatizirana potniška kabina'],
  ['Prostoren prtljažnik za kovčke in vse dobrote, ki jih bomo nakupili na poti'],
  ['Neomejeno število čevap stopov, v razumnih mejah', 'Spontani postanki za fotografiranje'],
  ['Čik pavze po naročilu, kljub temu da voznika kajenja ne podpirata', 'Izbiranje glasbe po demokratičnem postopku'],
];
export const DRIVE_MAX = 'Največ 3–4 ure vožnje na dan';
export const PREMIUM = [
  'Največ 3–4 ure vožnje na dan, vmes pa postanki',
  'Dva osebna voznika', 'Udobni sedeži spredaj in zadaj', 'Organizirana pot in nastanitve', 'Sedem dni družinskih dogodivščin',
  'Panoramski razgledi skozi stranska stekla', 'Čevap postanki po potrebi', 'Kavne pavze brez posebnega doplačila',
  'Čik pavze, kljub temu da voznika kajenja ne podpirata', 'Prostoren prtljažnik za lokalne dobrote', 'Popolna odsotnost skrbi glede navigacije in parkiranja',
];
export const STATS = [
  [7, 'dni dogodivščin'], [4, 'države'], [1650, 'kilometrov (približno)'], [2, 'osebna voznika'],
  [2, 'VIP potnika'], ['∞', 'potencialnih čevapov'], [0, 'organizacijskih skrbi'], ['♥', 'nešteto družinskih spominov'],
];

export const SIGNS = {
  cevap: ['ČEVAP STOP', 'Zaradi nepričakovano dobrega vonja iz lokalne čevabdžinice je predviden dodaten postanek.'],
  cik: ['ČIK PAVZA', 'Voznika kajenja ne podpirata, podpirata pa dobro voljo potnikov.'],
  foto: ['FOTO POSTANEK', 'Razgled je prelep, da bi se samo peljali mimo.'],
  opozorilo: ['OPOZORILO', 'Zaradi odlične balkanske kulinarike obstaja možnost povečanja telesne teže.'],
  premium: ['PREMIUM STORITEV', 'Potnikoma ni treba voziti, navigirati ali iskati parkirišča. Za vse poskrbita Jakob in Nika.'],
  pivo: ['PIVO STOP', 'Potnika nazdravita. Voznika nazdravita s kavo.'],
};

// name + see + eat se izpišejo v filmu, preostalo je v potovalnem dnevniku.
export const STOPS = {
  rastoke: { name: 'Rastoke', see: 'Vasica, kjer med hišami tečejo slapovi in se vrtijo stari mlini.', eat: 'sveža postrv', food: 'fish', pose: 'photo' },
  plitvice: { name: 'Plitvička jezera', see: 'Šestnajst jezer, ki se v slapovih prelivajo eno v drugo.', eat: 'domači štruklji', food: 'pie', pose: 'photo', hero: 1 },
  bihac: { name: 'Bihać', see: 'Smaragdna Una in prvi večer v Bosni.', eat: 'prvi uradni ćevapi', food: 'cevapi', pose: 'eat' },
  jajce: { name: 'Jajce', see: 'Slap, ki pada kar sredi mesta, nad njim pa trdnjava.', eat: 'bosanska kava', food: 'coffee', pose: 'photo', hero: 1 },
  travnik: { name: 'Travnik', see: 'Trdnjava, pisana džamija in potok Plava voda.', eat: 'travniški ćevapi in vlašićki sir', food: 'cevapi', pose: 'eat' },
  sarajevo: { name: 'Sarajevo', see: 'Baščaršija, Sebilj in razgled z Rumene tabije.', eat: 'burek, baklava in kava', food: 'pie', pose: 'shop', hero: 1 },
  konjic: { name: 'Konjic', see: 'Kamniti most čez zeleno Neretvo.', eat: 'kava ob reki', food: 'coffee', pose: 'coffee' },
  jablanica: { name: 'Jablanica', see: 'Jezero med gorami in slavna cesta ob Neretvi.', eat: 'jagnjetina z ražnja', food: 'lamb', pose: 'eat' },
  mostar: { name: 'Mostar', see: 'Stari most in pogumneži, ki skačejo z njega.', eat: 'ćevapi z razgledom na most', food: 'cevapi', pose: 'photo', hero: 1 },
  blagaj: { name: 'Blagaj', see: 'Reka Buna privre naravnost iz skale, ob njej pa stoji stara tekija.', eat: 'postrv ob izviru', food: 'fish', pose: 'coffee' },
  trebinje: { name: 'Trebinje', see: 'Arslanagićev most, platane in vinogradi.', eat: 'pršut, sir in hercegovsko vino', food: 'wine', pose: 'shop' },
  kotor: { name: 'Kotor', see: 'Staro mesto pod strmimi črnogorskimi gorami.', eat: 'njeguški pršut', food: 'wine', pose: 'photo', hero: 1 },
  perast: { name: 'Perast', see: 'Otoček z modro kupolo sredi zaliva.', eat: 'kava s pogledom na gore', food: 'coffee', pose: 'coffee' },
  dubrovnik: { name: 'Dubrovnik', see: 'Mogočno obzidje in razgled z gore Srđ.', eat: 'večerja v starem mestu', food: 'fish', pose: 'photo', hero: 1 },
  ston: { name: 'Ston', see: 'Dolgo kamnito obzidje, ki pleza čez hrib.', eat: 'stonske ostrige', food: 'oyster', pose: 'eat' },
  split: { name: 'Split', see: 'Mesto, ki živi v rimski palači.', eat: 'dalmatinska pašticada', food: 'lamb', pose: 'shop' },
  zadar: { name: 'Zadar', see: 'Morske orgle in slavni sončni zahodi.', eat: 'peka in kozarček maraschina', food: 'wine', pose: 'coffee' },
  sela: { name: 'Sela pri Dobovi', see: 'Doma, s polnim prtljažnikom in polnim srcem.', eat: 'vse, kar je ostalo v prtljažniku', food: 'cevapi', pose: 'cheer' },
};

export const DAYS = [
  { n: 1, title: 'Slapovi za dobrodošlico', from: 'sela', stops: ['rastoke', 'plitvice', 'bihac'], time: 'približno 3 h',
    views: 'Razgledišče nad Velikim slapom in lesene poti čez Plitvička jezera.', note: 'Prvi čevap stop pričakujemo že prvi večer. Nihče ne bo presenečen.' },
  { n: 2, title: 'V srce Bosne', from: 'bihac', stops: ['jajce', 'travnik', 'sarajevo'], time: 'približno 4 h',
    views: 'Slap v Jajcu z nasprotnega brega in sončni zahod z Rumene tabije.', note: 'Primerjava ćevapov iz Travnika in Sarajeva je strogo znanstvena.' },
  { n: 3, title: 'Ob smaragdni Neretvi', from: 'sarajevo', stops: ['konjic', 'jablanica', 'mostar'], time: 'približno 2 h',
    views: 'Soteska Neretve med Jablanico in Mostarjem ter pogled na Stari most z obrežja.', note: 'Skakanje z mostu ni vključeno v ceno. Ploskanje skakalcem je.' },
  { n: 4, title: 'Izviri, vino in gore', from: 'mostar', stops: ['blagaj', 'trebinje', 'kotor'], time: 'približno 3,5 h',
    views: 'Hercegovska Gračanica nad Trebinjem in spust proti Boki Kotorski.', note: 'Pivo in vino sta rezervirana za zadnja sedeža. Spredaj se pije kava.' },
  { n: 5, title: 'Pod črnogorskimi vršaci', from: 'kotor', stops: ['perast', 'dubrovnik'], time: 'slabi 2 h',
    views: 'Gore nad Boko Kotorsko in panorama z gore Srđ.', note: 'Kdor bo štel stopnice na obzidju, si prisluži dodaten sladoled.' },
  { n: 6, title: 'Kamnita mesta', from: 'dubrovnik', stops: ['ston', 'split', 'zadar'], time: 'približno 4 h',
    views: 'Stonsko obzidje, Pelješki most in sončni zahod v Zadru.', note: 'Najdaljša vožnja, zato bo glasba izbrana še posebej demokratično. Voznika imata veto.' },
  { n: 7, title: 'Domov s polnim prtljažnikom', from: 'zadar', stops: ['sela'], time: 'približno 3 h',
    views: 'Velebit v vzvratnem ogledalu.', note: 'Voznika sprejemata plačilo v dobri volji, kavi in občasnih čevapih.' },
];

export const LETTER = [
  'Draga mami in ati,',
  'letos vama nisva želela podariti še ene stvari.',
  'Želela sva vama podariti nekaj, kar nam bo ostalo za vedno.',
  'Čas skupaj. Nove dogodivščine. Smeh. Čudovite razglede. Dobro hrano. In spomine, o katerih bomo govorili še leta.',
  'Najlepše pri tem potovanju ne bo to, kam gremo, ampak s kom gremo.',
  'Komaj čakava, da se skupaj odpravimo na pot.',
];
