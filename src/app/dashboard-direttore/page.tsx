
'use client';

import { useEffect, useState } from "react";
import { db } from "@/firebase/config";
import dynamic from "next/dynamic";

import {
  doc,
  getDoc,
  collection,
  query,
  where,
  onSnapshot
} from "firebase/firestore";

const MappaPresenze = dynamic(
  () => import("@/components/MappaPresenze"),
  { ssr: false }
);

type Squadra = {
  matricola: string;
  numeroSquadra: string;
  caposquadra: string;
  operai: string[];
};

type Assegnazione = {
  nomeDirettore: string;
  distretto: string;
  squadre: string[];
};

type Presenza = {
  nome: string;
  matricolaSquadra: string;
  stato: string;
  oraFirma: string;
  ruolo: string;
  posizione: string;
};

export default function DashboardDirettore() {

  const [assegnazione, setAssegnazione] =
    useState<Assegnazione | null>(null);

  const [squadre, setSquadre] =
    useState<Squadra[]>([]);

  const [presenze, setPresenze] =
    useState<Presenza[]>([]);

  const [caricamento, setCaricamento] =
    useState(true);

  const [ricerca, setRicerca] = useState("");

  const [filtroStato, setFiltroStato] = useState("");

  const [filtroSquadra, setFiltroSquadra] = useState("");

  const [errore, setErrore] = useState("");

  useEffect(() => {

    let unsubscribePresenze: (() => void) | undefined;
    let annullato = false;

    const caricaDati = async () => {

      const direttoreId =
        localStorage.getItem("direttoreId");

      if (!direttoreId) {
        setCaricamento(false);
        return;
      }

      try {

        const riferimento = doc(
          db,
          "assegnazioniDirettori",
          direttoreId
        );

        const documento = await getDoc(riferimento);

        if (!documento.exists()) {
          setCaricamento(false);
          return;
        }

        const dati = documento.data() as Assegnazione;

        if (annullato) return;

        setAssegnazione(dati);

        const elenco: Squadra[] = [];

        for (const matricola of dati.squadre) {

          const squadraRef = doc(
            db,
            "squadre",
            dati.distretto,
            "elenco",
            matricola
          );

          const squadraDoc = await getDoc(squadraRef);

          if (squadraDoc.exists()) {

            const squadra = squadraDoc.data();

            elenco.push({
              matricola: squadra.matricola,
              numeroSquadra: squadra.numeroSquadra,
              caposquadra: squadra.caposquadra,
              operai: squadra.operai || []
            });
          }
        }

        if (annullato) return;

        setSquadre(elenco);

        // PRESENZE DEL SOLO GIORNO CORRENTE

        const oggi = new Date();

        const giorno = oggi.getDate();
        const mese = oggi.getMonth() + 1;
        const anno = oggi.getFullYear();

        const presenzeRef = collection(db, "presenze");

        const queryPresenze = query(
          presenzeRef,
          where("distretto", "==", dati.distretto),
          where("giorno", "==", giorno),
          where("mese", "==", mese),
          where("anno", "==", anno)
        );

        // AGGIORNAMENTO AUTOMATICO FIRESTORE

        unsubscribePresenze = onSnapshot(
          queryPresenze,

          (snapshot) => {

            const elencoPresenze: Presenza[] =
              snapshot.docs.map(documento => {

                const p = documento.data();

                return {
                  nome: p.nome || "",
                  matricolaSquadra: p.matricolaSquadra || "",
                  stato: p.stato || "",
                  oraFirma: p.oraFirma || "",
                  ruolo: p.ruolo || "",
                  posizione: p.posizione || ""
                };
              });

            setPresenze(elencoPresenze);
            setCaricamento(false);
            setErrore("");

          },

          (erroreFirebase) => {

            console.error(
              "Errore aggiornamento presenze:",
              erroreFirebase
            );

            setErrore(
              "Errore durante il caricamento delle presenze."
            );

            setCaricamento(false);
          }
        );

      } catch (erroreCaricamento) {

        console.error(
          "Errore caricamento dashboard:",
          erroreCaricamento
        );

        setErrore("Errore durante il caricamento della dashboard.");
        setCaricamento(false);
      }
    };

    caricaDati();

    return () => {
      annullato = true;
      unsubscribePresenze?.();
    };

  }, []);

  if (caricamento) {
    return (
      <div className="p-6">
        Caricamento...
      </div>
    );
  }

  if (!assegnazione) {
    return (
      <div className="p-6">
        Nessuna assegnazione trovata
      </div>
    );
  }

  // RICERCA PRESENZA DI UNA PERSONA

  const trovaPresenza = (
    nome: string,
    matricola: string
  ) => {

    return presenze.find(
      p =>
        p.nome === nome &&
        p.matricolaSquadra === matricola
    );
  };

  // ELENCO COMPLETO DEL PERSONALE ASSEGNATO

  const personale = squadre.flatMap(squadra => [

    {
      nome: squadra.caposquadra,
      ruolo: "Caposquadra",
      matricola: squadra.matricola,
      numeroSquadra: squadra.numeroSquadra
    },

    ...squadra.operai.map(nome => ({
      nome,
      ruolo: "Operaio",
      matricola: squadra.matricola,
      numeroSquadra: squadra.numeroSquadra
    }))

  ]);

  // PERSONE CHE NON HANNO ANCORA FIRMATO

  const assenti = personale.filter(persona =>
    !trovaPresenza(persona.nome, persona.matricola)
  );

  // CONTEGGIO STATI

  const conteggioStati = {

    Presenza: presenze.filter(
      p => p.stato === "Presenza"
    ).length,

    Ferie: presenze.filter(
      p => p.stato === "Ferie"
    ).length,

    Malattia: presenze.filter(
      p => p.stato === "Malattia"
    ).length,

    Permesso: presenze.filter(
      p => p.stato === "Permesso"
    ).length

  };

  const testoRicerca = ricerca.toLowerCase();

  const squadreFiltrate = squadre.filter(squadra => {

    const testoSquadra = (
      squadra.numeroSquadra +
      " " +
      squadra.matricola +
      " " +
      squadra.caposquadra +
      " " +
      squadra.operai.join(" ")
    ).toLowerCase();

    const corrispondeRicerca =
      testoSquadra.includes(testoRicerca);

    const corrispondeSquadra =
      filtroSquadra === "" ||
      squadra.matricola === filtroSquadra;

    return corrispondeRicerca && corrispondeSquadra;
  });

  // PRESENZE DA MOSTRARE SULLA MAPPA

  const presenzeFiltrate = presenze.filter(p => {

    const corrispondeStato =
      filtroStato === "" ||
      p.stato === filtroStato;

    const corrispondeSquadra =
      filtroSquadra === "" ||
      p.matricolaSquadra === filtroSquadra;

    return corrispondeStato && corrispondeSquadra;
  });

  // ESPORTAZIONE RIEPILOGO COMPATIBILE CON EXCEL

  const esportaExcel = () => {

    const righe = [
      [
        "Squadra",
        "Matricola",
        "Nome",
        "Ruolo",
        "Stato",
        "Ora firma"
      ]
    ];

    personale.forEach(persona => {

      const presenza = trovaPresenza(
        persona.nome,
        persona.matricola
      );

      righe.push([
        persona.numeroSquadra,
        persona.matricola,
        persona.nome,
        persona.ruolo,
        presenza?.stato || "Nessuna firma",
        presenza?.oraFirma || ""
      ]);

    });

    const csv = "\uFEFF" + righe
      .map(riga =>
        riga.map(valore =>
          `"${String(valore).replace(/"/g, '""')}"`
        ).join(";")
      )
      .join("\n");

    const blob = new Blob(
      [csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    const oggi = new Date();

    const data =
      `${oggi.getDate()}-${oggi.getMonth() + 1}-${oggi.getFullYear()}`;

    link.href = url;
    link.download = `Presenze_${data}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const oggi = new Date();

  return (

    <div className="min-h-screen bg-gray-100 p-6">

      <div className="bg-white rounded-xl shadow p-6">

        {/* INTESTAZIONE */}

        <h1 className="text-3xl font-bold mb-2">
          Dashboard Direttore
        </h1>

        <p>
          Direttore:
          <b> {assegnazione.nomeDirettore}</b>
        </p>

        <p className="mb-2">
          Distretto:
          <b> {assegnazione.distretto}</b>
        </p>

        <p className="text-sm text-gray-500 mb-6">
          📅 {oggi.toLocaleDateString("it-IT")}
          {" · "}
          <span className="text-green-700 font-semibold">
            ● Aggiornamento automatico attivo
          </span>
        </p>

        {errore && (
          <div className="bg-red-100 text-red-700 p-3 rounded mb-4">
            {errore}
          </div>
        )}

        {/* RIEPILOGO */}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">

          <div
            onClick={() => setFiltroStato(
              filtroStato === "Presenza" ? "" : "Presenza"
            )}
            className="bg-green-100 rounded-lg p-4 text-center cursor-pointer"
          >
            <div className="text-3xl font-bold">
              {conteggioStati.Presenza}
            </div>
            <div>👷 Presenti</div>
          </div>

          <div
            onClick={() => setFiltroStato(
              filtroStato === "Ferie" ? "" : "Ferie"
            )}
            className="bg-blue-100 rounded-lg p-4 text-center cursor-pointer"
          >
            <div className="text-3xl font-bold">
              {conteggioStati.Ferie}
            </div>
            <div>🏖 Ferie</div>
          </div>

          <div
            onClick={() => setFiltroStato(
              filtroStato === "Malattia" ? "" : "Malattia"
            )}
            className="bg-yellow-100 rounded-lg p-4 text-center cursor-pointer"
          >
            <div className="text-3xl font-bold">
              {conteggioStati.Malattia}
            </div>
            <div>🤒 Malattia</div>
          </div>

          <div
            onClick={() => setFiltroStato(
              filtroStato === "Permesso" ? "" : "Permesso"
            )}
            className="bg-purple-100 rounded-lg p-4 text-center cursor-pointer"
          >
            <div className="text-3xl font-bold">
              {conteggioStati.Permesso}
            </div>
            <div>📝 Permesso</div>
          </div>

          <div className="bg-red-100 rounded-lg p-4 text-center">
            <div className="text-3xl font-bold">
              {assenti.length}
            </div>
            <div>❌ Senza firma</div>
          </div>

        </div>

        {/* FILTRI */}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">

          <input
            type="text"
            placeholder="🔎 Cerca operaio, squadra, matricola..."
            value={ricerca}
            onChange={e => setRicerca(e.target.value)}
            className="border rounded p-3 w-full"
          />

          <select
            value={filtroSquadra}
            onChange={e => setFiltroSquadra(e.target.value)}
            className="border rounded p-3 w-full bg-white"
          >
            <option value="">
              Tutte le squadre
            </option>

            {squadre.map(squadra => (
  <option
    key={squadra.matricola}
    value={squadra.matricola}
  >
    Squadra {squadra.numeroSquadra} - {squadra.caposquadra}
  </option>
))}
          </select>

        </div>

        <div className="flex flex-wrap gap-2 mb-6">

          <button
            onClick={() => setFiltroStato("")}
            className="bg-gray-200 px-4 py-2 rounded"
          >
            Tutti gli stati
          </button>

          <button
            onClick={esportaExcel}
            className="bg-green-700 text-white px-4 py-2 rounded"
          >
            📥 Esporta Excel
          </button>

        </div>

        {/* MAPPA */}

        <MappaPresenze
          presenze={presenzeFiltrate}
        />

        {/* PERSONE SENZA FIRMA */}

        <div className="border border-red-200 rounded-xl p-4 mb-6 bg-red-50">

          <h2 className="text-xl font-bold text-red-800 mb-3">
            ❌ Operai senza firma ({assenti.length})
          </h2>

          {assenti.length === 0 ? (

            <p className="text-green-700">
              ✅ Tutto il personale assegnato risulta registrato.
            </p>

          ) : (

            assenti
              .filter(persona =>
                filtroSquadra === "" ||
                persona.matricola === filtroSquadra
              )
              .filter(persona =>
                (
                  persona.nome +
                  " " +
                  persona.numeroSquadra +
                  " " +
                  persona.matricola
                ).toLowerCase().includes(testoRicerca)
              )
              .map((persona, index) => (

                <div
                  key={`${persona.matricola}-${persona.nome}-${index}`}
                  className="bg-white rounded p-3 mb-2 border border-red-200"
                >
                  <b>{persona.nome}</b>

                  <p className="text-sm">
                    {persona.ruolo}
                    {" · "}
                    Squadra {persona.numeroSquadra}
                    {" · "}
                    Matricola {persona.matricola}
                  </p>

                  <span className="text-red-600 text-sm font-semibold">
                    Nessuna firma registrata
                  </span>

                </div>

              ))

          )}

        </div>

        {/* SQUADRE */}

        {squadreFiltrate.map(squadra => (

          <div
            key={squadra.matricola}
            className="border rounded-xl p-5 mb-5 bg-green-50"
          >

            <h2 className="text-xl font-bold">
              👷 Squadra {squadra.numeroSquadra}
            </h2>

           <p>
            Caposquadra:
           <b> {squadra.caposquadra}</b>
          </p>
            <div className="mt-4">

              {[
                {
                  nome: squadra.caposquadra,
                  ruolo: "Caposquadra"
                },
                ...squadra.operai.map(nome => ({
                  nome,
                  ruolo: "Operaio"
                }))
              ].map((persona, index) => {

                const firma = trovaPresenza(
                  persona.nome,
                  squadra.matricola
                );

                return (

                  <div
                    key={index}
                    className="bg-white rounded p-3 mb-2 border"
                  >

                    <b>{persona.nome}</b>

                    <br />

                    <span>{persona.ruolo}</span>

                    <br />

                    {firma ? (

                      <span className="text-green-700 font-semibold">
                        ✅ {firma.stato}
                        {" "}
                        {firma.oraFirma}
                      </span>

                    ) : (

                      <span className="text-red-600 font-semibold">
                        ❌ Nessuna firma
                      </span>

                    )}

                  </div>

                );

              })}

            </div>

          </div>

        ))}

      </div>

    </div>

  );
}
