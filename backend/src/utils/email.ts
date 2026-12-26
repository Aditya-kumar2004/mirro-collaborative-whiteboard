import path from 'path'
import fs from 'fs'
import nodemailer, { Transporter } from 'nodemailer'

const LOGO_PATH = path.resolve(
  __dirname,
  '../../../frontend/public/images/mirro-logo.png'
)

let cachedTransporter: Transporter | null = null
let cachedLogoBuffer: Buffer | null = null

function getTransporter() {
  if (cachedTransporter) return cachedTransporter

  const host = process.env.SMTP_HOST
  const port = Number(process.env.SMTP_PORT) || 587
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASSWORD

  if (!host || !user || !pass) {
    return null
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    pool: true,
    maxConnections: 3,
    maxMessages: 100,
    auth: { user, pass },
  })

  return cachedTransporter
}

function getLogoAttachment() {
  if (!fs.existsSync(LOGO_PATH)) return []
  if (!cachedLogoBuffer) {
    cachedLogoBuffer = fs.readFileSync(LOGO_PATH)
  }
  return [
    {
      filename: 'mirro-logo.png',
      content: cachedLogoBuffer,
      cid: 'mirro-logo',
    },
  ]
}

interface EmailShellOptions {
  eyebrow: string
  heading: string
  preheader: string
  bodyHtml: string
}

