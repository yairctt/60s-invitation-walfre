import fs from "node:fs";
import path from "node:path";
import { UpstashRsvpStore } from "../src/lib/rsvp-store/upstash";
import { RsvpRecord } from "../src/types/rsvp";

const RESEND_API_URL = "https://api.resend.com/emails";
const DEFAULT_SITE_URL = "https://mis60walfretorres.vercel.app";

/**
 * Carga .env.local si el usuario ejecutó el script sin --env-file=.env.local.
 * No sobrescribe variables que ya existan en process.env.
 */
function loadEnvLocalIfNeeded(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMexicoCityDate(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;

  return new Intl.DateTimeFormat("es-MX", {
    timeZone: "America/Mexico_City",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(safeDate);
}

function getAdminUrl(): string | null {
  const adminKey = process.env.ADMIN_KEY?.trim();
  if (!adminKey) return null;
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(/\/$/, "");
  return `${baseUrl}/admin?key=${encodeURIComponent(adminKey)}`;
}

function buildSummaryHtml(
  records: RsvpRecord[],
  totalPersonas: number,
  generatedAt: string,
  adminUrl: string | null
): string {
  const totalRegistros = records.length;
  const registrosLabel =
    totalRegistros === 1 ? "1 confirmación" : `${totalRegistros} confirmaciones`;
  const personasLabel =
    totalPersonas === 1 ? "1 persona en total" : `${totalPersonas} personas en total`;

  const sans =
    "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const serif = "Georgia,'Times New Roman',serif";
  const safeGeneratedAt = escapeHtml(generatedAt);

  const itemsHtml = records
    .map((record, index) => {
      const safeName = escapeHtml(record.fullName.trim());
      const count = Number(record.guestsCount) || 1;
      const countLabel = count === 1 ? "1 persona" : `${count} personas`;
      const cleanPhone = (record.phone || "").trim();
      const safePhone = cleanPhone ? escapeHtml(cleanPhone) : "";
      const telHref = cleanPhone ? `tel:${cleanPhone.replace(/[^0-9+]/g, "")}` : "";
      const cleanMessage = (record.message || "").trim();
      const safeMessage = cleanMessage
        ? escapeHtml(cleanMessage).replace(/\r?\n/g, "<br />")
        : "";
      const borderTop = index === 0 ? "" : "border-top:1px solid #EAEAEA;";

      const phoneHtml = safePhone
        ? `<div style="padding-top:4px;font-family:${sans};font-size:14px;line-height:1.5;color:#4B5563;">Teléfono: <a href="${telHref}" style="color:#1F2328;text-decoration:underline;text-decoration-color:#D1D5DB;">${safePhone}</a></div>`
        : "";

      const messageHtml = safeMessage
        ? `<div style="margin-top:10px;background-color:#F8F7F4;border-radius:8px;padding:12px 15px;font-family:${sans};font-size:15px;line-height:1.55;color:#1F2328;word-break:break-word;">${safeMessage}</div>`
        : "";

      return `
                <tr>
                  <td style="padding:16px 0;${borderTop}">
                    <div style="font-family:${sans};font-size:16px;line-height:1.45;color:#1F2328;word-break:break-word;">
                      <strong style="font-weight:600;color:#1A2438;">${safeName}</strong>
                      <span style="color:#6B7280;"> &middot; ${countLabel}</span>
                    </div>
                    ${phoneHtml}
                    ${messageHtml}
                  </td>
                </tr>`;
    })
    .join("");

  const adminButtonSection = adminUrl
    ? `
                <tr>
                  <td style="padding:20px 0 0 0;">
                    <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background-color:#1F2328;color:#FFFFFF;padding:10px 18px;border-radius:6px;font-family:${sans};font-size:14px;font-weight:500;text-decoration:none;">Ver lista de invitados</a>
                  </td>
                </tr>`
    : "";

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Resumen de confirmaciones</title>
</head>
<body style="margin:0;padding:0;background-color:#F5F2EB;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F5F2EB;">
    <tr>
      <td align="center" style="padding:28px 14px 36px 14px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:540px;background-color:#FFFFFF;border:1px solid #E4DCCB;border-top:3px solid #C6A14A;">
          <tr>
            <td align="center" style="background-color:#FAF8F2;padding:24px 26px 20px 26px;border-bottom:1px solid #EFEAE0;">
              <div style="font-family:${serif};font-size:22px;line-height:1.25;color:#1A2438;font-weight:normal;">
                Los 60 de Walfre
              </div>
              <div style="padding-top:5px;font-family:${sans};font-size:13px;line-height:1.4;color:#8C7238;">
                30 de diciembre &middot; Chacaltianguis, Ver.
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding:30px 28px 28px 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="font-family:${sans};font-size:14px;line-height:1.5;color:#7A7366;">
                    Hola, Walfre
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 0 18px 0;font-family:${sans};font-size:16px;line-height:1.6;color:#1F2328;">
                    Aquí tienes el resumen de las personas que ya confirmaron su asistencia hasta este momento (<strong style="font-weight:600;color:#1A2438;">${registrosLabel}</strong>, <strong style="font-weight:600;color:#1A2438;">${personasLabel}</strong>). A partir de ahora, cada nueva confirmación te llegará en un correo individual.
                  </td>
                </tr>
                <tr>
                  <td style="border-top:1px solid #EAEAEA;padding:0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                      ${itemsHtml}
                    </table>
                  </td>
                </tr>
                ${adminButtonSection}
              </table>
            </td>
          </tr>

          <tr>
            <td style="background-color:#FAF8F2;padding:16px 28px;border-top:1px solid #EFEAE0;">
              <div style="font-family:${sans};font-size:13px;line-height:1.5;color:#7A7366;">
                Resumen generado el ${safeGeneratedAt}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildSummaryText(
  records: RsvpRecord[],
  totalPersonas: number,
  generatedAt: string,
  adminUrl: string | null
): string {
  const totalRegistros = records.length;
  const registrosLabel =
    totalRegistros === 1 ? "1 confirmación" : `${totalRegistros} confirmaciones`;
  const personasLabel =
    totalPersonas === 1 ? "1 persona en total" : `${totalPersonas} personas en total`;

  const lines: string[] = [
    "Hola, Walfre",
    "",
    `Aquí tienes el resumen de las personas que ya confirmaron su asistencia hasta este momento (${registrosLabel}, ${personasLabel}). A partir de ahora, cada nueva confirmación te llegará en un correo individual.`,
    "",
  ];

  for (const record of records) {
    const count = Number(record.guestsCount) || 1;
    const countLabel = count === 1 ? "1 persona" : `${count} personas`;
    lines.push(`- ${record.fullName.trim()} (${countLabel})`);
    if (record.phone?.trim()) {
      lines.push(`  Teléfono: ${record.phone.trim()}`);
    }
    if (record.message?.trim()) {
      lines.push(`  Mensaje: ${record.message.trim()}`);
    }
  }

  if (adminUrl) {
    lines.push("", `Ver lista de invitados: ${adminUrl}`);
  }

  lines.push("", `Resumen generado el ${generatedAt} · Los 60 de Walfre`);

  return lines.join("\n");
}

async function main(): Promise<void> {
  loadEnvLocalIfNeeded();

  const isDryRun = process.argv.includes("--dry-run");

  const store = new UpstashRsvpStore();
  const rawRecords = await store.getAll();

  const records = [...rawRecords].sort((a, b) => {
    const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tb - ta;
  });

  const totalRegistros = records.length;
  const totalPersonas = records.reduce((acc, r) => acc + (Number(r.guestsCount) || 0), 0);

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  const rawRecipients = process.env.RSVP_NOTIFY_EMAILS?.trim() || "";
  const to = rawRecipients
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);

  const subject = `Resumen de confirmaciones hasta hoy (${totalPersonas} ${
    totalPersonas === 1 ? "persona" : "personas"
  })`;
  const adminUrl = getAdminUrl();

  console.log("=== Resumen de confirmaciones (Upstash Redis) ===");
  console.log(`Modo:          ${isDryRun ? "DRY-RUN (no se enviará correo)" : "ENVÍO REAL"}`);
  console.log(`Registros:     ${totalRegistros}`);
  console.log(`Total personas:${totalPersonas}`);
  console.log(`Asunto:        ${subject}`);
  console.log(`Remitente:     ${from || "(no configurado)"}`);
  console.log(`Destinatarios: ${to.length > 0 ? to.join(", ") : "(no configurados)"}`);
  console.log(`Botón admin:   ${adminUrl ? "Sí" : "No (ADMIN_KEY no definida)"}`);

  if (isDryRun) {
    console.log("\nInvitados encontrados (más reciente primero):");
    if (records.length === 0) {
      console.log("  (ninguno)");
    } else {
      records.forEach((r, idx) => {
        const c = Number(r.guestsCount) || 1;
        const msgFlag = r.message?.trim() ? " [con mensaje]" : "";
        console.log(`  ${idx + 1}. ${r.fullName} — ${c} ${c === 1 ? "persona" : "personas"}${msgFlag}`);
      });
    }
    console.log("\nDry-run finalizado. Quita --dry-run para enviar el correo.");
    return;
  }

  if (records.length === 0) {
    console.log("No hay confirmaciones registradas en Upstash Redis. No se envió ningún correo.");
    return;
  }

  if (!apiKey || !from || to.length === 0) {
    console.error(
      "Error: faltan variables de entorno requeridas (RESEND_API_KEY, RESEND_FROM_EMAIL o RSVP_NOTIFY_EMAILS)."
    );
    process.exit(1);
  }

  const generatedAt = formatMexicoCityDate();

  const response = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to,
      subject,
      html: buildSummaryHtml(records, totalPersonas, generatedAt, adminUrl),
      text: buildSummaryText(records, totalPersonas, generatedAt, adminUrl),
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    console.error(`Error de Resend (${response.status}): ${errorText}`);
    process.exit(1);
  }

  const data = (await response.json().catch(() => ({}))) as { id?: string };
  console.log(`\nCorreo de resumen enviado correctamente.${data.id ? ` (ID: ${data.id})` : ""}`);
}

main().catch((err: unknown) => {
  console.error("Error inesperado al ejecutar el script:", err);
  process.exit(1);
});
