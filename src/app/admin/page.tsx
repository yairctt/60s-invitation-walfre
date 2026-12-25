import { Metadata } from "next";
import { getRsvpStore } from "@/lib/rsvp-store";
import AdminDashboard from "./AdminDashboard";
import { Lock } from "lucide-react";

export const metadata: Metadata = {
  title: "Invitados · Los 60 de Walfre",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

interface AdminPageProps {
  searchParams: { key?: string };
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const adminKey = process.env.ADMIN_KEY;
  const providedKey = searchParams.key;

  const isAuthorized = Boolean(adminKey && providedKey && providedKey === adminKey);

  if (!isAuthorized) {
    return (
      <main className="min-h-screen bg-[#F7F5F0] text-navy flex items-center justify-center p-5">
        <div className="max-w-sm w-full bg-white rounded-2xl ring-1 ring-navy/[0.08] shadow-[0_8px_30px_rgba(20,33,61,0.06)] p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#F7F5F0] ring-1 ring-gold/40 flex items-center justify-center text-navy">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-3xl font-semibold text-navy">
              Acceso privado
            </h1>
            <p className="text-sm text-navy/60 leading-relaxed">
              Necesitas el enlace con la clave correcta para consultar la lista de invitados.
            </p>
          </div>
        </div>
      </main>
    );
  }

  const store = getRsvpStore();
  const records = await store.getAll();

  return (
    <main className="min-h-screen bg-[#F7F5F0] text-navy">
      <AdminDashboard records={records} />
    </main>
  );
}
