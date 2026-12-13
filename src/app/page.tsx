'use client';
import '../styles/global.css';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import DistrettoSelector from '../components/DistrettoSelector';
import SquadraSelector from '../components/SquadraSelector';
import MenuPresenza from '../components/MenuPresenza';
import { Edit } from "lucide-react";
import { db } from "@/firebase/config";
import { calcolaGiornata } from "./calcoloGiornata";

import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  where,
  getDocs,
  updateDoc,
  doc,
  runTransaction
} from "firebase/firestore";
const MODALITA_TEST = false;
const CONTROLLO_PERMESSI_FIREBASE = true;
const CONTROLLO_FERIE_FIREBASE = false;
const MATURAZIONE_FERIE_FIREBASE = false;

const formattaOreMinuti = (minutiTotali: number) => {
  const ore = Math.floor(minutiTotali / 60);
  const min = Math.round(minutiTotali % 60);
  if (ore === 0) {
    return `${min}m`;
  }
  return `${ore}h ${String(min).padStart(2, '0')}m`;
};

const TabellaPresenze = ({ presenze }: { presenze: any[] }) => {
  return (
    <div className="mt-8 bg-white rounded-xl shadow-lg overflow-hidden border">

      <div className="bg-green-600 p-4">
        <h3 className="text-white text-xl font-bold">
          📋 Presenze del Giorno
        </h3>

        <p className="text-green-100 text-sm">
          Totale firme: {presenze.length}
        </p>
      </div>


      {presenze.length === 0 ? (

        <div className="p-5 text-center text-gray-500">
          Nessuna presenza registrata oggi
        </div>

      ) : (

        <div className="overflow-x-auto">

          <table className="w-full">

            <thead>
              <tr className="bg-gray-100">

                <th className="px-4 py-3 text-left">
                  👤 Nome
                </th>

                <th className="px-4 py-3 text-left">
                  📌 Tipo
                </th>

                <th className="px-4 py-3 text-left">
                  📅 Data
                </th>

                <th className="px-4 py-3 text-left">
                  ⏰ Firma
                </th>

              </tr>
            </thead>


            <tbody>

              {presenze.map((presenza, index) => (

                <tr 
                  key={index}
                  className="border-t hover:bg-green-50"
                >

                  <td className="px-4 py-3 font-bold">
                    {presenza.nome}
                  </td>


                  <td className="px-4 py-3">

                    <span className="
                      bg-green-100
                      text-green-700
                      px-3
                      py-1
                      rounded-full
                      text-sm
                      font-bold
                    ">
                      {presenza.tipo}
                    </span>

                  </td>


                  <td className="px-4 py-3">
                    {presenza.data}
                  </td>


                  <td className="px-4 py-3">

                    <span className="
                      bg-gray-800
                      text-white
                      px-3
                      py-1
                      rounded-lg
                      font-bold
                    ">
                      {presenza.oraFirma || '-'}
                    </span>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      )}

    </div>
  );
};
//AGGIUNGO MODIFICA PER FIREBASE
const regolePermessi: Record<string, {
  tipo: string;
  limite: number;
}> = {
  "PERMESSO RETRIBUITO": {
    tipo: "ore",
    limite: 19
  },

  "ART 51": {
    tipo: "ore",
    limite: 16
  },

  "ART.20": {
    tipo: "ore",
    limite: 16
  },

  "LEGGE 104": {
    tipo: "giorni",
    limite: 3
  },

  "FESTIVITA SOPPRESSE": {
    tipo: "ore",
    limite: 32
  },

  "LAVORI DISAGIATI": {
    tipo: "ore",
    limite: 5
  }

};
type OfflineItem = {
  data: [string, string][]; // coppie [key, value]
  distretto: string;
  oraFirma: string; // ora originale salvata
};

const Home = () => {
  const [distretto, setDistretto] = useState('');
  const [selectedName, setSelectedName] = useState('');
  const [tipoPresenza, setTipoPresenza] = useState('');
  const [targa, setTarga] = useState('');
  const [chilometri, setChilometri] = useState('');
  const [dataInizio, setDataInizio] = useState('');
  const [dataFine, setDataFine] = useState('');
  const [permesso, setPermesso] = useState('');
  const [orePermesso, setOrePermesso] = useState("");//AGGIUNTA
const [oraRientro, setOraRientro] = useState("");//AGGIUNTA
  const [posizione, setPosizione] = useState('');
  const [altitude, setAltitude] = useState('');
  const [presenze, setPresenze] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState<OfflineItem[]>([]);
  const [Codice_Progetto, setCodice_Prodetto]=useState('');//AGGIUNTA
  const [datiSquadra, setDatiSquadra] = useState<any>(null);//AGGIUNTA
  const [oraRientro1, setOraRientro1] = useState("");//aggiunta
  const [rientro, setRientro] = useState("");//aggiunta
  const [fasciaKm, setFasciaKm] = useState('');//aggiunta
  const [giorniMalattia, setGiorniMalattia] = useState(0);//aggiunta

const [giorniCarenza, setGiorniCarenza] = useState(0);//aggiunta

const [giorniMalattia50, setGiorniMalattia50] = useState(0);//aggiunta

const [giorniMalattia66, setGiorniMalattia66] = useState(0);//aggiunta

  const getOraFormattata = () => {
    const now = new Date();
    const ore = now.getHours().toString().padStart(2, '0');
    const minuti = now.getMinutes().toString().padStart(2, '0');
    return `${ore}.${minuti}`;
  };

  const sheetUrls: Record<string, string> = {
    'Distretto 1': 'https://script.google.com/macros/s/AKfycbxUIiKFNW_imIAticvdXrB1wcOqoO4QzAgdARHvKyj43L_U7Srj8UDaOb-s5tDubQCVMA/exec',
    'Distretto 2': 'https://script.google.com/macros/s/AKfycbwi6G3BkZZD_zaxaaRXuHHOMde3K3ys2aIEzj1EkmAmheFRCvFtu44NHt1zDIJedW9nhQ/exec',
    'Distretto 3': 'https://script.google.com/macros/s/AKfycbyPwG7dB_pEeXUSp4SGsv4UWeS2tJomxtK_UAxZr6NCgPdruIOWdpIRkKknHuVYpDox/exec',
    'Distretto 4': 'https://script.google.com/macros/s/AKfycbyWoS1o34g4gIKZYx8u8fqtbvvpMsle202RtAJGPxERju63idDSb8Vuq_Mif-YKSrH5SA/exec',
    'Distretto 5': 'https://script.google.com/macros/s/AKfycbzG1uPrEDXr4JFWVcxE0DgyRIb88six1qzc1ys84n8kmytUlckO6Oe0c6mtm86gebgh/exec',
    'Distretto 6': 'https://script.google.com/macros/s/AKfycbwdK2TSCq_uJ_v6Sp49VEpMhIyI4N7lEC6fWzia-JZE1xyLOkFbKAsM4bkS9imn83Mp/exec',
    'Distretto 7': 'https://script.google.com/macros/s/AKfycbxR3n-kzs9eDInVSwOmvrVcNsx4vvxB7S02YVqrOAHSoPky7dMQ8klSje-YPwFj5vFm/exec',
    'Distretto 8': 'https://script.google.com/macros/s/AKfycbyIxUZYuRLjSxAL3ZpyPf86wZUSY3uEqDQSaEVcyPoOE-7H1mGeHb43S2sU4BFB57czTQ/exec',
    'Distretto 9': 'https://script.google.com/macros/s/AKfycbz_gJIJ5udpfpR_-FIUsN3MGaKCa1k6yiA0gDtm6QGkMHcM4zLquZJBB_os1U_MqYYmnA/exec',
    'Distretto 10': 'https://script.google.com/macros/s/AKfycbw7H8DGEmzbSyq8q4dc9-JJtMOmFDR56OrBL4FWyZ2fdP92i8WYkllJQfuc7xI8hfWX/exec',
    'Distretto 11': 'https://script.google.com/macros/s/AKfycbzESXvE35waYKVnaKy_0U2u7lCjIslB7C3RHXuN1X8dxHGJLnTXiGhnmisF66JN97vx/exec',
    'Distretto 12': 'https://script.google.com/macros/s/AKfycby3fuDsAYPQI5ulosjgDF2v360_FxGeKqzEkax8Yp-MwCrLoZ2qKTzdcaekE4Kb3hO0/exec',
    'Distretto 13': 'https://script.google.com/macros/s/AKfycbx5vSCHXXf2g192YymvEOmCgAuhmaLnZU0TzwrcD7r-PXXTzeAm8PQ0QcsbRAnXw4LS9w/exec',
     'Distretto 14': 'https://script.google.com/macros/s/AKfycbx5DiiPDiwwScGHOEego4Avcd99jHXHfvpl1m0CnaBOVF4PfO0MSAsv6bu7XU1-y9gxSQ/exec',
     'Distretto 15':'https://script.google.com/macros/s/AKfycbzkR8Go1lx2wkCyITVLNODmU78HMudrxG0hfJSzh2aGDsvcRB3afl926EZvOgHA-hig8w/exec',
      
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const saved = localStorage.getItem('offlineQueue');
      if (saved) {
        const parsed: OfflineItem[] = JSON.parse(saved);
        setOfflineQueue(parsed);

        const presFromOffline = parsed.map(item => {
          const getVal = (k: string) => {
            const found = item.data.find(([key]) => key === k);
            return found ? found[1] : '';
          };
          return {
            nome: getVal('nome'),
            tipo: getVal('stato'),
            data: new Date().toLocaleDateString(),
            oraFirma: item.oraFirma, // usa ora salvata
          };
        });
        if (presFromOffline.length > 0) {
          setPresenze(prev => [...prev, ...presFromOffline]);
        }
      }
    } catch (e) {
      console.warn('offlineQueue parse error', e);
    }

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude, altitude } = pos.coords;
          const coords = `${latitude},${longitude}`;
          setPosizione(coords);

          if (altitude !== null) {
            setAltitude(altitude.toFixed(2));
          } else {
            fetch(`https://api.open-elevation.com/api/v1/lookup?locations=${latitude},${longitude}`)
              .then(res => res.json())
              .then(data => {
                const elevation = data.results?.[0]?.elevation;
                if (elevation !== undefined) {
                  setAltitude(elevation.toFixed(2));
                } else {
                  setAltitude('n.d.');
                }
              })
              .catch(() => setAltitude('n.d.'));
          }
        },
        (err) => console.warn('Errore posizione:', err),
        { enableHighAccuracy: true }
      );
    }

    const currentDate = new Date().toISOString().split('T')[0];
    const lastSavedDate = localStorage.getItem('lastPresenzeDate');
    if (lastSavedDate !== currentDate) {
      setPresenze([]);
      localStorage.setItem('lastPresenzeDate', currentDate);
      localStorage.removeItem('statiPresenze');
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncOfflineQueue = async () => {
      if (!navigator.onLine) return;
      const saved = localStorage.getItem('offlineQueue');
      if (!saved) return;
      let queue: OfflineItem[] = [];
      try { queue = JSON.parse(saved); } catch { queue = []; }
      if (queue.length === 0) return;

      const remaining: OfflineItem[] = [];
      for (const item of queue) {
        if (!item.data) continue;
        const params = new URLSearchParams();
        item.data.forEach(([key, value]) => params.append(key, value));
        params.set('oraFirma', item.oraFirma); // forza ora salvata
        const success = await sendFormData(params, item.distretto, true);
        if (!success) remaining.push(item);
      }

      setOfflineQueue(remaining);
      localStorage.setItem('offlineQueue', JSON.stringify(remaining));

      if (remaining.length === 0) alert('✅ Dati offline inviati con successo.');
      else alert(`⚠️ Alcuni dati offline non sono stati inviati (${remaining.length}). Usa "Invia Dati Offline" per riprovare manualmente.`);
    };

    window.addEventListener('online', syncOfflineQueue);
    if (navigator.onLine) syncOfflineQueue();
    return () => window.removeEventListener('online', syncOfflineQueue);
  }, []);

 const sendFormData = async (
  formData: URLSearchParams,
  targetDistretto?: string,
  isAuto = false
): Promise<boolean | null> => {
  const url = targetDistretto ? sheetUrls[targetDistretto] : sheetUrls[distretto];

  // 🔸 Se non c’è connessione o URL, segna "offline"
  if (!navigator.onLine || !url) return false;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formData.toString(),
    });
    
    
    const text = await response.text();
    
    // 🔹 Caso messaggio di conferma ("⚠️ Ti restano ...")
     
     
    if (text.includes("⚠️ Ti restano")) {
      if (isAuto) return false;
     
      const conferma = confirm(text + "\n\nVuoi procedere?");
      if (!conferma) {
        console.warn("❌ Operazione annullata dall’utente. Nessun invio né salvataggio.");
        return null; // ⛔ non salvare offline
      }

      const ore = prompt("Quante ore vuoi prendere?");
      if (!ore) {
        console.warn("❌ Nessun valore ore inserito. Operazione annullata.");
        return null; // ⛔ non salvare offline
      }
    
      // Se confermato, invia la seconda richiesta
      formData.append("oreRichieste", ore);
      const response2 = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData.toString(),
      });

      alert(await response2.text());
      return true;
    }

    // 🔹 Caso errore logico dal backend ("❌ ...")
    if (text.includes("❌")) {
      alert(text);
      console.warn("⛔ Errore logico dal server. Nessun salvataggio offline.");
      return null;
    }

    // 🔹 Tutti gli altri casi → OK
    alert(text);
    return true;
  } catch (err) {
    console.error("Errore fetch:", err);
    return false; // salva in offlineQueue
  }
};


  const resetForm = () => {
    setTipoPresenza('');
    setTarga('');
    setChilometri('');
    setDataInizio('');
    setDataFine('');
    setPermesso('');
    setOrePermesso("");
setOraRientro("");//AGGIUNTA
setRientro("");//aggiuta
    setSelectedName('');//AGGIUNTA
    setCodice_Prodetto('');
  };
 const salvaSuFirebase = async () => {
  if (MODALITA_TEST) {
    console.log("MODALITA TEST ATTIVA - Firebase non viene scritto");
    return;
  }
  try {
    // Se è Malattia o Ferie e abbiamo un range di date, creiamo un record per ogni giorno
    if ((tipoPresenza === "Malattia" || tipoPresenza === "Ferie") && dataInizio && dataFine) {
      let dataCorrente = new Date(dataInizio);
      const dataTermine = new Date(dataFine);

      while (dataCorrente <= dataTermine) {
        const dataLavorativaStr = dataCorrente.toISOString().split("T")[0];
        const anno = dataCorrente.getFullYear();
        const mese = dataCorrente.getMonth() + 1;
        const giorno = dataCorrente.getDate();

        // Controlliamo se esiste già un record per questo utente in questa data specifica
        const q = query(
          collection(db, "presenze"),
          where("nome", "==", selectedName),
          where("dataLavorativa", "==", dataLavorativaStr)
        );
        const snapshot = await getDocs(q);

        let giorniMalattiaTotali = 0;
        let carenzaVal = 0;
        let mal50Val = 0;
        let mal66Val = 0;

        if (tipoPresenza === "Malattia") {
          // Controlliamo quanti giorni di malattia ha già accumulato nel mese (escludendo o includendo questo periodo)
          // Per semplicità e coerenza col cartellino, calcoliamo i giorni progressivi in base al giorno del mese o verifichiamo il totale
          giorniMalattiaTotali = 1;
          
          // Logica identica al cartellino: i primi 3 giorni vanno in carenza, poi 50%, poi 66%
          // (Se vuoi legarlo allo storico mensile esatto, il cartellino li conta leggendo i record in ordine di giorno)
          if (giorno <= 3) {
            carenzaVal = 1;
          } else if (giorno <= 180) {
            mal50Val = 1;
          } else {
            mal66Val = 1;
          }
        }

        const datiPayload = {
          nome: selectedName,
          distretto: distretto,
          stato: tipoPresenza,
          targa: "",
          chilometri: "",
          dataInizio: dataInizio,
          dataFine: dataFine,
          tipoPermesso: "",
          rientro: "",
          oraRientro: "",
          posizione: posizione,
          quota: altitude,
          codiceProgetto: Codice_Progetto,
          matricolaSquadra: datiSquadra?.matricolaSquadra || "",
          caposquadra: datiSquadra?.caposquadra || "",
          ruolo: selectedName === datiSquadra?.caposquadra ? "Caposquadra" : "Operaio",
          oraFirma: getOraFormattata(),
          dataLavorativa: dataLavorativaStr,
          giorno: giorno,
          mese: mese,
          anno: anno,
          oreLavorate: 0,
          orePermesso: 0,
          fasciaKm: "",
          giorniMalattia: tipoPresenza === "Malattia" ? 1 : 0,
          giorniCarenza: carenzaVal,
          giorniMalattia50: mal50Val,
          giorniMalattia66: mal66Val,
          dataCreazione: serverTimestamp()
        };

        if (!snapshot.empty) {
          const docId = snapshot.docs[0].id;
          await updateDoc(doc(db, "presenze", docId), datiPayload);
          console.log(`🔄 Aggiornato record ${tipoPresenza} per il giorno: ${dataLavorativaStr}`);
        } else {
          await addDoc(collection(db, "presenze"), datiPayload);
          console.log(`➕ Creato record ${tipoPresenza} per il giorno: ${dataLavorativaStr}`);
        }

        dataCorrente.setDate(dataCorrente.getDate() + 1);
      }
      console.log(`✅ Periodo ${tipoPresenza} salvato con successo dal ${dataInizio} al ${dataFine}`);
      return;
    }

    // --- SALVATAGGIO STANDARD PER PRESENZA / PERMESSI / USCITA ---
    const oggi = new Date();
    const dataLavorativa = oggi.toISOString().split("T")[0];
    const giorno = oggi.getDate();
    const mese = oggi.getMonth() + 1;
    const anno = oggi.getFullYear();

    await addDoc(
      collection(db, "presenze"),
      {
        nome: selectedName,
        distretto: distretto,
        stato: tipoPresenza,
        targa: targa,
        chilometri: chilometri,
        dataInizio: "",
        dataFine: "",
        tipoPermesso: permesso,
        rientro: rientro,
        oraRientro: oraRientro,
        posizione: posizione,
        quota: altitude,
        codiceProgetto: Codice_Progetto,
        matricolaSquadra: datiSquadra?.matricolaSquadra || "",
        caposquadra: datiSquadra?.caposquadra || "",
        ruolo: selectedName === datiSquadra?.caposquadra ? "Caposquadra" : "Operaio",
        oraFirma: getOraFormattata(),
        dataLavorativa: dataLavorativa,
        giorno: giorno,
        mese: mese,
        anno: anno,
        oreLavorate: 0,
        orePermesso: Number(orePermesso) || 0,
        fasciaKm: fasciaKm,
        giorniMalattia: Number(giorniMalattia) || 0,
        giorniCarenza: Number(giorniCarenza) || 0,
        giorniMalattia50: Number(giorniMalattia50) || 0,
        giorniMalattia66: Number(giorniMalattia66) || 0,
        dataCreazione: serverTimestamp()
      }
    );
    console.log("✅ Dato standard salvato su Firebase");
  } catch (errore) {
    console.error("❌ Errore Firebase:", errore);
  }
};

