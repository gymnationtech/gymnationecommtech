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
  return { name: 'GymNation', email: rawFrom.trim() || env.SMTP_USER || 'gymnationsurat09@gmail.com' };
};

const escapeHtml = (str: string): string =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatInr = (paise: number): string =>
  `₹${Math.round((paise || 0) / 100).toLocaleString('en-IN')}`;

interface DeliverEmailPayload {
  toEmail: string;
  toName?: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Shared transactional email sender: HTTPS transports (port 443) first, SMTP fallback.
 */
const deliverEmail = async (payload: DeliverEmailPayload): Promise<{ sentViaSmtp: boolean }> => {
  if (!isSmtpConfigured()) {
    logger.info({ toEmail: payload.toEmail, subject: payload.subject }, '[DEV] Email provider not configured — skipped send');
    return { sentViaSmtp: false };
  }

  const sender = parseFromHeader(env.SMTP_FROM);

  // 1. Custom HTTPS Email Webhook
  if (env.EMAIL_WEBHOOK_URL) {
    await axios.post(
      env.EMAIL_WEBHOOK_URL,
      {
        secret: env.EMAIL_WEBHOOK_SECRET || undefined,
        to: payload.toEmail,
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
        fromName: sender.name,
      },
      { timeout: 12000 }
    );
    return { sentViaSmtp: true };
  }

  // 2. Brevo HTTP Transactional API (port 443)
  if (env.BREVO_API_KEY) {
    await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      {
        sender: { name: sender.name, email: env.SMTP_USER || sender.email },
        to: [{ email: payload.toEmail, name: payload.toName || payload.toEmail }],
        subject: payload.subject,
        textContent: payload.text,
        htmlContent: payload.html,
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
        to: [payload.toEmail],
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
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

  // 4. Direct SMTP Fallback with fail-fast timeouts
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
    to: payload.toEmail,
    subject: payload.subject,
    text: payload.text,
    html: payload.html,
  });

  return { sentViaSmtp: true };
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

  const safeName = escapeHtml(customerName || 'there');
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
      <p style="margin: 0 0 12px;">Hi ${safeName},</p>
      <p style="margin: 0 0 12px;">
        Use this verification code to reset your GymNation account password:
        <strong style="font-size: 16px; color: #111827;">${escapeHtml(otp)}</strong>
      </p>
      <p style="margin: 0 0 12px;">This code is valid for 10 minutes. Please do not share it with anyone.</p>
      <p style="margin: 0 0 16px; color: #4b5563;">If you did not request a password reset, you can safely ignore this email.</p>
      <p style="margin: 0; color: #374151;">Thanks,<br />Team GymNation</p>
    </div>
  `;

  return deliverEmail({
    toEmail,
    toName: customerName,
    subject,
    text,
    html,
  });
};

export interface OrderConfirmationEmailParams {
  toEmail: string;
  customerName: string;
  orderNumber: string;
  paymentMethod: string;
  subtotalPaise: number;
  discountPaise: number;
  shippingFeePaise: number;
  totalPaise: number;
  items: Array<{ name: string; qty: number; pricePaise: number }>;
}

export const sendOrderConfirmationEmail = async (
  params: OrderConfirmationEmailParams
): Promise<void> => {
  if (!params.toEmail || !isSmtpConfigured()) return;

  const baseUrl = env.FRONTEND_URL.replace(/\/+$/, '');
  const trackOrderUrl = `${baseUrl}/track-order?order=${encodeURIComponent(params.orderNumber)}`;
  const safeName = escapeHtml(params.customerName || 'Athlete');
  const safeOrderNo = escapeHtml(params.orderNumber);

  const itemsText = params.items
    .map((it) => `- ${it.name} x ${it.qty} (${formatInr(it.pricePaise * it.qty)})`)
    .join('\n');

  const itemsHtml = params.items
    .map(
      (it) => `
      <tr>
        <td style="padding: 8px 0; border-bottom: 1px solid #e5e7eb; color: #111827;">
          ${escapeHtml(it.name)} <span style="color: #6b7280;">&times; ${it.qty}</span>
        </td>
        <td style="padding: 8px 0; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 600; color: #111827;">
          ${formatInr(it.pricePaise * it.qty)}
        </td>
      </tr>`
    )
    .join('');

  const deliveryLabel = params.shippingFeePaise === 0 ? 'FREE' : formatInr(params.shippingFeePaise);
  const subject = `Order confirmed: ${params.orderNumber} – GymNation`;

  const text = [
    `Hi ${params.customerName || 'Athlete'},`,
    '',
    `Thank you for your order with GymNation! Your order ${params.orderNumber} has been confirmed.`,
    '',
    'Order Summary:',
    itemsText,
    '',
    `Subtotal: ${formatInr(params.subtotalPaise)}`,
    ...(params.discountPaise > 0 ? [`Discount: -${formatInr(params.discountPaise)}`] : []),
    `Delivery (Pan-India): ${deliveryLabel}`,
    `Total (${params.paymentMethod}): ${formatInr(params.totalPaise)}`,
    '',
    `Track your order anytime here: ${trackOrderUrl}`,
    '',
    'We will send your courier AWB tracking details as soon as your parcel is dispatched from our Surat hub.',
    '',
    'Thanks,',
    'Team GymNation, Surat',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 560px; margin: 0 auto; font-size: 14px; line-height: 1.6; color: #1f2937;">
      <p style="margin: 0 0 12px;">Hi ${safeName},</p>
      <p style="margin: 0 0 16px;">
        Thank you for shopping with <strong>GymNation</strong>. Your order <strong>${safeOrderNo}</strong> has been confirmed!
      </p>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 13px;">
        <thead>
          <tr>
            <th style="text-align: left; padding-bottom: 8px; border-bottom: 2px solid #841716; color: #841716;">Item</th>
            <th style="text-align: right; padding-bottom: 8px; border-bottom: 2px solid #841716; color: #841716;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>

      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px 14px; font-size: 13px; margin-bottom: 18px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
          <span>Subtotal:</span>
          <strong>${formatInr(params.subtotalPaise)}</strong>
        </div>
        ${
          params.discountPaise > 0
            ? `<div style="display: flex; justify-content: space-between; margin-bottom: 4px; color: #15803d;">
                <span>Discount:</span>
                <strong>-${formatInr(params.discountPaise)}</strong>
              </div>`
            : ''
        }
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
          <span>Delivery (Pan-India):</span>
          <strong style="color: #15803d;">${deliveryLabel}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; border-top: 1px solid #cbd5e1; padding-top: 6px; font-size: 14px;">
          <span>Total (${escapeHtml(params.paymentMethod)}):</span>
          <strong style="color: #841716;">${formatInr(params.totalPaise)}</strong>
        </div>
      </div>

      <p style="margin: 0 0 18px;">
        <a href="${trackOrderUrl}" style="display: inline-block; background: #841716; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-weight: 700; font-size: 13px;">
          Track Your Order
        </a>
      </p>

      <p style="margin: 0 0 16px; color: #4b5563; font-size: 13px;">
        We will send your courier partner and AWB tracking number as soon as your parcel is dispatched from our Surat hub.
      </p>
      <p style="margin: 0; color: #374151;">Thanks,<br />Team GymNation, Bhatar, Surat</p>
    </div>
  `;

  await deliverEmail({
    toEmail: params.toEmail,
    toName: params.customerName,
    subject,
    text,
    html,
  });
};

export interface OrderDispatchedEmailParams {
  toEmail: string;
  customerName: string;
  orderNumber: string;
  courierName: string;
  awb: string;
  trackingUrl?: string;
}

export const sendOrderDispatchedEmail = async (
  params: OrderDispatchedEmailParams
): Promise<void> => {
  if (!params.toEmail || !isSmtpConfigured()) return;

  const baseUrl = env.FRONTEND_URL.replace(/\/+$/, '');
  const trackOrderUrl = `${baseUrl}/track-order?order=${encodeURIComponent(params.orderNumber)}`;
  const courierLink = params.trackingUrl || trackOrderUrl;
  const safeName = escapeHtml(params.customerName || 'Athlete');
  const safeOrderNo = escapeHtml(params.orderNumber);
  const safeCourier = escapeHtml(params.courierName || 'Courier Partner');
  const safeAwb = escapeHtml(params.awb);

  const subject = `Dispatched: ${params.orderNumber} (AWB ${params.awb}) – GymNation`;

  const text = [
    `Hi ${params.customerName || 'Athlete'},`,
    '',
    `Good news! Your GymNation order ${params.orderNumber} has been packed and scheduled for dispatch.`,
    '',
    `Courier Partner: ${params.courierName || 'Courier Partner'}`,
    `AWB Tracking Number: ${params.awb}`,
    '',
    `Track live status on GymNation: ${trackOrderUrl}`,
    ...(params.trackingUrl ? [`Track directly on Courier: ${params.trackingUrl}`] : []),
    '',
    'For any assistance, reach us at +91 85110 31349 or gymnationsurat09@gmail.com.',
    '',
    'Thanks,',
    'Team GymNation, Surat',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 560px; margin: 0 auto; font-size: 14px; line-height: 1.6; color: #1f2937;">
      <p style="margin: 0 0 12px;">Hi ${safeName},</p>
      <p style="margin: 0 0 16px;">
        Good news! Your GymNation order <strong>${safeOrderNo}</strong> has been packed and handed over for dispatch.
      </p>

      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 14px; font-size: 13px; margin-bottom: 18px;">
        <div style="margin-bottom: 6px;">
          <span style="color: #64748b;">Courier Partner:</span>
          <strong style="color: #0f172a;"> ${safeCourier}</strong>
        </div>
        <div>
          <span style="color: #64748b;">AWB Tracking Number:</span>
          <strong style="color: #841716; font-size: 15px;"> ${safeAwb}</strong>
        </div>
      </div>

      <p style="margin: 0 0 18px;">
        <a href="${trackOrderUrl}" style="display: inline-block; background: #841716; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-weight: 700; font-size: 13px; margin-right: 8px;">
          Track Order on GymNation
        </a>
        ${
          params.trackingUrl
            ? `<a href="${escapeHtml(courierLink)}" style="display: inline-block; background: #ffffff; color: #841716; border: 1px solid #841716; text-decoration: none; padding: 9px 16px; border-radius: 6px; font-weight: 700; font-size: 13px;">
                Live Courier Link
              </a>`
            : ''
        }
      </p>

      <p style="margin: 0 0 16px; color: #4b5563; font-size: 13px;">
        Need help? Call us at +91 85110 31349 or reply to this email.
      </p>
      <p style="margin: 0; color: #374151;">Thanks,<br />Team GymNation, Bhatar, Surat</p>
    </div>
  `;

  await deliverEmail({
    toEmail: params.toEmail,
    toName: params.customerName,
    subject,
    text,
    html,
  });
};
