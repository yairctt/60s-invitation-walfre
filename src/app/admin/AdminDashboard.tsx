"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { RsvpRecord } from "@/types/rsvp";
import { EVENT_CONFIG } from "@/config/event";
import {
  Download,
  Search,
  X,
  Phone,
  MessageCircle,
  Copy,
  Check,
  Printer,
  ArrowUpRight,
  Users,
  BookOpen,
} from "lucide-react";

interface AdminDashboardProps {
  records: RsvpRecord[];
}

type ViewTab = "guests" | "messages";
type SortMode = "recent" | "name" | "guests";

const AVATAR_TONES = [
  "bg-[#EFE8D5] text-[#70560A]",
  "bg-[#E4E9F2] text-[#14213D]",
  "bg-[#EDE6DC] text-[#5C4A32]",
  "bg-[#E8ECEF] text-[#283B52]",
];

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAvatarTone(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

function formatDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getWhatsAppLink(phone?: string): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  const full = digits.length === 10 ? `52${digits}` : digits;
  return `https://wa.me/${full}`;
}

function getDaysUntilEvent(): number | null {
  const target = new Date(EVENT_CONFIG.EVENT_DATE_ISO).getTime();
  if (Number.isNaN(target)) return null;
  const diff = target - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function ExpandableMessage({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const clean = text.trim();
  const limit = 220;
  const isLong = clean.length > limit;
  const shown = isLong && !expanded ? `${clean.slice(0, limit).trimEnd()}…` : clean;

  return (
    <div className="mt-3 sm:ml-[54px] rounded-xl bg-[#FAF8F3] px-4 py-3 ring-1 ring-navy/[0.06]">
      <p className="text-[13.5px] sm:text-[14px] leading-relaxed text-navy/85 break-words whitespace-pre-wrap">
        {shown}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1.5 text-xs font-semibold text-gold-dark hover:text-navy transition-colors print:hidden"
        >
          {expanded ? "Mostrar menos" : "Leer mensaje completo"}
        </button>
      )}
    </div>
  );
}

