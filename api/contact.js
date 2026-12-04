// Vercel serverless function: sends contact-form inquiries by email via Resend.
// Required env vars (Vercel > Project > Settings > Environment Variables):
//   RESEND_API_KEY   - API key from resend.com
// Optional:
//   CONTACT_TO       - inbox that receives inquiries (default below)
//   CONTACT_FROM     - verified sender, e.g. "Haris Digital Studio <hello@yourdomain.com>"
const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => String(s || '').trim().slice(0, n);

module.exports = async (req, res) => {
  const wantsJson = (req.headers.accept || '').includes('application/json');
  const done = (code, ok, error) => {
    if (wantsJson) return res.status(code).json(ok ? { ok: true } : { ok: false, error });
    res.statusCode = 303; res.setHeader('Location', '/contact/?' + (ok ? 'sent=1' : 'error=1')); res.end();
  };
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return done(405, false, 'Method not allowed.'); }

  const b = req.body || {};
  if (b.company_website) return done(200, true); // honeypot: silently accept bots
  const name = clip(b.name, 120), email = clip(b.email, 160), message = clip(b.message, 4000);
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return done(400, false, 'Please add your name, a valid email and a project description.');

  const key = process.env.RESEND_API_KEY;
  if (!key) return done(503, false, 'The form is not fully configured yet. Please email or WhatsApp me directly.');

  const rows = [['Name', name], ['Email', email], ['Business', clip(b.business, 160)], ['Service', clip(b.service, 80)], ['Budget', clip(b.budget, 60)]];
  const html = '<h2>New website inquiry</h2>' + rows.filter((r) => r[1]).map((r) => `<p><strong>${r[0]}:</strong> ${esc(r[1])}</p>`).join('') +
    `<p><strong>Project:</strong></p><p style="white-space:pre-wrap">${esc(message)}</p>`;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || 'Haris Digital Studio <onboarding@resend.dev>',
        to: [process.env.CONTACT_TO || 'harisdigitalstudio6@gmail.com'],
        reply_to: email,
        subject: 'New inquiry from ' + name.replace(/[\r\n]/g, ' '),
        html
      })
    });
    if (!r.ok) return done(502, false, 'Sorry, the message could not be sent. Please email or WhatsApp me directly.');
    return done(200, true);
  } catch (e) {
    return done(502, false, 'Sorry, the message could not be sent. Please email or WhatsApp me directly.');
  }
};
