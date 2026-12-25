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
  ['Spontani postanki za fotografiranje'],
  ['Izbiranje glasbe po demokratičnem postopku'],
];
export const DRIVE_MAX = 'Največ 3–4 ure vožnje na dan';
export const PREMIUM = [
  'Organizirana pot in nastanitve', 'Kavne pavze brez posebnega doplačila', 'Popolna odsotnost skrbi glede navigacije in parkiranja',
];
export const STATS = [
  [8, 'dni dogodivščin'], [4, 'države'], [1700, 'kilometrov (približno)'], ['∞', 'potencialnih čevapov'],
];

export const SIGNS = {
  cevap: ['ČEVAP STOP', 'Zaradi nepričakovano dobrega vonja iz lokalne čevabdžinice je predviden dodaten postanek.'],
  cik: ['ČIK PAVZA', 'Voznika kajenja ne podpirata, podpirata pa dobro voljo potnikov.'],
  opozorilo: ['OPOZORILO', 'Zaradi odlične balkanske kulinarike obstaja možnost povečanja telesne teže.'],
  pivo: ['PIVO STOP', 'Potnika nazdravita. Voznika nazdravita s kavo.'],
};

// name + see + eat se izpišejo v filmu, preostalo je v potovalnem dnevniku.
export const STOPS = {
  rastoke: { name: 'Rastoke', see: 'Vasica, kjer med hišami tečejo slapovi in se vrtijo stari mlini.', eat: 'sveža postrv', food: 'fish', pose: 'photo' },
  plitvice: { name: 'Plitvička jezera', see: 'Šestnajst jezer, ki se v slapovih prelivajo eno v drugo.', eat: 'domači štruklji', food: 'pie', pose: 'photo', hero: 1 },
  bihac: { name: 'Bihać', see: 'Bistra reka Una in prvi večer v Bosni.', eat: 'prvi uradni ćevapi', food: 'cevapi', pose: 'eat' },
  banjaluka: { name: 'Banjaluka', see: 'Trdnjava Kastel ob zeleni reki Vrbas in dolgi drevoredi.', eat: 'banjaluški ćevapi, zlepljeni v ploščice', food: 'cevapi', pose: 'eat', hero: 1 },
  jajce: { name: 'Jajce', see: 'Slap sredi mesta, nad njim pa trdnjava.', eat: 'bosanska kava', food: 'coffee', pose: 'photo', hero: 1 },
  travnik: { name: 'Travnik', see: 'Pisana džamija in potok Plava voda.', eat: 'vlašićki sir in domač kruh', food: 'pie', pose: 'photo' },
  sarajevo: { name: 'Sarajevo', see: 'Baščaršija, Sebilj in razgled z Rumene tabije.', eat: 'burek in baklava', food: 'pie', pose: 'shop', hero: 1 },
  konjic: { name: 'Konjic', see: 'Kamniti most čez zeleno Neretvo.', eat: 'sladke hurmašice', food: 'pie', pose: 'coffee' },
  jablanica: { name: 'Jablanica', see: 'Jezero med gorami in slavna cesta po soteski.', eat: 'jagnjetina z ražnja', food: 'lamb', pose: 'eat' },
  mostar: { name: 'Mostar', see: 'Stari most in pogumneži, ki skačejo z njega.', eat: 'tufahija, jabolko z orehi', food: 'pie', pose: 'photo', hero: 1 },
  blagaj: { name: 'Blagaj', see: 'Reka Buna privre naravnost iz skale, ob njej pa stoji stara tekija.', eat: 'rahatlokum ob izviru', food: 'coffee', pose: 'coffee' },
  trebinje: { name: 'Trebinje', see: 'Arslanagićev most, platane in vinogradi.', eat: 'sir in hercegovsko vino', food: 'wine', pose: 'shop' },
  kotor: { name: 'Kotor', see: 'Staro mesto pod strmimi črnogorskimi gorami.', eat: 'njeguški pršut', food: 'wine', pose: 'photo', hero: 1 },
  perast: { name: 'Perast', see: 'Otoček z modro kupolo sredi zaliva.', eat: 'kava s pogledom na gore', food: 'coffee', pose: 'coffee' },
  dubrovnik: { name: 'Dubrovnik', see: 'Mogočno obzidje in razgled z gore Srđ.', eat: 'večerja v starem mestu', food: 'fish', pose: 'photo', hero: 1 },
  ston: { name: 'Ston', see: 'Kilometri kamnitih zidov, ki plezajo čez hrib.', eat: 'stonske ostrige', food: 'oyster', pose: 'eat' },
  split: { name: 'Split', see: 'Mesto, ki živi v rimski palači.', eat: 'dalmatinska pašticada', food: 'lamb', pose: 'shop' },
  zadar: { name: 'Zadar', see: 'Morske orgle in slavni sončni zahodi.', eat: 'peka in kozarček maraschina', food: 'wine', pose: 'coffee' },
  sela: { name: 'Sela pri Dobovi', see: 'Doma, s polnim prtljažnikom in polnim srcem.', eat: 'vse, kar je ostalo v prtljažniku', food: 'cevapi', pose: 'cheer' },
};

