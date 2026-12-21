{/* ===== BACKEND - BIT 1/2 - START - Config + sendMail + Test + Verification + Generic + Invite + Reject + Apply + Contact ===== */}
// ===== SERVER.JS START - JobSkillsNigeria.com Backend =====
// ===== PERMANENT EMAIL FIX - 19 Dec 2026 =====
// BUG FIXED: Code looked for EMAIL_PASS but Render had GMAIL_APP_PASSWORD -> pass was empty -> email NEVER sent
// FIX: Now accepts EMAIL_PASS OR GMAIL_APP_PASSWORD OR RESEND_API_KEY (any one works)
// BEST: Use RESEND_API_KEY - never breaks when Gmail password changes. Gmail is fallback only.
// Real sender (auth): jonaoze@gmail.com - SUPER ADMIN - DO NOT CHANGE
// Display From: Support@jobskillsnigeria.com - What users SEE (Resend only, Gmail must use jonaoze@gmail.com)
// Invite/Reject: Reply-To = Employer email
// FIXED 21 Dec 2026: Added POST /api/paystack/initialize - New Tab flow. Popup hang fixed.
// FIXED 21 Dec 2026: Added POST /api/send-archive-backup - Archive Backup email - was MISSING, so backup never arrived. + Attachment support + 50mb limit.
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');

const app = express();

// ===== CORS - Allows LIVE domains =====
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:5173',
    'https://jobskillsnigeria.com',
    'https://www.jobskillsnigeria.com',
    'https://jobskillsnigeria.onrender.com'
  ]
}));
// CORRECTED: 10mb -> 50mb. Archive backup JSON can be large. 10mb would reject it with 413.
app.use(express.json({ limit: '50mb' }));

// ===== CONFIG - Super Admin + Display Email =====
const SUPER_ADMIN_EMAIL = 'jonaoze@gmail.com';
const SUPPORT_EMAIL = 'Support@jobskillsnigeria.com';
const SUPPORT_NAME = 'JobSkillsNigeria Support';
const EMAIL_USER = process.env.EMAIL_USER || 'jonaoze@gmail.com';
const EMAIL_PASS = process.env.EMAIL_PASS || process.env.GMAIL_APP_PASSWORD || '';
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
console.log('===== EMAIL CONFIG CHECK =====');
console.log('EMAIL_USER:', EMAIL_USER);
console.log('EMAIL_PASS set?', EMAIL_PASS ? 'YES - length ' + EMAIL_PASS.length : 'NO - MISSING! Set EMAIL_PASS or GMAIL_APP_PASSWORD in Render');
console.log('RESEND_API_KEY set?', RESEND_API_KEY ? 'YES - Using Resend (permanent)' : 'NO - Using Gmail fallback');
console.log('==============================');

// ===== TRANSPORTER - Gmail Fallback Only =====
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: EMAIL_USER, pass: EMAIL_PASS }
});
transporter.verify((err, ok) => {
  if (err) console.log('❌ Gmail NOT ready (this is OK if Resend is set):', err.message);
  else console.log('✅ Gmail ready - sender:', EMAIL_USER);
});

// ===== SENDMAIL - PERMANENT - Resend First, Gmail Fallback - WITH ATTACHMENT SUPPORT =====
async function sendMail({ to, subject, html, text, replyTo, senderName, attachments }) {
  // --- TRY RESEND FIRST ---
  if (RESEND_API_KEY) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: `${senderName || SUPPORT_NAME} <${SUPPORT_EMAIL}>`,
          to: [to],
          subject,
          html: html || `<p>${text || ''}</p>`,
          text: text || subject,
          reply_to: replyTo || SUPPORT_EMAIL,
          attachments: attachments || undefined
        })
      });
      const data = await r.json();
      if (!r.ok) throw new Error('Resend error: ' + JSON.stringify(data));
      console.log(`📧 SENT via RESEND: ${subject} -> ${to} | ID: ${data.id}`);
      return { messageId: data.id, via: 'resend' };
    } catch (e) {
      console.log('⚠️ Resend failed, falling back to Gmail:', e.message);
    }
  }
  // --- GMAIL FALLBACK ---
  if (!EMAIL_PASS) throw new Error('EMAIL_PASS / GMAIL_APP_PASSWORD NOT SET in Render Environment. Set it + Redeploy, or set RESEND_API_KEY.');
  const mailOptions = {
    from: `"${senderName || SUPPORT_NAME}" <${EMAIL_USER}>`,
    to, subject, text: text || 'JobSkillsNigeria', html: html || `<p>${text}</p>`, replyTo: replyTo || SUPPORT_EMAIL,
    attachments: attachments ? attachments.map(a => ({ filename: a.filename, content: Buffer.from(a.content, 'base64'), contentType: 'text/plain' })) : undefined
  };
  const info = await transporter.sendMail(mailOptions);
  console.log(`📧 SENT via GMAIL: ${subject} -> ${to} | From: ${EMAIL_USER} | Reply-To: ${mailOptions.replyTo} | ID: ${info.messageId}`);
  return info;
}

