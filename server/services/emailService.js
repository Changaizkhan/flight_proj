import sgMail from "@sendgrid/mail";

function getEmailConfig() {
  return {
    apiKey: process.env.SENDGRID_API_KEY?.trim() || "",
    fromEmail: process.env.SENDGRID_FROM_EMAIL?.trim() || "",
    fromName: process.env.SENDGRID_FROM_NAME?.trim() || "FLYAWAYS",
  };
}

export function isSendGridConfigured() {
  const { apiKey, fromEmail } = getEmailConfig();
  const key = apiKey || "";
  return Boolean(
    key &&
      fromEmail &&
      key.startsWith("SG.") &&
      !key.includes("your-api-key")
  );
}

function passengerName(booking) {
  const name = [booking.givenName, booking.surname].filter(Boolean).join(" ").trim();
  return name || "Valued Customer";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function statusColor(status) {
  switch (status) {
    case "Confirmed":
      return { bg: "#d1fae5", text: "#065f46", border: "#6ee7b7" };
    case "Booked":
      return { bg: "#dbeafe", text: "#1e40af", border: "#93c5fd" };
    case "Pending":
      return { bg: "#fef3c7", text: "#92400e", border: "#fcd34d" };
    case "Cancelled":
      return { bg: "#fee2e2", text: "#991b1b", border: "#fca5a5" };
    case "Completed":
      return { bg: "#e2e8f0", text: "#334155", border: "#cbd5e1" };
    default:
      return { bg: "#f1f5f9", text: "#475569", border: "#e2e8f0" };
  }
}

function buildStatusEmailHtml(booking, newStatus) {
  const name = escapeHtml(passengerName(booking));
  const status = escapeHtml(newStatus);
  const trackingId = escapeHtml(booking.trackingId || "—");
  const ref = escapeHtml(booking.bookingReference || "—");
  const route = escapeHtml(
    `${booking.fromCode || "—"} → ${booking.toCode || "—"}`
  );
  const colors = statusColor(newStatus);

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 12px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
        <tr>
          <td style="background:#0f172a;padding:28px 24px;text-align:center;">
            <p style="margin:0;font-size:22px;font-weight:bold;color:#ffffff;letter-spacing:1px;">FLYAWAYS</p>
            <p style="margin:8px 0 0;font-size:12px;color:#fbbf24;">Air Ticket Company</p>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 24px;">
            <p style="margin:0 0 8px;font-size:15px;color:#64748b;">Hello,</p>
            <p style="margin:0 0 20px;font-size:18px;font-weight:bold;color:#0f172a;">${name}</p>
            <p style="margin:0 0 24px;font-size:14px;color:#475569;line-height:1.6;">
              Your ticket status has been updated. Please save your <strong>Tracking ID</strong> to check your booking on our website.
            </p>

            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
              <tr>
                <td style="padding:16px;background:${colors.bg};border:2px solid ${colors.border};border-radius:10px;text-align:center;">
                  <p style="margin:0 0 6px;font-size:11px;font-weight:bold;color:#64748b;text-transform:uppercase;letter-spacing:1px;">Current status</p>
                  <p style="margin:0;font-size:26px;font-weight:bold;color:${colors.text};">${status}</p>
                </td>
              </tr>
            </table>

            <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffbeb;border:2px dashed #f59e0b;border-radius:10px;margin-bottom:20px;">
              <tr>
                <td style="padding:20px;text-align:center;">
                  <p style="margin:0 0 8px;font-size:11px;font-weight:bold;color:#92400e;text-transform:uppercase;letter-spacing:1px;">Your tracking ID</p>
                  <p style="margin:0;font-size:28px;font-weight:bold;color:#b45309;font-family:Consolas,Monaco,monospace;letter-spacing:2px;">${trackingId}</p>
                  <p style="margin:12px 0 0;font-size:12px;color:#78716c;">Use this ID on our website to view your ticket details.</p>
                </td>
              </tr>
            </table>

            <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;color:#475569;">
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-weight:bold;width:42%;">Passenger name</td>
                <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;">${name}</td>
              </tr>
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-weight:bold;">Booking reference</td>
                <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-family:monospace;">${ref}</td>
              </tr>
              <tr>
                <td style="padding:10px 0;font-weight:bold;">Route</td>
                <td style="padding:10px 0;">${route}</td>
              </tr>
            </table>

            <p style="margin:24px 0 0;font-size:12px;color:#94a3b8;line-height:1.5;text-align:center;">
              Thank you for choosing FLYAWAYS.<br/>This is an automated message — please do not reply with sensitive data.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function buildStatusEmailText(booking, newStatus) {
  const name = passengerName(booking);
  return `Hello ${name},

Your FLYAWAYS ticket status has been updated.

PASSENGER NAME: ${name}
CURRENT STATUS: ${newStatus}
TRACKING ID: ${booking.trackingId || "—"}

Use your Tracking ID on our website to view your booking.

Booking reference: ${booking.bookingReference || "—"}
Route: ${booking.fromCode || "—"} → ${booking.toCode || "—"}

Thank you,
FLYAWAYS — Air Ticket Company`;
}

function buildCreatedEmailHtml(booking) {
  const name = escapeHtml(passengerName(booking));
  const status = escapeHtml(booking.bookingStatus || "Booked");
  const trackingId = escapeHtml(booking.trackingId || "—");
  const ref = escapeHtml(booking.bookingReference || "—");
  const route = escapeHtml(
    `${booking.fromCode || "—"} → ${booking.toCode || "—"}`
  );
  const colors = statusColor(booking.bookingStatus || "Booked");

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 12px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
        <tr>
          <td style="background:#0f172a;padding:28px 24px;text-align:center;">
            <p style="margin:0;font-size:22px;font-weight:bold;color:#ffffff;letter-spacing:1px;">FLYAWAYS</p>
            <p style="margin:8px 0 0;font-size:12px;color:#fbbf24;">Air Ticket Company</p>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 24px;">
            <p style="margin:0 0 8px;font-size:15px;color:#64748b;">Hello,</p>
            <p style="margin:0 0 20px;font-size:18px;font-weight:bold;color:#0f172a;">${name}</p>
            <p style="margin:0 0 24px;font-size:14px;color:#475569;line-height:1.6;">
              Your ticket has been created successfully. Please save your <strong>Tracking ID</strong> to check your booking on our website.
            </p>

            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
              <tr>
                <td style="padding:16px;background:${colors.bg};border:2px solid ${colors.border};border-radius:10px;text-align:center;">
                  <p style="margin:0 0 6px;font-size:11px;font-weight:bold;color:#64748b;text-transform:uppercase;letter-spacing:1px;">Current status</p>
                  <p style="margin:0;font-size:26px;font-weight:bold;color:${colors.text};">${status}</p>
                </td>
              </tr>
            </table>

            <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffbeb;border:2px dashed #f59e0b;border-radius:10px;margin-bottom:20px;">
              <tr>
                <td style="padding:20px;text-align:center;">
                  <p style="margin:0 0 8px;font-size:11px;font-weight:bold;color:#92400e;text-transform:uppercase;letter-spacing:1px;">Your tracking ID</p>
                  <p style="margin:0;font-size:28px;font-weight:bold;color:#b45309;font-family:Consolas,Monaco,monospace;letter-spacing:2px;">${trackingId}</p>
                  <p style="margin:12px 0 0;font-size:12px;color:#78716c;">Use this ID on our website to view your ticket details.</p>
                </td>
              </tr>
            </table>

            <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;color:#475569;">
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-weight:bold;width:42%;">Passenger name</td>
                <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;">${name}</td>
              </tr>
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-weight:bold;">Booking reference</td>
                <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-family:monospace;">${ref}</td>
              </tr>
              <tr>
                <td style="padding:10px 0;font-weight:bold;">Route</td>
                <td style="padding:10px 0;">${route}</td>
              </tr>
            </table>

            <p style="margin:24px 0 0;font-size:12px;color:#94a3b8;line-height:1.5;text-align:center;">
              Thank you for choosing FLYAWAYS.<br/>This is an automated message — please do not reply with sensitive data.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function buildCreatedEmailText(booking) {
  const name = passengerName(booking);
  return `Hello ${name},

Your FLYAWAYS ticket has been created successfully.

PASSENGER NAME: ${name}
CURRENT STATUS: ${booking.bookingStatus || "Booked"}
TRACKING ID: ${booking.trackingId || "—"}

Use your Tracking ID on our website to view your booking.

Booking reference: ${booking.bookingReference || "—"}
Route: ${booking.fromCode || "—"} → ${booking.toCode || "—"}

Thank you,
FLYAWAYS — Air Ticket Company`;
}

/**
 * Send status-change email to the passenger (name, status, tracking ID).
 */
export async function sendBookingStatusEmail(booking, previousStatus, newStatus) {
  const { apiKey, fromEmail, fromName } = getEmailConfig();
  if (!isSendGridConfigured()) {
    return {
      sent: false,
      skipped: true,
      reason: "SendGrid not configured — add real SENDGRID_API_KEY and SENDGRID_FROM_EMAIL in .env",
    };
  }

  const to = String(booking.emailAddress || "").trim();
  if (!to || !to.includes("@")) {
    return { sent: false, skipped: true, reason: "Ticket has no client email — add email when creating ticket" };
  }

  if (previousStatus === newStatus) {
    return { sent: false, skipped: true, reason: "Status unchanged" };
  }

  sgMail.setApiKey(apiKey);

  const trackingId = booking.trackingId || "";
  const subject = `FLYAWAYS — ${trackingId} — Status: ${newStatus}`;

  try {
    await sgMail.send({
      to,
      from: { email: fromEmail, name: fromName },
      subject,
      text: buildStatusEmailText(booking, newStatus),
      html: buildStatusEmailHtml(booking, newStatus),
    });
    console.log(`📧 Email sent → ${to} | ${trackingId} | ${newStatus}`);
    return { sent: true, to };
  } catch (err) {
    const message = err.response?.body?.errors?.[0]?.message || err.message;
    console.error("SendGrid error:", message);
    return { sent: false, error: message };
  }
}

export async function sendBookingCreatedEmail(booking) {
  const { apiKey, fromEmail, fromName } = getEmailConfig();
  if (!isSendGridConfigured()) {
    return {
      sent: false,
      skipped: true,
      reason: "SendGrid not configured — add real SENDGRID_API_KEY and SENDGRID_FROM_EMAIL in .env",
    };
  }

  const to = String(booking.emailAddress || "").trim();
  if (!to || !to.includes("@")) {
    return { sent: false, skipped: true, reason: "Ticket has no client email — add email when creating ticket" };
  }

  sgMail.setApiKey(apiKey);

  const trackingId = booking.trackingId || "";
  const subject = `FLYAWAYS — ${trackingId} — Ticket Created`;

  try {
    await sgMail.send({
      to,
      from: { email: fromEmail, name: fromName },
      subject,
      text: buildCreatedEmailText(booking),
      html: buildCreatedEmailHtml(booking),
    });
    console.log(`📧 Ticket email sent → ${to} | ${trackingId}`);
    return { sent: true, to };
  } catch (err) {
    const message = err.response?.body?.errors?.[0]?.message || err.message;
    console.error("SendGrid error:", message);
    return { sent: false, error: message };
  }
}
