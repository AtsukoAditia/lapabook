"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Trophy, Calendar, MapPin, Users, ArrowLeft, CheckCircle2 } from "lucide-react";

interface TournamentDetail {
  id: string;
  title: string;
  sport_slug: string;
  area_name: string;
  venue_name: string;
  start_date: string;
  end_date: string;
  registration_fee: number;
  prize_pool: number;
  max_teams: number;
  current_teams: number;
  description: string;
  status: string;
  is_demo?: boolean;
}

interface Registration {
  id: string;
  team_name: string;
  captain_name: string;
  status: string;
}

const fmt = (n: number) => "Rp " + Number(n || 0).toLocaleString("id-ID");

export default function TurnamenDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [tournament, setTournament] = useState<TournamentDetail | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [teamName, setTeamName] = useState("");
  const [captainName, setCaptainName] = useState("");
  const [captainPhone, setCaptainPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const load = () => {
    setLoading(true);
    fetch(`/api/tournaments/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.tournament) {
          setTournament(d.tournament);
          setRegistrations(d.registrations || []);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/tournaments/${id}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamName, captainName, captainPhone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "Gagal mendaftar" });
        return;
      }
      setMessage({ type: "ok", text: "Tim berhasil didaftarkan ke turnamen!" });
      setTeamName("");
      setCaptainName("");
      setCaptainPhone("");
      load();
    } catch {
      setMessage({ type: "err", text: "Terjadi kesalahan jaringan." });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-slate-50 p-8 text-center text-slate-600">Memuat detail turnamen...</div>;
  }

  if (!tournament) {
    return (
      <div className="min-h-screen bg-slate-50 p-10 text-center">
        <p className="font-bold text-slate-900">Turnamen tidak ditemukan</p>
        <Link href="/turnamen" className="mt-3 inline-block text-sm font-bold text-emerald-700">
          Kembali ke daftar turnamen
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <div className="bg-slate-900 px-4 py-8 text-white sm:px-6">
        <div className="mx-auto max-w-5xl">
          <Link href="/turnamen" className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Kembali ke Turnamen
          </Link>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold uppercase text-emerald-300">
              {tournament.sport_slug}
            </span>
            <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300">
              Total Hadiah {fmt(tournament.prize_pool)}
            </span>
          </div>
          <h1 className="mt-3 text-2xl font-black sm:text-4xl">{tournament.title}</h1>
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-300">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              {tournament.venue_name} ({tournament.area_name})
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              {String(tournament.start_date).slice(0, 10)} – {String(tournament.end_date).slice(0, 10)}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              {tournament.current_teams} / {tournament.max_teams} Tim
            </span>
          </div>
        </div>
      </div>

      <main className="mx-auto grid max-w-5xl grid-cols-1 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black text-slate-900">Informasi & Hadiah</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {tournament.description || "Turnamen olahraga resmi di venue mitra Lapabook."}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4">
              <div>
                <p className="text-xs text-slate-500">Biaya Pendaftaran</p>
                <p className="text-lg font-black text-slate-900">
                  {tournament.registration_fee > 0 ? fmt(tournament.registration_fee) : "Gratis"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total Hadiah</p>
                <p className="text-lg font-black text-emerald-700">{fmt(tournament.prize_pool)}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black text-slate-900">
              Tim Terdaftar ({registrations.length})
            </h2>
            {registrations.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Belum ada tim yang mendaftar. Jadilah yang pertama!</p>
            ) : (
              <div className="mt-4 space-y-2">
                {registrations.map((r, i) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5 text-sm"
                  >
                    <span className="font-bold text-slate-900">
                      {i + 1}. {r.team_name}
                    </span>
                    <span className="text-xs text-slate-600">Kapten: {r.captain_name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <form onSubmit={handleRegister} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" aria-hidden="true" />
              <h2 className="text-lg font-black text-slate-900">Daftarkan Tim Anda</h2>
            </div>

            {message && (
              <div
                className={`mt-4 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${
                  message.type === "ok"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                {message.type === "ok" && <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />}
                <span>{message.text}</span>
              </div>
            )}

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Nama Tim</label>
                <input
                  type="text"
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Contoh: Garuda Futsal FC"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Nama Kapten</label>
                <input
                  type="text"
                  required
                  value={captainName}
                  onChange={(e) => setCaptainName(e.target.value)}
                  placeholder="Nama lengkap kapten"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600">No. WhatsApp Kapten</label>
                <input
                  type="tel"
                  required
                  value={captainPhone}
                  onChange={(e) => setCaptainPhone(e.target.value)}
                  placeholder="08123456789"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || tournament.status !== "open"}
              className="mt-5 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {submitting ? "Mengirim..." : tournament.status === "open" ? "Daftar Turnamen" : "Pendaftaran Ditutup"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