// ===== 0. TEST EMAIL =====
app.get('/api/test-email', async (req, res) => {
  try {
    const to = req.query.to || SUPER_ADMIN_EMAIL;
    await sendMail({ to, subject: 'JobSkillsNigeria - Test Email ✅', senderName: SUPPORT_NAME, html: '<h2>Test Email Works ✅</h2><p>If you got this, email is FIXED permanently. Time: ' + new Date().toLocaleString() + '</p>', text: 'Test Email Works' });
    res.json({ success: true, to, via: RESEND_API_KEY ? 'resend' : 'gmail' });
  } catch (e) { console.error('TEST EMAIL FAILED:', e.message); res.status(500).json({ success: false, error: e.message }); }
});

// ===== 1. VERIFICATION CODE =====
app.post('/api/send-verification', async (req, res) => {
  try {
    const { to, name, code } = req.body;
    await sendMail({
      to, subject: 'JobSkillsNigeria.com - Your Verification Code', senderName: 'JobSkillsNigeria Support',
      html: `<div style="font-family:Arial;max-width:500px;margin:auto;border:1px solid #eee;border-radius:12px;overflow:hidden"><div style="background:#0A1F44;color:white;padding:20px;text-align:center"><h2>JOBSKILLS<span style="color:#D4AF37">NIGERIA</span>.COM</h2><p style="font-size:12px;font-style:italic;color:#D4AF37;margin:0">Job Skills in Nigeria</p></div><div style="padding:24px"><p>Hello <b>${name}</b>,</p><p>Your JobSkillsNigeria.com verification code is:</p><h1 style="text-align:center;letter-spacing:8px;background:#FFF8E1;padding:16px;border-radius:10px;color:#0A1F44">${code}</h1><p>Enter this code on the website to activate your account. Do not share it.</p><p>JobSkillsNigeria.com Team<br><span style="font-size:12px;font-style:italic;color:#0E7A3E">...displaying genuine opportunities for Skilled job Seekers and Professional Employers of labour in Nigeria today!</span></p></div></div>`,
      text: `Hello ${name}, Your JobSkillsNigeria.com verification code is: ${code}`
    });
    res.json({ success: true });
  } catch (e) { console.error(e); res.status(500).json({ success: false, error: e.message }); }
});

// ===== 2. GENERIC EMAIL =====
app.post('/api/send-email', async (req, res) => {
  try {
    const { to, subject, body, replyTo, senderName } = req.body;
    await sendMail({
      to, subject, senderName, replyTo,
      html: `<div style="font-family:Arial;max-width:600px"><p style="white-space:pre-line;font-size:16px;line-height:1.6">${body}</p><br><p style="color:#888;font-size:13px">JobSkillsNigeria.com • Lagos, Nigeria • Support@jobskillsnigeria.com • Phone / WhatsApp: +234 813 7834 328 • Jbryan Consulting & Co</p></div>`,
      text: body
    });
    res.json({ success: true });
  } catch (e) { console.error(e); res.status(500).json({ success: false, error: e.message }); }
});

// ===== 3. INVITE =====
app.post('/api/invite', async (req, res) => {
  try {
    const { candidateEmail, candidateName, employerName, employerEmail, jobTitle } = req.body;
    await sendMail({
      to: candidateEmail, subject: `Interview Invitation - ${jobTitle || employerName} - JobSkillsNigeria.com`, senderName: employerName || 'JobSkillsNigeria', replyTo: employerEmail || SUPPORT_EMAIL,
      html: `<div style="font-family:Arial;max-width:500px"><h2 style="color:#0A1F44">Interview Invitation</h2><p>Dear <b>${candidateName}</b>,</p><p><b>${employerName}</b> liked your profile on JobSkillsNigeria.com and would like to invite you for an interview${jobTitle ? ` for <b>${jobTitle}</b>` : ''}.</p><p>Please reply to this email to confirm - your reply goes directly to ${employerName} (${employerEmail}).</p><p>Good luck!<br>JobSkillsNigeria.com</p></div>`,
      text: `Dear ${candidateName}, ${employerName} invites you for interview. Reply to ${employerEmail}`
    });
    res.json({ success: true });
  } catch (e) { console.error(e); res.status(500).json({ success: false, error: e.message }); }
});

