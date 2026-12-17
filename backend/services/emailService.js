const nodemailer = require('nodemailer');
const config = require('../config/env');

let transporter = null;

function isSmtpConfigured() {
  return Boolean(config.smtp.host && config.smtp.user && config.smtp.pass);
}

function getTransporter() {
  if (!isSmtpConfigured()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: {
        user: config.smtp.user,
        pass: config.smtp.pass
      }
    });
  }
  return transporter;
}

/**
 * Sends an optional alert email only if SMTP credentials are configured.
 * Never claims an email was sent when SMTP is unconfigured.
 */
async function sendAlertEmail({ to, subject, text }) {
  if (!isSmtpConfigured()) {
    return { sent: false, reason: 'SMTP not configured' };
  }

  try {
    const mailer = getTransporter();
    const info = await mailer.sendMail({
      from: config.smtp.from || config.smtp.user,
      to,
      subject,
      text
    });
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    return { sent: false, reason: err.message };
  }
}

module.exports = { isSmtpConfigured, sendAlertEmail };
