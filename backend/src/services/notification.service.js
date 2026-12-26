import { mailer } from '../config/mailer.js';
import { env } from '../config/env.js';

export async function sendTransactionalEmail({ to, subject, html }) {
  if (!to || !env.email.host || !env.email.pass) {
    console.log('Email Configuration Missing', {to: to || 'no-email-on-user',subject});
    return { skipped: true };
  }

  return mailer.sendMail({
    from: env.email.from,
    to,
    subject,
    html,
  });
}

