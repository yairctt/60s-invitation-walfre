import { RsvpRecord } from "@/types/rsvp";

type RsvpNotificationInput = Omit<RsvpRecord, "id" | "createdAt"> & {
  createdAt?: string;
};

const RESEND_API_URL = "https://api.resend.com/emails";
const REQUEST_TIMEOUT_MS = 4000;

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
  const adminKey = process.env.ADMIN_KEY;
  if (!adminKey) return null;
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://mis60walfretorres.vercel.app"
  ).replace(/\/$/, "");
  return `${baseUrl}/admin?key=${encodeURIComponent(adminKey)}`;
}

function buildEmailHtml(
  record: RsvpNotificationInput,
  formattedDate: string,
  adminUrl: string | null
): string {
  const safeName = escapeHtml(record.fullName.trim());
  const count = Number(record.guestsCount) || 1;
  const cleanPhone = (record.phone || "").trim();
  const safePhone = cleanPhone ? escapeHtml(cleanPhone) : "";
  const telHref = cleanPhone ? `tel:${cleanPhone.replace(/[^0-9+]/g, "")}` : "";
  const cleanMessage = (record.message || "").trim();
  const safeMessage = cleanMessage
    ? escapeHtml(cleanMessage).replace(/\r?\n/g, "<br />")
    : "";
  const safeDate = escapeHtml(formattedDate);

  const sans =
    "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const serif = "Georgia,'Times New Roman',serif";

  const attendanceLine =
    count === 1
      ? `confirmó que asistirá a tu fiesta (<strong style="color:#1A2438;font-weight:600;">1 persona</strong>).`
      : `confirmó que asistirá a tu fiesta con <strong style="color:#1A2438;font-weight:600;">${count} personas</strong>.`;

  const messageSection = safeMessage
    ? `
                <tr>
                  <td style="padding:24px 0 0 0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FAF7F0;border-left:3px solid #C6A14A;">
                      <tr>
                        <td style="padding:16px 20px;">
                          <div style="font-family:${sans};font-size:13px;line-height:1.4;color:#8C7238;font-weight:600;padding-bottom:6px;">
                            Te dejó este mensaje:
                          </div>
                          <div style="font-family:${serif};font-size:18px;line-height:1.6;color:#222834;word-break:break-word;">
                            ${safeMessage}
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>`
    : "";

  const phoneSection = safePhone
    ? `
                <tr>
                  <td style="padding:22px 0 0 0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #EFEAE0;">
                      <tr>
                        <td style="padding:16px 0 0 0;font-family:${sans};font-size:15px;line-height:1.5;color:#5C6370;">
                          Teléfono: <a href="${telHref}" style="color:#1A2438;font-weight:600;text-decoration:none;border-bottom:1px solid #C6A14A;">${safePhone}</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>`
    : "";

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
  <title>Confirmación de asistencia</title>
</head>
<body style="margin:0;padding:0;background-color:#F5F2EB;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F5F2EB;">
    <tr>
      <td align="center" style="padding:28px 14px 36px 14px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:540px;background-color:#FFFFFF;border:1px solid #E4DCCB;border-top:3px solid #C6A14A;">
          <!-- Cabecera cálida tipo tarjetón -->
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

          <!-- Cuerpo cálido y natural -->
          <tr>
            <td style="padding:30px 28px 28px 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="font-family:${sans};font-size:14px;line-height:1.5;color:#7A7366;">
                    Hola, Walfre
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 0 0 0;font-family:${serif};font-size:27px;line-height:1.25;color:#1A2438;font-weight:normal;word-break:break-word;">
                    ${safeName}
                  </td>
                </tr>
                <tr>
                  <td style="padding:8px 0 0 0;font-family:${sans};font-size:17px;line-height:1.55;color:#374151;">
                    ${attendanceLine}
                  </td>
                </tr>
                ${messageSection}
                ${phoneSection}
                ${adminButtonSection}
              </table>
            </td>
          </tr>

          <!-- Pie discreto -->
          <tr>
            <td style="background-color:#FAF8F2;padding:16px 28px;border-top:1px solid #EFEAE0;">
              <div style="font-family:${sans};font-size:13px;line-height:1.5;color:#7A7366;">
                Confirmación recibida el ${safeDate}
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

function buildEmailText(
  record: RsvpNotificationInput,
  formattedDate: string,
  adminUrl: string | null
): string {
  const name = record.fullName.trim();
  const count = Number(record.guestsCount) || 1;
  const cleanPhone = (record.phone || "").trim();
  const cleanMessage = (record.message || "").trim();

  const mainLine =
    count === 1
      ? `${name} confirmó que asistirá a tu fiesta (1 persona).`
      : `${name} confirmó que asistirá a tu fiesta con ${count} personas.`;

  const lines = ["Hola, Walfre", "", mainLine];

  if (cleanMessage) {
    lines.push("", "Te dejó este mensaje:", cleanMessage);
  }

  if (cleanPhone) {
    lines.push("", `Teléfono: ${cleanPhone}`);
  }

  if (adminUrl) {
    lines.push("", `Ver lista de invitados: ${adminUrl}`);
  }

  lines.push("", `Confirmación recibida el ${formattedDate} · Los 60 de Walfre`);

  return lines.join("\n");
}

export async function sendRsvpNotification(record: RsvpNotificationInput): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  const rawRecipients = process.env.RSVP_NOTIFY_EMAILS?.trim();

  if (!apiKey || !from || !rawRecipients) {
    return;
  }

  const to = rawRecipients
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);

  if (to.length === 0) {
    return;
  }

  const count = Number(record.guestsCount) || 1;
  const subject = `Nueva confirmación: ${record.fullName.trim()} (${count} ${
    count === 1 ? "persona" : "personas"
  })`;
  const formattedDate = formatMexicoCityDate(record.createdAt);
  const adminUrl = getAdminUrl();

  try {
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
        html: buildEmailHtml(record, formattedDate, adminUrl),
        text: buildEmailText(record, formattedDate, adminUrl),
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "");
      console.error(
        `[Resend] Error al enviar notificación RSVP (${response.status}): ${errorBody}`
      );
    }
  } catch (error: unknown) {
    console.error("[Resend] Falló el envío de notificación RSVP:", error);
  }
}
