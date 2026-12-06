const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter;

function isConfigured() {
  return Boolean(env.smtpHost && env.smtpPort && env.mailFrom);
}

function getTransporter() {
  if (!transporter) {
    const options = { host: env.smtpHost, port: env.smtpPort, secure: env.smtpPort === 465 };
    if (env.smtpUser && env.smtpPass) {
      options.auth = { user: env.smtpUser, pass: env.smtpPass };
    }
    transporter = nodemailer.createTransport(options);
  }

  return transporter;
}

async function send({ to, subject, text }) {
  if (!isConfigured()) {
    throw new Error('SMTP is not configured');
  }
  if (!to) {
    throw new Error('Email recipient is not configured');
  }

  await getTransporter().sendMail({
    from: env.mailFrom,
    to,
    subject,
    text,
  });
  return true;
}

async function sendPasswordReset(to, resetUrl) {
  if (!isConfigured()) {
    if (env.nodeEnv === 'development') {
      console.warn('SMTP is not configured; password reset link suppressed to avoid logging its token.');
      return false;
    }

    throw new Error('SMTP is not configured');
  }

  await send({
    to,
    subject: 'Reset your Portfolio Online admin password',
    text: `Use this link to reset your password. It expires in 30 minutes:\n\n${resetUrl}`,
  });

  return true;
}

module.exports = { isConfigured, send, sendPasswordReset };
