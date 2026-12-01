'use client';

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/firebase/config";

import {
  collection,
  getDocs,
  query,
  where,
  doc,
  updateDoc,
  setDoc,
  addDoc, // 👈 AGGIUNGI QUESTA RIGA
  arrayRemove,
  arrayUnion
} from "firebase/firestore";

export default function GestionePresenze(){

const router = useRouter();


const [nomeRicerca,setNomeRicerca] =
useState("");

const [matricolaRicerca,setMatricolaRicerca] =
useState("");

const [distrettoRicerca,setDistrettoRicerca] =
useState("");

const [risultati,setRisultati] =
useState<any[]>([]);

const [operaioSelezionato,setOperaioSelezionato] =
useState<any>(null);

const [presenzeOperaio,setPresenzeOperaio] =
useState<any[]>([]);

const [presenzaModifica,setPresenzaModifica] =
useState<any>(null);

const [nuovoStato,setNuovoStato] =
useState("");

const [nuoveOre,setNuoveOre] =
useState(0);

const [nuovaSquadra,setNuovaSquadra] =
useState("");

const [nuovoDistretto,setNuovoDistretto] =
useState("");

const [nuoviKm,setNuoviKm] =
useState("");

const [nuovoPermesso,setNuovoPermesso] =
useState("");

const [nuoveOrePermesso,setNuoveOrePermesso] =
useState(0);

const [operaioSposta,setOperaioSposta] =
useState("");

const [squadraAttuale,setSquadraAttuale] =
useState("");

const [listaSquadre,setListaSquadre] =
useState<any[]>([]);

const [nuovaDataInizio,setNuovaDataInizio] =
useState("");

const [nuovaDataFine,setNuovaDataFine] =
useState("");

const [operaioElimina, setOperaioElimina] = useState("");
const [ricercaOperaio, setRicercaOperaio] = useState("");
const [ricercaNuovaSquadra, setRicercaNuovaSquadra] = useState("");
// Stati per la creazione avanzata della squadra
const [modoCreazione, setModoCreazione] = useState("ex_novo"); // "ex_novo" oppure "preleva"
const [operaiSelezionatiPerNuovaSquadra, setoperaiSelezionatiPerNuovaSquadra] = useState<string[]>([]);
const [testoOperaiNuovaSquadra, setTestoOperaiNuovaSquadra] = useState("");
const [mostraFormNuovaPresenza, setMostraFormNuovaPresenza] = useState(false);
const [nuovaDataPresenza, setNuovaDataPresenza] = useState(() => {
  const oggi = new Date();
  return oggi.toISOString().split("T")[0];
});
const [nuovoStatoInserimento, setNuovoStatoInserimento] = useState("Presenza");
const [nuovoTipoPermessoInserimento, setNuovoTipoPermessoInserimento] = useState("");
const [nuoveOreLavorateInserimento, setNuoveOreLavorateInserimento] = useState<number>(0);
const [nuoveOrePermessoInserimento, setNuoveOrePermessoInserimento] = useState<number>(0);
const [nuoviKmInserimento, setNuoviKmInserimento] = useState("");
const [nuovoStatoAltroInserimento, setNuovoStatoAltroInserimento] = useState("");
const [salvataggioNuovaPresenza, setSalvataggioNuovaPresenza] = useState(false);
const [tipoPermessoAltroInserimento, setTipoPermessoAltroInserimento] = useState("");

// ==========================================
// NUOVI STATI E FUNZIONI PER SQUADRE E OPERAI
// ==========================================
const [nuovoDistrettoSquadra, setNuovoDistrettoSquadra] = useState("Distretto 1");
const [numeroNuovaSquadra, setNumeroNuovaSquadra] = useState("");
const [caposquadraNuovo, setCaposquadraNuovo] = useState("");
const [matricolaCaposquadraNuovo, setMatricolaCaposquadraNuovo] = useState("");

const [operaioDaAggiungere, setOperaioDaAggiungere] = useState("");
const [squadraDestinazioneAggiunta, setSquadraDestinazioneAggiunta] = useState("");
const [cercaNomeOperaio, setCercaNomeOperaio] = useState("");


const creaNuovaSquadra = async () => {
  if (!numeroNuovaSquadra || !caposquadraNuovo || !matricolaCaposquadraNuovo || !nuovoDistrettoSquadra) {
    alert("Compila tutti i campi obbligatori per la squadra (Numero, Caposquadra, Matricola, Distretto).");
    return;
  }
  
  try {
    const idSquadra = `SQ_${numeroNuovaSquadra}_${matricolaCaposquadraNuovo}`.trim();
    const riferimentoNuovaSquadra = doc(db, "squadre", nuovoDistrettoSquadra, "elenco", idSquadra);
    
    // Se la modalità è "preleva", inseriamo gli operai selezionati, altrimenti array vuoto
   const operaiDaTesto = testoOperaiNuovaSquadra
      .split(/[\n,]+/)
      .map((n) => n.trim())
      .filter(Boolean);

    const operaiDaAltreSquadre =
      modoCreazione === "preleva" ? operaiSelezionatiPerNuovaSquadra : [];

    const operaiIniziali = Array.from(
      new Set([...operaiDaTesto, ...operaiDaAltreSquadre.map((n) => n.trim()).filter(Boolean)])
    );
    // 1. Crea la nuova squadra su Firebase
    await setDoc(riferimentoNuovaSquadra, {
      numeroSquadra: Number(numeroNuovaSquadra),
      caposquadra: caposquadraNuovo.trim(),
      matricola: matricolaCaposquadraNuovo.trim(),
      distretto: nuovoDistrettoSquadra,
      operai: operaiIniziali
    });

    // 2. Se abbiamo prelevato gli operai da altre squadre, rimuoviamoli dalle vecchie posizioni
    if (modoCreazione === "preleva" && operaiIniziali.length > 0) {
      for (const nomeOp of operaiIniziali) {
        // Cerca in quale squadra si trovava prima l'operaio
        const squadraVecchia = listaSquadre.find(s => s.operai?.includes(nomeOp) && s.id !== idSquadra);
        if (squadraVecchia) {
          await updateDoc(doc(db, "squadre", squadraVecchia.distretto, "elenco", squadraVecchia.id), {
            operai: arrayRemove(nomeOp)
          });
        }
      }
    }

    alert("Squadra creata con successo!");
    // Reset dei campi
    setNumeroNuovaSquadra("");
    setCaposquadraNuovo("");
    setMatricolaCaposquadraNuovo("");
    setoperaiSelezionatiPerNuovaSquadra([]);
    setTestoOperaiNuovaSquadra("");
    caricaSquadre(); // Ricarica le squadre
  } catch (errore) {
    console.error("Errore creazione squadra:", errore);
    alert("Errore durante la creazione della squadra.");
  }
};
const aggiungiSingoloOperaio = async () => {
  if (!operaioDaAggiungere.trim() || !squadraDestinazioneAggiunta) {
    alert("Inserisci il nome dell'operaio e seleziona la squadra di destinazione.");
    return;
  }
  try {
    const squadraScelta = listaSquadre.find((s) => s.id === squadraDestinazioneAggiunta);
    if (!squadraScelta) {
      alert("Squadra selezionata non trovata.");
      return;
    }

    const riferimento = doc(db, "squadre", squadraScelta.distretto, "elenco", squadraScelta.id);
    await updateDoc(riferimento, {
      operai: arrayUnion(operaioDaAggiungere.trim())
    });

    alert(`Operaio "${operaioDaAggiungere.trim()}" aggiunto correttamente alla squadra!`);
    setOperaioDaAggiungere("");
    setSquadraDestinazioneAggiunta("");
    caricaSquadre();
  } catch (errore) {
    console.error("Errore aggiunta operaio:", errore);
    alert("Errore durante l'aggiunta dell'operaio.");
  }
};

const spostaOperaio = async()=>{


if(
!operaioSposta ||
!nuovaSquadra
){

alert(
"Inserire operaio e nuova squadra"
);

return;

}



try{


let squadraVecchia:any = null;



// cerchiamo dove si trova l'operaio

for(
const squadra of listaSquadre
){


if(
squadra.operai?.includes(
operaioSposta
)
){


squadraVecchia =
squadra;


break;

}


}





if(!squadraVecchia){


alert(
"Operaio non trovato in nessuna squadra"
);


return;


}





// rimuove dalla vecchia squadra

await updateDoc(

doc(
db,
"squadre",
squadraVecchia.distretto,
"elenco",
squadraVecchia.id
),

{

operai:
arrayRemove(
operaioSposta
)

}

);





// aggiunge alla nuova squadra

// trova la squadra scelta nel menu

const squadraNuova =
listaSquadre.find(
(squadra)=>
squadra.id === nuovaSquadra
);


if(!squadraNuova){

alert(
"Squadra destinazione non trovata"
);

return;

}


// aggiunge l'operaio alla nuova squadra

await updateDoc(

doc(
 db,
 "squadre",
 squadraNuova.distretto,
 "elenco",
 squadraNuova.id
),

{

operai:
arrayUnion(
operaioSposta
)

}

);


alert(
"Operaio spostato correttamente"
);



caricaSquadre();



setOperaioSposta("");

setNuovaSquadra("");

setRicercaNuovaSquadra("");


}
catch(errore){


console.error(
"Errore spostamento operaio:",
errore
);


alert(
"Errore durante lo spostamento"
);


}


};


const eliminaOperaio = async (squadra: any, nomeOperaio: string) => {

  const conferma = window.confirm(
    `Vuoi eliminare ${nomeOperaio} dalla squadra SQ ${squadra.numeroSquadra} - ${squadra.caposquadra}?`
  );

  if (!conferma) return;

  try {

    await updateDoc(
      doc(
        db,
        "squadre",
        squadra.distretto,
        "elenco",
        squadra.id
      ),
      {
        operai: arrayRemove(nomeOperaio)
      }
    );

    alert("Operaio eliminato correttamente dalla squadra.");

    setOperaioElimina("");

    await caricaSquadre();

    // Aggiorna anche gli eventuali risultati di ricerca
    setRisultati(prev =>
      prev.filter(op =>
        !(op.tipo === "Operaio" &&
          op.nome === nomeOperaio &&
          op.distretto === squadra.distretto &&
          op.matricolaSquadra === squadra.matricola)
      )
    );

    if (
      operaioSelezionato?.nome === nomeOperaio &&
      operaioSelezionato?.distretto === squadra.distretto
    ) {
      setOperaioSelezionato(null);
      setPresenzeOperaio([]);
    }

  } catch (errore) {

    console.error("Errore eliminazione operaio:", errore);

    alert("Errore durante l'eliminazione dell'operaio.");

  }

};


const salvaModifica = async()=>{


if(!presenzaModifica){

return;

}


try{


const riferimento =
doc(
db,
"presenze",
presenzaModifica.id
);



await updateDoc(

riferimento,

{

stato:
nuovoStato,


oreLavorate:
nuoveOre,


matricolaSquadra:
nuovaSquadra,


distretto:
nuovoDistretto,


chilometri:
nuoviKm,


tipoPermesso: nuovoPermesso === "PRESENZA" ? "" : nuovoPermesso,
orePermesso:

nuovoStato === "Permesso"
?
nuoveOrePermesso
:
0,

dataInizio:
nuovoStato === "Ferie" ||
nuovoStato === "Malattia"
? nuovaDataInizio
: "",

dataFine:
nuovoStato === "Ferie" ||
nuovoStato === "Malattia"
? nuovaDataFine
: "",

}

);

alert(
"Presenza modificata correttamente"
);

caricaPresenzeOperaio(operaioSelezionato);

setPresenzaModifica(null);


}
catch(errore){

console.error(
"Errore salvataggio:",
errore
);


alert(
"Errore durante il salvataggio"
);


}


};

const aggiungiNuovaPresenza = async () => {
  if (!operaioSelezionato) {
    alert("Seleziona prima un operaio.");
    return;
  }
  if (!nuovaDataPresenza) {
    alert("Seleziona una data.");
    return;
  }

  const statoFinale =
    nuovoStatoInserimento === "Altro"
      ? nuovoStatoAltroInserimento.trim().toUpperCase()
      : nuovoStatoInserimento;

  if (!statoFinale) {
    alert("Specifica lo stato o la causale da inserire.");
    return;
  }

  setSalvataggioNuovaPresenza(true);
  try {
    const [annoStr, meseStr, giornoStr] = nuovaDataPresenza.split("-");
    const annoNum = Number(annoStr);
    const meseNum = Number(meseStr);
    const giornoNum = Number(giornoStr);

    const isFerieOMalattia =
      statoFinale === "Ferie" || statoFinale === "Malattia";
     const tipoPermessoFinale =
      nuovoTipoPermessoInserimento === "PRESENZA"
        ? ""
        : nuovoTipoPermessoInserimento === "ALTRO"
        ? tipoPermessoAltroInserimento.trim().toUpperCase()
        : nuovoTipoPermessoInserimento.trim().toUpperCase();

    await addDoc(collection(db, "presenze"), {
      nome: String(operaioSelezionato.nome || "").trim(),
      matricolaSquadra: String(operaioSelezionato.matricolaSquadra || "").trim(),
      distretto: String(operaioSelezionato.distretto || distrettoRicerca || "").trim(),
      caposquadra: String(operaioSelezionato.caposquadra || "").trim(),
      ruolo: String(operaioSelezionato.tipo || "Operaio").trim(),
      squadra: operaioSelezionato.numeroSquadra
        ? String(operaioSelezionato.numeroSquadra)
        : "",
      giorno: giornoNum,
      mese: meseNum,
      anno: annoNum,
      dataLavorativa: nuovaDataPresenza,
      stato: statoFinale,
     tipoPermesso: tipoPermessoFinale,
      oreLavorate: Number(nuoveOreLavorateInserimento) || 0,
      orePermesso:
        statoFinale === "Permesso"
          ? Number(nuoveOrePermessoInserimento) || 0
          : Number(nuoveOrePermessoInserimento) || 0,
      chilometri: nuoviKmInserimento.trim(),
      dataInizio: isFerieOMalattia ? nuovaDataPresenza : "",
      dataFine: isFerieOMalattia ? nuovaDataPresenza : "",
      dataCreazione: new Date(),
    });

    alert("Nuova presenza salvata correttamente!");
    await caricaPresenzeOperaio(operaioSelezionato);

    // Reset parziale dei campi
    setNuovoTipoPermessoInserimento("");
    setTipoPermessoAltroInserimento("");
    setNuoveOreLavorateInserimento(0);
    setNuoveOrePermessoInserimento(0);
    setNuoviKmInserimento("");
    setNuovoStatoAltroInserimento("");
    setMostraFormNuovaPresenza(false);
  } catch (errore) {
    console.error("Errore aggiunta nuova presenza:", errore);
    alert("Errore durante il salvataggio della nuova presenza.");
  } finally {
    setSalvataggioNuovaPresenza(false);
  }
};

const caricaSquadre = async()=>{

try{

const distretti = [
"Distretto 1",
"Distretto 2",
"Distretto 3",
"Distretto 4",
"Distretto 5",
"Distretto 6",
"Distretto 7",
"Distretto 8",
"Distretto 9",
"Distretto 10",
"Distretto 11"
];


let elencoSquadre:any[] = [];


for(const distretto of distretti){


const riferimento =
collection(
db,
"squadre",
distretto,
"elenco"
);



const snapshot =
await getDocs(
riferimento
);



snapshot.docs.forEach((doc)=>{


elencoSquadre.push({

id: doc.id,

distretto: distretto,

...doc.data()

});


});


}



console.log(
"Squadre trovate:",
elencoSquadre
);



setListaSquadre(
elencoSquadre
);



}
catch(errore){

console.error(
"Errore caricamento squadre:",
errore
);

}

};
const caricaPresenzeOperaio = async(operaio:any)=>{
  try {
    const riferimento = collection(db, "presenze");
    const condizioni = [
      where("nome", "==", operaio.nome),
      where("distretto", "==", operaio.distretto)
    ];

    const q = query(riferimento, ...condizioni);
    const snapshot = await getDocs(q);
    const dati = snapshot.docs.map((documento)=>({
      id: documento.id,
      ...documento.data()
    }));

    setPresenzeOperaio(dati);
  } catch(errore) {
    console.error("Errore caricamento presenze operaio:", errore);
    setPresenzeOperaio([]);
  }
};

const cercaOperaio = async()=>{
  console.log("RICERCA AVVIATA");
  console.log("Distretto selezionato:", distrettoRicerca);

  try {
    const distretti = distrettoRicerca
      ? [distrettoRicerca]
      : Array.from({ length: 13 }, (_, i) => `Distretto ${i + 1}`);

    const nomeCercato = nomeRicerca.trim().toLocaleUpperCase("it-IT");
    const matricolaCercata = matricolaRicerca.trim();
    const trovati:any[] = [];
    const chiavi = new Set<string>();

    const aggiungiRisultato = (record:any) => {
      const chiave = `${String(record.nome || "").trim().toLocaleUpperCase("it-IT")}|${record.distretto || ""}|${record.matricolaSquadra || ""}`;
      if (!record.nome || chiavi.has(chiave)) return;
      chiavi.add(chiave);
      trovati.push(record);
    };

    // Cerca negli elenchi delle squadre: il campo operai è un array di nomi.
    for (const distretto of distretti) {
      const riferimentoSquadre = collection(db, "squadre", distretto, "elenco");
      const snapshotSquadre = await getDocs(riferimentoSquadre);

      snapshotSquadre.docs.forEach((documento) => {
        const squadra:any = documento.data();
        const matricolaSquadra = String(squadra.matricola || "").trim();
        const caposquadra = String(squadra.caposquadra || "").trim();
        const operai = Array.isArray(squadra.operai) ? squadra.operai : [];
        const corrispondeMatricola = !matricolaCercata || matricolaSquadra.includes(matricolaCercata);

        if (caposquadra && corrispondeMatricola &&
            (!nomeCercato || caposquadra.toLocaleUpperCase("it-IT").includes(nomeCercato))) {
          aggiungiRisultato({
            id: documento.id,
            nome: caposquadra,
            matricolaSquadra,
            distretto,
            numeroSquadra: squadra.numeroSquadra,
            caposquadra,
            tipo: "Caposquadra"
          });
        }

        // Una matricola nel documento squadra identifica la squadra/caposquadra,
        // non il singolo operaio dell'array.
        if (!matricolaCercata || corrispondeMatricola) {
          operai.forEach((nomeOperaio:any) => {
            if (typeof nomeOperaio !== "string") return;
            const nome = nomeOperaio.trim();
            if (nome && (!nomeCercato || nome.toLocaleUpperCase("it-IT").includes(nomeCercato))) {
              aggiungiRisultato({
                id: documento.id,
                nome,
                matricolaSquadra,
                distretto,
                numeroSquadra: squadra.numeroSquadra,
                caposquadra,
                tipo: "Operaio"
              });
            }
          });
        }
      });
    }

    // Cerca anche nelle presenze, per includere chi è presente nei registri
    // ma non compare più nell'elenco attuale della squadra.
    const riferimentoPresenze = collection(db, "presenze");
    const snapshotPresenze = await getDocs(riferimentoPresenze);
    snapshotPresenze.docs.forEach((documento) => {
      const presenza:any = documento.data();
      const nome = String(presenza.nome || "").trim();
      const distretto = String(presenza.distretto || "").trim();
      const matricola = String(presenza.matricolaSquadra || "").trim();

      if (distrettoRicerca && distretto !== distrettoRicerca) return;
      if (nomeCercato && !nome.toLocaleUpperCase("it-IT").includes(nomeCercato)) return;
      if (matricolaCercata && !matricola.includes(matricolaCercata)) return;
      if (!nome) return;

      aggiungiRisultato({
        id: documento.id,
        nome,
        matricolaSquadra: matricola,
        distretto,
        caposquadra: presenza.caposquadra || "",
        tipo: presenza.ruolo || "Operaio"
      });
    });

    // Se è stata inserita una matricola, conserva solo risultati con quella
    // matricola associata alla squadra/caposquadra.
    setRisultati(trovati);
    console.log("Operai trovati:", trovati.length, trovati);

    if (trovati.length === 0) {
      alert("Nessun operaio trovato con i criteri selezionati.");
    }
  } catch(errore) {
    console.error("Errore ricerca:", errore);
    alert("Errore durante la ricerca. Controlla la console del browser.");
    setRisultati([]);
  }
};

useEffect(()=>{


const accesso =
localStorage.getItem(
"accessoAmministrazione"
);


if(accesso !== "true"){

router.push(
"/accesso-amministrazione"
);

}


caricaSquadre();


},[router]);


return(

<div className="min-h-screen bg-gray-100 p-6">


<div className="bg-white rounded-xl shadow p-6 max-w-5xl mx-auto">



<h1 className="text-3xl font-bold mb-6 text-center">

🔐 Gestione Amministrativa Presenze

</h1>





<div>


<h2 className="text-xl font-bold">

Area Amministratore

</h2>

<div className="mt-8 p-4 border rounded bg-gray-50">
  <h2 className="text-xl font-bold mb-4">
    🔧 Gestione Squadre
  </h2>
  <label className="block font-bold">
    Nome Operaio
  </label>
  <input
    type="text"
    value={operaioSposta}
    onChange={(e) => setOperaioSposta(e.target.value)}
    placeholder="Nome operaio"
    className="border rounded p-2 w-full"
  />
  <label className="block mt-4 font-bold">
    Nuova Squadra
  </label>
  <input
    type="text"
    value={ricercaNuovaSquadra}
    onChange={(e) => {
      setRicercaNuovaSquadra(e.target.value);
      setNuovaSquadra("");
    }}
    placeholder="🔍 Cerca caposquadra, numero squadra o distretto..."
    className="border rounded p-2 w-full mb-2 bg-white"
  />
  <select
    value={nuovaSquadra}
    onChange={(e) => setNuovaSquadra(e.target.value)}
    className="border rounded p-2 w-full bg-white"
  >
    <option value="">
      Seleziona squadra
    </option>
    {listaSquadre
      .filter((squadra) => {
        const testo = `${squadra.numeroSquadra ?? ""} ${squadra.caposquadra ?? ""} ${squadra.matricola ?? ""} ${squadra.distretto ?? ""}`.toLowerCase();
        return testo.includes(ricercaNuovaSquadra.trim().toLowerCase());
      })
      .map((squadra) => (
        <option
          key={squadra.id}
          value={squadra.id}
        >
          {`SQ ${squadra.numeroSquadra} - ${squadra.caposquadra} (${squadra.distretto})`}
        </option>
      ))}
  </select>
  <button
    type="button"
    onClick={spostaOperaio}
    className="mt-4 bg-purple-600 text-white font-bold px-6 py-3 rounded"
  >
    💾 Sposta Operaio
  </button>
</div>

<div className="mt-8 p-4 border rounded bg-green-50">
  <h2 className="text-xl font-bold mb-4 text-green-800">
    🏗️ Crea Nuova Squadra (Caposquadra + Operai)
  </h2>
  
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
    <div>
      <label className="block font-bold">Distretto</label>
      <select
        value={nuovoDistrettoSquadra}
        onChange={(e) => setNuovoDistrettoSquadra(e.target.value)}
        className="border rounded p-2 w-full"
      >
        {["Distretto 1", "Distretto 2", "Distretto 3", "Distretto 4", "Distretto 5", "Distretto 6", "Distretto 7", "Distretto 8", "Distretto 9", "Distretto 10", "Distretto 11", "Distretto 12", "Distretto 13"].map((d) => (
          <option key={d} value={d}>{d}</option>
        ))}
      </select>
    </div>
    <div>
      <label className="block font-bold">Numero Squadra</label>
      <input
        type="number"
        value={numeroNuovaSquadra}
        onChange={(e) => setNumeroNuovaSquadra(e.target.value)}
        placeholder="Es. 12"
        className="border rounded p-2 w-full"
      />
    </div>
    <div>
      <label className="block font-bold">Nome e Cognome Caposquadra</label>
      <input
        type="text"
        value={caposquadraNuovo}
        onChange={(e) => setCaposquadraNuovo(e.target.value)}
        placeholder="Caposquadra"
        className="border rounded p-2 w-full"
      />
    </div>
    <div>
      <label className="block font-bold">Matricola Caposquadra</label>
      <input
        type="text"
        value={matricolaCaposquadraNuovo}
        onChange={(e) => setMatricolaCaposquadraNuovo(e.target.value)}
        placeholder="Matricola"
        className="border rounded p-2 w-full"
      />
    </div>
  </div>

  {/* Scelta Modalità Creazione */}
  <div className="mt-4 border-t pt-4">
    <label className="block font-bold mb-2">Modalità Composizione Squadra:</label>
    <div className="flex gap-4 mb-4">
      <label className="flex items-center gap-2 cursor-pointer font-semibold">
        <input
          type="radio"
          name="modoCreazione"
          checked={modoCreazione === "ex_novo"}
          onChange={() => {
            setModoCreazione("ex_novo");
            setoperaiSelezionatiPerNuovaSquadra([]);
          }}
        />
        Ex Novo (Squadra vuota)
      </label>
      <label className="flex items-center gap-2 cursor-pointer font-semibold">
        <input
          type="radio"
          name="modoCreazione"
          checked={modoCreazione === "preleva"}
          onChange={() => setModoCreazione("preleva")}
        />
        Preleva componenti da altre squadre
      </label>
    </div>

    {/* Se seleziona "Preleva", mostra la lista di spunta degli operai esistenti */}
   {modoCreazione === "preleva" && (
      <div className="bg-white p-3 border rounded space-y-2">
        <input
          type="text"
          value={cercaNomeOperaio}
          onChange={(e) => setCercaNomeOperaio(e.target.value)}
          placeholder="Cerca nome operaio..."
          className="border rounded p-2 w-full"
        />

        {cercaNomeOperaio.trim() !== "" && (
          <div className="max-h-60 overflow-y-auto space-y-1 pt-2">
            {listaSquadre.flatMap((squadra) =>
              (squadra.operai || [])
                .filter((nomeOp: string) =>
                  nomeOp.toLowerCase().includes(cercaNomeOperaio.trim().toLowerCase())
                )
                .map((nomeOp: string, idx: number) => {
                  const isSelezionato = operaiSelezionatiPerNuovaSquadra.includes(nomeOp);
                  return (
                    <label
                      key={`${squadra.id}-${nomeOp}-${idx}`}
                      className="flex items-center gap-2 text-sm cursor-pointer hover:bg-gray-50 p-1 rounded"
                    >
                      <input
                        type="checkbox"
                        checked={isSelezionato}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setoperaiSelezionatiPerNuovaSquadra([
                              ...operaiSelezionatiPerNuovaSquadra,
                              nomeOp,
                            ]);
                          } else {
                            setoperaiSelezionatiPerNuovaSquadra(
                              operaiSelezionatiPerNuovaSquadra.filter((n) => n !== nomeOp)
                            );
                          }
                        }}
                      />
                      <span className="font-medium">{nomeOp}</span>
                      <span className="text-gray-500 text-xs">
                        ({squadra.distretto} - SQ {squadra.numeroSquadra})
                      </span>
                    </label>
                  );
                })
            )}
          </div>
        )}

        {operaiSelezionatiPerNuovaSquadra.length > 0 && (
          <p className="text-xs font-bold text-green-700 pt-2">
            Selezionati: {operaiSelezionatiPerNuovaSquadra.join(", ")}
          </p>
        )}
      </div>
    )}
  </div>

  <div className="mt-4 border-t pt-4">
    <label className="block font-bold mb-1">
      Operai di questo Caposquadra (uno per riga o separati da virgola)
    </label>
    <textarea
      rows={4}
      value={testoOperaiNuovaSquadra}
      onChange={(e) => setTestoOperaiNuovaSquadra(e.target.value)}
      placeholder={"Es.\nROSSI MARIO\nBIANCHI LUIGI\nVERDI GIUSEPPE"}
      className="border rounded p-2 w-full bg-white"
    />
  </div>

  <button
    onClick={creaNuovaSquadra}
    className="mt-6 bg-green-600 hover:bg-green-700 text-white font-bold px-6 py-3 rounded w-full md:w-auto"
  >
    💾 Salva e Crea Nuova Squadra
  </button>