// ===== 4. REJECT =====
app.post('/api/reject', async (req, res) => {
  try {
    const { candidateEmail, candidateName, employerName, employerEmail, reason } = req.body;
    await sendMail({ to: candidateEmail, subject: `Application Update - ${employerName}`, senderName: employerName || 'JobSkillsNigeria', replyTo: employerEmail || SUPPORT_EMAIL, html: `<div style="font-family:Arial;max-width:500px"><p>Dear <b>${candidateName}</b>,</p><p>Thank you for applying to <b>${employerName}</b>.</p><p>${reason}</p><p>We will keep your CV on file.</p><p>${employerName} via JobSkillsNigeria.com</p></div>`, text: `Dear ${candidateName}, ${reason} - ${employerName}` });
    res.json({ success: true });
  } catch (e) { console.error(e); res.status(500).json({ success: false, error: e.message }); }
});

// ===== 5. APPLY =====
app.post('/api/apply', async (req, res) => {
  try {
    const { employerEmail, employerName, candidateName, candidateEmail, jobTitle, coverLetter } = req.body;
    await sendMail({ to: employerEmail, subject: `New Application - ${jobTitle} - ${candidateName}`, senderName: 'JobSkillsNigeria Support', replyTo: candidateEmail, html: `<div style="font-family:Arial;max-width:600px"><h2 style="color:#0A1F44">New Application</h2><p><b>Candidate:</b> ${candidateName} (${candidateEmail})</p><p><b>Job:</b> ${jobTitle} at ${employerName}</p><p><b>Cover Letter:</b></p><p style="background:#F7F8FA;padding:14px;border-radius:8px;white-space:pre-line">${coverLetter}</p><p>Login to JobSkillsNigeria.com to view CV and Invite / Reject.</p></div>`, text: `New Application ${candidateName} for ${jobTitle}\n${coverLetter}` });
    await sendMail({ to: candidateEmail, subject: `Application Sent - ${jobTitle}`, senderName: 'JobSkillsNigeria Support', html: `<p>Hello ${candidateName}, your application for ${jobTitle} at ${employerName} has been sent successfully.</p>` });
    res.json({ success: true });
  } catch (e) { console.error(e); res.status(500).json({ success: false, error: e.message }); }
});

// ===== 6. CONTACT =====
app.post('/api/contact', async (req, res) => {
  const { name, email, message } = req.body;
  try {
    await sendMail({ to: SUPER_ADMIN_EMAIL, subject: 'Contact Form - From ' + name, senderName: 'JobSkillsNigeria Support', replyTo: email, html: `<p>From: ${name} (${email})</p><p>${message}</p>`, text: 'From: ' + name + ' (' + email + ')\n\n' + message });
    res.json({ ok: true });
  } catch (err) { console.log(err); res.json({ ok: false, error: err.message }); }
});
{/* ===== BACKEND - BIT 1/2 - END - Next is BIT 2/2 ===== */}

{/* ===== BACKEND - BIT 2/2 - START - Paystack + Archive Backup + Listen ===== */}
// ===== 7. REAL PAYSTACK VERIFY =====
app.get('/api/paystack/verify', async (req, res) => {
  try {
    const ref = req.query.reference;
    if (!ref) return res.json({ success: false });
    if (!process.env.PAYSTACK_SECRET_KEY) { console.log('❌ PAYSTACK_SECRET_KEY not set in Render Environment'); return res.json({ success: false, error: 'Paystack secret not configured' }); }
    const r = await fetch('https://api.paystack.co/transaction/verify/' + ref, { headers: { Authorization: 'Bearer ' + process.env.PAYSTACK_SECRET_KEY } });
    const data = await r.json();
    if (data?.data?.status === 'success') { console.log('✅ Paystack verified:', ref, 'Amount:', data.data.amount); return res.json({ success: true, amount: data.data.amount, email: data.data.customer?.email }); }
    console.log('❌ Paystack verify failed:', ref, data?.data?.status);
    return res.json({ success: false });
  } catch (e) { console.log('Paystack verify error:', e.message); return res.json({ success: false }); }
});

