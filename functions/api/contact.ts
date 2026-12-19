// POST /api/contact: a visitor sends a message. It is saved privately, and emailed to the owner when
// the optional Resend settings are present. The address vince@northsidequests.com is shown on the page, but it is
// assembled in the browser from data attributes (see Base.astro) rather than written into the HTML.
import { emailOk, fail, json, readJson, text, turnstileOk, type Ctx, type Env } from '../../server/lib';

async function notify(env: Env, m: { name: string; email: string; message: string }): Promise<boolean> {
  if (!env.RESEND_API_KEY || !env.NOTIFY_TO || !env.MAIL_FROM) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: [env.NOTIFY_TO],
        reply_to: m.email,
        subject: `NorthSideQuests message from ${m.name}`,
        text: `${m.message}\n\n-- \n${m.name} <${m.email}>\nSent through the NorthSideQuests contact form.`,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function onRequestPost({ request, env }: Ctx) {
  let body: Record<string, unknown>;
  try {
    body = await readJson(request);
  } catch (err) {
    if (err instanceof Error && err.message === 'Too large') return fail('That message is too long. Please shorten it and try again.', 413);
    return fail('Please send the form again.');
  }
  if (!(await turnstileOk(body.token, request, env))) return fail('The spam check did not pass. Please try again.', 403);

  // One line only: the name goes into the email subject, so line breaks are turned into spaces.
  const name = text(body.name, 80).replace(/\s+/g, ' ').trim();
  const email = text(body.email, 200);
  const message = text(body.message, 4000);
  if (!name) return fail('Please add your name.');
  if (!emailOk(email)) return fail('Please add an email address I can reply to.');
  if (message.length < 10) return fail('Please tell me a little about what you have in mind.');

  const saved = await env.DB.prepare('INSERT INTO messages (name, email, message) VALUES (?, ?, ?)').bind(name, email, message).run();
  // The message is already saved, so a failed email never turns into an error for the visitor.
  const sent = await notify(env, { name, email, message });
  if (sent && saved.meta.last_row_id) {
    await env.DB.prepare('UPDATE messages SET notified = 1 WHERE id = ?').bind(saved.meta.last_row_id).run();
  }
  return json({ ok: true }, 201);
}
