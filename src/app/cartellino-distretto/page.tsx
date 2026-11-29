'use client';
import { useEffect, useState } from "react";
import { db } from "@/firebase/config";
import {
  collection,
  getDocs,
  query,
  where,
  DocumentData,
  doc,
  setDoc,
} from "firebase/firestore";
import * as XLSX from "xlsx";

// ============================================================
// MAPPA CODICI ISTAT COMUNI (DAL FILE codici istat.docx)
// ============================================================
const MAPPA_ISTAT_COMUNI: Record<string, string> = {
  "ACQUAFORMOSA": "078001",
  "ACQUAPPESA": "078002",
  "ACQUARO": "102001",
  "ACRI": "078003",
  "AFRICO": "080001",
  "AGNANA CALABRA": "080002",
  "AIELLO CALABRO": "078004",
  "AIETA": "078005",
  "ALBI": "079002",
  "ALBIDONA": "078006",
  "ALESSANDRIA DEL CARRETTO": "078007",
  "ALTILIA": "078008",
  "ALTOMONTE": "078009",
  "AMANTEA": "078010",
  "AMANDOLARA": "078011",
  "AMENDOLARA": "078011",
  "AMATO": "079004",
  "AMRONI": "079003",
  "ANDALI": "079005",
  "ANOIA": "080003",
  "ANTONIMINA": "080004",
  "APRIGLIANO": "078012",
  "ARDORE": "080005",
  "ARENA": "102002",
  "ARGUSTO": "079007",
  "BADOLATO": "079008",
  "BAGALADI": "080006",
  "BAGNARA CALABRA": "080007",
  "BELCASTRO": "079009",
  "BELMONTE CALABRO": "078013",
  "BELSITO": "078014",
  "BELVEDERE DI SPINELLO": "101001",
  "BELVEDERE MARITTIMO": "078015",
  "BENESTARE": "080008",
  "BIANCHI": "078016",
  "BIANCO": "080009",
  "BISIGNANO": "078017",
  "BIVONGI": "080010",
  "BOCCHIGLIERO": "078018",
  "BONIFATI": "078019",
  "BORGIA": "079011",
  "BOTRICELLO": "079012",
  "BOVA": "080011",
  "BOVA MARINA": "080013",
  "BOVALINO": "080012",
  "BRANCALEONE": "080014",
  "BRIATICO": "102003",
  "BROGNATURO": "102004",
  "BRUZZANO ZEFFIRIO": "080015",
  "BUONVICINO": "078020",
  "CACCURI": "101002",
  "CALANNA": "080016",
  "CALOPEZZATI": "078021",
  "CALOVETO": "078022",
  "CAMINI": "080017",
  "CAMPANA": "078023",
  "CAMPO CALABRO": "080018",
  "CANDIDONI": "080019",
  "CANNA": "078024",
  "CANOLO": "080020",
  "CAPISTRANO": "102005",
  "CARAFFA DEL BIANCO": "080021",
  "CARAFFA DI CATANZARO": "079017",
  "CARDETO": "080022",
  "CARDINALE": "079018",
  "CARER": "080023",
  "CARFIZZI": "101003",
  "CARIATI": "078025",
  "CARLOPOLI": "079020",
  "CAROLEI": "078026",
  "CARPANZANO": "078027",
  "CASABONA": "101004",
  "CASALI DEL MANCO": "078156",
  "CASIGNANA": "080024",
  "CASSANO ALL'IONIO": "078029",
  "CASTIGLIONE COSENTINO": "078030",
  "CASTROLIBERO": "078031",
  "CASTROREGIO": "078032",
  "CASTROVILLARI": "078033",
  "CASTELSILANO": "101005",
  "CATANZARO": "079023",
  "CAULONIA": "080025",
  "CELICO": "078034",
  "CELLARA": "078035",
  "CENADI": "079024",
  "CENTRACHE": "079025",
  "CERCHIARA DI CALABRIA": "078036",
  "CERENZIA": "101006",
  "CERISANO": "078037",
  "CERVA": "079027",
  "CERVICATI": "078038",
  "CERZETO": "078039",
  "CESSANITI": "102006",
  "CETRARO": "078040",
  "CHIARAVALLE CENTRALE": "079029",
  "CICALA": "079030",
  "CIMINÀ": "080026",
  "CINQUEFRONDI": "080027",
  "CIRÒ": "101007",
  "CIRÒ MARINA": "101008",
  "CITTANOVA": "080028",
  "CIVITA": "078041",
  "CLETO": "078042",
  "COLOSIMI": "078043",
  "CONDOFURI": "080029",
  "CONFLENTI": "079033",
  "CORIGLIANO-ROSSANO": "078157",
  "CORTALE": "079034",
  "COSENZA": "078045",
  "COSOLETO": "080030",
  "COTRONEI": "101009",
  "CROPALATI": "078046",
  "CROPANI": "079036",
  "CROSIA": "078047",
  "CROTONE": "101010",
  "CRUCOLI": "101011",
  "CURINGA": "079039",
  "CUTRO": "101012",
  "DASÀ": "102007",
  "DAVOLI": "079042",
  "DECOLLATURA": "079043",
  "DELIANUOVA": "080031",
  "DIAMANTE": "078048",
  "DINAMI": "102008",
  "DIPIGNANO": "078049",
  "DOMANICO": "078050",
  "DRAPIA": "102009",
  "FABRIZIA": "102010",
  "FAGNANO CASTELLO": "078051",
  "FALCONARA ALBANESE": "078052",
  "FALERNA": "079047",
  "FEROLETO ANTICO": "079048",
  "FEROLETO DELLA CHIESA": "080032",
  "FERRUZZANO": "080033",
  "FIGLINE VEGLIATURO": "078053",
  "FILADELFIA": "102011",
  "FILANDARI": "102012",
  "FILOGASO": "102013",
  "FIRMO": "078054",
  "FIUMARA": "080034",
  "FIUMEFREDDO BRUZIO": "078055",
  "FOSSATO SERRALTA": "079052",
  "FRANCAVILLA ANGITOLA": "102014",
  "FRANCAVILLA MARITTIMA": "078056",
  "FRANCICA": "102015",
  "FRASCINETO": "078057",
  "FUSCALDO": "078058",
  "GAGLIATO": "079055",
  "GALATRO": "080035",
  "GASPERINA": "079056",
  "GERACE": "080036",
  "GEROCARNE": "102016",
  "GIFFONE": "080037",
  "GIMIGLIANO": "079058",
  "GIOIA TAURO": "080038",
  "GIOIOSA IONICA": "080039",
  "GIRIFALCO": "079059",
  "GIZZERIA": "079060",
  "GRIMALDI": "078059",
  "GRISOLIA": "078060",
  "GROTTERIA": "080040",
  "GUARDAVALLE": "079061",
  "GUARDIA PIEMONTESE": "078061",
  "IONADI": "102017",
  "ISCA SULLO IONIO": "079063",
  "ISOLA DI CAPO RIZZUTO": "101013",
  "JACURSO": "079065",
  "JOPPOLO": "102018",
  "LAGO": "078062",
  "LAGANADI": "080041",
  "LAINO BORGO": "078063",
  "LAINO CASTELLO": "078064",
  "LAMEZIA TERME": "079160",
  "LAPPANO": "078065",
  "LATTARICO": "078066",
  "LAUREANA DI BORRELLO": "080042",
  "LIMBADI": "102019",
  "LOCRI": "080043",
  "LONGOBARDI": "078067",
  "LONGOBUCCO": "078068",
  "LUNGRO": "078069",
  "LUZZI": "078070",
  "MAGISANO": "079068",
  "MAIDA": "079069",
  "MAIERÀ": "078071",
  "MAIERATO": "102020",
  "MALITO": "078072",
  "MALVITO": "078073",
  "MAMMOLA": "080044",
  "MANDATORICCIO": "078074",
  "MANGONE": "078075",
  "MARANO MARCHESATO": "078076",
  "MARANO PRINCIPATO": "078077",
  "MARCEDUSA": "079071",
  "MARCELLINARA": "079072",
  "MARINA DI GIOIOSA IONICA": "080045",
  "MAROPATI": "080046",
  "MARTIRANO": "079073",
  "MARTIRANO LOMBARDO": "079074",
  "MARTONE": "080047",
  "MARZI": "078078",
  "MELICUCCÀ": "080048",
  "MELICUCCO": "080049",
  "MELISSA": "101014",
  "MELITO DI PORTO SALVO": "080050",
  "MENDICINO": "078079",
  "MESORACA": "101015",
  "MIGLIERINA": "079077",
  "MILETO": "102021",
  "MOLOCHIO": "080051",
  "MONASTERACE": "080052",
  "MONGIANA": "102022",
  "MONGRASSANO": "078080",
  "MONTALTO UFFUGO": "078081",
  "MONTAURO": "079080",
  "MONTEBELLO JONICO": "080053",
  "MONTEGIORDANO": "078082",
  "MONTEPAONE": "079081",
  "MONTEROSSO CALABRO": "102023",
  "MORANO CALABRO": "078083",
  "MORMANNO": "078084",
  "MOTTA SAN GIOVANNI": "080054",
  "MOTTA SANTA LUCIA": "079083",
  "MOTTAFOLLONE": "078085",
  "NARDODIPACE": "102024",
  "NICOTERA": "102025",
  "NOCARA": "078086",
  "NOCERA TERINESE": "079087",
  "OLIVADI": "079088",
  "OPPIDO MAMERTINA": "080055",
  "ORIOLO": "078087",
  "ORSOMARSO": "078088",
  "PALERMITI": "079089",
  "PALIZZI": "080056",
  "PALLAGORIO": "101016",
  "PALMI": "080057",
  "PALUDI": "078089",
  "PANETTIERI": "078090",
  "PAOLA": "078091",
  "PAPASIDERO": "078092",
  "PARENTI": "078093",
  "PARGHELIA": "102026",
  "PATERNO CALABRO": "078094",
  "PAZZANO": "080058",
  "PEDIVIGLIANO": "078096",
  "PENTONE": "079092",
  "PETILIA POLICASTRO": "101017",
  "PETRIZZI": "079094",
  "PETRONÀ": "079095",
  "PIANE CRATI": "078097",
  "PIANOPOLI": "079096",
  "PIETRAFITTA": "078098",
  "PIETRAPAOLA": "078099",
  "PIZZO": "102027",
  "PIZZONI": "102028",
  "PLACANICA": "080059",
  "PLATACI": "078100",
  "PLATANIA": "079099",
  "PLATÌ": "080060",
  "POLIA": "102029",
  "POLISTENA": "080061",
  "PORTIGLIOLA": "080062",
  "PRAIA A MARE": "078101",
  "REGGIO DI CALABRIA": "080063",
  "RENDE": "078102",
  "RIACE": "080064",
  "RICADI": "102030",
  "RIZZICONI": "080065",
  "ROCCA BERNARDA": "101018",
  "ROCCA DI NETO": "101019",
  "ROCCA IMPERIALE": "078103",
  "ROCCABERNARDA": "101018",
  "ROCCAFORTE DEL GRECO": "080066",
  "ROCCELLA IONICA": "080067",
  "ROGGIANO GRAVINA": "078104",
  "ROGHUDI": "080068",
  "ROGLIANO": "078105",
  "ROMBIOLO": "102031",
  "ROSARNO": "080069",
  "ROSE": "078106",
  "ROSETO CAPO SPULICO": "078107",
  "ROTA GRECA": "078109",
  "ROVITO": "078110",
  "SAMO": "080070",
  "SAN BASILE": "078111",
  "SAN BENEDETTO ULLANO": "078112",
  "SAN CALOGERO": "102032",
  "SAN COSMO ALBANESE": "078113",
  "SAN COSTANTINO CALABRO": "102033",
  "SAN DEMETRIO CORONE": "078114",
  "SAN DONATO DI NINEA": "078115",
  "SAN FERDINANDO": "080097",
  "SAN FILI": "078116",
  "SAN FLORO": "079108",
  "SAN GIORGIO ALBANESE": "078118",
  "SAN GIORGIO MORGETO": "080071",
  "SAN GIOVANNI DI GERACE": "080072",
  "SAN GIOVANNI IN FIORE": "078119",
  "SAN GREGORIO D'IPPONA": "102034",
  "SAN LORENZO": "080073",
  "SAN LORENZO BELLIZZI": "078120",
  "SAN LORENZO DEL VALLO": "078121",
  "SAN LUCA": "080074",
  "SAN LUCIDO": "078122",
  "SAN MANGO D'AQUINO": "079110",
  "SAN MARCO ARGENTANO": "078123",
  "SAN MARTINO DI FINITA": "078124",
  "SAN MAURO MARCHESATO": "101020",
  "SAN NICOLA ARCELLA": "078125",
  "SAN NICOLA DA CRISSA": "102035",
  "SAN NICOLA DELL'ALTO": "101021",
  "SAN PIETRO A MAIDA": "079114",
  "SAN PIETRO APOSTOLO": "079115",
  "SAN PIETRO DI CARIDÀ": "080075",
  "SAN PIETRO IN AMANTEA": "078126",
  "SAN PIETRO IN GUARANO": "078127",
  "SAN PROCOPIO": "080076",
  "SAN ROBERTO": "080077",
  "SAN SOSTENE": "079116",
  "SAN SOSTI": "078128",
  "SAN VINCENZO LA COSTA": "078135",
  "SAN VITO SULLO IONIO": "079122",
  "SANGINETO": "078117",
  "SANTA CATERINA ALBANESE": "078129",
  "SANTA CATERINA DELLO IONIO": "079117",
  "SANTA CRISTINA D'ASPROMONTE": "080078",
  "SANTA DOMENICA TALAO": "078130",
  "SANTA MARIA DEL CEDRO": "078132",
  "SANTA SEVERINA": "101022",
  "SANTA SOFIA D'EPIRO": "078133",
  "SANT'AGATA DEL BIANCO": "080079",
  "SANT'AGATA DI ESARO": "078131",
  "SANT'ALESSIO IN ASPROMONTE": "080080",
  "SANT'ANDREA APOSTOLO DELLO IONIO": "079118",
  "SANT'EUFEMIA D'ASPROMONTE": "080081",
  "SANT'ILARIO DELLO IONIO": "080082",
  "SANTO STEFANO DI ROGLIANO": "078134",
  "SANTO STEFANO IN ASPROMONTE": "080083",
  "SANT'ONOFRIO": "102036",
  "SARACENA": "078136",
  "SATRIANO": "079123",
  "SAVELLI": "101023",
  "SCALA COELI": "078137",
  "SCALEA": "078138",
  "SCANDALE": "101024",
  "SCIDO": "080084",
  "SCILLA": "080085",
  "SCIGLIANO": "078139",
  "SELLIA": "079126",
  "SELLIA MARINA": "079127",
  "SEMINARA": "080086",
  "SERRA D'AIELLO": "078140",
  "SERRA SAN BRUNO": "102037",
  "SERRATA": "080087",
  "SERRASTRETTA": "079129",
  "SERSALE": "079130",
  "SETTINGIANO": "079131",
  "SIDERNO": "080088",
  "SIMBARIO": "102038",
  "SIMERI CRICHI": "079133",
  "SINOPOLI": "080089",
  "SORBO SAN BASILE": "079134",
  "SORIANELLO": "102039",
  "SORIANO CALABRO": "102040",
  "SOVERATO": "079137",
  "SOVERIA MANNELLI": "079138",
  "SOVERIA SIMERI": "079139",
  "SPADOLA": "102041",
  "SPEZZANO ALBANESE": "078142",
  "SPEZZANO DELLA SILA": "078143",
  "SPILINGA": "102042",
  "SQUILLACE": "079142",
  "STAITI": "080090",
  "STALETTÌ": "079143",
  "STEFANACONI": "102043",
  "STIGNANO": "080091",
  "STILO": "080092",
  "STRONGOLI": "101025",
  "TARSIA": "078145",
  "TAURIANOVA": "080093",
  "TAVERNA": "079146",
  "TERRANOVA DA SIBARI": "078146",
  "TERRANOVA SAPPO MINULIO": "080094",
  "TERRAVECCHIA": "078147",
  "TIRIOLO": "079147",
  "TORANO CASTELLO": "078148",
  "TORRE DI RUGGIERO": "079148",
  "TORTORA": "078149",
  "TREBISACCE": "078150",
  "TROPEA": "102044",
  "UMBRIATICO": "101026",
  "VACCARIZZO ALBANESE": "078152",
  "VALLELONGA": "102045",
  "VALLEFIORITA": "079151",
  "VARAPODIO": "080095",
  "VAZZANO": "102046",
  "VERBICARO": "078153",
  "VERZINO": "101027",
  "VIBO VALENTIA": "102047",
  "VILLA SAN GIOVANNI": "080096",
  "VILLAPIANA": "078154",
  "ZACCANOPOLI": "102048",
  "ZAGARISE": "079157",
  "ZAMBRONE": "102049",
  "ZUMPANO": "078155",
  "ZUNGRI": "102050",
};