export const DAYS = [
  { n: 1, title: 'Slapovi za dobrodošlico', from: 'sela', stops: ['rastoke', 'plitvice', 'bihac'], time: 'približno 3 h',
    views: 'Razgledišče nad Velikim slapom in lesene poti čez Plitvička jezera.', note: 'Prvi čevap stop pričakujemo že prvi večer. Nihče ne bo presenečen.' },
  { n: 2, title: 'Ob Uni do Banjaluke', from: 'bihac', stops: ['banjaluka'], time: 'približno 2,5 h',
    views: 'Zelena Una vzdolž ceste in Vrbas izpod obzidja Kastela.', note: 'Kratka vožnja, zato je popoldne rezervirano za sprehod, kavo in zelo resen počitek.' },
  { n: 3, title: 'V srce Bosne', from: 'banjaluka', stops: ['jajce', 'travnik', 'sarajevo'], time: 'približno 4 h',
    views: 'Soteska Vrbasa, slap v Jajcu z nasprotnega brega in sončni zahod z Rumene tabije.', note: 'Primerjava ćevapov iz Banjaluke in Sarajeva je strogo znanstvena.' },
  { n: 4, title: 'Ob smaragdni Neretvi', from: 'sarajevo', stops: ['konjic', 'jablanica', 'mostar'], time: 'približno 2 h',
    views: 'Soteska Neretve med Jablanico in Mostarjem ter pogled na Stari most z obrežja.', note: 'Skakanje z mostu ni vključeno v ceno. Ploskanje skakalcem je.' },
  { n: 5, title: 'Izviri, vino in gore', from: 'mostar', stops: ['blagaj', 'trebinje', 'kotor'], time: 'približno 3,5 h',
    views: 'Hercegovska Gračanica nad Trebinjem in spust proti Boki Kotorski.', note: 'Pivo in vino sta rezervirana za zadnja sedeža. Spredaj se pije kava.' },
  { n: 6, title: 'Pod črnogorskimi vršaci', from: 'kotor', stops: ['perast', 'dubrovnik'], time: 'slabi 2 h',
    views: 'Gore nad Boko Kotorsko in panorama z gore Srđ.', note: 'Kdor bo štel stopnice na obzidju, si prisluži dodaten sladoled.' },
  { n: 7, title: 'Kamnita mesta', from: 'dubrovnik', stops: ['ston', 'split', 'zadar'], time: 'približno 4 h',
    views: 'Stonsko obzidje, Pelješki most in sončni zahod v Zadru.', note: 'Najdaljša vožnja, zato bo glasba izbrana še posebej demokratično. Voznika imata veto.' },
  { n: 8, title: 'Domov s polnim prtljažnikom', from: 'zadar', stops: ['sela'], time: 'približno 3 h',
    views: 'Velebit v vzvratnem ogledalu.', note: 'Voznika sprejemata plačilo v dobri volji, kavi in občasnih čevapih.' },
];

// Države na poti in prehodi med njimi. leg = zaporedna etapa, at = [širina, dolžina], control = mejna kontrola.
export const COUNTRY = {
  si: { name: 'Slovenija', eu: true }, hr: { name: 'Hrvaška', eu: true }, ba: { name: 'Bosna in Hercegovina' }, me: { name: 'Črna gora' },
};
export const BORDERS = [
  { leg: 0, from: 'si', to: 'hr', at: [45.845, 15.7], control: false, date: '1. 5. 2027', tip: 'Tu se niti ne ustavimo. Pot je uradno mednarodna!' },
  { leg: 2, from: 'hr', to: 'ba', at: [44.87, 15.758], control: true, date: '1. 5. 2027', tip: 'Potne liste, prosim! Evre zamenjamo za marke.' },
  { leg: 12, from: 'ba', to: 'me', at: [42.713, 18.522], control: true, date: '5. 5. 2027', tip: 'Gore postanejo višje, v denarnici pa so spet evri.' },
  { leg: 14, from: 'me', to: 'hr', at: [42.491, 18.439], control: true, date: '6. 5. 2027', tip: 'Še en žig, potem pa ob morju proti severu.' },
  { leg: 18, from: 'hr', to: 'si', at: [45.845, 15.7], control: false, date: '8. 5. 2027', tip: 'Še zadnji ovinki, pa smo doma.' },
];

export const LETTER = [
  'Draga mami in ati,',
  'letos vama nisva želela podariti še ene stvari.',
  'Želela sva vama podariti nekaj, kar nam bo ostalo za vedno.',
  'Čas skupaj. Nove dogodivščine. Smeh. Čudovite razglede. Dobro hrano. In spomine, o katerih bomo govorili še leta.',
  'Najlepše pri tem potovanju ne bo to, kam gremo, ampak s kom gremo.',
  'Komaj čakava, da se skupaj odpravimo na pot.',
];
