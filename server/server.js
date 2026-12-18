// server/server.js - JobSkillsNigeria.com Backend - Node + Nodemailer
// Real sender (auth): jonaoze@gmail.com - SUPER ADMIN - DO NOT CHANGE
// Display From: Support@jobskillsnigeria.com - What users SEE
// Invite/Reject: Reply-To = Employer email
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');

const app = express();

// FIXED: CORS - Was localhost only, now allows LIVE domains. Without this, live site cannot call backend.
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:5173',
    'https://jobskillsnigeria.com',
    'https://www.jobskillsnigeria.com',
    'https://jobskillsnigeria.onrender.com'
  ]
}));
app.use(express.json({ limit: '10mb' }));

// SUPER ADMIN - REMAINS ME
const SUPER_ADMIN_EMAIL = 'jonaoze@gmail.com';
// PUBLIC DISPLAY EMAIL - What users see in inbox
const SUPPORT_EMAIL = 'Support@jobskillsnigeria.com';
const SUPPORT_NAME = 'JobSkillsNigeria Support';

// Auth = YOU - UNCHANGED - Real sender is jonaoze@gmail.com
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'jonaoze@gmail.com',
    pass: process.env.EMAIL_PASS
  }
});

transporter.verify((err, ok) => {
  if (err) console.log('❌ Email NOT ready:', err.message);
  else console.log('✅ Email server ready - sender:', process.env.EMAIL_USER || 'jonaoze@gmail.com');
});

// Generic send function
async function sendMail({ to, subject, html, text, replyTo, senderName }) {
  const mailOptions = {
    from: `"${senderName || SUPPORT_NAME}" <${SUPPORT_EMAIL}>`,
    to,
    subject,
    text: text || 'JobSkillsNigeria',
    html: html || `<p>${text}</p>`,
    replyTo: replyTo || SUPPORT_EMAIL
  };
  const info = await transporter.sendMail(mailOptions);
  console.log(`📧 SENT: ${subject} -> ${to} | From: ${SUPPORT_EMAIL} | Reply-To: ${mailOptions.replyTo} | ID: ${info.messageId}`);
  return info;
}

// 1. VERIFICATION CODE
app.post('/api/send-verification', async (req, res) => {
  try {
    const { to, name, code } = req.body;
    await sendMail({
      to,
      subject: 'JobSkillsNigeria.com - Your Verification Code',
      senderName: 'JobSkillsNigeria Support',
      html: `<div style="font-family:Arial;max-width:500px;margin:auto;border:1px solid #eee;border-radius:12px;overflow:hidden">
        <div style="background:#0A1F44;color:white;padding:20px;text-align:center"><h2>JOBSKILLS<span style="color:#D4AF37">NIGERIA</span>.COM</h2><p style="font-size:12px;font-style:italic;color:#D4AF37;margin:0">Job Skills in Nigeria</p></div>
        <div style="padding:24px"><p>Hello <b>${name}</b>,</p><p>Your JobSkillsNigeria.com verification code is:</p>
        <h1 style="text-align:center;letter-spacing:8px;background:#FFF8E1;padding:16px;border-radius:10px;color:#0A1F44">${code}</h1>
        <p>Enter this code on the website to activate your account. Do not share it.</p><p>JobSkillsNigeria.com Team<br><span style="font-size:12px;font-style:italic;color:#0E7A3E">...displaying genuine opportunities for Skilled job Seekers and Professional Employers of labour in Nigeria today!</span></p></div></div>`,
      text: `Hello ${name}, Your JobSkillsNigeria.com verification code is: ${code}`
    });
    res.json({ success: true });
  } catch (e) { console.error(e); res.status(500).json({ success: false, error: e.message }); }
});

// 2. GENERIC EMAIL - Welcome, CV Uploaded, Payment, Contact, Campaign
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

// 3. INVITE - From = Support@jobskillsnigeria.com, Reply-To = Employer email
app.post('/api/invite', async (req, res) => {
  try {
    const { candidateEmail, candidateName, employerName, employerEmail, jobTitle } = req.body;
    await sendMail({
      to: candidateEmail,
      subject: `Interview Invitation - ${jobTitle || employerName} - JobSkillsNigeria.com`,
      senderName: employerName || 'JobSkillsNigeria',
      replyTo: employerEmail || SUPPORT_EMAIL,
      html: `<div style="font-family:Arial;max-width:500px"><h2 style="color:#0A1F44">Interview Invitation</h2><p>Dear <b>${candidateName}</b>,</p><p><b>${employerName}</b> liked your profile on JobSkillsNigeria.com and would like to invite you for an interview${jobTitle ? ` for <b>${jobTitle}</b>` : ''}.</p><p>Please reply to this email to confirm - your reply goes directly to ${employerName} (${employerEmail}).</p><p>Good luck!<br>JobSkillsNigeria.com</p></div>`,
      text: `Dear ${candidateName}, ${employerName} invites you for interview. Reply to ${employerEmail}`
    });
    res.json({ success: true });
  } catch (e) { console.error(e); res.status(500).json({ success: false, error: e.message }); }
});