</div>

{/* BLOCCO B: Aggiungi Singolo Operaio */}
<div className="mt-8 p-4 border rounded bg-indigo-50">
  <h2 className="text-xl font-bold mb-4 text-indigo-800">
    👤 Aggiungi Singolo Operaio a Squadra
  </h2>
  <label className="block font-bold">Nome e Cognome Operaio</label>
  <input
    type="text"
    value={operaioDaAggiungere}
    onChange={(e) => setOperaioDaAggiungere(e.target.value)}
    placeholder="Es. Rossi Mario"
    className="border rounded p-2 w-full"
  />
  <label className="block mt-4 font-bold">Seleziona Squadra di Destinazione</label>
  <select
    value={squadraDestinazioneAggiunta}
    onChange={(e) => setSquadraDestinazioneAggiunta(e.target.value)}
    className="border rounded p-2 w-full"
  >
    <option value="">Seleziona squadra</option>
    {listaSquadre.map((squadra) => (
      <option key={squadra.id} value={squadra.id}>
        {`[${squadra.distretto}] SQ ${squadra.numeroSquadra} - Capo: ${squadra.caposquadra}`}
      </option>
    ))}
  </select>
  <button
    onClick={aggiungiSingoloOperaio}
    className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded"
  >
    ➕ Aggiungi Operaio
  </button>
