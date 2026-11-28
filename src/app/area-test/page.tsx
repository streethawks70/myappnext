'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ClipboardList, 
  Edit, 
  Users, 
  Building2, 
  FileCheck, 
  ArrowLeft,
  FlaskConical,
  Lock,
  LogOut
} from 'lucide-react';

// Cambia qui la password se vuoi personalizzarla
const PASSWORD_TEST = 'calabria2026';

export default function AreaTestFirebase() {
  const [autorizzato, setAutorizzato] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [errore, setErrore] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sbloccato = sessionStorage.getItem('areaTestSbloccata');
      if (sbloccato === 'true') {
        setAutorizzato(true);
      }
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput.trim() === PASSWORD_TEST) {
      setAutorizzato(true);
      setErrore('');
      sessionStorage.setItem('areaTestSbloccata', 'true');
    } else {
      setErrore('Password non corretta. Riprova.');
    }
  };

  const handleLogout = () => {
    setAutorizzato(false);
    setPasswordInput('');
    sessionStorage.removeItem('areaTestSbloccata');
  };

  if (!autorizzato) {
    return (
      <div className="min-h-screen bg-amber-50 flex flex-col items-center justify-center p-6 text-gray-800">
        <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md border border-amber-200">
          <div className="flex flex-col items-center mb-6">
            <div className="bg-amber-100 p-3 rounded-full text-amber-700 mb-3">
              <Lock className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 text-center">
              Area Riservata Firebase
            </h1>
            <p className="text-sm text-gray-500 text-center mt-1">
              Inserisci la password per accedere agli strumenti di test
            </p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <input
              type="password"
              placeholder="Inserisci password..."
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              className="border border-gray-300 rounded-lg p-3 text-center text-lg tracking-wider focus:outline-none focus:ring-2 focus:ring-amber-500"
              autoFocus
            />

            {errore && (
              <p className="text-red-600 text-sm font-semibold text-center">
                {errore}
              </p>
            )}

            <button
              type="submit"
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 rounded-lg transition cursor-pointer"
            >
              Sblocca Area Test
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="text-sm text-gray-500 hover:text-gray-800 underline"
            >
              ← Torna alla Home principale
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-amber-50 flex flex-col items-center p-6 text-gray-800">
      {/* Pulsante Blocca in alto a destra */}
      <div className="w-full max-w-5xl flex justify-end mb-2">
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 bg-white hover:bg-red-50 text-red-600 border border-red-200 px-3 py-1.5 rounded-lg text-sm font-semibold shadow-sm transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Blocca Area
        </button>
      </div>

      {/* Intestazione con logo */}
      <div className="relative flex flex-col items-center justify-center mb-8 mt-2">
        <img
          src="/logo-calabria-verde.png"
          alt="Calabria Verde"
          className="w-24 sm:w-28 opacity-80 mb-3 pointer-events-none"
        />
        <div className="flex items-center gap-2 bg-amber-200 text-amber-900 px-4 py-1 rounded-full text-sm font-bold mb-2">
          <FlaskConical className="w-4 h-4" />
          AMBIENTE DI TEST & SVILUPPO FIREBASE
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 text-center">
          Calabria Verde — Pannello Prove
        </h1>
        <p className="text-gray-600 text-sm mt-1 text-center max-w-md">
          Accesso rapido alle pagine collegate a Firebase. La Home principale resta invariata.
        </p>
      </div>

      {/* Griglia pulsanti verso le pagine Firebase */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 w-full max-w-5xl">
        {/* Cartellino Distretto */}
        <Link href="/cartellino-distretto">
          <div className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md p-6 text-center font-bold transition cursor-pointer flex flex-col items-center justify-center h-full">
            <ClipboardList className="w-8 h-8 mb-2" />
            <span className="text-lg">cartellino-distretto</span>
            <span className="text-xs font-normal text-emerald-100 mt-1">
              Ore, tolleranza, permessi e saldo ferie
            </span>
          </div>
        </Link>

        {/* Gestione Presenze / Correzioni */}
        <Link href="/accesso-direttore">
          <div className="bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-md p-6 text-center font-bold transition cursor-pointer flex flex-col items-center justify-center h-full">
            <Edit className="w-8 h-8 mb-2" />
            <span className="text-lg">Accesso Direttore</span>
            <span className="text-xs font-normal text-red-100 mt-1">
              Modifica timbrature e giustificativi
            </span>
          </div>
        </Link>

        {/* Squadre / Caposquadra */}
        <Link href="/accesso-amministrazione">
          <div className="bg-orange-600 hover:bg-orange-700 text-white rounded-xl shadow-md p-6 text-center font-bold transition cursor-pointer flex flex-col items-center justify-center h-full">
            <Users className="w-8 h-8 mb-2" />
            <span className="text-lg">Gestione Presenze e Permessi</span>
            <span className="text-xs font-normal text-orange-100 mt-1">
              Gestione squadre e operai
            </span>
          </div>
        </Link>

        {/* Dashboard Centrale */}
        <Link href="/accesso-superuser">
          <div className="bg-gray-700 hover:bg-gray-800 text-white rounded-xl shadow-md p-6 text-center font-bold transition cursor-pointer flex flex-col items-center justify-center h-full">
            <Building2 className="w-8 h-8 mb-2" />
            <span className="text-lg">Dashboard Centrale</span>
            <span className="text-xs font-normal text-gray-300 mt-1">
              Riepilogo generale distretti
            </span>
          </div>
        </Link>

        {/* Storico Squadra */}
        <Link href="/gestione-permessi">
          <div className="bg-green-700 hover:bg-green-800 text-white rounded-xl shadow-md p-6 text-center font-bold transition cursor-pointer flex flex-col items-center justify-center h-full">
            <FileCheck className="w-8 h-8 mb-2" />
            <span className="text-lg">Gestione Permessi</span>
            <span className="text-xs font-normal text-green-100 mt-1">
              Consultazione presenze registrate
            </span>
          </div>
        </Link>

         {/* Gestione Utenti */}
        <Link href="/gestione-utenti">
          <div className="bg-green-700 hover:bg-green-800 text-white rounded-xl shadow-md p-6 text-center font-bold transition cursor-pointer flex flex-col items-center justify-center h-full">
            <FileCheck className="w-8 h-8 mb-2" />
            <span className="text-lg">Gestione Utenti</span>
            <span className="text-xs font-normal text-green-100 mt-1">
              Consultazione presenze registrate
            </span>
          </div>
        </Link>

        {/* Ritorno alla Home Ufficiale */}
        <Link href="/">
          <div className="bg-white hover:bg-gray-100 text-gray-800 border-2 border-gray-300 rounded-xl shadow-sm p-6 text-center font-bold transition cursor-pointer flex flex-col items-center justify-center h-full">
            <ArrowLeft className="w-8 h-8 mb-2 text-gray-600" />
            <span className="text-lg">Torna alla Home</span>
            <span className="text-xs font-normal text-gray-500 mt-1">
              Pagina principale ufficiale
            </span>
          </div>
        </Link>
      </div>
    </div>
  );
}