// 4. REJECT - From = Support@jobskillsnigeria.com, Reply-To = Employer email
app.post('/api/reject', async (req, res) => {
  try {
    const { candidateEmail, candidateName, employerName, employerEmail, reason } = req.body;
    await sendMail({
      to: candidateEmail,
      subject: `Application Update - ${employerName}`,
      senderName: employerName || 'JobSkillsNigeria',
      replyTo: employerEmail || SUPPORT_EMAIL,
      html: `<div style="font-family:Arial;max-width:500px"><p>Dear <b>${candidateName}</b>,</p><p>Thank you for applying to <b>${employerName}</b>.</p><p>${reason}</p><p>We will keep your CV on file.</p><p>${employerName} via JobSkillsNigeria.com</p></div>`,
      text: `Dear ${candidateName}, ${reason} - ${employerName}`
    });
    res.json({ success: true });
  } catch (e) { console.error(e); res.status(500).json({ success: false, error: e.message }); }
});

// 5. APPLY - Candidate applies, goes to Employer, Reply-To = Candidate
app.post('/api/apply', async (req, res) => {
  try {
    const { employerEmail, employerName, candidateName, candidateEmail, jobTitle, coverLetter } = req.body;
    await sendMail({
      to: employerEmail,
      subject: `New Application - ${jobTitle} - ${candidateName}`,
      senderName: 'JobSkillsNigeria Support',
      replyTo: candidateEmail,
      html: `<div style="font-family:Arial;max-width:600px"><h2 style="color:#0A1F44">New Application</h2><p><b>Candidate:</b> ${candidateName} (${candidateEmail})</p><p><b>Job:</b> ${jobTitle} at ${employerName}</p><p><b>Cover Letter:</b></p><p style="background:#F7F8FA;padding:14px;border-radius:8px;white-space:pre-line">${coverLetter}</p><p>Login to JobSkillsNigeria.com to view CV and Invite / Reject.</p></div>`,
      text: `New Application ${candidateName} for ${jobTitle}\n${coverLetter}`
    });
    await sendMail({
      to: candidateEmail,
      subject: `Application Sent - ${jobTitle}`,
      senderName: 'JobSkillsNigeria Support',
      html: `<p>Hello ${candidateName}, your application for ${jobTitle} at ${employerName} has been sent successfully.</p>`
    });
    res.json({ success: true });
  } catch (e) { console.error(e); res.status(500).json({ success: false, error: e.message }); }
});

// 6. CONTACT - FIXED: Moved BEFORE app.listen (was after, could fail)
app.post('/api/contact', async (req, res) => {
  const { name, email, message } = req.body;
  try {
    await transporter.sendMail({
      from: `"JobSkillsNigeria Support" <${SUPPORT_EMAIL}>`,
      to: `${SUPPORT_EMAIL}, ${SUPER_ADMIN_EMAIL}`,
      replyTo: email,
      subject: 'Contact Form - From ' + name,
      text: 'From: ' + name + ' (' + email + ')\n\n' + message
    });
    res.json({ ok: true });
  } catch (err) {
    console.log(err);
    res.json({ ok: false });
  }
});

// 7. REAL PAYSTACK VERIFY - NEW - Frontend calls this after payment
app.get('/api/paystack/verify', async (req, res) => {
  try {
    const ref = req.query.reference;
    if (!ref) return res.json({ success: false });
    if (!process.env.PAYSTACK_SECRET_KEY) {
      console.log('❌ PAYSTACK_SECRET_KEY not set in Render Environment');
      return res.json({ success: false, error: 'Paystack secret not configured' });
    }
    const r = await fetch('https://api.paystack.co/transaction/verify/' + ref, {
      headers: { Authorization: 'Bearer ' + process.env.PAYSTACK_SECRET_KEY }
    });
    const data = await r.json();
    if (data?.data?.status === 'success') {
      console.log('✅ Paystack verified:', ref, 'Amount:', data.data.amount);
      return res.json({ success: true, amount: data.data.amount, email: data.data.customer?.email });
    }
    console.log('❌ Paystack verify failed:', ref, data?.data?.status);
    return res.json({ success: false });
  } catch (e) {
    console.log('Paystack verify error:', e.message);
    return res.json({ success: false });
  }
});

app.get('/', (req, res) => res.send('JobSkillsNigeria.com Backend Running ✅'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 JobSkillsNigeria.com Backend on http://localhost:${PORT}`));