export default function AdminDashboard({ records }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<ViewTab>("guests");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("recent");
  const [copied, setCopied] = useState(false);

  const daysLeft = useMemo(() => getDaysUntilEvent(), []);

  const stats = useMemo(() => {
    let totalGuests = 0;
    let solo = 0;
    let pairs = 0;
    let families = 0;
    let withMessage = 0;

    for (const r of records) {
      const c = Number(r.guestsCount) || 1;
      totalGuests += c;
      if (c === 1) solo += 1;
      else if (c === 2) pairs += 1;
      else families += 1;
      if (r.message && r.message.trim().length > 0) withMessage += 1;
    }

    return {
      totalGuests,
      totalRsvps: records.length,
      solo,
      pairs,
      families,
      withMessage,
    };
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    const base = records.filter((r) => {
      if (activeTab === "messages" && !(r.message && r.message.trim().length > 0)) {
        return false;
      }
      if (!q) return true;
      return (
        r.fullName.toLowerCase().includes(q) ||
        (r.phone && r.phone.toLowerCase().includes(q)) ||
        (r.message && r.message.toLowerCase().includes(q))
      );
    });

    return [...base].sort((a, b) => {
      if (sortMode === "name") return a.fullName.localeCompare(b.fullName, "es");
      if (sortMode === "guests") return (Number(b.guestsCount) || 0) - (Number(a.guestsCount) || 0);
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  }, [records, activeTab, searchTerm, sortMode]);

  const filteredGuestsCount = useMemo(
    () => filteredRecords.reduce((acc, r) => acc + (Number(r.guestsCount) || 0), 0),
    [filteredRecords]
  );

  const handleExportCsv = () => {
    const headers = [
      "ID",
      "Nombre Completo",
      "Asistentes",
      "Teléfono",
      "Mensaje",
      "Fecha de Registro",
    ];
    const rows = records.map((r) => [
      `"${r.id || ""}"`,
      `"${(r.fullName || "").replace(/"/g, '""')}"`,
      r.guestsCount || 1,
      `"${(r.phone || "").replace(/"/g, '""')}"`,
      `"${(r.message || "").replace(/"/g, '""')}"`,
      `"${r.createdAt || ""}"`,
    ]);

    const csvContent =
      "\uFEFF" + [headers.join(","), ...rows.map((row) => row.join(","))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `invitados-walfre-60-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopySummary = async () => {
    const lines = [
      `*Lista de confirmados · Los 60 de Walfre*`,
      `Total: *${stats.totalGuests} personas* (${stats.totalRsvps} registros)`,
      ``,
      ...records.map((r, idx) => {
        const c = Number(r.guestsCount) || 1;
        return `${idx + 1}. ${r.fullName} (${c} ${c === 1 ? "persona" : "personas"})`;
      }),
    ];

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Silencioso si el navegador bloquea el portapapeles
    }
  };

  const soloPct = stats.totalRsvps ? (stats.solo / stats.totalRsvps) * 100 : 0;
  const pairsPct = stats.totalRsvps ? (stats.pairs / stats.totalRsvps) * 100 : 0;
  const famPct = stats.totalRsvps ? (stats.families / stats.totalRsvps) * 100 : 0;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Barra superior minimalista y fija */}
      <header className="sticky top-0 z-30 bg-[#F7F5F0]/85 backdrop-blur-md border-b border-navy/[0.07] print:static print:bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold text-navy truncate leading-tight">
              Los 60 de Walfre
            </p>
            <p className="text-[11px] text-navy/55 truncate">
              30 dic 2026 · {EVENT_CONFIG.VENUE_NAME}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 print:hidden">
            {daysLeft !== null && (
              <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-white ring-1 ring-navy/[0.08] text-[11px] font-medium text-navy/70 tabular-nums">
                {daysLeft === 0 ? "¡Es hoy!" : `Faltan ${daysLeft} días`}
              </span>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-navy/70 hover:text-navy hover:bg-white transition-colors"
            >
              Invitación
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-6">
        {/* Bloque de resumen principal */}
        <section className="bg-white rounded-2xl ring-1 ring-navy/[0.08] shadow-[0_2px_12px_rgba(20,33,61,0.03)] p-5 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-3">
              <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-gold-dark">
                Confirmaciones recibidas
              </p>

              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="font-display text-5xl sm:text-6xl font-semibold text-navy tabular-nums leading-none">
                  {stats.totalGuests}
                </span>
                <span className="font-display italic text-2xl sm:text-[26px] text-navy/65 leading-none">
                  {stats.totalGuests === 1 ? "persona confirmada" : "personas confirmadas"}
                </span>
              </div>

              <p className="text-xs sm:text-[13px] text-navy/60">
                <strong className="font-semibold text-navy">{stats.totalRsvps}</strong>{" "}
                {stats.totalRsvps === 1 ? "registro" : "registros"} ·{" "}
                <strong className="font-semibold text-navy">{stats.withMessage}</strong>{" "}
                {stats.withMessage === 1 ? "dedicatoria escrita" : "dedicatorias escritas"}
              </p>
            </div>

            {/* Acciones útiles para la familia */}
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={handleCopySummary}
                disabled={records.length === 0}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-navy hover:bg-navy-light active:scale-[0.98] text-white text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-gold-shimmer" />
                    Copiado para WhatsApp
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-gold-shimmer" />
                    Copiar lista
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={records.length === 0}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] hover:bg-[#EFECE3] text-navy text-xs font-semibold ring-1 ring-navy/[0.08] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Download className="w-3.5 h-3.5 text-navy/70" />
                Excel
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                disabled={records.length === 0}
                aria-label="Imprimir lista"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F7F5F0] hover:bg-[#EFECE3] text-navy text-xs font-semibold ring-1 ring-navy/[0.08] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Printer className="w-3.5 h-3.5 text-navy/70" />
                <span className="hidden sm:inline">Imprimir</span>
              </button>
            </div>
          </div>

          {/* Barra sutil de composición de grupos */}
          {stats.totalRsvps > 0 && (
            <div className="mt-6 pt-5 border-t border-navy/[0.06] space-y-2.5">
              <div className="h-2 w-full rounded-full bg-[#F2EFE7] overflow-hidden flex gap-0.5">
                {stats.solo > 0 && (
                  <div
                    style={{ width: `${soloPct}%` }}
                    className="h-full bg-navy/35 rounded-l-full transition-all"
                  />
                )}
                {stats.pairs > 0 && (
                  <div
                    style={{ width: `${pairsPct}%` }}
                    className="h-full bg-gold transition-all"
                  />
                )}
                {stats.families > 0 && (
                  <div
                    style={{ width: `${famPct}%` }}
                    className="h-full bg-navy rounded-r-full transition-all"
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11.5px] text-navy/65">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-navy/35" />
                  Individuales: <strong className="text-navy font-semibold tabular-nums">{stats.solo}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-gold" />
                  Parejas: <strong className="text-navy font-semibold tabular-nums">{stats.pairs}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-navy" />
                  Grupos (3+): <strong className="text-navy font-semibold tabular-nums">{stats.families}</strong>
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Navegación de vistas + Buscador */}
        <section className="space-y-3.5 print:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Tabs: Invitados vs Libro de Dedicatorias */}
            <div
              className="inline-flex self-start p-1 rounded-xl bg-white ring-1 ring-navy/[0.08]"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "guests"}
                onClick={() => setActiveTab("guests")}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === "guests"
                    ? "bg-navy text-white shadow-xs"
                    : "text-navy/65 hover:text-navy"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Invitados
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                    activeTab === "guests"
                      ? "bg-white/15 text-gold-shimmer"
                      : "bg-[#F2EFE7] text-navy/70"
                  }`}
                >
                  {stats.totalRsvps}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "messages"}
                onClick={() => setActiveTab("messages")}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === "messages"
                    ? "bg-navy text-white shadow-xs"
                    : "text-navy/65 hover:text-navy"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Dedicatorias
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                    activeTab === "messages"
                      ? "bg-white/15 text-gold-shimmer"
                      : "bg-[#F2EFE7] text-navy/70"
                  }`}
                >
                  {stats.withMessage}
                </span>
              </button>
            </div>

            {/* Buscador + Orden */}
            <div className="flex items-center gap-2 flex-1 sm:max-w-md">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-navy/35 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Buscar nombre, teléfono o mensaje..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-white ring-1 ring-navy/[0.08] focus:ring-navy/30 rounded-xl pl-10 pr-8 py-2.5 text-sm text-navy placeholder-navy/40 focus:outline-none transition-all"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-navy/40 hover:text-navy"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="Ordenar registros"
                className="bg-white ring-1 ring-navy/[0.08] focus:ring-navy/30 rounded-xl px-3 py-2.5 text-xs font-semibold text-navy/80 focus:outline-none cursor-pointer shrink-0"
              >
                <option value="recent">Recientes</option>
                <option value="name">A – Z</option>
                <option value="guests">Más personas</option>
              </select>
            </div>
          </div>

          {searchTerm.trim() && (
            <p className="text-xs text-navy/60 px-1">
              {filteredRecords.length}{" "}
              {filteredRecords.length === 1 ? "resultado" : "resultados"} ({filteredGuestsCount}{" "}
              {filteredGuestsCount === 1 ? "persona" : "personas"})
            </p>
          )}
        </section>

        {/* Contenido principal: Lista de Invitados o Libro de Dedicatorias */}
        {filteredRecords.length === 0 ? (
          <div className="bg-white rounded-2xl ring-1 ring-navy/[0.08] py-16 px-6 text-center">
            <p className="font-display italic text-2xl text-navy/70">
              {records.length === 0
                ? "Todavía no hay confirmaciones."
                : activeTab === "messages" && !searchTerm
                ? "Aún nadie ha escrito una dedicatoria."
                : "No encontramos coincidencias con tu búsqueda."}
            </p>
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="mt-3 text-xs font-semibold text-gold-dark hover:text-navy underline underline-offset-4"
              >
                Mostrar todos los registros
              </button>
            )}
          </div>
        ) : activeTab === "guests" ? (
          /* VISTA 1: DIRECTORIO DE INVITADOS (sin columnas rotas en ningún tamaño) */
          <section className="bg-white rounded-2xl ring-1 ring-navy/[0.08] shadow-[0_2px_12px_rgba(20,33,61,0.03)] divide-y divide-navy/[0.06] overflow-hidden">
            {filteredRecords.map((r) => {
              const count = Number(r.guestsCount) || 1;
              const dateLabel = formatDate(r.createdAt);
              const telHref = r.phone ? `tel:${r.phone.replace(/[^0-9+]/g, "")}` : "";
              const waHref = getWhatsAppLink(r.phone);

              return (
                <article
                  key={r.id}
                  className="p-4 sm:px-6 sm:py-5 hover:bg-[#FCFBF8] transition-colors"
                >
                  {/* Fila superior: Avatar + Nombre/Meta + Lugares */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold tracking-wide shrink-0 mt-0.5 ${getAvatarTone(
                          r.fullName
                        )}`}
                        aria-hidden="true"
                      >
                        {getInitials(r.fullName)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h2 className="text-[15px] sm:text-base font-semibold text-navy leading-snug break-words">
                          {r.fullName}
                        </h2>

                        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-navy/55">
                          {dateLabel && <span className="tabular-nums">{dateLabel}</span>}
                          {r.phone && (
                            <>
                              {dateLabel && <span aria-hidden="true">·</span>}
                              <span className="inline-flex items-center gap-1.5">
                                <span className="tabular-nums font-medium text-navy/75">
                                  {r.phone}
                                </span>
                                <span className="inline-flex items-center gap-1 print:hidden">
                                  <a
                                    href={telHref}
                                    title={`Llamar a ${r.fullName}`}
                                    aria-label={`Llamar a ${r.fullName}`}
                                    className="w-6 h-6 rounded-full bg-[#F7F5F0] hover:bg-[#ECE8DD] text-navy/70 hover:text-navy inline-flex items-center justify-center transition-colors"
                                  >
                                    <Phone className="w-3 h-3" />
                                  </a>
                                  {waHref && (
                                    <a
                                      href={waHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title={`Escribir por WhatsApp a ${r.fullName}`}
                                      aria-label={`Escribir por WhatsApp a ${r.fullName}`}
                                      className="w-6 h-6 rounded-full bg-[#EAF7EF] hover:bg-[#D7F0E0] text-[#1D8A46] inline-flex items-center justify-center transition-colors"
                                    >
                                      <MessageCircle className="w-3 h-3" />
                                    </a>
                                  )}
                                </span>
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F5F1E6] text-navy ring-1 ring-gold/35 text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 mt-0.5">
                      {count} {count === 1 ? "persona" : "personas"}
                    </span>
                  </div>

                  {/* Mensaje a ancho completo: nunca se aplasta ni deforma */}
                  {r.message && r.message.trim().length > 0 && (
                    <ExpandableMessage text={r.message} />
                  )}
                </article>
              );
            })}
          </section>
        ) : (
          /* VISTA 2: LIBRO DE DEDICATORIAS */
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredRecords.map((r) => {
              const count = Number(r.guestsCount) || 1;
              const dateLabel = formatDate(r.createdAt);

              return (
                <article
                  key={r.id}
                  className="bg-white rounded-2xl p-6 ring-1 ring-navy/[0.08] shadow-[0_2px_12px_rgba(20,33,61,0.03)] flex flex-col justify-between gap-5"
                >
                  <div>
                    <span
                      className="block font-display text-4xl leading-none text-gold/70 select-none -mb-2"
                      aria-hidden="true"
                    >
                      “
                    </span>
                    <p className="font-display italic text-[21px] sm:text-[22px] leading-[1.45] text-navy/90 break-words whitespace-pre-wrap">
                      {r.message?.trim()}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-navy/[0.06] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${getAvatarTone(
                          r.fullName
                        )}`}
                        aria-hidden="true"
                      >
                        {getInitials(r.fullName)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-navy truncate">{r.fullName}</p>
                        {dateLabel && (
                          <p className="text-[11px] text-navy/50 tabular-nums">{dateLabel}</p>
                        )}
                      </div>
                    </div>

                    <span className="text-[11px] font-semibold text-navy/60 bg-[#F7F5F0] px-2.5 py-1 rounded-full shrink-0 tabular-nums">
                      {count} {count === 1 ? "lugar" : "lugares"}
                    </span>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </div>
  );
}
