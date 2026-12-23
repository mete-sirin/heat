// Email apps ignore most modern CSS, so the layout is tables with inline styles.
// The colours match the light theme in client/src/index.css.
const FONT = "'Google Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";

function buildBaseEmailHtml({
  preheader,
  heading,
  intro,
  actionLabel,
  actionUrl,
  tokenLabel,
  rawToken,
  expiryNote,
  footerNote,
  logoUrl,
}) {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light" />
    <title>${heading}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#FAFAFA;color:#27282B;font-family:${FONT};-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%;">
    <!-- Preheader -->
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
      ${preheader}
    </div>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#FAFAFA" style="background-color:#FAFAFA;">
      <tr>
        <td align="center" style="padding:32px 16px 40px 16px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;">
            <!-- Logo -->
            <tr>
              <td style="padding:0 8px 24px 8px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td valign="middle">
                      <img src="${logoUrl}" alt="" width="40" height="40" style="display:block;width:40px;height:40px;border:0;" />
                    </td>
                    <td valign="middle" style="padding-left:12px;font-family:${FONT};font-size:20px;font-weight:600;letter-spacing:-0.3px;color:#27282B;">
                      HEAT
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Card -->
            <tr>
              <td bgcolor="#FFFFFF" style="padding:32px 24px;background-color:#FFFFFF;border:1px solid #E6E6E8;border-radius:28px;font-family:${FONT};">
                <h1 style="margin:0 0 12px 0;font-size:28px;font-weight:500;line-height:1.2;letter-spacing:-0.6px;color:#27282B;">
                  ${heading}
                </h1>
                <p style="margin:0 0 28px 0;font-size:16px;line-height:1.6;color:#54565B;">
                  ${intro}
                </p>

                <!-- Button -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:12px;">
                  <tr>
                    <td align="center" bgcolor="#27282B" style="background-color:#27282B;border-radius:28px;">
                      <a
                        href="${actionUrl}"
                        target="_blank"
                        rel="noopener noreferrer"
                        style="display:block;padding:16px 24px;font-family:${FONT};font-size:16px;font-weight:600;line-height:24px;color:#FFFFFF;text-align:center;text-decoration:none;border-radius:28px;"
                      >
                        ${actionLabel}
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 32px 0;font-size:14px;line-height:1.5;text-align:center;color:#64666B;">
                  ${expiryNote}
                </p>

                <!-- Fallback link and token -->
                <p style="margin:0 0 4px 0;font-size:14px;line-height:1.5;color:#54565B;">
                  Button not working? Paste this link into your browser:
                </p>
                <p style="margin:0 0 20px 0;font-size:14px;line-height:1.5;word-break:break-all;">
                  <a href="${actionUrl}" style="color:#1967D2;text-decoration:underline;">${actionUrl}</a>
                </p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td bgcolor="#F1F1F2" style="padding:14px 18px;background-color:#F1F1F2;border-radius:18px;">
                      <div style="margin-bottom:4px;font-family:${FONT};font-size:14px;line-height:1.5;color:#54565B;">
                        ${tokenLabel}
                      </div>
                      <div style="font-family:${MONO};font-size:13px;line-height:1.5;word-break:break-all;color:#27282B;">
                        ${rawToken}
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:24px 8px 0 8px;font-family:${FONT};font-size:14px;line-height:1.6;color:#64666B;">
                ${footerNote}<br />
                &copy; 2026 HEAT &middot; Mete &#350;irin
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function getSignUpVerificationTemplate({ verifyLink, rawToken, logoUrl = "cid:heat_logo" }) {
  const html = buildBaseEmailHtml({
    preheader: "One tap and your HEAT account is ready.",
    heading: "Confirm your email address",
    intro:
      "Welcome to HEAT. Confirm your address to start tracking your monthly budget, spendings and subscriptions.",
    actionLabel: "Verify email address",
    actionUrl: verifyLink,
    tokenLabel: "Verification token",
    rawToken,
    expiryNote: "This verification link expires in 24 hours.",
    footerNote: "If you did not create a HEAT account, you can safely disregard this message.",
    logoUrl,
  });

  const text = [
    "HEAT — Confirm your email address",
    "",
    "Welcome to HEAT. Confirm your email address to activate your account:",
    verifyLink,
    "",
    `Manual verification token: ${rawToken}`,
    "",
    "This link expires in 24 hours.",
  ].join("\n");

  return { html, text };
}

export function getPasswordResetTemplate({ resetLink, resetToken, logoUrl = "cid:heat_logo" }) {
  const html = buildBaseEmailHtml({
    preheader: "Reset your HEAT account password.",
    heading: "Reset your password",
    intro:
      "We received a request to reset the password for your HEAT account. Choose a new one to get back in.",
    actionLabel: "Choose a new password",
    actionUrl: resetLink,
    tokenLabel: "Reset token",
    rawToken: resetToken,
    expiryNote: "This password reset link expires in 30 minutes.",
    footerNote:
      "If you did not request a password reset, no changes have been made to your account.",
    logoUrl,
  });

  const text = [
    "HEAT — Reset your password",
    "",
    "Use the link below to choose a new password for your HEAT account:",
    resetLink,
    "",
    `Manual reset token: ${resetToken}`,
    "",
    "This link expires in 30 minutes.",
  ].join("\n");

  return { html, text };
}
