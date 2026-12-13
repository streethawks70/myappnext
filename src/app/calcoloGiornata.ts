// Calcolo di una giornata (una persona, una data) con uno o due permessi.
const FINE_GIORNATA = 15 * 60 + 30;

// Causali con regole proprie: restano gestite dal codice esistente
const SPECIALI = ["SERVIZIO AZIENDALE", "LUTTO", "ASPETTATIVA", "VEDETTE", "DISAGIATI"];

const minuti = (v: unknown): number | null => {
  const m = String(v ?? "").trim().match(/^(\d{1,2})[:.](\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
const ore = (min: number) => Number((min / 60).toFixed(4));

export function calcolaGiornata(records: any[], oraUscita?: string) {
  const permessi = records
    .filter((r) => r.stato === "Permessi Vari" && minuti(r.oraFirma) !== null)
    .sort((a, b) => minuti(a.oraFirma)! - minuti(b.oraFirma)!);

  const speciale = permessi.some((p) =>
    SPECIALI.some((s) => String(p.tipoPermesso).toUpperCase().includes(s))
  );
  if (permessi.length === 0 || speciale) return null;

  const ingresso = minuti(records.find((r) => r.stato === "Presenza")?.oraFirma);
  const uscita = minuti(oraUscita ?? records.find((r) => r.oraUscita)?.oraUscita);

  let inServizioDa = ingresso;
  let lavorati = 0;
  const dettaglio: { record: any; orePermesso: number }[] = [];

  for (const p of permessi) {
    const inizio = minuti(p.oraFirma)!;
    if (inServizioDa !== null) lavorati += Math.max(0, inizio - inServizioDa);

    const rientro = p.rientro === "NO" ? null : minuti(p.oraRientro);
    let fine = rientro ?? uscita ?? FINE_GIORNATA;
    if (uscita !== null) fine = Math.min(fine, uscita);

    // Festività soppresse: valgono le ore digitate, non la durata
    const oreDigitate = Number(p.orePermesso) || 0;
    const oreFisse = String(p.tipoPermesso ?? "").toUpperCase().includes("FESTIVITA SOPPRESSE");
    dettaglio.push({
      record: p,
      orePermesso: oreFisse ? oreDigitate : ore(Math.max(0, fine - inizio)),
    });
    inServizioDa = rientro === null ? null : fine;
    if (rientro === null) break;
  }

  if (inServizioDa !== null && uscita !== null) {
    lavorati += Math.max(0, uscita - inServizioDa);
  }
  return { oreLavorate: ore(lavorati), permessi: dettaglio };
}