</div>

<div className="mt-6 p-4 border rounded bg-red-50">

  <h2 className="text-xl font-bold mb-4 text-red-700">
    🗑️ Eliminazione Operaio
  </h2>

  <label className="block font-bold">
    Nome Operaio da eliminare
  </label>

  <input
    type="text"
    value={operaioElimina}
    onChange={(e) => setOperaioElimina(e.target.value)}
    placeholder="Inserisci nome e cognome"
    className="border rounded p-2 w-full"
  />

  {listaSquadre.flatMap((squadra) =>
    (squadra.operai || [])
      .filter((nome: string) =>
        operaioElimina.trim() !== "" &&
        nome.toUpperCase().includes(
          operaioElimina.trim().toUpperCase()
        )
      )
      .map((nome: string, index: number) => (

        <div
          key={`${squadra.id}-${index}`}
          className="border rounded p-3 bg-white mt-3"
        >

          <p className="font-bold">{nome}</p>

          <p className="text-sm text-gray-600">
            {squadra.distretto} - SQ {squadra.numeroSquadra}
          </p>

          <p className="text-sm text-gray-600">
            Caposquadra: {squadra.caposquadra}
          </p>

          <button
            type="button"
            onClick={() => eliminaOperaio(squadra, nome)}
            className="bg-red-600 text-white font-bold px-4 py-2 rounded mt-3"
          >
            🗑️ Elimina
          </button>

        </div>

      ))
  )}

