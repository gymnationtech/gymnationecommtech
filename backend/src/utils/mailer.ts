import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';

export const isSmtpConfigured = (): boolean => {
  return Boolean(
    env.SMTP_USER &&
      env.SMTP_PASS &&
      !env.SMTP_USER.includes('dummy') &&
      !env.SMTP_PASS.includes('dummy')
  );
};

export const sendPasswordResetOtpEmail = async (
  toEmail: string,
  customerName: string,
  otp: string
): Promise<{ sentViaSmtp: boolean }> => {
  if (!isSmtpConfigured()) {
    logger.info({ toEmail, otp }, '[DEV] SMTP not configured — Password Reset OTP logged');
    return { sentViaSmtp: false };
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: toEmail,
    subject: 'GymNation Password Reset OTP',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; border: 1px solid #e5e7eb; padding: 24px; background: #ffffff; color: #111827;">
        <h2 style="margin: 0 0 8px; color: #7A1F25; letter-spacing: 1px;">GYMNATION — THE FITNESS HUB</h2>
        <p style="margin: 0 0 16px; font-size: 14px; color: #4b5563;">Hi ${customerName},</p>
        <p style="margin: 0 0 16px; font-size: 14px;">Use the 6-digit OTP below to reset your GymNation account password. This OTP is valid for <strong>10 minutes</strong>.</p>
        <div style="background: #f9fafb; border: 1px dashed #9ca3af; padding: 14px; text-align: center; font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #111827; margin-bottom: 16px;">
          ${otp}
        </div>
        <p style="margin: 0; font-size: 12px; color: #6b7280;">If you did not request a password reset, you can safely ignore this email.</p>
      </div>
    `,
  });

  return { sentViaSmtp: true };
};