const salvaUscitaFirebase = async () => {
  try {
    const getDataLocaleISO = (d = new Date()) => {
      const anno = d.getFullYear();
      const mese = String(d.getMonth() + 1).padStart(2, "0");
      const giorno = String(d.getDate()).padStart(2, "0");
      return `${anno}-${mese}-${giorno}`;
    };

    const data = getDataLocaleISO();
    const q = query(
      collection(db, "presenze"),
      where("nome", "==", selectedName),
      where("dataLavorativa", "==", data)
    );
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      console.log("❌ Nessuna presenza trovata per oggi:", data);
      return;
    }

    const toMillis = (val: any): number => {
      if (!val) return 0;
      if (typeof val.toMillis === "function") return val.toMillis();
      if (typeof val.seconds === "number") return val.seconds * 1000;
      const parsed = Date.parse(String(val));
      return Number.isNaN(parsed) ? 0 : parsed;
    };

    const docsOrdinati = [...snapshot.docs].sort(
      (a, b) => toMillis(a.data().dataCreazione) - toMillis(b.data().dataCreazione)
    );

    let ingressoMattina: string | null = null;
    let docPresenzaTarget = null;
    let docPermessoTarget = null;

    for (const docSnap of docsOrdinati) {
      const d = docSnap.data();
      if (d.stato === "Presenza" && d.oraFirma) {
        ingressoMattina = String(d.oraFirma).trim();
        docPresenzaTarget = docSnap;
      }
      if (d.stato === "Permessi Vari") {
        docPermessoTarget = docSnap;
      }
    }

    const docTarget =
      docPermessoTarget || docPresenzaTarget || docsOrdinati[docsOrdinati.length - 1];
    const documentoId = docTarget.id;
    const esito = calcolaGiornata(
  snapshot.docs.map((s) => ({ ...s.data(), id: s.id })),
  getOraFormattata()
);
if (esito) {
  await updateDoc(doc(db, "presenze", documentoId), {
    oraUscita: getOraFormattata(),
    oreLavorate: esito.oreLavorate,
    dataChiusura: serverTimestamp(),
  });
  for (const p of esito.permessi) {
    await updateDoc(doc(db, "presenze", p.record.id), { orePermesso: p.orePermesso });
  }
  return;
}
    const datiDoc = docTarget.data();

    if (!ingressoMattina && datiDoc.oraIngressoMattina) {
      ingressoMattina = String(datiDoc.oraIngressoMattina).trim();
    }

    const toMinuti = (orarioStr: any): number | null => {
      if (!orarioStr) return null;
      const stringaPulita = String(orarioStr).trim().replace(":", ".");
      const parti = stringaPulita.split(".");
      const ore = Number(parti[0]);
      const min = Number(parti[1] ?? 0);
      if (Number.isNaN(ore) || Number.isNaN(min)) return null;
      return ore * 60 + min;
    };

    const uscitaSera = getOraFormattata();
    const minUscitaSera = toMinuti(uscitaSera);
    const minIngresso = toMinuti(ingressoMattina);

    const tipoPermessoNorm = String(datiDoc.tipoPermesso || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, " ")
      .replace("ART.20", "ART 20");

    const isPermessoConRegolaSpeciale =
      tipoPermessoNorm.includes("PERMESSO RETRIBUITO") ||
      tipoPermessoNorm.includes("RETR") ||
      tipoPermessoNorm.startsWith("ART 20") ||
      tipoPermessoNorm.startsWith("ART 51");

    const tipoRientro = datiDoc.rientro;
    const oraRientroSalvata = datiDoc.oraRientro || oraRientro;
    const inizioPermesso = datiDoc.oraFirma;
    const minInizioPermesso = toMinuti(inizioPermesso);

    let minPrimaDelPermesso = 0;
    let minDopoIlRientro = 0;
    let minutiLavoratiTotali = 0;
    let orePermessoRicalcolate = Number(datiDoc.orePermesso) || 0;

    if (docPermessoTarget && minInizioPermesso !== null) {
      minPrimaDelPermesso =
        minIngresso !== null ? Math.max(0, minInizioPermesso - minIngresso) : 0;

      if (tipoRientro === "SI" && oraRientroSalvata) {
        const minRientro = toMinuti(oraRientroSalvata);
        minDopoIlRientro =
          minUscitaSera !== null && minRientro !== null
            ? Math.max(0, minUscitaSera - minRientro)
            : 0;

        minutiLavoratiTotali = minPrimaDelPermesso + minDopoIlRientro;

        if (minRientro !== null) {
          const minDurataPermesso = Math.max(0, minRientro - minInizioPermesso);
          if (minDurataPermesso > 0) {
            orePermessoRicalcolate = Number((minDurataPermesso / 60).toFixed(2));
          }
        }
      } else {
        minutiLavoratiTotali = minPrimaDelPermesso;

        if (isPermessoConRegolaSpeciale) {
          const MIN_FINE_TURNO_1530 = 15 * 60 + 30;
          const minDurataSenzaRientro = Math.max(0, MIN_FINE_TURNO_1530 - minInizioPermesso);
          orePermessoRicalcolate = Number((minDurataSenzaRientro / 60).toFixed(2));
        }
      }
    } else if (minIngresso !== null && minUscitaSera !== null) {
      minutiLavoratiTotali = Math.max(0, minUscitaSera - minIngresso);
    }

    const oreLavorateEffettive = Number((minutiLavoratiTotali / 60).toFixed(2));

    await updateDoc(doc(db, "presenze", documentoId), {
      oraUscita: String(uscitaSera),
      oreLavorate: Number(oreLavorateEffettive),
      orePermesso: Number(orePermessoRicalcolate),
      dataChiusura: serverTimestamp(),
    });

    console.log("✅ Uscita salvata:", {
      documentoId,
      data,
      ingressoMattina,
      inizioPermesso,
      oraRientroSalvata,
      uscitaSera,
      minPrimaDelPermesso,
      minDopoIlRientro,
      minutiLavoratiTotali,
      oreLavorateEffettive,
      orePermessoRicalcolate,
    });
  } catch (errore) {
    console.error("❌ Errore:", errore);
  }
};
 const controllaLimitePermessoFirebase = async () => {
  try {
    const normalizzaTipo = (val: string) =>
      String(val || "")
        .trim()
        .toUpperCase()
        .replace(/\s+/g, " ")
        .replace("ART.20", "ART 20");

    const permessoNorm = normalizzaTipo(permesso);
    const oggi = new Date();
    const anno = oggi.getFullYear();
    const mese = oggi.getMonth() + 1;

    const isMensile = permessoNorm === "ART 20" || permessoNorm === "ART 51";
    const isRetribuitoAnnuo = permessoNorm === "PERMESSO RETRIBUITO";

    let limiteOre =
      regolePermessi[permesso]?.limite ??
      regolePermessi[permessoNorm]?.limite ??
      0;

    const qConfig = query(collection(db, "configurazioni"));
    const configSnapshot = await getDocs(qConfig);
    const docConfig = configSnapshot.docs.find(
      (d) => normalizzaTipo(String(d.data().nome || "")) === permessoNorm
    );
    if (docConfig && Number.isFinite(Number(docConfig.data().limiteOre))) {
      limiteOre = Number(docConfig.data().limiteOre);
    }

    if (!limiteOre || limiteOre <= 0) {
      return true;
    }

    const qUsati = isMensile
      ? query(
          collection(db, "presenze"),
          where("nome", "==", selectedName),
          where("anno", "==", anno),
          where("mese", "==", mese)
        )
      : query(
          collection(db, "presenze"),
          where("nome", "==", selectedName),
          where("anno", "==", anno)
        );

    const usatiSnapshot = await getDocs(qUsati);
    let oreUsate = 0;

    usatiSnapshot.forEach((docSnap) => {
      const dati = docSnap.data();
      const tipoDocNorm = normalizzaTipo(String(dati.tipoPermesso || ""));
      const corrisponde = isRetribuitoAnnuo
        ? tipoDocNorm.includes("PERMESSO RETRIBUITO") || tipoDocNorm.includes("RETR")
        : tipoDocNorm.startsWith(permessoNorm);

      if (corrisponde) {
        oreUsate += Number(dati.orePermesso) || 0;
      }
    });

    const oreRichieste = Number(orePermesso) || 0;
    return oreUsate + oreRichieste <= limiteOre;
  } catch (errore) {
    console.error("Errore controllo limite permesso:", errore);
    return true;
  }
};
  const controllaSaldoFerieFirebase = async () => {

  try {

    const q = query(
      collection(db, "ferie"),
      where(
        "nome",
        "==",
        selectedName
      )
    );


    const snapshot = await getDocs(q);


    if(snapshot.empty){

      console.log(
        "Nessun saldo ferie trovato per",
        selectedName
      );

      return true;

    }


   const documento =
  snapshot.docs[0];


let dati =
  documento.data();

  const oggi = new Date();

const meseAttuale =
  oggi.getMonth() + 1;

const annoAttuale =
  oggi.getFullYear();


const ultimaMaturazione =
  dati.ultimaMaturazione;


if(
  !ultimaMaturazione ||
  ultimaMaturazione.anno !== annoAttuale ||
  ultimaMaturazione.mese !== meseAttuale
){

  const saldoVecchio =
    Number(dati.saldoFerie) || 0;


  const nuovoSaldo =
  Number(
    (saldoVecchio + 1.8).toFixed(1)
  );


  const ferieMaturate =
    Number(dati.ferieMaturate) || 0;


  await updateDoc(
    documento.ref,
    {

      saldoFerie:
        nuovoSaldo,

      ferieMaturate:
        ferieMaturate + 1.8,

      ultimaMaturazione:{

        mese:
          meseAttuale,

        anno:
          annoAttuale

      }

    }
  );


  console.log(
    "✅ Maturazione ferie eseguita:",
    nuovoSaldo
  );


  // aggiorno il valore usato sotto
  dati.saldoFerie =
    nuovoSaldo;

}


const saldoDisponibile =
  Number(dati.saldoFerie) || 0;


console.log(
  "Saldo ferie Firebase:",
  saldoDisponibile
);


// calcolo giorni richiesti

const inizio =
  new Date(dataInizio);


const fine =
  new Date(dataFine);



const giorniRichiesti =
  Math.floor(
    (
      fine.getTime() -
      inizio.getTime()
    )
    /
    (1000 * 60 * 60 * 24)
  ) + 1;



console.log(
  "Giorni ferie richiesti:",
  giorniRichiesti
);



if(giorniRichiesti > saldoDisponibile){

  console.log(
    "Saldo ferie insufficiente"
  );

  return false;

}



return true;

  } catch(errore){

    console.error(
      "Errore controllo ferie Firebase",
      errore
    );

    return true;

  }

};
const scalaFerieFirebase = async () => {

  try {


    const q = query(
      collection(db, "ferie"),
      where(
        "nome",
        "==",
        selectedName
      )
    );


    const snapshot = await getDocs(q);


    if(snapshot.empty){

      console.log(
        "Nessun documento ferie trovato per",
        selectedName
      );

      return;

    }



    const documento =
      snapshot.docs[0];



    const dati =
      documento.data();



    const saldoAttuale =
      Number(dati.saldoFerie) || 0;



    const inizio =
      new Date(dataInizio);


    const fine =
      new Date(dataFine);



    const giorniPresi =
      Math.floor(
        (
          fine.getTime() -
          inizio.getTime()
        )
        /
        (1000 * 60 * 60 * 24)
      ) + 1;



    const nuovoSaldo =
  Number(
    (saldoAttuale - giorniPresi).toFixed(1)
  );
  const ferieUsateAttuali =
  Number(dati.ferieUsate) || 0;


const nuoveFerieUsate =
  ferieUsateAttuali + giorniPresi;


    console.log(
      "Saldo prima:",
      saldoAttuale
    );


    console.log(
      "Giorni scalati:",
      giorniPresi
    );


    console.log(
      "Nuovo saldo:",
      nuovoSaldo
    );



    await updateDoc(
  doc(
    db,
    "ferie",
    documento.id
  ),
  {

    saldoFerie:
      nuovoSaldo,

    ferieUsate:
      nuoveFerieUsate

  }
);

    console.log(
      "✅ Saldo ferie aggiornato Firebase"
    );


  }
  catch(errore){

    console.error(
      "Errore scalatura ferie Firebase",
      errore
    );

  }

};
const maturaFerieFirebase = async () => {

  try {

    const oggi = new Date();

    const mese = oggi.getMonth() + 1;
    const anno = oggi.getFullYear();


    const q = query(
      collection(db,"ferie"),
      where(
        "nome",
        "==",
        selectedName
      )
    );


    const snapshot = await getDocs(q);


    if(snapshot.empty){

      console.log(
        "Nessun saldo ferie trovato per",
        selectedName
      );

      return;

    }


    const documento =
      snapshot.docs[0];


    const dati =
      documento.data();


    const saldoAttuale =
      Number(dati.saldoFerie) || 0;


    const ultimoAggiornamento =
      dati.ultimaMaturazione;


    if(
      ultimoAggiornamento &&
      ultimoAggiornamento.mese === mese &&
      ultimoAggiornamento.anno === anno
    ){

      console.log(
        "Maturazione già effettuata",
        mese,
        anno
      );

      return;

    }


    const nuovoSaldo =
      saldoAttuale + 1.8;


    await updateDoc(
      documento.ref,
      {

        saldoFerie:
          nuovoSaldo,

        ultimaMaturazione:{

          mese: mese,

          anno: anno

        }

      }
    );


    console.log(
      "Ferie maturate:",
      1.8
    );


    console.log(
      "Nuovo saldo ferie:",
      nuovoSaldo
    );


  }
  catch(errore){

    console.error(
      "Errore maturazione ferie Firebase",
      errore
    );

  }

};
const controlloMaturazioneFerieMensile = async () => {

  try {

    if (!MATURAZIONE_FERIE_FIREBASE) {
      return;
    }


    const oggi = new Date();

    const giorno =
      oggi.getDate();

    const mese =
      oggi.getMonth() + 1;

    const anno =
      oggi.getFullYear();


    // La maturazione avviene solo il primo giorno del mese
    if (giorno !== 1) {

      console.log(
        "Oggi non è il primo del mese. Nessuna maturazione."
      );

      return;

    }


    const riferimentoSistema =
      doc(
        db,
        "gestioneSistema",
        "ferie"
      );


    // =====================================================
    // BLOCCO ATOMICO
    // =====================================================

    const risultato =
      await runTransaction(
        db,
        async (transaction) => {


          const documento =
            await transaction.get(
              riferimentoSistema
            );


          if (!documento.exists()) {

            console.error(
              "Documento gestioneSistema/ferie non trovato."
            );

            return false;

          }


          const dati =
            documento.data();


          const ultimoMese =
            Number(
              dati.ultimoMese
            ) || 0;


          const ultimoAnno =
            Number(
              dati.ultimoAnno
            ) || 0;


          // =================================================
          // CONTROLLO: MATURAZIONE GIÀ ESEGUITA
          // =================================================

          if (
            ultimoMese === mese &&
            ultimoAnno === anno
          ) {

            console.log(
              "Maturazione ferie già eseguita per",
              mese,
              anno
            );

            return false;

          }


          // =================================================
          // PRENDIAMO TUTTI GLI OPERAI
          // =================================================

          const snapshotFerie =
            await getDocs(
              collection(
                db,
                "ferie"
              )
            );


          // =================================================
          // AGGIORNIAMO IL BLOCCO CENTRALE
          // =================================================

          transaction.update(
            riferimentoSistema,
            {

              ultimoMese:
                mese,

              ultimoAnno:
                anno

            }
          );


          console.log(
            "Blocco maturazione acquisito:",
            mese,
            anno
          );


          // =================================================
          // AGGIORNAMENTO SALDI
          // =================================================

          for (
            const documentoFerie
            of snapshotFerie.docs
          ) {


            const datiFerie =
              documentoFerie.data();


            const saldo =
              Number(
                datiFerie.saldoFerie
              ) || 0;


            const nuovoSaldo =
              saldo + 1.8;


            transaction.update(
              documentoFerie.ref,
              {

                saldoFerie:
                  nuovoSaldo,

                ultimaMaturazione: {

                  mese:
                    mese,

                  anno:
                    anno

                }

              }
            );


            console.log(
              "Ferie maturate per:",
              datiFerie.nome,
              "Saldo:",
              nuovoSaldo
            );


          }


          return true;

        }
      );


    if (risultato) {

      console.log(
        "✅ Maturazione ferie mensile completata."
      );

    }
    else {

      console.log(
        "ℹ️ Nessuna maturazione ferie eseguita."
      );

    }


  }
  catch (errore) {

    console.error(
      "❌ Errore maturazione ferie mensile:",
      errore
    );

  }

};