</div>

<div className="mt-6 p-4 border rounded bg-blue-50">
  <h2 className="text-xl font-bold mb-4 text-blue-800">
    🔎 Cerca squadra e distretto di un operaio
  </h2>

  <input
    type="text"
    value={ricercaOperaio}
    onChange={(e) => setRicercaOperaio(e.target.value)}
    placeholder="Inserisci nome o cognome dell'operaio"
    className="border rounded p-2 w-full"
  />

  {ricercaOperaio.trim() !== "" && (
    <div className="mt-4 space-y-3">
      {listaSquadre.flatMap((squadra) =>
        (squadra.operai || [])
          .filter((nome: string) =>
            nome.toLowerCase().includes(
              ricercaOperaio.trim().toLowerCase()
            )
          )
          .map((nome: string, index: number) => (
            <div
              key={`${squadra.id}-${index}`}
              className="bg-white border rounded p-3"
            >
              <p className="font-bold text-lg">{nome}</p>

              <p>
                <strong>Distretto:</strong>{" "}
                {squadra.distretto}
              </p>

              <p>
                <strong>Squadra:</strong>{" "}
                SQ {squadra.numeroSquadra}
              </p>

              <p>
                <strong>Caposquadra:</strong>{" "}
                {squadra.caposquadra}
              </p>
            </div>
          ))
      )}

      {!listaSquadre.some((squadra) =>
        (squadra.operai || []).some((nome: string) =>
          nome.toLowerCase().includes(
            ricercaOperaio.trim().toLowerCase()
          )
        )
      ) && (
        <p className="text-red-600 font-bold">
          Nessun operaio trovato.
        </p>
      )}
    </div>
  )}