const cacheIstatCoordinate: Record<string, string> = {};

function normalizzaNomeComune(nome: string): string {
  return String(nome || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, " ");
}

async function ricavaCodiceIstatDaPosizione(posizioneStr?: string): Promise<string> {
  if (!posizioneStr) return "";
  const parti = String(posizioneStr).split(",").map((s) => Number(s.trim()));
  if (parti.length < 2 || Number.isNaN(parti[0]) || Number.isNaN(parti[1])) {
    return "";
  }
  const lat = parti[0].toFixed(3);
  const lon = parti[1].toFixed(3);
  const chiaveCoord = `${lat},${lon}`;

  if (cacheIstatCoordinate[chiaveCoord] !== undefined) {
    return cacheIstatCoordinate[chiaveCoord];
  }

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=10&addressdetails=1`,
      { headers: { "Accept-Language": "it" } }
    );
    if (!res.ok) {
      cacheIstatCoordinate[chiaveCoord] = "";
      return "";
    }
    const json = await res.json();
    const addr = json?.address || {};
    const comuneRaw =
      addr.city || addr.town || addr.village || addr.municipality || "";
    const comuneNorm = normalizzaNomeComune(comuneRaw);
    const istat = MAPPA_ISTAT_COMUNI[comuneNorm] || comuneNorm;
    cacheIstatCoordinate[chiaveCoord] = istat;
    return istat;
  } catch {
    cacheIstatCoordinate[chiaveCoord] = "";
    return "";
  }
}

// ============================================================
// FUNZIONE FORMATTAZIONE ORE / MINUTI
// ============================================================
const formattaOreMinuti = (minutiTotali: number) => {
  const ore = Math.floor(minutiTotali / 60);
  const min = Math.round(minutiTotali % 60);
  if (ore === 0) {
    return `${min}m`;
  }
  return `${ore}h ${String(min).padStart(2, '0')}m`;
};

const formattaOreColon = (oreDecimali: number): string => {
  const minutiTotali = Math.round((oreDecimali || 0) * 60);
  const ore = Math.floor(minutiTotali / 60);
  const min = minutiTotali % 60;
  return `${ore}:${String(min).padStart(2, "0")}`;
};

const orarioToMinuti = (orarioStr?: string): number | null => {
  if (!orarioStr) return null;
  const pulito = String(orarioStr).trim().replace(":", ".");
  const [ore, min] = pulito.split(".").map(Number);
  if (Number.isNaN(ore) || Number.isNaN(min)) return null;
  return ore * 60 + min;
};

const calcolaOreConTolleranzaIngresso = (dati: Presenza): number => {
  const oreSalvata = Number(dati.oreLavorate || 0);
  const statoNorm = normalizzaTesto(dati.stato);
  const minIngresso = orarioToMinuti(dati.oraFirma);
  const minUscita = orarioToMinuti(dati.oraUscita);
  const INIZIO_TOLLERANZA = 7 * 60;       // 07:00 -> 420 min
  const FINE_TOLLERANZA = 7 * 60 + 30;    // 07:30 -> 450 min
  const USCITA_MINIMA_8H = 15 * 60 + 30;  // 15:30 -> 930 min
  if (
    statoNorm === "PRESENZA" &&
    minIngresso !== null &&
    minUscita !== null &&
    minIngresso >= INIZIO_TOLLERANZA &&
    minIngresso <= FINE_TOLLERANZA &&
    minUscita >= USCITA_MINIMA_8H
  ) {
    return 8;
  }
  return oreSalvata;
};

// ============================================================
// TIPI
// ============================================================
type Presenza = {
  nome?: string;
  matricolaSquadra?: string;
  distretto?: string;
  giorno?: number;
  mese?: number;
  anno?: number;
  stato?: string;
  oreLavorate?: number;
  orePermesso?: number;
  tipoPermesso?: string;
  chilometri?: string;
  caposquadra?: string;
  ruolo?: string;
  squadra?: string;
  capoCantiere?: string;
  oraFirma?: string;
  oraRientro?: string;
  oraUscita?: string;
  codiceProgetto?: string;
  quota?: string;
  posizione?: string;
  codiceIstat?: string;
  comuneLavoro?: string;
};

type FirmaCapiCantiere = {
  capoCantiere?: string;
  distretto?: string;
  matricola?: string;
  giorno?: string | number;
  data?: string;
  timestamp?: string | number;
  tipo?: string;
  squadre?: unknown;
};

type AssegnazioneCapoCantiere = {
  capoCantiere?: string;
  distretto?: string;
  matricola?: string;
  squadre?: unknown;
};

type AssenzaCapoCantiere = {
  capoCantiere?: string;
  matricola?: string;
  distretto?: string;
  dataInizio?: string;
  dataFine?: string;
  causale?: string;
  descrizione?: string;
};

type RigaCartellino = {
  squadra: string;
  capoCantiere: boolean;
  nomeCapoCantiere: string;
  nome: string;
  cognome: string;
  matricolaSquadra: string;
  giorni: {
    [key: number]: string;
  };
  totaleOre: number;
  assenzaVolontaria: number;
  giornateContribuitive: number;
  giorniPresenzaEffettiva: number;
  altaMontagna: number;
  progettoLavoro: string;
  codiceIstat: string;
  posizioneEsempio: string;
  progettiSet: string[];
  giorniPresenzaSet: number[];
  giorniContribuitiviSet: number[];
  giorniAltaMontagnaSet: number[];
  ferie: number;
  ferieMaturate: number;
  ferieUsate: number;
  saldoFerie: number;
  malattia: number;
  carenza: number;
  malattia50: number;
  malattia66: number;
  permessoRetribuito: number;
  art51: number;
  art20: number;
  oreArt9: number;
  legge104: number;
  orePermessoRetribuito: number;
  oreArt51: number;
  oreArt20: number;
  giorniLegge104: number;
  festivita: number;
  oreFestivitaSoppresse: number;
  festivitaSoppresse: number;
  permessoElettorale: number;
  permessoPioggia: number;
  permessoLutto: number;
  visitaMedica: number;
  aspettativa: number;
  congedoParentale: number;
  permessoSindacale: number;
  permessoServizio: number;
  lavoriDisagiati: number;
  cassaIntegrazione: number;
  oreCassaIntegrazione: number;
  infortunio: number;
  donazioneSangue: number;
  distaccamentoAib: number;
  distaccamentoConvenzione: number;
  riposoVedette: number;
  km0_10: number;
  km11_20: number;
  km21_30: number;
  km31_40: number;
  km41_50: number;
  km51_60: number;
  km61_90: number;
  km91_120: number;
  kmOltre120: number;
  totaleKm: number;
};

// ============================================================
// COSTANTI
// ============================================================
const giorniMese = Array.from(
  { length: 31 },
  (_, i) => i + 1
);
const distretti = Array.from(
  { length: 14 },
  (_, i) => `Distretto ${i + 1}`
);

// ============================================================
// NORMALIZZAZIONE
// ============================================================
function normalizzaTesto(valore: unknown): string {
  return String(valore ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();
}
function normalizzaMatricola(valore: unknown): string {
  return String(valore ?? "")
    .trim()
    .replace(/\s+/g, "")
    .toUpperCase();
}
function normalizzaSquadra(valore: unknown): string {
  return String(valore ?? "")
    .trim()
    .replace(/^SQUADRA\s*/i, "")
    .replace(/^0+(\d+)$/, "$1")
    .trim();
}

// ============================================================
// CREA RIGA VUOTA
// ============================================================
function creaRigaVuota(
  squadra: string,
  capoCantiere: boolean
): RigaCartellino {
  return {
    squadra,
    capoCantiere,
    nomeCapoCantiere: "",
    nome: "",
    cognome: "",
    matricolaSquadra: "",
    giorni: {},
    totaleOre: 0,
    assenzaVolontaria: 0,
    giornateContribuitive: 0,
    giorniPresenzaEffettiva: 0,
    altaMontagna: 0,
    progettoLavoro: "",
    codiceIstat: "",
    posizioneEsempio: "",
    progettiSet: [],
    giorniPresenzaSet: [],
    giorniContribuitiviSet: [],
    giorniAltaMontagnaSet: [],
    ferie: 0,
    ferieMaturate: 0,
    ferieUsate: 0,
    saldoFerie: 0,
    malattia: 0,
    carenza: 0,
    malattia50: 0,
    malattia66: 0,
    permessoRetribuito: 0,
    art51: 0,
    art20: 0,
    oreArt9: 0,
    legge104: 0,
    orePermessoRetribuito: 0,
    oreArt51: 0,
    oreArt20: 0,
    giorniLegge104: 0,
    festivita: 0,
    oreFestivitaSoppresse: 0,
    festivitaSoppresse: 0,
    permessoElettorale: 0,
    permessoPioggia: 0,
    permessoLutto: 0,
    visitaMedica: 0,
    aspettativa: 0,
    congedoParentale: 0,
    permessoSindacale: 0,
    permessoServizio: 0,
    lavoriDisagiati: 0,
    cassaIntegrazione: 0,
    oreCassaIntegrazione: 0,
    infortunio: 0,
    donazioneSangue: 0,
    distaccamentoAib: 0,
    distaccamentoConvenzione: 0,
    riposoVedette: 0,
    km0_10: 0,
    km11_20: 0,
    km21_30: 0,
    km31_40: 0,
    km41_50: 0,
    km51_60: 0,
    km61_90: 0,
    km91_120: 0,
    kmOltre120: 0,
    totaleKm: 0,
  };
}

// ============================================================
// CONVERSIONE PRESENZA
// ============================================================
function convertiPresenza(raw: DocumentData): Presenza {
  return {
    nome: String(raw.nome ?? ""),
    matricolaSquadra: String(
      raw.matricolaSquadra ??
      raw.matricola ??
      ""
    ),
    distretto: String(raw.distretto ?? ""),
    giorno: Number(raw.giorno ?? 0),
    mese: Number(raw.mese ?? 0),
    anno: Number(raw.anno ?? 0),
    stato: String(raw.stato ?? ""),
    oreLavorate: Number(raw.oreLavorate ?? 0),
    orePermesso: Number(raw.orePermesso ?? 0),
    tipoPermesso: String(raw.tipoPermesso ?? ""),
    chilometri: String(raw.chilometri ?? ""),
    caposquadra: String(raw.caposquadra ?? ""),
    ruolo: String(raw.ruolo ?? ""),
    squadra: normalizzaSquadra(
      raw.squadra ??
      raw.numeroSquadra ??
      raw.squadraNumero ??
      ""
    ),
    capoCantiere: String(raw.capoCantiere ?? ""),
    oraFirma: String(raw.oraFirma ?? ""),
    oraRientro: String(raw.oraRientro ?? ""),
    oraUscita: String(raw.oraUscita ?? ""),
    codiceProgetto: String(raw.codiceProgetto ?? raw.progetto ?? ""),
    quota: String(raw.quota ?? ""),
    posizione: String(raw.posizione ?? ""),
    codiceIstat: String(raw.codiceIstat ?? raw.istat ?? ""),
    comuneLavoro: String(raw.comuneLavoro ?? raw.comune ?? ""),
  };
}

// ============================================================
// AGGIUNGE PRESENZA E COSTRUISCE LA SEQUENZA DETTAGLIATA
// ============================================================
function aggiungiPresenza(
  riga: RigaCartellino,
  dati: Presenza
) {
  const partiGiorno = [];
  const statoNorm = normalizzaTesto(dati.stato);
  const tipoPermNorm = normalizzaTesto(dati.tipoPermesso);

  const proj = String(dati.codiceProgetto || "").trim();
  if (proj && !riga.progettiSet.includes(proj)) {
    riga.progettiSet.push(proj);
    riga.progettoLavoro = riga.progettiSet.join(", ");
  }

  const istatDiretto = String(dati.codiceIstat || "").trim();
  if (istatDiretto && !riga.codiceIstat) {
    riga.codiceIstat = istatDiretto;
  } else if (dati.comuneLavoro && !riga.codiceIstat) {
    const comuneNorm = normalizzaNomeComune(dati.comuneLavoro);
    riga.codiceIstat = MAPPA_ISTAT_COMUNI[comuneNorm] || comuneNorm;
  }
  if (!riga.posizioneEsempio && dati.posizione) {
    riga.posizioneEsempio = String(dati.posizione).trim();
  }

  // 1. CAUSALI DIRETTE E STATO INIZIALE CON ORARIO
  if (statoNorm === "PRESENZA" && dati.oraFirma) {
    partiGiorno.push(`P ${dati.oraFirma}`);
  } else if (statoNorm === "ASSENZA" || statoNorm === "ASSENZA VOLONTARIA") {
    partiGiorno.push("AV");
  } else if (statoNorm === "CASSA INTEGRAZIONE" || statoNorm === "CIG") {
    partiGiorno.push("CIG");
  } else if (statoNorm === "INFORTUNIO") {
    partiGiorno.push("INF");
  } else if (statoNorm === "DONAZIONE SANGUE") {
    partiGiorno.push("DS");
  } else if (statoNorm === "FESTIVITA") {
    partiGiorno.push("FEST");
  } else if (statoNorm.includes("PERMESSI VARI") || tipoPermNorm.includes("PERMESSO RETRIBUITO")) {
    partiGiorno.push(`PR ${dati.oraFirma || ""}`.trim());
  } else if (statoNorm === "FERIE") {
    partiGiorno.push("F");
  } else if (statoNorm === "MALATTIA") {
    partiGiorno.push("M");
  } else if (dati.oraFirma) {
    partiGiorno.push(`${dati.stato} ${dati.oraFirma}`);
  } else if (dati.stato) {
    partiGiorno.push(dati.stato);
  }

  // 2. EVENTUALE RIENTRO (per Permessi Vari)
  if (dati.oraRientro) {
    partiGiorno.push(`Rientro ${dati.oraRientro}`);
  }

  // 3. EVENTUALE USCITA
  if (dati.oraUscita) {
    partiGiorno.push(`U ${dati.oraUscita}`);
  }

  const stringaDettaglio = partiGiorno.join(" / ");
  const giorno = Number(dati.giorno || 0);

  if (giorno >= 1 && giorno <= 31 && stringaDettaglio) {
    if (riga.giorni[giorno]) {
      riga.giorni[giorno] += ` / ${stringaDettaglio}`;
    } else {
      riga.giorni[giorno] = stringaDettaglio;
    }
  }

  // ASSENZA VOLONTARIA (dal pulsante front-end)
  const isAssenzaVolontaria =
    statoNorm === "ASSENZA" || statoNorm === "ASSENZA VOLONTARIA";
  if (isAssenzaVolontaria) {
    riga.assenzaVolontaria++;
  }

  // GIORNI PRESENZA EFFETTIVA & GIORNATE CONTRIBUITIVE
  if (giorno >= 1 && giorno <= 31) {
    const isPresenzaEffettiva =
      statoNorm === "PRESENZA" ||
      (statoNorm.includes("PERMESSI VARI") && Number(dati.oreLavorate || 0) > 0);

    if (isPresenzaEffettiva && !riga.giorniPresenzaSet.includes(giorno)) {
      riga.giorniPresenzaSet.push(giorno);
      riga.giorniPresenzaEffettiva = riga.giorniPresenzaSet.length;
    }

    const isNonContribuitiva =
      isAssenzaVolontaria ||
      normalizzaTesto(dati.tipoPermesso).includes("ASPETTATIVA") ||
      statoNorm === "ASPETTATIVA";

    if (!isNonContribuitiva && !riga.giorniContribuitiviSet.includes(giorno)) {
      riga.giorniContribuitiviSet.push(giorno);
      riga.giornateContribuitive = riga.giorniContribuitiviSet.length;
    }
  }

  // ALTA MONTAGNA (se quota >= 1000 metri)
  const quotaNum = Number(String(dati.quota || "").replace(",", "."));
  if (!Number.isNaN(quotaNum) && quotaNum >= 1000) {
    if (giorno >= 1 && giorno <= 31) {
      if (!riga.giorniAltaMontagnaSet.includes(giorno)) {
        riga.giorniAltaMontagnaSet.push(giorno);
        riga.altaMontagna = riga.giorniAltaMontagnaSet.length;
      }
    } else {
      riga.altaMontagna++;
    }
  }

  // ORE LAVORATE TOTALI (invariato)
  riga.totaleOre += calcolaOreConTolleranzaIngresso(dati);

  // FERIE (invariato)
  if (statoNorm === "FERIE") {
    riga.ferie++;
  }

  // MALATTIA (invariato)
  if (statoNorm === "MALATTIA") {
    riga.malattia++;
    if (riga.malattia <= 3) {
      riga.carenza++;
    } else if (riga.malattia <= 180) {
      riga.malattia50++;
    } else {
      riga.malattia66++;
    }
  }

  // CAUSALI DIRETTE (conteggi dedicati)
  if (statoNorm === "CASSA INTEGRAZIONE" || statoNorm === "CIG") {
    riga.cassaIntegrazione++;
    riga.oreCassaIntegrazione += Number(dati.orePermesso || dati.oreLavorate || 0);
  }
  if (statoNorm === "INFORTUNIO") {
    riga.infortunio++;
  }
  if (statoNorm === "DONAZIONE SANGUE") {
    riga.donazioneSangue++;
  }
  if (statoNorm === "FESTIVITA") {
    riga.festivita++;
  }

  // PERMESSI VARI (tutti i tuoi permessi esistenti + i nuovi richiesti)
  const permesso = normalizzaTesto(dati.tipoPermesso);
  if (permesso.includes("PERMESSO RETRIBUITO") || permesso.includes("RETR")) {
    riga.permessoRetribuito++;
    riga.orePermessoRetribuito += Number(dati.orePermesso || 0);
  }
  if (permesso.includes("ART 51")) {
    riga.art51++;
    riga.oreArt51 += Number(dati.orePermesso || 0);
  }
  if (permesso.includes("ART.20") || permesso.includes("ART 20")) {
    riga.art20++;
    riga.oreArt20 += Number(dati.orePermesso || 0);
  }
  if (permesso.includes("ART.9") || permesso.includes("ART 9")) {
    riga.oreArt9 += Number(dati.orePermesso || 0);
  }
  if (permesso.includes("LEGGE 104")) {
    riga.legge104++;
    riga.giorniLegge104++;
  }
  if (permesso.includes("FESTIVITA")) {
    riga.festivitaSoppresse++;
    riga.oreFestivitaSoppresse += Number(dati.orePermesso || 0);
  }
  if (permesso.includes("ELETTORALE")) {
    riga.permessoElettorale++;
  }
  if (permesso.includes("PIOGGIA")) {
    riga.permessoPioggia++;
  }
  if (permesso.includes("LUTTO")) {
    riga.permessoLutto++;
  }
  if (permesso.includes("VISITA")) {
    riga.visitaMedica++;
  }
  if (permesso.includes("ASPETTATIVA")) {
    riga.aspettativa++;
  }
  if (permesso.includes("CONGEDO")) {
    riga.congedoParentale++;
  }
  if (permesso.includes("SINDACALE") || statoNorm === "PERMESSO SINDACALE") {
    riga.permessoSindacale++;
  }
  if (permesso.includes("SERVIZIO")) {
    riga.permessoServizio++;
  }
  if (permesso.includes("DISAGIATI")) {
    riga.lavoriDisagiati++;
  }
  if (permesso.includes("DISTACCAMENTO AIB") || permesso.includes("AIB")) {
    riga.distaccamentoAib++;
  }
  if (permesso.includes("DISTACCAMENTO CONVENZIONE") || permesso.includes("CONVENZIONE")) {
    riga.distaccamentoConvenzione++;
  }
  if (permesso.includes("RIPOSO VEDETTE") || permesso.includes("VEDETTE")) {
    riga.riposoVedette++;
  }

  // KM (conteggio fasce invariato + somma chilometri totali)
  const km = Number(dati.chilometri || 0);
  if (dati.chilometri !== undefined && String(dati.chilometri).trim() !== "" && !Number.isNaN(km)) {
    riga.totaleKm += km;
  }
  if (km <= 10) {
    riga.km0_10++;
  } else if (km <= 20) {
    riga.km11_20++;
  } else if (km <= 30) {
    riga.km21_30++;
  } else if (km <= 40) {
    riga.km31_40++;
  } else if (km <= 50) {
    riga.km41_50++;
  } else if (km <= 60) {
    riga.km51_60++;
  } else if (km <= 90) {
    riga.km61_90++;
  } else if (km <= 120) {
    riga.km91_120++;
  } else {
    riga.kmOltre120++;
  }
}

// ============================================================
// ESTRAE SQUADRE DALLA FIRMA
// ============================================================
function estraiSquadre(valore: unknown): string[] {
  if (Array.isArray(valore)) {
    return valore.map((s) => normalizzaSquadra(s)).filter(Boolean);
  }
  if (typeof valore === "string") {
    return valore.split(/[;,|]/).map((s) => normalizzaSquadra(s)).filter(Boolean);
  }
  return [];
}

// ============================================================
// COMPONENTE
// ============================================================
export default function CartellinoDistretto() {
  const [distretto, setDistretto] = useState("Distretto 11");
  const [mese, setMese] = useState(7);
  const [anno, setAnno] = useState(2026);
  const [righe, setRighe] = useState<RigaCartellino[]>([]);
  const [caricamento, setCaricamento] = useState(false);

  // ==========================================================
  // ESPORTA CARTELLINO IN EXCEL (.xlsx)
  // ==========================================================
  const scaricaExcel = () => {
    if (righe.length === 0) {
      alert("Nessun dato da esportare per questo distretto/mese.");
      return;
    }

    const intestazioni = [
      "Squadra",
      "Capo Cantiere",
      "Matricola",
      "Cognome",
      "Nome",
      ...giorniMese.map((g) => String(g).padStart(2, "0")),
      "Ore",
      "Assenza Volontaria",
      "Giornate Contribuitive",
      "Giorni Presenza Effettiva",
      "Alta Montagna",
      "Progetto di Lavoro",
      "Codice ISTAT",
      "Ferie",
      "Ferie Maturate",
      "Ferie Usate",
      "Saldo Ferie",
      "Malattia",
      "Carenza",
      "Malattia 50%",
      "Malattia 66%",
      "Perm. Retr.",
      "Art 51",
      "Art 20",
      "Legge 104",
      "Festività",
      "Festività Soppresse",
      "Elettorale",
      "Pioggia",
      "Lutto",
      "Visita Medica",
      "Aspettativa",
      "Congedo",
      "Sindacale",
      "Servizio",
      "Disagiati",
      "Cassa Integr.",
      "Infortunio",
      "Donazione",
      "Distacc. AIB",
      "Distacc. Conv.",
      "Riposo Vedette",
      "0-10",
      "11-20",
      "21-30",
      "31-40",
      "41-50",
      "51-60",
      "61-90",
      "91-120",
      "Oltre 120",
      "Tot. Km",
    ];

    const righeDati = righe.map((riga) => [
      riga.squadra,
      riga.capoCantiere ? riga.nomeCapoCantiere : "",
      riga.capoCantiere ? "" : riga.matricolaSquadra,
      riga.capoCantiere ? "" : riga.cognome,
      riga.capoCantiere ? "" : riga.nome,
      ...giorniMese.map((g) => riga.giorni[g] || ""),
      riga.totaleOre > 0 ? formattaOreMinuti(Math.round(riga.totaleOre * 60)) : "",
      riga.assenzaVolontaria,
      riga.giornateContribuitive,
      riga.giorniPresenzaEffettiva,
      riga.altaMontagna,
      riga.progettoLavoro,
      riga.codiceIstat,
      riga.ferie,
      riga.ferieMaturate,
      riga.ferieUsate,
      riga.saldoFerie,
      riga.malattia,
      riga.carenza,
      riga.malattia50,
      riga.malattia66,
      riga.orePermessoRetribuito > 0
        ? formattaOreMinuti(Math.round(riga.orePermessoRetribuito * 60))
        : "",
      riga.oreArt51 > 0
        ? formattaOreMinuti(Math.round(riga.oreArt51 * 60))
        : "",
      riga.oreArt20 > 0
        ? `${formattaOreMinuti(Math.round(riga.oreArt20 * 60))} / 16h`
        : "",
      riga.legge104,
      riga.festivita,
      riga.oreFestivitaSoppresse > 0
        ? formattaOreMinuti(Math.round(riga.oreFestivitaSoppresse * 60))
        : riga.festivitaSoppresse,
      riga.permessoElettorale,
      riga.permessoPioggia,
      riga.permessoLutto,
      riga.visitaMedica,
      riga.aspettativa,
      riga.congedoParentale,
      riga.permessoSindacale,
      riga.permessoServizio,
      riga.lavoriDisagiati > 0 ? `${riga.lavoriDisagiati} gg` : "",
      riga.oreCassaIntegrazione > 0
        ? formattaOreMinuti(Math.round(riga.oreCassaIntegrazione * 60))
        : riga.cassaIntegrazione || 0,
      riga.infortunio,
      riga.donazioneSangue,
      riga.distaccamentoAib,
      riga.distaccamentoConvenzione,
      riga.riposoVedette,
      riga.km0_10,
      riga.km11_20,
      riga.km21_30,
      riga.km31_40,
      riga.km41_50,
      riga.km51_60,
      riga.km61_90,
      riga.km91_120,
      riga.kmOltre120,
      riga.totaleKm > 0 ? riga.totaleKm : 0,
    ]);

    const foglio = XLSX.utils.aoa_to_sheet([intestazioni, ...righeDati]);
    const cartella = XLSX.utils.book_new();
    const nomeDistrettoPulito = distretto.replace(/\s+/g, "");
    const meseStr = String(mese).padStart(2, "0");

    XLSX.utils.book_append_sheet(cartella, foglio, `${nomeDistrettoPulito}_${meseStr}_${anno}`);
    XLSX.writeFile(cartella, `Cartellino_${nomeDistrettoPulito}_${anno}_${meseStr}.xlsx`);
  };

  // ==========================================================
  // ESPORTA TRACCIATO VERTICALE CSV (MATRICOLA;MESE;VALORE;TIPO)
  // ==========================================================
  const scaricaCsvVerticale = () => {
    const operaiConMatricola = righe.filter(
      (r) => !r.capoCantiere && String(r.matricolaSquadra || "").trim() !== ""
    );

    if (operaiConMatricola.length === 0) {
      alert("Nessun operaio con matricola trovato per generare il tracciato verticale.");
      return;
    }

    const meseStr = String(mese).padStart(2, "0");
    const righeCsv: string[] = ["MATRICOLA;MESE;VALORE;TIPO"];

    const aggiungiVoce = (matricola: string, valore: string | number, tipo: string) => {
      righeCsv.push(`${matricola};${meseStr};${valore};${tipo}`);
    };

    operaiConMatricola.forEach((riga) => {
      const mat = normalizzaMatricola(riga.matricolaSquadra);
      const primoProgetto = riga.progettiSet[0] || riga.progettoLavoro || "";

      if (primoProgetto) {
        aggiungiVoce(mat, primoProgetto, "PROGETTO FITTIZIO");
        aggiungiVoce(mat, primoProgetto, "PROGETTO DI LAVORO");
      }
      if (riga.codiceIstat) {
        aggiungiVoce(mat, riga.codiceIstat, "COMUNE DI LAVORO");
      }

      aggiungiVoce(mat, riga.giorniPresenzaEffettiva, "GIORNI DI PRESENZA");
      aggiungiVoce(mat, riga.giornateContribuitive, "GIORNI CONTRIBUITIVI");
      aggiungiVoce(mat, riga.giorniPresenzaEffettiva, "GIORNI DI PRES.EFFETT.");

      if (riga.ferie > 0) {
        aggiungiVoce(mat, riga.ferie, "GIORNI DI FERIE");
      }
      if (riga.infortunio > 0) {
        aggiungiVoce(mat, riga.infortunio, "INFORTUNIO");
      }

      aggiungiVoce(mat, formattaOreColon(riga.totaleOre), "ORE DI PRESENZA");

      aggiungiVoce(mat, riga.km0_10, "FASCIA 1");
      aggiungiVoce(mat, riga.km11_20, "FASCIA 2");
      aggiungiVoce(mat, riga.km21_30, "FASCIA 3");
      aggiungiVoce(mat, riga.km31_40, "FASCIA 4");
      aggiungiVoce(mat, riga.km41_50, "FASCIA 5");
      aggiungiVoce(mat, riga.km51_60, "FASCIA 6");
      aggiungiVoce(mat, riga.km61_90, "FASCIA 7");
      aggiungiVoce(mat, riga.km91_120, "FASCIA 8");
      aggiungiVoce(mat, riga.kmOltre120, "FASCIA 9");
      aggiungiVoce(mat, 0, "FASCIA 10");

      aggiungiVoce(mat, riga.totaleKm, "CHILOMETRI TOTALI");
      aggiungiVoce(
        mat,
        riga.giorniLegge104 > 0 ? riga.giorniLegge104 : "0:00",
        "LEGGE 104"
      );
      aggiungiVoce(mat, formattaOreColon(riga.orePermessoRetribuito), "PERMESSO RETR.");
      aggiungiVoce(mat, formattaOreColon(riga.oreArt9), "ART.9");
      aggiungiVoce(mat, formattaOreColon(riga.oreArt51), "ART.51");
    });

    const contenutoCsv = righeCsv.join("\n") + "\n";
    const blob = new Blob([contenutoCsv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const ora = new Date();
    const hh = String(ora.getHours()).padStart(2, "0");
    const mm = String(ora.getMinutes()).padStart(2, "0");
    const nomeDistrettoPulito = distretto.replace(/\s+/g, "");
    const nomeFile = `PresenzeVerticali_${nomeDistrettoPulito}_${anno}_${meseStr}_${hh}_${mm}.csv`;

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", nomeFile);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // ==========================================================
  // MODIFICA MANUALE SALDO FERIE
  // ==========================================================
  const modificaSaldoFerie = async (riga: RigaCartellino) => {
    if (!riga.matricolaSquadra) {
      alert("Matricola dipendente non disponibile.");
      return;
    }
    const nuovoSaldo = window.prompt(
      `Inserisci il nuovo saldo ferie per ${riga.cognome} ${riga.nome}:`,
      String(riga.saldoFerie)
    );
    if (nuovoSaldo === null) {
      return;
    }
    const valore = Number(nuovoSaldo.replace(",", "."));
    if (!Number.isFinite(valore) || valore < 0) {
      alert("Inserisci un numero valido, maggiore o uguale a zero.");
      return;
    }
    try {
      const matricola = normalizzaMatricola(riga.matricolaSquadra);
      const idCorrezione = `${anno}_${encodeURIComponent(matricola)}`;
      await setDoc(doc(db, "correzioniFerie", idCorrezione), {
        matricola: matricola,
        anno: anno,
        saldoFerie: valore,
        aggiornatoIl: new Date(),
      });
      setRighe((righePrecedenti) =>
        righePrecedenti.map((r) =>
          r.matricolaSquadra === riga.matricolaSquadra
            ? { ...r, saldoFerie: valore }
            : r
        )
      );
      alert("Saldo ferie aggiornato correttamente!");
    } catch (errore) {
      console.error("ERRORE MODIFICA SALDO FERIE:", errore);
      alert("Errore durante il salvataggio del saldo ferie.");
    }
  };

  // ==========================================================
  // CARICA CARTELLINO
  // ==========================================================
  const caricaCartellino = async () => {
    setCaricamento(true);
    try {
      const qPresenze = query(
        collection(db, "presenze"),
        where("distretto", "==", distretto),
        where("mese", "==", mese),
        where("anno", "==", anno)
      );
      const snapshotPresenze = await getDocs(qPresenze);
      const qFerie = query(
        collection(db, "ferie"),
        where("anno", "==", anno)
      );
      const snapshotFerie = await getDocs(qFerie);
      const qAssenzeCapi = query(
        collection(db, "assenzeCapiCantiere"),
        where("distretto", "==", distretto)
      );
      const snapshotAssenzeCapi = await getDocs(qAssenzeCapi);
      const qAssegnazioni = query(
        collection(db, "assegnazioniCapiCantiere"),
        where("distretto", "==", distretto)
      );
      const snapshotAssegnazioni = await getDocs(qAssegnazioni);
      const qFirme = query(
        collection(db, "firmeCapiCantiere"),
        where("distretto", "==", distretto)
      );
      const snapshotFirme = await getDocs(qFirme);

      type DatiCapo = {
        nome: string;
        matricola: string;
        dataOrdine: number;
      };
      const capoPerSquadra: { [squadra: string]: DatiCapo } = {};
      snapshotAssegnazioni.docs.forEach((documento) => {
        const dati = documento.data() as AssegnazioneCapoCantiere;
        const nomeCapo = String(dati.capoCantiere ?? "").trim();
        const matricolaCapo = normalizzaMatricola(dati.matricola);
        const squadre = estraiSquadre(dati.squadre);
        if (!nomeCapo || squadre.length === 0) return;
        squadre.forEach((squadra) => {
          capoPerSquadra[squadra] = {
            nome: nomeCapo,
            matricola: matricolaCapo,
            dataOrdine: 0,
          };
        });
      });

      const presenze: Presenza[] = snapshotPresenze.docs.map((documento) =>
        convertiPresenza(documento.data())
      );

      const persone: { [key: string]: RigaCartellino } = {};
      presenze.forEach((dati) => {
        const nomeCompleto = String(dati.nome || "").trim();
        if (!nomeCompleto) return;
        const matricola = normalizzaMatricola(dati.matricolaSquadra);
        const squadra = normalizzaSquadra(dati.squadra);
        const distrettoChiave = normalizzaTesto(dati.distretto || distretto);
        const chiave = normalizzaTesto(nomeCompleto) + "_" + distrettoChiave;
        if (!persone[chiave]) {
          const parti = nomeCompleto.split(/\s+/).filter(Boolean);
          const nome = parti.pop() || "";
          const cognome = parti.join(" ");
          persone[chiave] = creaRigaVuota(squadra, false);
          persone[chiave].nome = nome;
          persone[chiave].cognome = cognome;
          persone[chiave].matricolaSquadra = matricola;
        }
        if (!persone[chiave].matricolaSquadra && matricola) {
          persone[chiave].matricolaSquadra = matricola;
        }
        if (!persone[chiave].squadra && squadra) {
          persone[chiave].squadra = squadra;
        }
        aggiungiPresenza(persone[chiave], dati);
      });

      await Promise.all(
        Object.values(persone).map(async (persona) => {
          if (!persona.codiceIstat && persona.posizioneEsempio) {
            persona.codiceIstat = await ricavaCodiceIstatDaPosizione(
              persona.posizioneEsempio
            );
          }
        })
      );

      snapshotFerie.docs.forEach((documento) => {
        const dati = documento.data();
        const nomeFerie = normalizzaTesto(dati.nome);
        const persona = Object.values(persone).find(
          (p) => normalizzaTesto(`${p.cognome} ${p.nome}`) === nomeFerie
        );
        if (persona) {
          persona.ferieMaturate = Number(dati.ferieMaturate) || 0;
          persona.ferieUsate = Number(dati.ferieUsate) || 0;
          persona.saldoFerie = Number(dati.saldoFerie) || 0;
        }
      });

      const qCorrezioniFerie = query(
        collection(db, "correzioniFerie"),
        where("anno", "==", anno)
      );
      const snapshotCorrezioniFerie = await getDocs(qCorrezioniFerie);
      snapshotCorrezioniFerie.docs.forEach((documento) => {
        const dati = documento.data();
        const matricolaCorrezione = normalizzaMatricola(dati.matricola);
        const persona = Object.values(persone).find(
          (p) => normalizzaMatricola(p.matricolaSquadra) === matricolaCorrezione
        );
        if (persona) {
          persona.saldoFerie = Number(dati.saldoFerie) || 0;
        }
      });

      function applicaAssenzaCapo(
        riga: RigaCartellino,
        assenza: AssenzaCapoCantiere
      ) {
        if (!assenza.dataInizio || !assenza.dataFine) return;
        const inizio = new Date(`${assenza.dataInizio}T00:00:00`);
        const fine = new Date(`${assenza.dataFine}T00:00:00`);
        const causale = normalizzaTesto(assenza.causale);
        const descrizione = normalizzaTesto(assenza.descrizione);
        let simbolo = "";
        if (causale === "FER" || descrizione === "FERIE") {
          simbolo = "F";
        } else if (causale === "MAL" || descrizione === "MALATTIA") {
          simbolo = "M";
        } else {
          simbolo = assenza.causale || assenza.descrizione || "PR";
        }
        if (!simbolo) return;
        const data = new Date(inizio);
        while (data <= fine) {
          const annoGiorno = data.getFullYear();
          const meseGiorno = data.getMonth() + 1;
          const giorno = data.getDate();
          if (annoGiorno === anno && meseGiorno === mese && giorno >= 1 && giorno <= 31) {
            riga.giorni[giorno] = simbolo;
            if (simbolo === "F") {
              riga.ferie++;
            }
            if (simbolo === "M") {
              riga.malattia++;
              if (riga.malattia <= 3) {
                riga.carenza++;
              } else if (riga.malattia <= 180) {
                riga.malattia50++;
              } else {
                riga.malattia66++;
              }
            }
            if (simbolo !== "F" && simbolo !== "M") {
              riga.permessoRetribuito++;
            }
          }
          data.setDate(data.getDate() + 1);
        }
      }

      const righeCapi: { [matricola: string]: RigaCartellino } = {};
      Object.values(capoPerSquadra).forEach((capo) => {
        const matricolaCapo = normalizzaMatricola(capo.matricola);
        if (righeCapi[matricolaCapo]) return;
        const rigaCapo = creaRigaVuota("", true);
        rigaCapo.nomeCapoCantiere = capo.nome;
        const assenzeCapo = snapshotAssenzeCapi.docs
          .map((documento) => documento.data() as AssenzaCapoCantiere)
          .filter(
            (assenza) =>
              normalizzaMatricola(assenza.matricola) === matricolaCapo
          );
        assenzeCapo.forEach((assenza) => {
          applicaAssenzaCapo(rigaCapo, assenza);
        });
        const firmeCapo = snapshotFirme.docs
          .map((documento) => documento.data() as FirmaCapiCantiere)
          .filter(
            (firma) =>
              normalizzaMatricola(firma.matricola) === matricolaCapo
          );
        firmeCapo.forEach((firma) => {
          const giornoString = String(firma.giorno ?? "");
          const parti = giornoString.split("-");
          const giorno = Number(parti[2]);
          if (giorno >= 1 && giorno <= 31) {
            rigaCapo.giorni[giorno] = "P";
          }
        });
        righeCapi[matricolaCapo] = rigaCapo;
      });

      const squadre = Array.from(
        new Set([
          ...Object.keys(capoPerSquadra),
          ...Object.values(persone)
            .map((p) => normalizzaSquadra(p.squadra))
            .filter(Boolean),
        ])
      ).sort((a, b) => {
        const na = Number(a);
        const nb = Number(b);
        if (!Number.isNaN(na) && !Number.isNaN(nb)) {
          return na - nb;
        }
        return a.localeCompare(b);
      });

      const risultato: RigaCartellino[] = [];
      Object.values(righeCapi).forEach((capo) => {
        risultato.push(capo);
      });
      squadre.forEach((squadra) => {
        Object.values(persone)
          .filter((operaio) => normalizzaSquadra(operaio.squadra) === squadra)
          .sort((a, b) => a.cognome.localeCompare(b.cognome))
          .forEach((operaio) => {
            risultato.push(operaio);
          });
      });
      Object.values(persone)
        .filter(
          (operaio) =>
            !squadre.includes(normalizzaSquadra(operaio.squadra))
        )
        .forEach((operaio) => {
          risultato.push(operaio);
        });
      setRighe(risultato);
    } catch (errore) {
      console.error("ERRORE CARICAMENTO CARTELLINO:", errore);
      setRighe([]);
    } finally {
      setCaricamento(false);
    }
  };

  useEffect(() => {
    caricaCartellino();
  }, [distretto, mese, anno]);

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="bg-white rounded-xl shadow p-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h1 className="text-3xl font-bold">
            📋 Cartellino Distretto
          </h1>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={scaricaExcel}
              disabled={caricamento || righe.length === 0}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white font-semibold px-4 py-2 rounded-lg shadow transition"
            >
              📥 Scarica Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={scaricaCsvVerticale}
              disabled={caricamento || righe.length === 0}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white font-semibold px-4 py-2 rounded-lg shadow transition"
            >
              📥 Scarica Presenze Verticali (.csv)
            </button>
          </div>
        </div>

        <div className="flex gap-4 mb-6">
          <select
            value={distretto}
            onChange={(e) => setDistretto(e.target.value)}
            className="border rounded p-2"
          >
            {distretti.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={mese}
            onChange={(e) => setMese(Number(e.target.value))}
            className="border rounded p-2 w-24"
          />
          <input
            type="number"
            value={anno}
            onChange={(e) => setAnno(Number(e.target.value))}
            className="border rounded p-2 w-28"
          />
        </div>
        {caricamento && (
          <p className="mb-4">
            Caricamento...
          </p>
        )}
        <div className="overflow-auto">
          <table className="border-collapse border text-sm">
            <thead>
              <tr>
                <th className="border p-2">Squadra</th>
                <th className="border p-2">Capo Cantiere</th>
                <th className="border p-2">Matricola</th>
                <th className="border p-2">Cognome</th>
                <th className="border p-2">Nome</th>
                {giorniMese.map((g) => (
                  <th key={g} className="border p-2">
                    {String(g).padStart(2, "0")}
                  </th>
                ))}
                <th className="border p-2">Ore</th>
                <th className="border p-2">Assenza Volontaria</th>
                <th className="border p-2">Giornate Contribuitive</th>
                <th className="border p-2">Giorni Presenza Effettiva</th>
                <th className="border p-2">Alta Montagna</th>
                <th className="border p-2">Progetto di Lavoro</th>
                <th className="border p-2">Codice ISTAT</th>
                <th className="border p-2">Ferie</th>
                <th className="border p-2">Ferie Maturate</th>
                <th className="border p-2">Ferie Usate</th>
                <th className="border p-2">Saldo Ferie</th>
                <th className="border p-2">Malattia</th>
                <th className="border p-2">Carenza</th>
                <th className="border p-2">Malattia 50%</th>
                <th className="border p-2">Malattia 66%</th>
                <th className="border p-2">Perm. Retr.</th>
                <th className="border p-2">Art 51</th>
                <th className="border p-2">Art 20</th>
                <th className="border p-2">Legge 104</th>
                <th className="border p-2">Festività</th>
                <th className="border p-2">Festività Soppresse</th>
                <th className="border p-2">Elettorale</th>
                <th className="border p-2">Pioggia</th>
                <th className="border p-2">Lutto</th>
                <th className="border p-2">Visita Medica</th>
                <th className="border p-2">Aspettativa</th>
                <th className="border p-2">Congedo</th>
                <th className="border p-2">Sindacale</th>
                <th className="border p-2">Servizio</th>
                <th className="border p-2">Disagiati</th>
                <th className="border p-2">Cassa Integr.</th>
                <th className="border p-2">Infortunio</th>
                <th className="border p-2">Donazione</th>
                <th className="border p-2">Distacc. AIB</th>
                <th className="border p-2">Distacc. Conv.</th>
                <th className="border p-2">Riposo Vedette</th>
                <th className="border p-2">0-10</th>
                <th className="border p-2">11-20</th>
                <th className="border p-2">21-30</th>
                <th className="border p-2">31-40</th>
                <th className="border p-2">41-50</th>
                <th className="border p-2">51-60</th>
                <th className="border p-2">61-90</th>
                <th className="border p-2">91-120</th>
                <th className="border p-2">Oltre 120</th>
                <th className="border p-2">Tot. Km</th>
              </tr>
            </thead>
            <tbody>
              {righe.map((riga, index) => (
                <tr
                  key={
                    riga.capoCantiere
                      ? `capo-${riga.squadra}-${index}`
                      : `operaio-${riga.matricolaSquadra}-${riga.nome}-${index}`
                  }
                  className={
                    riga.capoCantiere
                      ? "bg-blue-50 font-semibold"
                      : ""
                  }
                >
                  <td className="border p-2 text-center">{riga.squadra}</td>
                  <td className="border p-2 whitespace-nowrap">
                    {riga.capoCantiere ? riga.nomeCapoCantiere : ""}
                  </td>
                  <td className="border p-2">
                    {riga.capoCantiere ? "" : riga.matricolaSquadra}
                  </td>
                  <td className="border p-2">
                    {riga.capoCantiere ? "" : riga.cognome}
                  </td>
                  <td className="border p-2">
                    {riga.capoCantiere ? "" : riga.nome}
                  </td>
                  {giorniMese.map((g) => (
                    <td key={g} className="border p-2 text-center whitespace-nowrap">
                      {riga.giorni[g] || ""}
                    </td>
                  ))}
                  <td className="border p-2 font-bold text-center">
                    {riga.totaleOre > 0
                      ? formattaOreMinuti(Math.round(riga.totaleOre * 60))
                      : ""}
                  </td>
                  <td className="border p-2 text-center">{riga.assenzaVolontaria}</td>
                  <td className="border p-2 text-center font-semibold">{riga.giornateContribuitive}</td>
                  <td className="border p-2 text-center font-semibold">{riga.giorniPresenzaEffettiva}</td>
                  <td className="border p-2 text-center font-semibold text-emerald-700">
                    {riga.altaMontagna > 0 ? `${riga.altaMontagna} gg` : ""}
                  </td>
                  <td className="border p-2 text-center whitespace-nowrap">{riga.progettoLavoro}</td>
                  <td className="border p-2 text-center whitespace-nowrap">{riga.codiceIstat}</td>
                  <td className="border p-2">{riga.ferie}</td>
                  <td className="border p-2">{riga.ferieMaturate}</td>
                  <td className="border p-2">{riga.ferieUsate}</td>
                  <td className="border p-2 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <span className="font-semibold">{riga.saldoFerie}</span>
                      {!riga.capoCantiere && riga.matricolaSquadra && (
                        <button
                          type="button"
                          onClick={() => modificaSaldoFerie(riga)}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded text-xs"
                          title="Modifica saldo ferie"
                        >
                          ✏️
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="border p-2">{riga.malattia}</td>
                  <td className="border p-2">{riga.carenza}</td>
                  <td className="border p-2">{riga.malattia50}</td>
                  <td className="border p-2">{riga.malattia66}</td>
                  <td className="border p-2 text-center">
                    {riga.orePermessoRetribuito > 0
                      ? formattaOreMinuti(Math.round(riga.orePermessoRetribuito * 60))
                      : ""}
                  </td>
                  <td className={`border p-2 text-center ${riga.oreArt51 > 16 ? "bg-red-100 text-red-700 font-bold" : ""}`}>
                    {riga.oreArt51 > 0
                      ? formattaOreMinuti(Math.round(riga.oreArt51 * 60))
                      : ""}
                  </td>
                  <td className={`border p-2 text-center ${riga.oreArt20 > 16 ? "bg-red-100 text-red-700 font-bold" : ""}`}>
                    {riga.oreArt20 > 0
                      ? `${formattaOreMinuti(Math.round(riga.oreArt20 * 60))} / 16h`
                      : ""}
                  </td>
                  <td className="border p-2">{riga.legge104}</td>
                  <td className="border p-2 text-center">{riga.festivita}</td>
                  <td className="border p-2 text-center">
                    {riga.oreFestivitaSoppresse > 0
                      ? formattaOreMinuti(Math.round(riga.oreFestivitaSoppresse * 60))
                      : riga.festivitaSoppresse}
                  </td>
                  <td className="border p-2">{riga.permessoElettorale}</td>
                  <td className="border p-2">{riga.permessoPioggia}</td>
                  <td className="border p-2">{riga.permessoLutto}</td>
                  <td className="border p-2">{riga.visitaMedica}</td>
                  <td className="border p-2">{riga.aspettativa}</td>
                  <td className="border p-2">{riga.congedoParentale}</td>
                  <td className="border p-2">{riga.permessoSindacale}</td>
                  <td className="border p-2">{riga.permessoServizio}</td>
                  <td className="border p-2 text-center font-bold text-orange-600">
                    {riga.lavoriDisagiati > 0 ? `${riga.lavoriDisagiati} gg` : ""}
                  </td>
                  <td className="border p-2 text-center">
                    {riga.oreCassaIntegrazione > 0
                      ? formattaOreMinuti(Math.round(riga.oreCassaIntegrazione * 60))
                      : riga.cassaIntegrazione || 0}
                  </td>
                  <td className="border p-2 text-center">{riga.infortunio}</td>
                  <td className="border p-2 text-center">{riga.donazioneSangue}</td>
                  <td className="border p-2 text-center">{riga.distaccamentoAib}</td>
                  <td className="border p-2 text-center">{riga.distaccamentoConvenzione}</td>
                  <td className="border p-2 text-center">{riga.riposoVedette}</td>
                  <td className="border p-2">{riga.km0_10}</td>
                  <td className="border p-2">{riga.km11_20}</td>
                  <td className="border p-2">{riga.km21_30}</td>
                  <td className="border p-2">{riga.km31_40}</td>
                  <td className="border p-2">{riga.km41_50}</td>
                  <td className="border p-2">{riga.km51_60}</td>
                  <td className="border p-2">{riga.km61_90}</td>
                  <td className="border p-2">{riga.km91_120}</td>
                  <td className="border p-2">{riga.kmOltre120}</td>
                  <td className="border p-2 font-bold text-center whitespace-nowrap">
                    {riga.totaleKm > 0 ? `${riga.totaleKm} km` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}