const getDataLocaleISO = (d = new Date()) => {
  const anno = d.getFullYear();
  const mese = String(d.getMonth() + 1).padStart(2, "0");
  const giorno = String(d.getDate()).padStart(2, "0");
  return `${anno}-${mese}-${giorno}`;
};

const verificaDuplicatiGiornata = async (): Promise<string | null> => {
  const MAX_PERMESSI_GIORNO = 2;
  const tipoNorm = String(tipoPresenza || "").trim().toUpperCase();
  const isPresenza = tipoNorm === "PRESENZA";
  const isPermesso = tipoNorm === "PERMESSI VARI";
  if (!isPresenza && !isPermesso) {
    return null;
  }

  const nomePulito = String(selectedName || "").trim().replace(/\s+/g, " ");
  const nomeNorm = nomePulito.toUpperCase();
  const oggiLocale = getDataLocaleISO();
  const oggiUTC = new Date().toISOString().split("T")[0];
  const dateOggi = new Set([oggiLocale, oggiUTC]);

  // 1. Conteggio in coda offline per oggi
  let permessiOfflineOggi = 0;
  let presenzaOfflineOggi = false;

  offlineQueue.forEach((item) => {
    const getVal = (k: string) => {
      const found = item.data.find(([key]) => key === k);
      return found ? found[1] : "";
    };
    const nomeItem = String(getVal("nome") || "").trim().replace(/\s+/g, " ").toUpperCase();
    const statoItem = String(getVal("stato") || "").trim().toUpperCase();
    const dataItem = String(getVal("dataLavorativa") || "");

    if (nomeItem !== nomeNorm) return;
    if (dataItem && !dateOggi.has(dataItem)) return;

    if (statoItem === "PRESENZA") presenzaOfflineOggi = true;
    if (statoItem === "PERMESSI VARI") permessiOfflineOggi += 1;
  });

  if (isPresenza && presenzaOfflineOggi) {
    return `❌ ${nomePulito} ha già una presenza registrata oggi (in coda offline). Non è possibile firmare due volte.`;
  }

  if (isPermesso && permessiOfflineOggi >= MAX_PERMESSI_GIORNO) {
    return `❌ ${nomePulito} ha già ${MAX_PERMESSI_GIORNO} permessi in coda offline per oggi.`;
  }

  // 2. Conteggio su Firestore per la data odierna
  try {
    const q = query(
      collection(db, "presenze"),
      where("dataLavorativa", "==", oggiLocale)
    );
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      const distrettoNorm = String(distretto || "").trim().toUpperCase();

      if (isPresenza) {
        const docDuplicato = snapshot.docs.find((d) => {
          const data = d.data();
          const n = String(data.nome || "").trim().replace(/\s+/g, " ").toUpperCase();
          const s = String(data.stato || "").trim().toUpperCase();
          const distDoc = String(data.distretto || "").trim().toUpperCase();
          const stessoDistretto = !distrettoNorm || !distDoc || distDoc === distrettoNorm;
          return stessoDistretto && n === nomeNorm && s === "PRESENZA";
        });
        if (docDuplicato) {
          return `❌ ${nomePulito} ha già firmato la presenza oggi. Non è possibile registrare due presenze nello stesso giorno.`;
        }
      }

      if (isPermesso) {
        let permessiFirebaseOggi = 0;
        snapshot.docs.forEach((d) => {
          const data = d.data();
          const n = String(data.nome || "").trim().replace(/\s+/g, " ").toUpperCase();
          const s = String(data.stato || "").trim().toUpperCase();
          const distDoc = String(data.distretto || "").trim().toUpperCase();
          const stessoDistretto = !distrettoNorm || !distDoc || distDoc === distrettoNorm;

          if (stessoDistretto && n === nomeNorm && s === "PERMESSI VARI") {
            permessiFirebaseOggi += 1;
          }
        });

        if (permessiOfflineOggi + permessiFirebaseOggi >= MAX_PERMESSI_GIORNO) {
          return `❌ ${nomePulito} ha già usufruito del massimo di ${MAX_PERMESSI_GIORNO} permessi oggi.`;
        }
      }
    }
  } catch (errore) {
    console.error("❌ Errore verifica duplicati su Firebase:", errore);
  }

  return null;
};
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // 🛑 AGGIUNGI QUESTO: Blocca i doppi invii se sta già elaborando
  if (isLoading) return;
    setIsLoading(true);

    // ==========================================================
    // SE L'UTENTE CLICCA "Rientro" DAL MENU
    // ==========================================================
    if (tipoPresenza === 'Rientro') {
      const oraRientroEffettiva = getOraFormattata();
      const oggi = new Date().toISOString().split("T")[0];

      try {
        // 1. Aggiornamento su Firebase (per calcolare le ore decimali reali nel cartellino)
        const q = query(
          collection(db, "presenze"),
          where("nome", "==", selectedName),
          where("dataLavorativa", "==", oggi),
          where("stato", "==", "Permessi Vari")
        );
        const snapshot = await getDocs(q);

        if (!snapshot.empty) {
         // prende l'ultimo permesso inserito oggi
const docTarget = [...snapshot.docs].sort(
  (a, b) =>
    (b.data().dataCreazione?.toMillis?.() ?? 0) -
    (a.data().dataCreazione?.toMillis?.() ?? 0)
)[0];
          const datiDoc = docTarget.data();
          const inizioPermesso = datiDoc.oraFirma;

          const toMinuti = (orarioStr: any) => {
            if (!orarioStr) return 0;
            const stringaPulita = String(orarioStr).trim().replace(":", ".");
            const [ore, min] = stringaPulita.split(".").map(Number);
            return (isNaN(ore) ? 0 : ore) * 60 + (isNaN(min) ? 0 : min);
          };

          const minInizio = toMinuti(inizioPermesso);
          const minRientro = toMinuti(oraRientroEffettiva);
          const minutiDurata = Math.max(0, minRientro - minInizio);
          const orePermessoReali = Number((minutiDurata / 60).toFixed(2));
          
          // ⏱️ TRASFORMAZIONE IN ORE E MINUTI
          const tempoLeggibile = formattaOreMinuti(minutiDurata);

          await updateDoc(doc(db, "presenze", docTarget.id), {
            rientro: "SI",
            oraRientro: oraRientroEffettiva,
            orePermesso: orePermessoReali,
            tempoPermessoLeggibile: tempoLeggibile // Salvato anche su Firebase
          });

          console.log(`✅ Calcolo esatto -> Durata: ${minutiDurata} min (${tempoLeggibile}) | Decimali: ${orePermessoReali}`);
        }

        // 2. Invio al Foglio Google esattamente come faceva prima (così gli script del foglio fanno i loro calcoli)
        const formDataFogli = new URLSearchParams();
        formDataFogli.append('nome', selectedName.trim());
        formDataFogli.append('stato', 'Rientro');
        formDataFogli.append('oraFirma', oraRientroEffettiva);
        formDataFogli.append('posizione', posizione || '');

        await sendFormData(formDataFogli);

      } catch (err) {
        console.error("❌ Errore nella registrazione del rientro:", err);
      }

      setIsLoading(false);
      resetForm();
      return;
    }

    const erroreDuplicato = await verificaDuplicatiGiornata();
    if (erroreDuplicato) {
      alert(erroreDuplicato);
      setIsLoading(false);
      return;
    }
    const statiSalvati = JSON.parse(localStorage.getItem('statiPresenze') || '{}');

    let permessoFinale = permesso;
    if (tipoPresenza === 'Permessi Vari') {
      permessoFinale += ` - ${getOraFormattata()}`;
    }

    const oraFirmaFormattata = getOraFormattata();

    const formData = new URLSearchParams();
    formData.append('nome', selectedName.trim());
    formData.append('stato', tipoPresenza);
    formData.append('targa', `${targa} / ${chilometri} km / ${altitude} m / ${Codice_Progetto} C.P.`);
    formData.append('dataInizio', dataInizio);
    formData.append('dataFine', dataFine);
    formData.append('tipoPermesso', permessoFinale);
    formData.append('posizione', posizione);
    formData.append('oraFirma', oraFirmaFormattata);
    formData.append('Codice_Progetto',Codice_Progetto);

    // AGGIUNGI QUESTE RIGHE PER SALVARE CORRETTAMENTE I DATI DEL PERMESSO E DEL RIENTRO
 if (tipoPresenza === 'Permessi Vari') {
  const permessoPulito = permesso.trim();
  if (permessoPulito === "FESTIVITA SOPPRESSE") {
    // solo ore digitate, nessun rientro
    formData.append('orePermesso', String(orePermesso));
    formData.append('rientro', 'NO');
    formData.append('oraRientro', '');
  } else if (
    permessoPulito === "LAVORI DISAGIATI" ||
    permessoPulito === "PERMESSO DI SERVIZIO AZIENDALE" ||
    permessoPulito === "PERMESSO CAUSA PIOGGIA" ||
    permessoPulito === "PERMESSO LUTTO" ||
    permessoPulito === "ASPETTATIVA" ||
    permessoPulito === "RIPOSO VEDETTE"
  ) {
    formData.append('orePermesso', '0');
    formData.append('rientro', 'NO');
    formData.append('oraRientro', '');
  } else {
    formData.append('orePermesso', orePermesso);
    formData.append('rientro', rientro);
    formData.append('oraRientro', oraRientro);
  }
}
    if(
 CONTROLLO_PERMESSI_FIREBASE &&
 tipoPresenza==="Permessi Vari"
){

 const controllo =
 await controllaLimitePermessoFirebase();


 if(!controllo){

 alert(
 "❌ Permesso non disponibile. Limite superato."
 );

 setIsLoading(false);

 return;

 }

}
if(
 CONTROLLO_FERIE_FIREBASE &&
 tipoPresenza==="Ferie"
){

 const controlloFerie =
 await controllaSaldoFerieFirebase();


 if(!controlloFerie){

 alert(
 "❌ Saldo ferie insufficiente."
 );

 setIsLoading(false);

 return;

 }

}

    const risultato = await sendFormData(formData);

