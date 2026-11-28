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
  oraFirma?: string;     // ➕ Aggiunto per tracciare l'orario iniziale
  oraRientro?: string;   // ➕ Aggiunto per il rientro del permesso
  oraUscita?: string;    // ➕ Aggiunto per l'uscita definitiva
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
    legge104: 0,
    orePermessoRetribuito: 0,
    oreArt51: 0,
    oreArt20: 0,
    giorniLegge104: 0,
    festivita:0,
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
  riposoVedette:0,
    km0_10: 0,
    km11_20: 0,
    km21_30: 0,
    km31_40: 0,
    km41_50: 0,
    km51_60: 0,
    km61_90: 0,
    km91_120: 0,
    kmOltre120: 0,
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
    oraFirma: String(raw.oraFirma ?? ""),       // ➕ Legge l'orario iniziale da Firebase
    oraRientro: String(raw.oraRientro ?? ""),   // ➕ Legge l'orario di rientro
    oraUscita: String(raw.oraUscita ?? ""),     // ➕ Legge l'orario di uscita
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

  // 1. CAUSALI DIRETTE E STATO INIZIALE CON ORARIO
  if (statoNorm === "PRESENZA" && dati.oraFirma) {
    partiGiorno.push(`P ${dati.oraFirma}`);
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

  // KM (completamente invariato)
  const km = Number(dati.chilometri || 0);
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
        <h1 className="text-3xl font-bold mb-6">
          📋 Cartellino Distretto
        </h1>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}