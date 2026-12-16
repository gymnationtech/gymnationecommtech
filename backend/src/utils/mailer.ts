import axios from 'axios';
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';

export const isSmtpConfigured = (): boolean => {
  return Boolean(
    env.EMAIL_WEBHOOK_URL ||
      env.BREVO_API_KEY ||
      env.RESEND_API_KEY ||
      (env.SMTP_USER &&
        env.SMTP_PASS &&
        !env.SMTP_USER.includes('dummy') &&
        !env.SMTP_PASS.includes('dummy'))
  );
};

const parseFromHeader = (rawFrom: string): { name: string; email: string } => {
  const match = rawFrom.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (match) {
    return { name: match[1].trim() || 'GymNation', email: match[2].trim() };
  }
  return { name: 'GymNation', email: rawFrom.trim() || env.SMTP_USER || 'info@gymnation.in' };
};

export const sendPasswordResetOtpEmail = async (
  toEmail: string,
  customerName: string,
  otp: string
): Promise<{ sentViaSmtp: boolean }> => {
  if (!isSmtpConfigured()) {
    logger.info({ toEmail, otp }, '[DEV] Email provider not configured — Password Reset OTP logged');
    return { sentViaSmtp: false };
  }

  const subject = 'GymNation – Password reset code';
  const text = [
    `Hi ${customerName || 'there'},`,
    '',
    `Your verification code to reset your GymNation password is: ${otp}`,
    '',
    'Please enter this code on the website within 10 minutes.',
    'If you did not request a password reset, you can ignore this email.',
    '',
    'Thanks,',
    'Team GymNation',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.6; color: #1f2937;">
      <p style="margin: 0 0 12px;">Hi ${customerName || 'there'},</p>
      <p style="margin: 0 0 12px;">
        Use this verification code to reset your GymNation account password:
        <strong style="font-size: 16px; color: #111827;">${otp}</strong>
      </p>
      <p style="margin: 0 0 12px;">This code is valid for 10 minutes. Please do not share it with anyone.</p>
      <p style="margin: 0 0 16px; color: #4b5563;">If you did not request a password reset, you can safely ignore this email.</p>
      <p style="margin: 0; color: #374151;">Thanks,<br />Team GymNation</p>
    </div>
  `;

  // 1. Google Apps Script / Custom HTTPS Email Webhook (port 443 — never blocked on Render Free tier)
  if (env.EMAIL_WEBHOOK_URL) {
    await axios.post(
      env.EMAIL_WEBHOOK_URL,
      {
        secret: env.EMAIL_WEBHOOK_SECRET || undefined,
        to: toEmail,
        subject,
        text,
        html,
        fromName: parseFromHeader(env.SMTP_FROM).name,
      },
      { timeout: 12000 }
    );
    return { sentViaSmtp: true };
  }

  // 2. Brevo HTTP Transactional API (port 443 — works on Render Free tier with single-sender Gmail)
  if (env.BREVO_API_KEY) {
    const sender = parseFromHeader(env.SMTP_FROM);
    await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      {
        sender: { name: sender.name, email: env.SMTP_USER || sender.email },
        to: [{ email: toEmail, name: customerName }],
        subject,
        textContent: text,
        htmlContent: html,
      },
      {
        headers: {
          'api-key': env.BREVO_API_KEY,
          'Content-Type': 'application/json',
        },
        timeout: 12000,
      }
    );
    return { sentViaSmtp: true };
  }

  // 3. Resend HTTP API (port 443)
  if (env.RESEND_API_KEY) {
    await axios.post(
      'https://api.resend.com/emails',
      {
        from: env.SMTP_FROM,
        to: [toEmail],
        subject,
        text,
        html,
      },
      {
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        timeout: 12000,
      }
    );
    return { sentViaSmtp: true };
  }

  // 4. Direct SMTP Fallback with fail-fast timeouts (prevents 120s hangs if hosting blocks ports 465/587)
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: toEmail,
    subject,
    text,
    html,
  });

  return { sentViaSmtp: true };
};