</div>





<div className="mt-6">


<h2 className="text-xl font-bold mb-4">

🔎 Ricerca Operaio

</h2>





<div className="grid grid-cols-1 md:grid-cols-3 gap-4">





<input

type="text"

value={nomeRicerca}

onChange={(e)=>
setNomeRicerca(e.target.value)
}

placeholder="Nome o Cognome"

className="
border
rounded
p-3
"

/>






<input

type="text"

value={matricolaRicerca}

onChange={(e)=>
setMatricolaRicerca(e.target.value)
}

placeholder="Matricola"

className="
border
rounded
p-3
"

/>







<select

value={distrettoRicerca}

onChange={(e)=>
setDistrettoRicerca(e.target.value)
}

className="
border
rounded
p-3
"

>


<option value="">

Seleziona Distretto

</option>


<option value="Distretto 1">

Distretto 1

</option>


<option value="Distretto 2">

Distretto 2

</option>


<option value="Distretto 3">

Distretto 3

</option>

<option value="Distretto 5">

Distretto 5

</option>


<option value="Distretto 11">

Distretto 11

</option>

<option value="Distretto 13">

Distretto 13

</option>


</select>





</div>






<button

onClick={()=>{

cercaOperaio();

}}


className="
mt-4
bg-blue-600
hover:bg-blue-700
text-white
font-bold
px-6
py-3
rounded
"