// ===== 7B. PAYSTACK INITIALIZE - NEW TAB =====
app.post('/api/paystack/initialize', async (req, res) => {
  try {
    const { email, amount, paymentFor, callback_url } = req.body;
    if (!email || !amount) return res.status(400).json({ success: false, error: 'Email + amount required' });
    if (!process.env.PAYSTACK_SECRET_KEY) { console.log('❌ PAYSTACK_SECRET_KEY not set in Render'); return res.status(500).json({ success: false, error: 'Paystack secret not configured' }); }
    const callbackUrl = callback_url || 'https://jobskillsnigeria.com/pricing?paystack_return=1';
    const r = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.PAYSTACK_SECRET_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, amount: Number(amount), callback_url: callbackUrl, metadata: { paymentFor: paymentFor || '', payerEmail: email } })
    });
    const data = await r.json();
    if (!data?.status || !data?.data?.authorization_url) { console.log('❌ Paystack initialize failed:', JSON.stringify(data)); return res.status(400).json({ success: false, error: data?.message || 'Paystack initialize failed' }); }
    console.log('✅ Paystack initialize OK:', email, 'Amount:', amount, 'Ref:', data.data.reference);
    return res.json({ success: true, authorization_url: data.data.authorization_url, reference: data.data.reference, access_code: data.data.access_code });
  } catch (e) { console.log('Paystack initialize error:', e.message); return res.status(500).json({ success: false, error: e.message }); }
});

// ===== 8. ARCHIVE BACKUP - NEW - THIS WAS MISSING, SO BACKUP NEVER ARRIVED =====
// Frontend Part 3 calls this: POST /api/send-archive-backup { to, subject, body, from, to, data }
// Frontend waits for { success: true } before it deletes archive. If this returns 500 / 404, frontend does NOT delete and downloads file instead.
// Backup is sent as ATTACHMENT (.txt file) + short summary in body - so large backups don't get cut by Resend / Gmail.
app.post('/api/send-archive-backup', async (req, res) => {
  try {
    const { to, subject, body, from, to: toDate, data } = req.body;
    const finalTo = to || SUPER_ADMIN_EMAIL;
    const finalSubject = subject || ('ARCHIVE BACKUP FILES FROM ' + (from || 'START') + ' TO ' + (toDate || new Date().toISOString().slice(0, 10)));
    const fullText = body || JSON.stringify(data || {}, null, 2);
    const jobs = (data && data.jobs ? data.jobs.length : 0);
    const employers = (data && data.employers ? data.employers.length : 0);
    const candidates = (data && data.candidates ? data.candidates.length : 0);
    const edits = (data && (data.editHistory || data.candidateEdits) ? (data.editHistory || []).length + (data.candidateEdits || []).length : 0);
    const activities = (data && data.activities ? data.activities.length : 0);
    const logins = (data && data.loginLogs ? data.loginLogs.length : 0);
    const fileName = 'ARCHIVE-BACKUP-' + (from || 'START') + '-TO-' + (toDate || new Date().toISOString().slice(0, 10)) + '.txt';
    console.log('📥 ARCHIVE BACKUP requested:', finalSubject, 'to:', finalTo, 'Jobs:', jobs, 'Employers:', employers, 'Candidates:', candidates, 'Chars:', fullText.length);
    await sendMail({
      to: finalTo,
      subject: finalSubject,
      senderName: 'JobSkillsNigeria Support',
      html: `<div style="font-family:Arial;max-width:600px"><h2>🗄️ Archive Backup - Keep This Email As Evidence</h2><p><b>${finalSubject}</b></p><p>Jobs: ${jobs} | Employers: ${employers} | Candidates: ${candidates} | Edit History: ${edits} | Activities: ${activities} | Logins: ${logins}</p><p>Full data is in the attached file <b>${fileName}</b>. Download it and keep it safe. Do NOT delete this email.</p><p style="color:#888;font-size:13px">JobSkillsNigeria.com • Lagos, Nigeria • Support@jobskillsnigeria.com</p></div>`,
      text: finalSubject + '\n\nJobs: ' + jobs + ' | Employers: ' + employers + ' | Candidates: ' + candidates + ' | Edit History: ' + edits + ' | Activities: ' + activities + ' | Logins: ' + logins + '\n\nFull data is in attached file ' + fileName + '. Keep this email as evidence.',
      attachments: [{ filename: fileName, content: Buffer.from(fullText, 'utf-8').toString('base64') }]
    });
    console.log('✅ ARCHIVE BACKUP SENT:', finalSubject, '->', finalTo);
    return res.json({ success: true, sent: true, to: finalTo, subject: finalSubject });
  } catch (e) {
    console.error('❌ ARCHIVE BACKUP FAILED:', e.message);
    return res.status(500).json({ success: false, error: e.message });
  }
});

app.get('/', (req, res) => res.send('JobSkillsNigeria.com Backend Running ✅'));
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 JobSkillsNigeria.com Backend on http://localhost:${PORT}`));
// ===== SERVER.JS END =====
{/* ===== BACKEND - BIT 2/2 - END - END OF FILE ===== */}
