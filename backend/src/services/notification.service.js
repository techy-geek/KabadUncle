import { mailer } from '../config/mailer.js';
import { env } from '../config/env.js';

export async function sendTransactionalEmail({ to, subject, html }) {
  if (!to || !env.email.host || !env.email.pass) {
    return { skipped: true };
  }

  return mailer.sendMail({
    from: env.email.from,
    to,
    subject,
    html,
  });
}