>

🔎 Cerca

</button>


</div>

{operaioSelezionato && (

<div className="mt-6 p-4 bg-gray-100 rounded">


<h2 className="text-xl font-bold">

Operaio selezionato

</h2>


<p>

Nome:
{operaioSelezionato.nome}

</p>


<p>

Matricola:
{operaioSelezionato.matricolaSquadra}

</p>


<p>

Distretto:
{operaioSelezionato.distretto}

</p>
<hr className="my-4"/>

<div className="mb-4">
  <button
    type="button"
    onClick={() => setMostraFormNuovaPresenza((prev) => !prev)}
    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded"
  >
    {mostraFormNuovaPresenza ? "✖ Chiudi Nuova Presenza" : "➕ Aggiungi Presenza / Assenza"}
  </button>
</div>

{mostraFormNuovaPresenza && (
  <div className="mb-6 p-4 border rounded bg-white shadow-sm">
    <h3 className="text-lg font-bold mb-4 text-emerald-800">
      ➕ Nuova Registrazione per {operaioSelezionato.nome}
    </h3>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block font-bold mb-1">Data</label>
        <input
          type="date"
          value={nuovaDataPresenza}
          onChange={(e) => setNuovaDataPresenza(e.target.value)}
          className="border rounded p-2 w-full"
        />
      </div>

     <div>
        <label className="block font-bold mb-1">Tipo Permesso / Causale Dettaglio</label>
       <select
          value={nuovoTipoPermessoInserimento}
          onChange={(e) => {
            const valore = e.target.value;
            setNuovoTipoPermessoInserimento(valore);
            if (valore === "PRESENZA") {
              setNuovoStatoInserimento("Presenza");
            }
            if (valore !== "ALTRO") {
              setTipoPermessoAltroInserimento("");
            }
          }}
          className="border rounded p-2 w-full"
        >
          <option value="">Seleziona voce...</option>
          <option value="PRESENZA">PRESENZA</option>
          <option value="PERMESSO RETRIBUITO">PERMESSO RETRIBUITO</option>
          <option value="PERMESSO CAUSA PIOGGIA">PERMESSO CAUSA PIOGGIA</option>
          <option value="ART 51">ART 51</option>
          <option value="ART 20">ART 20</option>
          <option value="LEGGE 104">LEGGE 104</option>
          <option value="FESTIVITA">FESTIVITA</option>
          <option value="ELETTORALE">ELETTORALE</option>
          <option value="LUTTO">LUTTO</option>
          <option value="VISITA MEDICA">VISITA MEDICA</option>
          <option value="ASPETTATIVA">ASPETTATIVA</option>
          <option value="CONGEDO PARENTALE">CONGEDO PARENTALE</option>
          <option value="PERMESSO SINDACALE">PERMESSO SINDACALE</option>
          <option value="PERMESSO DI SERVIZIO">PERMESSO DI SERVIZIO</option>
          <option value="LAVORI DISAGIATI">LAVORI DISAGIATI</option>
          <option value="DISTACCAMENTO AIB">DISTACCAMENTO AIB</option>
          <option value="DISTACCAMENTO CONVENZIONE">DISTACCAMENTO CONVENZIONE</option>
          <option value="RIPOSO VEDETTE">RIPOSO VEDETTE</option>
          <option value="ALTRO">ALTRO (specifica sotto)</option>
        </select>
        {nuovoTipoPermessoInserimento === "ALTRO" && (
          <input
            type="text"
            value={tipoPermessoAltroInserimento}
            onChange={(e) => setTipoPermessoAltroInserimento(e.target.value)}
            placeholder="Scrivi causale o tipo permesso personalizzato..."
            className="border rounded p-2 w-full mt-2"
          />
        )}
      </div>

      {nuovoStatoInserimento === "Altro" && (
        <div className="md:col-span-2">
          <label className="block font-bold mb-1">Specifica Stato / Causale (es. Lavori Disagiati, CIG, Infortunio)</label>
          <input
            type="text"
            value={nuovoStatoAltroInserimento}
            onChange={(e) => setNuovoStatoAltroInserimento(e.target.value)}
            placeholder="Es. LAVORI DISAGIATI, CASSA INTEGRAZIONE, INFORTUNIO..."
            className="border rounded p-2 w-full"
          />
        </div>
      )}

      <div>
        <label className="block font-bold mb-1">Tipo Permesso / Causale Dettaglio</label>
        <input
          type="text"
          value={nuovoTipoPermessoInserimento}
          onChange={(e) => setNuovoTipoPermessoInserimento(e.target.value)}
          placeholder="Es. PERMESSO CAUSA PIOGGIA, LAVORI DISAGIATI, LEGGE 104..."
          className="border rounded p-2 w-full"
        />
      </div>

      <div>
        <label className="block font-bold mb-1">Ore Lavorate</label>
        <input
          type="number"
          step="0.01"
          min="0"
          value={nuoveOreLavorateInserimento}
          onChange={(e) => setNuoveOreLavorateInserimento(Number(e.target.value))}
          className="border rounded p-2 w-full"
        />
      </div>

      <div>
        <label className="block font-bold mb-1">Ore Permesso</label>
        <input
          type="number"
          step="0.01"
          min="0"
          value={nuoveOrePermessoInserimento}
          onChange={(e) => setNuoveOrePermessoInserimento(Number(e.target.value))}
          className="border rounded p-2 w-full"
        />
      </div>

      <div>
        <label className="block font-bold mb-1">Chilometri</label>
        <input
          type="text"
          value={nuoviKmInserimento}
          onChange={(e) => setNuoviKmInserimento(e.target.value)}
          placeholder="Es. 15"
          className="border rounded p-2 w-full"
        />
      </div>
    </div>

    <button
      type="button"
      disabled={salvataggioNuovaPresenza}
      onClick={aggiungiNuovaPresenza}
      className="mt-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-6 py-2 rounded"
    >
      {salvataggioNuovaPresenza ? "Salvataggio in corso..." : "💾 Salva Nuova Presenza"}
    </button>
  </div>
)}


<h3 className="text-lg font-bold mb-3">

Presenze trovate:

</h3>



<table className="border-collapse border w-full">


<thead>

<tr>

<th className="border p-2">
Giorno
</th>


<th className="border p-2">
Stato
</th>


<th className="border p-2">
Ore
</th>

<th className="border p-2">
Azione
</th>


</tr>

</thead>



<tbody>


{

presenzeOperaio.map((presenza,index)=>(


<tr key={index}>


<td className="border p-2">

{presenza.giorno}/{presenza.mese}/{presenza.anno}

</td>


<td className="border p-2">

{presenza.stato}

</td>


<td className="border p-2">

{presenza.oreLavorate || 0}

</td>

<td className="border p-2">


<button

onClick={()=>{

setPresenzaModifica(presenza);

setNuovoStato(
presenza.stato
);

console.log("Documento:", presenza);

console.log("oreLavorate:", presenza.oreLavorate);

console.log("tipo:", typeof presenza.oreLavorate);

setNuoveOre(
presenza.oreLavorate || 0
);

setNuovaSquadra(
presenza.matricolaSquadra || ""
);


setNuovoDistretto(
presenza.distretto || ""
);


setNuoviKm(
presenza.chilometri || ""
);


setNuovoPermesso(
presenza.tipoPermesso || ""
);

setNuoveOrePermesso(
presenza.orePermesso || 0
);

setNuovaDataInizio(
presenza.dataInizio || ""
);

setNuovaDataFine(
presenza.dataFine || ""
);

}}

className="
bg-yellow-500
text-white
px-3
py-1
rounded
"

>

✏️ Modifica

</button>


</td>


</tr>


))


}


</tbody>


</table>

{presenzaModifica && (

<div className="mt-6 p-4 border rounded bg-gray-50">


<h3 className="text-xl font-bold mb-4">

✏️ Modifica Presenza

</h3>



<p>

Giorno:

{presenzaModifica.giorno}/
{presenzaModifica.mese}/
{presenzaModifica.anno}

</p>



<p className="mt-2">

Documento:

{presenzaModifica.id}

</p>



<label className="block mt-4 font-bold">
Stato
</label>

<select
value={nuovoStato}
onChange={(e)=>setNuovoStato(e.target.value)}
className="border rounded p-2 w-full"
>

<option value="Presenza">
Presenza
</option>

<option value="Ferie">
Ferie
</option>

<option value="Malattia">
Malattia
</option>

<option value="Permesso">
Permesso
</option>

</select>


{(nuovoStato === "Ferie" ||
nuovoStato === "Malattia") && (

<>

<label className="block mt-4 font-bold">
Data Inizio
</label>

<input
type="date"
value={nuovaDataInizio}
onChange={(e)=>setNuovaDataInizio(e.target.value)}
className="border rounded p-2 w-full"
/>

<label className="block mt-4 font-bold">
Data Fine
</label>

<input
type="date"
value={nuovaDataFine}
onChange={(e)=>setNuovaDataFine(e.target.value)}
className="border rounded p-2 w-full"
/>

</>

)}

<label className="block mt-4 font-bold">
Ore lavorate
</label>

<input

type="number"

value={nuoveOre}

onChange={(e)=>
setNuoveOre(
Number(e.target.value)
)
}

className="border rounded p-2 w-full"

/>

<label className="block mt-4 font-bold">
Chilometri
</label>

<input

type="text"

value={nuoviKm}

onChange={(e)=>
setNuoviKm(e.target.value)
}

className="border rounded p-2 w-full"

/>



<label className="block mt-4 font-bold">
Tipo Permesso
</label>
<select
  value={nuovoPermesso}
  onChange={(e) => {
    const valore = e.target.value;
    setNuovoPermesso(valore);
    if (valore === "PRESENZA") {
      setNuovoStato("Presenza");
    }
  }}
  className="border rounded p-2 w-full"
>
  <option value="">Seleziona voce...</option>
  <option value="PRESENZA">PRESENZA</option>
  <option value="PERMESSO RETRIBUITO">PERMESSO RETRIBUITO</option>
  <option value="PERMESSO CAUSA PIOGGIA">PERMESSO CAUSA PIOGGIA</option>
  <option value="ART 51">ART 51</option>
  <option value="ART 20">ART 20</option>
  <option value="LEGGE 104">LEGGE 104</option>
  <option value="FESTIVITA">FESTIVITA</option>
  <option value="ELETTORALE">ELETTORALE</option>
  <option value="LUTTO">LUTTO</option>
  <option value="VISITA MEDICA">VISITA MEDICA</option>
  <option value="ASPETTATIVA">ASPETTATIVA</option>
  <option value="CONGEDO PARENTALE">CONGEDO PARENTALE</option>
  <option value="PERMESSO SINDACALE">PERMESSO SINDACALE</option>
  <option value="PERMESSO DI SERVIZIO">PERMESSO DI SERVIZIO</option>
  <option value="LAVORI DISAGIATI">LAVORI DISAGIATI</option>
  <option value="DISTACCAMENTO AIB">DISTACCAMENTO AIB</option>
  <option value="DISTACCAMENTO CONVENZIONE">DISTACCAMENTO CONVENZIONE</option>
  <option value="RIPOSO VEDETTE">RIPOSO VEDETTE</option>
  <option value="ALTRO">ALTRO (specifica sotto)</option>
</select>
{nuovoPermesso === "ALTRO" && (
  <input
    type="text"
    placeholder="Scrivi causale o tipo permesso personalizzato..."
    onChange={(e) => setNuovoPermesso(e.target.value)}
    className="border rounded p-2 w-full mt-2"
  />
)}

{nuovoStato === "Permesso" && (

<>

<label className="block mt-4 font-bold">

Ore Permesso

</label>


<input

type="number"

min="0"

value={nuoveOrePermesso}

onChange={(e)=>
setNuoveOrePermesso(
Number(e.target.value)
)
}

className="border rounded p-2 w-full"

/>

</>

)}



<button

onClick={salvaModifica}

className="
mt-4
bg-green-600
text-white
px-5
py-2
rounded
"

>

💾 Salva modifica

</button>

</div>

)}

</div>

)}

{risultati.length > 0 && (

<div className="mt-8">


<h2 className="text-xl font-bold mb-4">

Risultati trovati

</h2>



<div className="overflow-auto">


<table className="border-collapse border w-full">


<thead>

<tr>


<th className="border p-2">
Nome
</th>


<th className="border p-2">
Matricola
</th>


<th className="border p-2">
Distretto
</th>

<th className="border p-2">
Azioni
</th>


</tr>

</thead>



<tbody>


{
risultati.map((operaio,index)=>(


<tr key={index}>


<td className="border p-2">

{operaio.nome}

</td>



<td className="border p-2">

{operaio.matricolaSquadra}

</td>



<td className="border p-2">

{operaio.distretto}

</td>

<td className="border p-2">


<button

onClick={()=>{

setOperaioSelezionato(operaio);

caricaPresenzeOperaio(operaio);

}}

className="
bg-green-600
text-white
px-3
py-1
rounded
"

>

✏️ Apri

</button>
</td>



</tr>


))
}


</tbody>


</table>


</div>


</div>

)}





</div>





</div>


</div>


);

}