// ⛔ Caso annullato o errore logico → NON salvare nulla
if (risultato === null) {
  setIsLoading(false);
  resetForm();
  return;
}

// ✅ Caso riuscito online//aggiunta

// ✅ Caso riuscito online
if (risultato === true) {
  console.log("ENTRO IN FIREBASE");

  if (tipoPresenza === "Uscita" || tipoPresenza === "Rientro") {
    await salvaUscitaFirebase();
  } 
  else if (tipoPresenza === "Permessi Vari") {
    await salvaSuFirebase();
  } 
  else if (tipoPresenza === "Ferie") {
    await salvaSuFirebase();
   // await scalaFerieFirebase();
  } 
  else if (tipoPresenza === "Malattia") {
    await salvaSuFirebase();
  } 
  else {
    // Per le presenze standard o qualsiasi altra voce
    await salvaSuFirebase();
  }

  statiSalvati[selectedName] = tipoPresenza;
  localStorage.setItem("statiPresenze", JSON.stringify(statiSalvati));
  
  const nuovaPresenza = {
    nome: selectedName,
    tipo:
      tipoPresenza === "Permessi Vari"
        ? permesso + " - " + oraFirmaFormattata
        : tipoPresenza === "Ferie"
        ? `FERIE dal ${dataInizio} al ${dataFine}`
        : tipoPresenza === "Malattia"
        ? `MALATTIA dal ${dataInizio} al ${dataFine}`
        : tipoPresenza,
    data: new Date().toLocaleDateString(),
    oraFirma: oraFirmaFormattata,
  };

  const updated = [...presenze, nuovaPresenza];
  setPresenze(updated);
  localStorage.setItem("presenzeStorico", JSON.stringify(updated));
  
  resetForm();
  setIsLoading(false);
  return;
}
// 💾 Caso offline → salva nella coda come prima
if (risultato === false) {
  const item: OfflineItem = {
    data: Array.from(formData.entries()),
    distretto: distretto,
    oraFirma: oraFirmaFormattata,
  };

  const newQueue = [...offlineQueue, item];
  setOfflineQueue(newQueue);
  localStorage.setItem("offlineQueue", JSON.stringify(newQueue));

  const nuovaPresenza = {
  nome: selectedName,
  tipo:
    tipoPresenza === "Permessi Vari"
      ? permesso + " - " + oraFirmaFormattata
      : tipoPresenza === "Ferie"
      ? `FERIE dal ${dataInizio} al ${dataFine}`
      : tipoPresenza === "Malattia"
      ? `MALATTIA dal ${dataInizio} al ${dataFine}`
      : tipoPresenza,
  data: new Date().toLocaleDateString(),
  oraFirma: oraFirmaFormattata,
};

  setPresenze((prev) => [...prev, nuovaPresenza]);

  alert("📴 Dati salvati offline. Verranno inviati appena torna la connessione.");
  resetForm();
  setIsLoading(false);
}
  };
  const handleSendOffline = async () => {
    if (offlineQueue.length === 0) return alert('Nessun dato offline da inviare.');
    const remaining: OfflineItem[] = [];
    for (const item of offlineQueue) {
      if (!item.data) continue;
      const params = new URLSearchParams();
      item.data.forEach(([key, value]) => params.append(key, value));
      params.set('oraFirma', item.oraFirma); // forza ora salvata
      const success = await sendFormData(params, item.distretto, false);
      if (!success) remaining.push(item);
    }
    setOfflineQueue(remaining);
    localStorage.setItem('offlineQueue', JSON.stringify(remaining));
    if (remaining.length === 0) alert('Tutti i dati offline inviati.');
    else alert(`Alcuni dati offline non sono stati inviati (${remaining.length}). Riprova.`);
  };
  const downloadPresenze = () => {
  if (presenze.length === 0) {
    alert("Nessun dato da scaricare.");
    return;
  }

  // Intestazioni CSV
  const headers = ["Nome", "Tipo Presenza", "Data", "Ora Firma"];
  const rows = presenze.map(p => [
    p.nome,
    p.tipo,
    p.data,
    p.oraFirma || "-"
  ]);

  // Costruisci CSV
  const csvContent =
    [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(",")) // wrap ogni cella tra ""
      .join("\n");

  // Crea blob e link per download
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "presenze_giornaliere.csv";
  a.click();
  URL.revokeObjectURL(url);
};


  return (
    <div className="relative min-h-screen bg-green-50 flex flex-col items-center p-4 text-gray-800">
  

    <div className="relative flex items-center justify-center mb-6">
  {/* LOGO IN ALTO */}
  <img
    src="/logo-calabria-verde.png"
    alt="Calabria Verde"
    className="
      absolute
      left-1/2
      -translate-x-1/2
      top-0
      opacity-40
      w-28
      sm:w-36
      pointer-events-none
    "
  />

  {/* TITOLO */}
  <h1 className="relative z-10 text-2xl font-bold text-gray-800">
    Gestione Presenze
  </h1>
</div>


      <h2 className='text-2xl font-bold mb-4'> Azienda</h2>
      <h1 className='text-5xl font-bold mb-4'>Calabria Verde</h1>

      <div className="mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 w-full max-w-5xl">

     <Link href="/area-test">
    <div className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl shadow-md p-4 text-center font-bold transition cursor-pointer">
      🔒<br />
      Area Test Firebase
    </div>
  </Link>

  <Link href="/ddl">
    <div className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md p-4 text-center font-bold transition cursor-pointer">
      👷‍♂️<br />
      Direttori dei Lavori
    </div>
  </Link>


  <Link href="/accesso/login">
    <div className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md p-4 text-center font-bold transition cursor-pointer">
      📊<br />
      Dashboard
    </div>
  </Link>


  <Link href="/Notifica">
    <div className="bg-yellow-500 hover:bg-yellow-600 text-white rounded-xl shadow-md p-4 text-center font-bold transition cursor-pointer">
      📄<br />
      Richiesta Giustificativi
    </div>
  </Link>


  <Link href="/Storico">
    <div className="bg-green-600 hover:bg-green-700 text-white rounded-xl shadow-md p-4 text-center font-bold transition cursor-pointer">
      📅<br />
      Storico Mensilità
    </div>
  </Link>


  <Link href="/admin">
    <div className="bg-purple-600 hover:bg-purple-700 text-white rounded-xl shadow-md p-4 text-center font-bold transition cursor-pointer">
      💬<br />
      Comunicazioni
    </div>
  </Link>


  <Link href="/Capo-Operaio">
    <div className="bg-orange-600 hover:bg-orange-700 text-white rounded-xl shadow-md p-4 text-center font-bold transition cursor-pointer">
      👷<br />
      Capo Cantiere
    </div>
  </Link>


  <Link href="/Correzioni">
    <div className="bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-md p-4 text-center font-bold transition cursor-pointer flex flex-col items-center">
      <Edit className="w-6 h-6 mb-1" />
      Correzioni
    </div>
  </Link>


  <Link href="/login-tutti-distretti">
    <div className="bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl shadow-md p-4 text-center font-bold transition cursor-pointer">
      🌍<br />
      Tutti i Distretti
    </div>
  </Link>


  <Link href="/accesso1">
    <div className="bg-indigo-800 hover:bg-indigo-900 text-white rounded-xl shadow-md p-4 text-center font-bold transition cursor-pointer">
      📈<br />
      Dashboard Operativa
    </div>
  </Link>


  <Link href="/DashboardCentrale">
    <div className="bg-gray-700 hover:bg-gray-800 text-white rounded-xl shadow-md p-4 text-center font-bold transition cursor-pointer">
      🏢<br />
      Dashboard Centrale
    </div>
  </Link>

</div>
     <div className="relative z-10 bg-white p-6 rounded-xl shadow-md w-full max-w-xl">



       <div className="mb-6 bg-green-50 border border-green-200 rounded-xl p-4 shadow-sm">
  <h2 className="text-lg font-bold text-green-700 mb-3">
    📍 Seleziona Distretto
  </h2>

  <DistrettoSelector setDistretto={setDistretto} />
</div>

        {distretto && (
          <>
            <SquadraSelector
              distretto={distretto}
              selectedName={selectedName}
              setSelectedName={setSelectedName}
               setDatiSquadra={setDatiSquadra}
            />
            <MenuPresenza selected={tipoPresenza} onSelect={setTipoPresenza} />

            {selectedName && tipoPresenza && (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-4">
                {tipoPresenza === 'Presenza' && (
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1">Targa</label>
                      <input
                        type="text"
                        placeholder="AB123CD"
                        value={targa}
                        onChange={(e) => setTarga(e.target.value)}
                        required
                        className="w-full border rounded p-2"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1">Chilometri</label>
                      <input
                        type="number"
                        placeholder="20450"
                        value={chilometri}
                        onChange={(e) => setChilometri(e.target.value)}
                        required
                        className="w-full border rounded p-2"
                      />
                     
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1">Quota (m)</label>
                      <input
                        type="text"
                        placeholder="Quota"
                        value={altitude}
                        readOnly
                        className="w-full border rounded p-2 bg-gray-100"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1">Codice Progetto</label>
                      <input
                        type="text"
                        placeholder="AB123CD"
                        value={Codice_Progetto}
                        onChange={(e) => setCodice_Prodetto(e.target.value)}
                        required
                        className="w-full border rounded p-2"
                      />
                    </div>
                  </div>
                )}

                {(tipoPresenza === 'Ferie' || tipoPresenza === 'Malattia') && (
                  <>
                    <input
                      type="date"
                      value={dataInizio}
                      onChange={(e) => setDataInizio(e.target.value)}
                      required
                      className="border rounded p-2"
                    />
                    <input
                      type="date"
                      value={dataFine}
                      onChange={(e) => setDataFine(e.target.value)}
                      required
                      className="border rounded p-2"
                    />
                  </>
                )}

               {tipoPresenza === 'Permessi Vari' && (
  <div className="flex flex-col gap-3">
    <div>
      <label className="block text-sm font-medium mb-1">Seleziona Tipo di Permesso</label>
      <select
        value={permesso}
        onChange={(e) => setPermesso(e.target.value)}
        required
        className="border rounded p-2 w-full"
      >
        <option value="" disabled>-- Seleziona un permesso --</option>
        <option value="PERMESSO RETRIBUITO">PERMESSO RETRIBUITO</option>
        <option value="LEGGE 104">LEGGE 104</option>
        <option value="ART.20">ART.20</option>
        <option value="DISTACCAMENTO AIB">DISTACCAMENTO AIB</option>
        <option value="DISTACCAMENTO CONVENZIONE">DISTACCAMENTO-CONVENZIONE</option>
        <option value="PERMESSO LUTTO">PERMESSO LUTTO</option>
        <option value="VISITA MEDICA">VISITA MEDICA</option>
        <option value="PERMESSO ELETTORALE">PERMESSO ELETTORALE</option>
        <option value="ART 51">ART 51</option>
        <option value="PERMESSO CAUSA PIOGGIA">PERMESSO CAUSA PIOGGIA</option>
        <option value="ATTIVABILE">ATTIVABILE</option>
        <option value="ASPETTATIVA">ASPETTATIVA</option>
<option value="LAVORI DISAGIATI">LAVORI DISAGIATI</option>
        <option value="CONGEDO PARENTALE">CONGEDO PARENTALE</option>
        <option value="RIPOSO VEDETTE">RIPOSO VEDETTE</option>
        <option value="PERMESSO SINDACALE">PERMESSO SINDACALE</option>
        <option value="PERMESSO DI SERVIZIO AZIENDALE">PERMESSO DI SERVIZIO AZIENDALE</option>
        <option value="FESTIVITA SOPPRESSE">FESTIVITA SOPPRESSE</option>
      </select>
    </div>

   {/* SE NON SONO UNA DELLE 5 CAUSALI SPECIALI -> Mostra input ore standard */}
    {permesso && 
     !["LAVORI DISAGIATI", "PERMESSO DI SERVIZIO AZIENDALE", "PERMESSO CAUSA PIOGGIA", "PERMESSO LUTTO", "ASPETTATIVA","RIPOSO VEDETTE"].includes(permesso.trim()) && 
     regolePermessi[permesso.trim()]?.tipo === "ore" && (
      <div>
        <label className="block text-sm font-medium mb-1">Quante ore di permesso?</label>
        <input
          type="number"
          min="1"
          value={orePermesso}
          onChange={(e) => setOrePermesso(e.target.value)}
          className="border rounded p-2 w-full"
        />
      </div>
    )}

    {/* SE NON SONO UNA DELLE 5 CAUSALI SPECIALI -> Mostra opzioni rientro */}
    {permesso && 
     !["LAVORI DISAGIATI", "PERMESSO DI SERVIZIO AZIENDALE", "PERMESSO CAUSA PIOGGIA", "PERMESSO LUTTO", "ASPETTATIVA","RIPOSO VEDETTE","FESTIVITA SOPPRESSE"].includes(permesso.trim()) && (
      <div className="mt-3">
        <label className="block text-sm font-medium mb-1">Rientro in servizio?</label>
        <select
          value={rientro}
          onChange={(e) => setRientro(e.target.value)}
          className="border rounded p-2 w-full"
        >
          <option value="">-- Seleziona --</option>
          <option value="SI">SI - Rientra</option>
          <option value="NO">NO - Non rientra</option>
        </select>
      </div>
    )}

    {rientro === "SI" && 
     !["LAVORI DISAGIATI", "PERMESSO DI SERVIZIO AZIENDALE", "PERMESSO CAUSA PIOGGIA", "PERMESSO LUTTO", "ASPETTATIVA","RIPOSO VEDETTE","FESTIVITA SOPPRESSE"].includes(permesso.trim()) && (
      <div className="mt-3">
        <label className="block text-sm font-medium mb-1">Ora rientro</label>
        <input
          type="time"
          value={oraRientro}
          onChange={(e) => setOraRientro(e.target.value)}
          className="border rounded p-2 w-full"
        />
      </div>
    )}
  </div>
)}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded transition"
                >
                  {isLoading ? 'Invio...' : 'Invia Dati'}
                </button>
                
              </form>
            )}
          </>
        )}

        <TabellaPresenze presenze={presenze} />

        <button
    onClick={handleSendOffline}
    className="bg-orange-600 hover:bg-orange-700 text-white font-bold py-2 px-4 rounded w-full"
  >
    INVIA DATI
  </button>
  <p className="text-sm text-gray-700 mt-1">
    INVIA DATI E' DA UTILIZZARE SOLTANTO SE VIENE VISUALIZZATO IL MESSAGGIO "ALCUNI DATI OFFLINE NON SONO STATI INVIATI".
  </p>

      </div>
 <Link href="/storico-squadra">

<button
className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded w-full mt-4"
>

📊 STORICO SQUADRA

</button>

</Link>




    </div>
  );
};

export default Home;