function buildMirroEmailShell({
  eyebrow,
  heading,
  preheader,
  bodyHtml,
}: EmailShellOptions): string {
  const hasLogo = fs.existsSync(LOGO_PATH)
  const logoHtml = hasLogo
    ? `<img src="cid:mirro-logo" alt="Mirro" width="140" style="display:block; height:auto; max-width:140px; border:0;" />`
    : `<span style="font-family:Georgia,serif; font-size:26px; font-weight:700; color:#1F4D3A;">Mirro</span>`

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${heading}</title>
  </head>
  <body style="margin:0; padding:0; background-color:#FAF8F4; font-family:'Segoe UI', Arial, sans-serif; color:#222222;">
    <span style="display:none; max-height:0; overflow:hidden; opacity:0;">${preheader}</span>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FAF8F4; padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px; background-color:#FFFFFF; border:1px solid #E8E6E0; border-radius:16px; overflow:hidden;">
            <!-- Top Forest Accent Bar -->
            <tr>
              <td style="height:6px; background-color:#1F4D3A; font-size:0; line-height:0;">&nbsp;</td>
            </tr>

            <!-- Header with Official Logo -->
            <tr>
              <td style="padding:28px 32px 18px; border-bottom:1px solid #F0EEE9;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td align="left" valign="middle">${logoHtml}</td>
                    <td align="right" valign="middle">
                      <span style="display:inline-block; font-size:11px; font-weight:700; letter-spacing:1.4px; text-transform:uppercase; color:#B5563A;">
                        ${eyebrow}
                      </span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Main Content -->
            <tr>
              <td style="padding:30px 32px;">
                <h1 style="margin:0 0 8px; font-family:Georgia, 'Times New Roman', serif; font-size:26px; line-height:1.25; font-weight:700; color:#222222;">
                  ${heading}
                </h1>
                <div style="width:44px; height:3px; background-color:#B5563A; border-radius:2px; margin:0 0 20px;"></div>
                ${bodyHtml}
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:22px 32px; background-color:#0E3724; color:#DCE9D9;">
                <p style="margin:0 0 4px; font-family:Georgia, serif; font-size:14px; font-weight:700; color:#FFFFFF;">
                  Mirro &mdash; Think Together. Build Better.
                </p>
                <p style="margin:0; font-size:12px; line-height:1.5; color:#B8D0BA;">
                  Realtime Collaborative Whiteboard with AI Facilitator<br/>
                  Questions? Reach us at <a href="mailto:support@mirro.app" style="color:#FFFFFF; text-decoration:underline;">support@mirro.app</a>
                </p>
                <p style="margin:12px 0 0; font-size:11px; color:#8FB194;">
                  &copy; 2026 Mirro. All rights reserved.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

async function sendEmail(to: string, subject: string, html: string, logNote: string) {
  const transporter = getTransporter()

  if (!transporter) {
    console.log('------------------------------------------------')
    console.log(`📧 [DEV EMAIL] To: ${to}`)
    console.log(`   Subject: ${subject}`)
    console.log(`   ${logNote}`)
    console.log('   (Set SMTP_* in backend/.env to send real emails)')
    console.log('------------------------------------------------')
    return
  }

  await transporter.sendMail({
    from: `"Mirro" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
    attachments: getLogoAttachment(),
  })
}

// 1. Newsletter / Footer Subscribe Greeting Email
export async function sendSubscribeWelcomeEmail(to: string) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173'
  const subject = 'Welcome to Mirro updates — thanks for subscribing!'
  const bodyHtml = `
    <p style="margin:0 0 16px; font-size:15px; line-height:1.65; color:#3F3F3A;">
      Hello there,
    </p>
    <p style="margin:0 0 16px; font-size:15px; line-height:1.65; color:#3F3F3A;">
      Thank you for subscribing to <strong>Mirro</strong>! You&rsquo;re officially on the list to receive thoughtful updates as we ship new collaborative tools and AI Facilitator improvements.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F3F6F1; border:1px solid #DCE5D8; border-radius:12px; margin:20px 0;">
      <tr>
        <td style="padding:18px 20px;">
          <p style="margin:0 0 10px; font-size:12px; font-weight:700; letter-spacing:1.1px; text-transform:uppercase; color:#1F4D3A;">
            What to expect in your inbox
          </p>
          <p style="margin:0 0 8px; font-size:14px; line-height:1.55; color:#2C2C29;">
            &bull;&nbsp; <strong>Product releases</strong> &mdash; new whiteboard tools, templates, and offline sync improvements.
          </p>
          <p style="margin:0 0 8px; font-size:14px; line-height:1.55; color:#2C2C29;">
            &bull;&nbsp; <strong>AI Facilitator updates</strong> &mdash; smarter clustering, text-to-diagram, and summarization tips.
          </p>
          <p style="margin:0; font-size:14px; line-height:1.55; color:#2C2C29;">
            &bull;&nbsp; <strong>Zero noise</strong> &mdash; only meaningful updates, never spam.
          </p>
        </td>
      </tr>
    </table>

    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 8px;">
      <tr>
        <td style="border-radius:8px; background-color:#1F4D3A;">
          <a href="${frontendUrl}" style="display:inline-block; padding:12px 24px; font-size:14.5px; font-weight:600; color:#FAF8F4; text-decoration:none;">
            Explore Mirro &rarr;
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:18px 0 0; font-size:13px; color:#6B6B65;">
      Warm regards,<br/>
      <strong style="color:#222222;">The Mirro Team</strong>
    </p>
  `

  const html = buildMirroEmailShell({
    eyebrow: 'Welcome',
    heading: "You're in the loop!",
    preheader: 'Thanks for subscribing to Mirro product updates and new features.',
    bodyHtml,
  })

  await sendEmail(to, subject, html, 'Subscribe welcome greeting email ready.')
}

// 2 & 3. Verification OTP & Forgot Password Reset OTP Emails
export async function sendOtpEmail(
  to: string,
  otp: string,
  purpose: 'verify_email' | 'reset_password'
) {
  const isVerify = purpose === 'verify_email'
  const subject = isVerify
    ? 'Mirro — Verify your email address'
    : 'Mirro — Password reset verification code'

  const heading = isVerify
    ? 'Verify your email address'
    : 'Reset your Mirro password'

  const eyebrow = isVerify ? 'Email Verification' : 'Account Recovery'

  const intro = isVerify
    ? 'You&rsquo;re almost ready to start collaborating on <strong>Mirro</strong>. Enter the 6-digit verification code below to confirm your email and activate your account.'
    : 'We received a request to reset the password for your <strong>Mirro</strong> account. Use the 6-digit verification code below to continue.'

  const bodyHtml = `
    <p style="margin:0 0 20px; font-size:15px; line-height:1.65; color:#3F3F3A;">
      ${intro}
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#EFF4EC; border:1px solid #C9D8C5; border-radius:12px; margin:18px 0 22px;">
      <tr>
        <td align="center" style="padding:20px 16px;">
          <p style="margin:0 0 8px; font-size:11px; font-weight:700; letter-spacing:1.4px; text-transform:uppercase; color:#1F4D3A;">
            Your 6-Digit Code
          </p>
          <p style="margin:0; font-family:'Courier New', monospace; font-size:34px; font-weight:700; letter-spacing:10px; color:#1F4D3A;">
            ${otp}
          </p>
        </td>
      </tr>
    </table>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FCF5F2; border-left:3px solid #B5563A; border-radius:6px; margin:0 0 18px;">
      <tr>
        <td style="padding:12px 16px; font-size:13px; line-height:1.55; color:#5B3326;">
          <strong>Security note:</strong> This code expires in <strong>10 minutes</strong>, can only be used once, and allows up to <strong>3 attempts</strong>. Never share this code with anyone.
        </td>
      </tr>
    </table>

    <p style="margin:0; font-size:13px; line-height:1.55; color:#6B6B65;">
      If you did not request this email, no action is needed &mdash; your account remains safe.
    </p>
  `

  const html = buildMirroEmailShell({
    eyebrow,
    heading,
    preheader: `Your Mirro verification code is ${otp}. Expires in 10 minutes.`,
    bodyHtml,
  })

  await sendEmail(to, subject, html, `OTP (${purpose}): ${otp}`)
}

// 4. Account Created Successfully Welcome Email (sent right after OTP verification)
export async function sendAccountWelcomeEmail(to: string, firstName: string) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173'
  const safeName = firstName.trim() || 'there'
  const subject = `Welcome to Mirro, ${safeName}! Your account is ready`

  const bodyHtml = `
    <p style="margin:0 0 16px; font-size:15px; line-height:1.65; color:#3F3F3A;">
      Hi <strong>${safeName}</strong>,
    </p>
    <p style="margin:0 0 18px; font-size:15px; line-height:1.65; color:#3F3F3A;">
      Your email has been verified and your <strong>Mirro</strong> account is officially active. Welcome to a calmer, smarter way to think together and build better.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F3F6F1; border:1px solid #DCE5D8; border-radius:12px; margin:18px 0 22px;">
      <tr>
        <td style="padding:18px 20px;">
          <p style="margin:0 0 12px; font-size:12px; font-weight:700; letter-spacing:1.1px; text-transform:uppercase; color:#1F4D3A;">
            Three simple steps to get started
          </p>
          <p style="margin:0 0 8px; font-size:14px; line-height:1.55; color:#2C2C29;">
            <strong>1.</strong> Create your first workspace for a project or team.
          </p>
          <p style="margin:0 0 8px; font-size:14px; line-height:1.55; color:#2C2C29;">
            <strong>2.</strong> Invite teammates and assign roles (Owner, Editor, Commenter, or Viewer).
          </p>
          <p style="margin:0; font-size:14px; line-height:1.55; color:#2C2C29;">
            <strong>3.</strong> Brainstorm in real time and let the <strong>AI Facilitator</strong> cluster notes, generate diagrams, and summarize boards.
          </p>
        </td>
      </tr>
    </table>

    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:22px 0 10px;">
      <tr>
        <td style="border-radius:8px; background-color:#1F4D3A;">
          <a href="${frontendUrl}/login" style="display:inline-block; padding:12px 26px; font-size:14.5px; font-weight:600; color:#FAF8F4; text-decoration:none;">
            Log In to Mirro &rarr;
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:18px 0 0; font-size:13px; color:#6B6B65;">
      Happy collaborating,<br/>
      <strong style="color:#222222;">The Mirro Team</strong>
    </p>
  `

  const html = buildMirroEmailShell({
    eyebrow: 'Account Active',
    heading: `Welcome to Mirro, ${safeName}!`,
    preheader: 'Your Mirro account is verified and ready to use.',
    bodyHtml,
  })

  await sendEmail(to, subject, html, `Account created welcome email for ${safeName}.`)
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// 5. Workspace Invitation Email (inspired by clean centered SaaS invite layout)
export async function sendWorkspaceInvitationEmail(params: {
  to: string
  inviterName: string
  inviterEmail: string
  workspaceName: string
  role: string
  token: string
}) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173'
  const acceptUrl = `${frontendUrl}/invitations/${encodeURIComponent(params.token)}`
  const safeInviter = escapeHtml(params.inviterName || 'A teammate')
  const safeInviterEmail = escapeHtml(params.inviterEmail)
  const safeWorkspace = escapeHtml(params.workspaceName)
  const roleLabel =
    params.role.charAt(0).toUpperCase() + params.role.slice(1).toLowerCase()

  const subject = `${params.inviterName} is waiting for you to accept your Mirro invite`

  const bodyHtml = `
    <div style="text-align:center; padding:8px 0 6px;">
      <p style="margin:0 0 18px; font-size:15.5px; line-height:1.6; color:#3F3F3A;">
        <strong style="color:#222222;">${safeInviter}</strong>
        <span style="color:#6B6B65;">(${safeInviterEmail})</span>
        invited you to collaborate in <strong style="color:#222222;">${safeWorkspace}</strong>
        as <strong style="color:#1F4D3A;">${escapeHtml(roleLabel)}</strong>.
      </p>

      <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:22px auto 12px;">
        <tr>
          <td style="border-radius:8px; background-color:#1F4D3A;">
            <a href="${acceptUrl}" style="display:inline-block; padding:13px 30px; font-size:14.5px; font-weight:600; color:#FAF8F4; text-decoration:none; letter-spacing:0.2px;">
              Accept invite
            </a>
          </td>
        </tr>
      </table>

      <p style="margin:10px 0 0; font-size:12px; color:#7A7A72;">
        This invitation expires in <strong>7 days</strong>.
      </p>
    </div>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:28px 0 18px; border-top:1px solid #E8E6E0;">
      <tr>
        <td style="padding-top:22px;">
          <p style="margin:0 0 14px; font-size:15px; font-weight:700; color:#222222;">
            Why use Mirro?
          </p>

          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td width="30" valign="top" style="padding:4px 0 12px; font-size:15px; color:#1F4D3A;">&#10003;</td>
              <td style="padding:4px 0 12px; font-size:14px; line-height:1.5; color:#3F3F3A;">
                Organize all your ideas, sticky notes, and diagrams in one infinite canvas
              </td>
            </tr>
            <tr>
              <td width="30" valign="top" style="padding:4px 0 12px; font-size:15px; color:#1F4D3A;">&#9675;</td>
              <td style="padding:4px 0 12px; font-size:14px; line-height:1.5; color:#3F3F3A;">
                Collaborate live with your team using real-time cursors and shared boards
              </td>
            </tr>
            <tr>
              <td width="30" valign="top" style="padding:4px 0 4px; font-size:15px; color:#B5563A;">&#10022;</td>
              <td style="padding:4px 0 4px; font-size:14px; line-height:1.5; color:#3F3F3A;">
                Let the AI Facilitator cluster ideas, build diagrams, and summarize sessions
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <p style="margin:18px 0 0; font-size:12px; line-height:1.5; color:#7A7A72; word-break:break-all;">
      Button not working? Copy and open this link in your browser:<br/>
      <a href="${acceptUrl}" style="color:#1F4D3A; text-decoration:underline;">${acceptUrl}</a>
    </p>
  `

  const html = buildMirroEmailShell({
    eyebrow: 'Workspace Invitation',
    heading: `Join ${safeWorkspace}`,
    preheader: `${params.inviterName} invited you to join ${params.workspaceName} on Mirro as ${roleLabel}.`,
    bodyHtml,
  })

  await sendEmail(params.to, subject, html, `Workspace invite to ${params.workspaceName} (${roleLabel})`)
}
