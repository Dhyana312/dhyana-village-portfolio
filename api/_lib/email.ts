import { Resend } from 'resend';

export type EmailDeliveryStatus = 'sent' | 'failed';

export interface EmailSendResult {
  status: EmailDeliveryStatus;
  providerId: string | null;
  error: string | null;
}

export interface EmailPayloadInput {
  visitorName: string;
  visitorEmail: string;
  subject: string;
  message: string;
  receivedAtIso: string;
}

export interface EmailServiceOverrides {
  resendClient?: {
    emails: {
      send: (payload: {
        from: string;
        to: string[];
        replyTo?: string;
        subject: string;
        html: string;
        text: string;
      }) => Promise<{ data: { id: string } | null; error: { message: string } | null }>;
    };
  };
  apiKey?: string;
  emailFrom?: string;
  ownerEmail?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getEmailConfig(overrides?: EmailServiceOverrides) {
  const apiKey = overrides?.apiKey ?? process.env.RESEND_API_KEY ?? '';
  const emailFrom = (overrides?.emailFrom ?? process.env.EMAIL_FROM ?? '').trim();
  const ownerEmail = (
    overrides?.ownerEmail ??
    process.env.OWNER_EMAIL ??
    'dhyanadave312@gmail.com'
  ).trim();

  return { apiKey, emailFrom, ownerEmail };
}

function formatReadableTimestamp(iso: string): string {
  try {
    const dt = new Date(iso);
    const ist = new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Kolkata',
    }).format(dt);
    return `${ist} IST (${iso})`;
  } catch {
    return iso;
  }
}

async function sendViaResend(
  params: {
    to: string[];
    replyTo?: string;
    subject: string;
    html: string;
    text: string;
  },
  overrides?: EmailServiceOverrides
): Promise<EmailSendResult> {
  const { apiKey, emailFrom } = getEmailConfig(overrides);

  if (!overrides?.resendClient && !apiKey) {
    return {
      status: 'failed',
      providerId: null,
      error: 'RESEND_API_KEY is not configured in environment variables.',
    };
  }

  if (!emailFrom) {
    return {
      status: 'failed',
      providerId: null,
      error: 'EMAIL_FROM (verified Resend sender address) is not configured.',
    };
  }

  try {
    const client = overrides?.resendClient ?? new Resend(apiKey);
    const { data, error } = await client.emails.send({
      from: emailFrom,
      to: params.to,
      replyTo: params.replyTo,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });

    if (error) {
      return {
        status: 'failed',
        providerId: null,
        error: error.message || 'Resend rejected the email request.',
      };
    }

    if (!data?.id) {
      return {
        status: 'failed',
        providerId: null,
        error: 'Resend did not return a confirmed message ID.',
      };
    }

    return {
      status: 'sent',
      providerId: data.id,
      error: null,
    };
  } catch (err) {
    return {
      status: 'failed',
      providerId: null,
      error: err instanceof Error ? err.message : 'Unexpected Resend transport error.',
    };
  }
}

export async function sendOwnerNotificationEmail(
  input: EmailPayloadInput,
  overrides?: EmailServiceOverrides
): Promise<EmailSendResult> {
  const { ownerEmail } = getEmailConfig(overrides);
  const formattedTime = formatReadableTimestamp(input.receivedAtIso);
  const displaySubject = input.subject.trim() || '(No subject provided)';

  const emailSubject = `New Portfolio Message – ${input.visitorName}`;

  const text = [
    `New Portfolio Message from ${input.visitorName}`,
    '',
    `Name: ${input.visitorName}`,
    `Email: ${input.visitorEmail}`,
    `Subject: ${displaySubject}`,
    `Received: ${formattedTime}`,
    '',
    'Message:',
    input.message,
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; background: #FFF2D5; padding: 24px; color: #493323;">
      <div style="max-width: 600px; margin: 0 auto; background: #FFFDF7; border: 3px solid #493323; padding: 20px;">
        <h2 style="margin: 0 0 12px; color: #493323;">🌸 New Portfolio Message</h2>
        <p style="margin: 4px 0;"><strong>Visitor Name:</strong> ${escapeHtml(input.visitorName)}</p>
        <p style="margin: 4px 0;"><strong>Visitor Email:</strong> <a href="mailto:${escapeHtml(input.visitorEmail)}">${escapeHtml(input.visitorEmail)}</a></p>
        <p style="margin: 4px 0;"><strong>Subject:</strong> ${escapeHtml(displaySubject)}</p>
        <p style="margin: 4px 0 16px;"><strong>Received At:</strong> ${escapeHtml(formattedTime)}</p>
        <div style="background: #FFF2D5; border: 2px solid #493323; padding: 14px; white-space: pre-wrap;">${escapeHtml(input.message)}</div>
      </div>
    </div>
  `;

  return sendViaResend(
    {
      to: [ownerEmail],
      replyTo: input.visitorEmail,
      subject: emailSubject,
      html,
      text,
    },
    overrides
  );
}

export async function sendVisitorAcknowledgementEmail(
  input: Pick<EmailPayloadInput, 'visitorName' | 'visitorEmail'>,
  overrides?: EmailServiceOverrides
): Promise<EmailSendResult> {
  const { ownerEmail } = getEmailConfig(overrides);
  const safeName = escapeHtml(input.visitorName);

  const text = [
    `Hi ${input.visitorName},`,
    '',
    'Thank you for visiting my portfolio and contacting me!',
    '',
    'Your message has been successfully received. I appreciate you taking the time to reach out.',
    '',
    "I'll review your message and get back to you soon.",
    '',
    'Best regards,',
    'Dhyana Dave 🌸',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; background: #FFF2D5; padding: 24px; color: #493323;">
      <div style="max-width: 560px; margin: 0 auto; background: #FFFDF7; border: 3px solid #493323; padding: 22px;">
        <p style="margin-top: 0;">Hi ${safeName},</p>
        <p>Thank you for visiting my portfolio and contacting me!</p>
        <p>Your message has been successfully received. I appreciate you taking the time to reach out.</p>
        <p>I'll review your message and get back to you soon.</p>
        <p style="margin-bottom: 0;">Best regards,<br /><strong>Dhyana Dave 🌸</strong></p>
      </div>
    </div>
  `;

  return sendViaResend(
    {
      to: [input.visitorEmail],
      replyTo: ownerEmail,
      subject: 'Thank You for Contacting Dhyana!',
      html,
      text,
    },
    overrides
  );
}
