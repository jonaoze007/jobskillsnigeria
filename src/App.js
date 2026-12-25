
// PART 1 / 6 - Imports + Helpers + ApplyPage + ContactPage
// JobSkillsNigeria.com - BRAND
// Slogan: ...displaying genuine opportunities for Skilled job Seekers and Professional Employers of labour in Nigeria today!
import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useParams, useNavigate, useLocation } from 'react-router-dom';
import { initialCandidates } from './data/candidates';
import { initialEmployers } from './data/employers';
import { jobs as initialJobsRaw } from './data/jobs';
import './App.css';

const loadDB = (key, fallback) => { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } };
const saveDB = (key, val) => localStorage.setItem(key, JSON.stringify(val));

// JobSkillsNigeria.com - BRAND COLORS - Navy #0A1F44 | Gold #D4AF37 | Green #0E7A3E
const BRAND = 'JobSkillsNigeria.com';
const TAGLINE = 'Job Skills in Nigeria';
const SLOGAN = '...displaying genuine opportunities for Skilled job Seekers and Professional Employers of labour in Nigeria today!';

//***HERO IMAGE - CHANGE ONLY THIS ONE LINE TO CHANGE HOMEPAGE PHOTO***
const HERO_IMAGE_URL = 'https://images.unsplash.com/photo-1521791136064-7986c2920216?w=800';
const C = { navy: '#0A1F44', gold: '#D4AF37', goldDark: '#B8962E', green: '#0E7A3E', light: '#F7F8FA', white: '#FFFFFF', text: '#333333', muted: '#6B7280', border: '#E8E8E8' };

// FIXED: LIVE BACKEND - Was localhost, now Render. Never use localhost on live site.
const API = 'https://jobskillsnigeria-email.onrender.com';

// DELETED: PAYSTACK_PUBLIC_KEY - No longer needed. Part 4 uses NEW TAB ONLY via Backend /api/paystack/initialize.
// Backend uses Secret Key. Frontend needs NO Paystack key. Popup code deleted.

// SUPER ADMIN - REMAINS ME - DO NOT CHANGE
const SUPER_ADMIN_EMAIL = 'jonaoze@gmail.com';
// PUBLIC SUPPORT EMAIL - What users SEE - Actually sent from jonaoze@gmail.com via Gmail "Send As" alias
const SUPPORT_EMAIL = 'Support@jobskillsnigeria.com';
const SUPPORT_NAME = 'JobSkillsNigeria Support';
// OFFICIAL CONSULTANT
const CONSULTANT_NAME = 'Jbryan Consulting & Co';
const CONSULTANT_TITLE = 'JobSkillsNigeria Official Consultant';
const CONSULTANT_PHONE = '+234 813 7834 328';
const CONSULTANT_WHATSAPP = '+234 813 7834 328';
const CONSULTANT_WHATSAPP_LINK = 'https://wa.me/2348137834328?text=' + encodeURIComponent('Hello Jbryan Consulting & Co, I am contacting you from JobSkillsNigeria.com');

// CORRECTED: Newest jobs first - FIXED sort bug. OLD: (a - b.id || 0) = NaN, broke sort. NEW: (a.createdAt || a.id || 0)
const sortJobsNewestFirst = (list) => [...(list || [])].sort((a, b) => (b.createdAt || b.id || 0) - (a.createdAt || a.id || 0));
const initialJobs = sortJobsNewestFirst(initialJobsRaw.map((j, i) => ({ ...j, createdAt: j.createdAt || (Date.now() - i * 1000), employerEmail: j.employerEmail || '' })));
// CORRECTED: Deleted "const jobs = initialJobs" - it shadowed App's own [jobs, setJobs] state in Part 2. App owns jobs state, not Part 1.

// ===== EMAIL QUEUE - FOR UNSTABLE NETWORK - START - CORRECTED =====
// RULE: Email is sent by Render backend, NOT by phone. Phone only sends 1-sec click.
// OLD BUG: catch { console.log } swallowed failure, Part 4 said "Sent" when nothing sent.
// NEW: On failure, save to localStorage queue, return FALSE. EmailQueueRunner retries every 30 secs when online. Nothing lost.
const EMAIL_QUEUE_KEY = 'jobskillsnigeria_pending_emails';
const getEmailQueue = () => { try { return JSON.parse(localStorage.getItem(EMAIL_QUEUE_KEY) || '[]'); } catch { return []; } };
const saveEmailQueue = (q) => { try { localStorage.setItem(EMAIL_QUEUE_KEY, JSON.stringify(q)); } catch {} };
const queueEmail = (endpoint, payload) => { const q = getEmailQueue(); q.push({ endpoint, payload, triedAt: new Date().toLocaleString(), tries: 0 }); saveEmailQueue(q); console.log('📥 Email queued for retry - network unstable:', endpoint); };
const sendEmailQueued = async (endpoint, payload) => {
  try {
    const res = await fetch(API + endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || (!data.success && !data.ok)) throw new Error(data.error || 'Backend failed');
    return true;
  } catch (e) {
    queueEmail(endpoint, payload);
    console.log('❌ Email failed, queued:', endpoint, e.message);
    return false;
  }
};
// ===== EMAIL QUEUE RUNNER - Mount ONCE inside App in Part 3 - <EmailQueueRunner /> =====
// This is a COMPONENT so it CAN use useEffect. The send* functions above are plain functions, they CANNOT use hooks.
function EmailQueueRunner() {
  useEffect(() => {
    const tick = async () => {
      if (!navigator.onLine) return;
      let queue = getEmailQueue();
      if (!queue.length) return;
      const item = queue[0];
      try {
        const r = await fetch(API + item.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item.payload) });
        const data = await r.json().catch(() => ({}));
        if (r.ok && (data.success || data.ok)) {
          queue.shift(); saveEmailQueue(queue);
          console.log('✅ Queued email sent:', item.endpoint, '->', item.payload.to || item.payload.candidateEmail || item.payload.employerEmail || '');
        } else {
          item.tries = (item.tries || 0) + 1;
          if (item.tries >= 10) { queue.shift(); saveEmailQueue(queue); console.log('❌ Queued email gave up after 10 tries:', item.endpoint); }
          else { queue[0] = item; saveEmailQueue(queue); }
        }
      } catch (e) {}
    };
    const t = setInterval(tick, 30000);
    const onOnline = () => { console.log('📶 Network back - retrying queued emails...'); tick(); };
    window.addEventListener('online', onOnline);
    return () => { clearInterval(t); window.removeEventListener('online', onOnline); };
  }, []);
  return null;
}
// ===== WHATSAPP HELPER - Used by Part 6 WhatsApp button =====
const buildWhatsAppLink = (phone, message) => {
  const digits = String(phone || '').replace(/[^0-9]/g, '').replace(/^0/, '234');
  if (!digits) return '';
  return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(message || '');
};
// ===== EMAIL QUEUE - END =====

// ===== EMAIL FUNCTIONS - CORRECTED - All return TRUE / FALSE, all queue on failure =====
const sendEmail = async (to, subject, body, outbox, setOutbox) => {
  const email = { to, subject, body, date: new Date().toLocaleString(), status: 'Sending...' };
  const newOutbox = [email, ...(outbox || [])]; if (setOutbox) setOutbox(newOutbox); saveDB('jobskillsnigeria_emails', newOutbox);
  const sent = await sendEmailQueued('/api/send-email', { to, subject, body, from: SUPPORT_EMAIL, fromName: SUPPORT_NAME });
  const updated = newOutbox.map((e, i) => i === 0 ? { ...e, status: sent ? 'SENT ✅ from ' + SUPPORT_EMAIL : 'QUEUED 📥 - Will auto-send when network returns' } : e);
  if (setOutbox) setOutbox(updated); saveDB('jobskillsnigeria_emails', updated);
  return sent;
};
const sendVerificationEmail = async (to, name, code) => {
  const sent = await sendEmailQueued('/api/send-verification', { to, name, code, from: SUPPORT_EMAIL, fromName: SUPPORT_NAME });
  console.log(sent ? '✅ Verification sent to ' + to : '📥 Verification queued for ' + to);
  return sent;
};
// CORRECTED: OLD used candidate.role as jobTitle - WRONG job. NEW: 4th arg jobTitle, fallback to candidate.role.
const sendInviteEmail = async (candidate, employerName, employerEmail, jobTitle) => {
  const sent = await sendEmailQueued('/api/invite', { candidateEmail: candidate.email, candidateName: candidate.name, employerName, employerEmail, jobTitle: jobTitle || candidate.role || '', from: SUPPORT_EMAIL });
  console.log(sent ? '✅ Invite sent via backend to ' + candidate.email : '📥 Invite queued - will auto-send when network returns: ' + candidate.email);
  return sent;
};
const sendRejectEmail = async (candidate, employerName, employerEmail, reason) => {
  const sent = await sendEmailQueued('/api/reject', { candidateEmail: candidate.email, candidateName: candidate.name, employerName, employerEmail, reason: reason || 'Did not qualify for this role - Employer review', from: SUPPORT_EMAIL });
  console.log(sent ? '✅ Reject sent via backend to ' + candidate.email : '📥 Reject queued - will auto-send when network returns: ' + candidate.email);
  return sent;
};

function ApplyPage({ jobs, user, onSubmit }) {
  const { jobId } = useParams(); const navigate = useNavigate(); const [coverLetter, setCoverLetter] = useState('');
  const job = (jobs || []).find(j => String(j.id) === String(jobId));
  if (!job) return (<div className="section"><h2>Job not found</h2><button className="btn-navy" onClick={() => navigate('/jobs')}>? Back to Jobs</button></div>);
  if (!user) return (<div className="section"><h2>Login Required to Apply</h2><Link to="/login"><button className="btn-gold">Login / Register ?</button></Link></div>);
  if (user.role !== 'candidate') return (<div className="section"><h2>Candidates Only</h2><button className="btn-navy" onClick={() => navigate('/jobs')}>? Back to Jobs</button></div>);
  return (<div className="section" style={{ maxWidth: 800, margin: '0 auto' }}><button onClick={() => navigate('/jobs')}>? Back to All Jobs</button><div className="card" style={{ borderLeft: '5px solid #D4AF37' }}><p style={{ color: '#D4AF37', fontWeight: 800 }}>APPLY FOR THIS JOB {job.isNew && <span style={{ background: '#D4AF37', color: 'white', padding: '2px 8px', borderRadius: 10, fontSize: 12, marginLeft: 8 }}>NEW</span>}</p><h2>{job.title}</h2><p><b>Company:</b> {job.company} | <b>Location:</b> {job.location} | <b>Salary:</b> {job.salary}</p><p>{job.desc || job.description || ''}</p></div><div className="card" style={{ marginTop: 20 }}><h3>Your Application</h3><p>Applying as: <b>{user.name} ({user.email})</b></p><label style={{ fontWeight: 700 }}>Cover Letter *</label><textarea rows={8} placeholder="Dear Hiring Manager..." value={coverLetter} onChange={e => setCoverLetter(e.target.value)} style={{ width: '100%', padding: 14, marginTop: 8 }} /><button className="btn-gold" style={{ width: '100%', marginTop: 12, padding: 16, fontSize: 19 }} onClick={() => onSubmit(job, coverLetter)}>Submit Application ?</button><p style={{ fontSize: 13, color: '#6B7280', textAlign: 'center', marginTop: 10 }}>Note: First 10 applications FREE. After that ?5,000 for 3 Months Unlimited. All funds received are non-refundable.</p></div></div>);
}

function ContactPage({ outbox, setOutbox }) {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  return (<div className="section"><h2>Contact Us</h2><div className="card" style={{ background: C.navy, color: 'white' }}><h3 style={{ color: C.gold, marginTop: 0 }}>{CONSULTANT_TITLE}</h3><p style={{ margin: '4px 0' }}><a href={CONSULTANT_WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" style={{ color: 'white', fontWeight: 700, textDecoration: 'underline' }}>{CONSULTANT_NAME}</a></p>
<p style={{ margin: '4px 0' }}>&#128222; Phone / WhatsApp: <b>{CONSULTANT_PHONE}</b></p>
<p style={{ margin: '4px 0' }}>&#9993; E-mail: <b>{SUPPORT_EMAIL}</b></p>
<p style={{ fontSize: 13, opacity: 0.8 }}>All support emails go to our official Support inbox.</p></div>{sent ? (<div className="card" style={{ borderLeft: '5px solid #0E7A3E', marginTop: 20 }}><h3 style={{ color: '#0E7A3E', marginTop: 0 }}>? Message Sent!</h3><p>Thank you! Your message has been sent to {SUPPORT_EMAIL}. We reply within 24 hours.</p><button className="btn-navy" onClick={() => setSent(false)}>Send Another Message ?</button></div>) : (<form onSubmit={async e => { e.preventDefault(); setSending(true); const n = e.target[0].value; const em = e.target[1].value; const msg = e.target[2].value; try { await fetch(API + '/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: n, email: em, message: msg, to: SUPPORT_EMAIL }) }); } catch (err) { console.log(err); } await sendEmail(SUPPORT_EMAIL, 'Contact Form - From ' + n, 'From: ' + n + ' (' + em + ')\\n\\n' + msg, outbox, setOutbox); setSending(false); setSent(true); e.target.reset(); }}><input required placeholder="Full Name *" /><input required placeholder="Email *" /><textarea required placeholder="Your Message *" rows={5} /><button className="btn-gold" style={{ width: '100%' }} disabled={sending}>{sending ? 'Sending...' : 'Send Message ?'}</button></form>)}</div>);
}
// PHASE 1 ===== JASPER - AUTO MARKETING (LEGAL: FIND -> INVITE -> CLAIM) =====
const JASPER_ALERT_WHATSAPP = '+234 813 7834 328'; // Change to your alert number
const JASPER_ALERT_EMAIL = 'jonaoze@gmail.com'; // Admin alerts go here, NOT public Support@

// Jasper Invite - Admin creates this, talent claims it
const createJasperInvite = (name, skill, location, publicLink) => {
  const id = (name + '-' + skill + '-' + location).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return { id, name, skill, location, publicLink, status: 'INVITED', createdAt: Date.now(), claimLink: '/claim/' + id };
};

// Send Jasper Alert - Both WhatsApp + Email
// CORRECTED: Deleted "await sendJasperAlert;" - it awaited itself, useless / confusing. Now just sends email + returns WhatsApp link.
const sendJasperAlert = async (message, outbox, setOutbox) => {
  // 1. Email alert (via your existing system)
  await sendEmail(JASPER_ALERT_EMAIL, '?? JASPER Alert - JobSkillsNigeria', message, outbox, setOutbox);
  // 2. WhatsApp alert - opens WhatsApp to you (no API needed for now)
  // For full auto-WhatsApp later we connect WhatsApp Business API / Twilio
  const waLink = 'https://wa.me/2348137834328?text=' + encodeURIComponent('JASPER: ' + message);
  console.log('JASPER WhatsApp Alert Link:', waLink);
  return waLink;
};

function ClaimPage({ jasperInvites, setJasperInvites, outbox, setOutbox }) {
  const { inviteId } = useParams();
  const navigate = useNavigate();
  const [photo, setPhoto] = useState('');
  const [agreed, setAgreed] = useState(false);
  const invite = (jasperInvites || []).find(i => i.id === inviteId);

  if (!invite) return (<div className="section"><h2>Invite Not Found</h2><p>This claim link is invalid or expired.</p><Link to="/"><button className="btn-navy">? Back Home</button></Link></div>);
  if (invite.status === 'CLAIMED') return (<div className="section"><h2>? Already Claimed</h2><p>{invite.name}, your profile is already live!</p><Link to="/candidates-page"><button className="btn-gold">View Candidates ?</button></Link></div>);

  return (
    <div className="section" style={{ maxWidth: 600, margin: '0 auto' }}>
      <h2>Claim Your FREE Profile ??</h2>
      <div className="card" style={{ borderLeft: '5px solid #D4AF37' }}>
        <p>Hi <b>{invite.name}</b>, we saw you're open to <b>{invite.skill}</b> work in <b>{invite.location}</b>.</p>
        <p>JobSkillsNigeria has employers looking for you. Claim your FREE Verified Profile  1 minute.</p>
        <p style={{ fontSize: 14, color: '#6B7280' }}>Source: {invite.publicLink}</p>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <label>Your Photo * (You upload it yourself)</label>
        <input type="file" accept="image/*" onChange={e => { const f = e.target.files[0]; if (f) setPhoto(URL.createObjectURL(f)); }} />
        {photo && <img src={photo} style={{ width: 120, height: 120, objectFit: 'cover', borderRadius: '50%', marginTop: 10 }} alt="preview" />}
        <label style={{ display: 'block', marginTop: 14 }}>
          <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} style={{ width: 'auto', marginRight: 8 }} />
          I agree to display my name, skill, location & photo on JobSkillsNigeria.com
        </label>
        <button className="btn-gold" style={{ width: '100%', marginTop: 14 }} disabled={!agreed || !photo} onClick={async () => {
          const updated = jasperInvites.map(i => i.id === invite.id ? { ...i, status: 'CLAIMED', photo, claimedAt: Date.now() } : i);
          setJasperInvites(updated); saveDB('jobskillsnigeria_jasper', updated);
          await sendJasperAlert(`New Talent Claimed Profile: ${invite.name} - ${invite.skill} in ${invite.location}`, outbox, setOutbox);
          navigate('/candidates-page');
        }}>Claim My FREE Profile ?</button>
        <p style={{ fontSize: 13, color: '#888', textAlign: 'center' }}>We NEVER copy your photo without your permission. You control it.</p>
      </div>
    </div>
  );
}
// End Part 1

// PART 2 / 6 - AdminCandidatePage + EmployerCVPage + TrackAdminPages
// JobSkillsNigeria.com - Gold #D4AF37 | Navy #0A1F44 | Green #0E7A3E

function TrackPageViews({ user, onVisit }) { const loc = useLocation(); const lastRef = useRef(''); useEffect(() => { if (loc.pathname === lastRef.current) return; lastRef.current = loc.pathname; if (onVisit) onVisit({ page: loc.pathname, viewer: user ? user.name + ' (' + (user.email || '') + ') - ' + (user.role || '') : 'Guest - Not Logged In', viewerEmail: user?.email || '', viewerRole: user?.role || 'guest', viewedAt: new Date().toLocaleString() }); }, [loc.pathname, user?.email]); return null; }
function TrackAdminPages({ user, onVisit }) {
  const loc = useLocation();
  const lastPageRef = useRef('');
  useEffect(() => { if (user && user.role === 'admin' && loc.pathname !== lastPageRef.current) { lastPageRef.current = loc.pathname; if (onVisit) onVisit({ email: user.email, name: user.name, page: loc.pathname, time: new Date().toLocaleString() }); } if (!user) lastPageRef.current = ''; }, [loc.pathname, user]);
  return null;
}

function AdminCandidatePage({ candidates, setCandidates, user }) {
  const { candId } = useParams(); const navigate = useNavigate();
  const [downloadMsg, setDownloadMsg] = useState('');
  const c = (candidates || []).find(x => String(x.id) === String(candId));
  if (!c) return (<div className="section"><h2>Candidate not found</h2><button className="btn-navy" onClick={() => navigate('/login')}>← Back</button></div>);
  // FIXED: Allow Super Admin by email, not just role. Old code blocked Super Admin.
  const isAdminUser = user && (user.role === 'admin' || user.role === 'super_admin' || (user.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase());
  if (!user || !isAdminUser) return (<div className="section"><h2>Admin Only</h2><Link to="/login"><button className="btn-gold">Admin Login →</button></Link></div>);
  const allCVs = c.cvVersions || [];
  const currentCV = allCVs.length > 0 ? allCVs[allCVs.length - 1] : null;
  const isOld = (v) => { if (!v.date) return false; const d = new Date(v.date); if (isNaN(d)) return false; return (Date.now() - d.getTime()) / (1000 * 60 * 60 * 24) > 7; };
  const archive = allCVs.slice(0, -1).filter(v => !isOld(v));
  // FIXED: Safe CV viewer - Blob URL, no document.write with raw data
    const openCVInNewTab = (fileName) => {
    if (!fileName) { setDownloadMsg('CV not uploaded yet!!'); return; }
    const fileObj = allCVs.find(v => v.name === fileName);
    if (!fileObj || !fileObj.fileData || fileObj.fileData === 'real-upload' || fileObj.fileData.length < 100) { setDownloadMsg('CV not uploaded yet!!'); return; }
    try {
      const newTab = window.open('', '_blank');
      if (!newTab) { setDownloadMsg('Browser blocked new tab. Allow popups, then click View again.'); return; }
      // Use iframe with src set via DOM, not document.write string
      newTab.document.title = fileName;
      const iframe = newTab.document.createElement('iframe');
      iframe.src = fileObj.fileData;
      iframe.style.cssText = 'width:100%;height:100vh;border:none;';
      newTab.document.body.style.margin = '0';
      newTab.document.body.appendChild(iframe);
      setDownloadMsg('Opening: ' + fileName + ' - CV opened in another tab.');
    } catch (e) { setDownloadMsg('Could not open CV. Try Download instead.'); }
  };
  const handleDownload = (fileName) => {
    if (!fileName) { setDownloadMsg('CV not uploaded yet!!'); return; }
    const fileObj = allCVs.find(v => v.name === fileName);
    if (!fileObj || !fileObj.fileData || fileObj.fileData === 'real-upload' || fileObj.fileData.length < 100) { setDownloadMsg('CV not uploaded yet!!'); return; }
    const link = document.createElement('a'); link.href = fileObj.fileData; link.download = fileName; document.body.appendChild(link); link.click(); document.body.removeChild(link);
    setDownloadMsg('Downloading: ' + fileName + ' - Check your Downloads folder.');
  };
  const clearArchive = () => {
    if (!setCandidates) return;
    setCandidates(candidates.map(x => x.id === c.id ? { ...x, cvVersions: currentCV ? [currentCV] : [] } : x));
    setDownloadMsg('Archive cleared. Only current CV kept to save memory.');
  };
  return (
    <div className="section" style={{ maxWidth: 800, margin: '0 auto' }}>
      <button onClick={() => navigate('/login')}>← Back to Dashboard</button>
      {downloadMsg && <div style={{ background: downloadMsg.indexOf('not uploaded') > -1 ? '#FFE5E5' : '#E6F4EA', border: downloadMsg.indexOf('not uploaded') > -1 ? '2px solid #DC3545' : '2px solid #0E7A3E', padding: 16, borderRadius: 8, textAlign: 'center', fontWeight: 800, fontSize: 18, color: downloadMsg.indexOf('not uploaded') > -1 ? '#DC3545' : '#0E7A3E', margin: '12px 0' }}>📄 {downloadMsg} <span style={{ cursor: 'pointer', marginLeft: 10 }} onClick={() => setDownloadMsg('')}>✕</span></div>}
      <div className="card" style={{ borderLeft: '5px solid #D4AF37' }}>
        <p style={{ color: '#D4AF37', fontWeight: 800 }}>ADMIN VIEW - PROFILE + CV</p>
        <h2>{c.name} {c.disabled ? <span style={{ background: '#DC3545', color: 'white', padding: '4px 10px', borderRadius: 4, fontSize: 14 }}>⛔ LOGIN DISABLED</span> : <span style={{ background: '#E6F4EA', color: '#0E7A3E', padding: '4px 10px', borderRadius: 4, fontSize: 14 }}>✅ Active</span>} {c.flagged && <span style={{ background: '#FFE5E5', color: '#DC3545', padding: '4px 10px', borderRadius: 4, fontSize: 14 }}>⚠️ FLAGGED - DUPLICATE</span>}</h2>
        <p><b>ID:</b> {c.id} | <b>Role:</b> {c.role} | <b>Location:</b> {c.location} | <b>Email:</b> {c.email}</p>
        <p><b>Phone:</b> {c.phone || 'Not provided'} | <b>Address:</b> {c.address || 'Not provided'}</p>
        <p><b>Education:</b> {c.education || 'To Update'} | <b>Exp:</b> {c.exp || '0 yrs'}</p>
        <p><b>Skills:</b> {c.skills || 'To Update'}</p>
      </div>
      <div className="card" style={{ marginTop: 20 }}>
        <h3>CV</h3>
        {allCVs.length === 0 ? (<div><div style={{ background: '#FFE5E5', padding: 20, textAlign: 'center', borderRadius: 8, fontWeight: 800, fontSize: 18, color: '#DC3545' }}>📄 CV not uploaded yet!!</div><p style={{ textAlign: 'center' }}>This candidate has not uploaded a CV yet.</p></div>) : (<div><p><b>CV:</b> {currentCV.name} ({currentCV.size})</p><button className="btn-gold" onClick={() => openCVInNewTab(currentCV.name)}>👁️ View CV in Another Tab</button><button className="btn-navy" style={{ marginLeft: 8 }} onClick={() => handleDownload(currentCV.name)}>⬇️ Download CV</button><div style={{ marginTop: 16, background: '#F7F8FA', padding: 12, borderRadius: 6 }}><p style={{ margin: 0 }}><b>ARCHIVE:</b> {archive.length === 0 ? 'None - Archive auto-clears after 7 days' : archive.map(v => v.name).join(', ')}</p>{archive.length > 0 && <button style={{ background: '#DC3545', color: 'white', border: 'none', padding: '10px 16px', borderRadius: 8, marginTop: 8, fontWeight: 700 }} onClick={clearArchive}>🧹 Clear Archive - Free Memory</button>}<p style={{ fontSize: 13, color: '#6B7280', margin: '8px 0 0' }}>Archive is kept for 7 days only, then it clears itself automatically to save memory.</p></div></div>)}
      </div>
      <div className="card" style={{ marginTop: 20 }}><h3>CV Views - Tracking</h3>{(c.cvViews || []).length === 0 ? <p>No employer has viewed this CV yet.</p> : (c.cvViews || []).map((v, i) => <p key={i}>👁️ Seen by {v.employer} on {v.date} - {v.status}</p>)}</div>
    </div>
  );
}

function EmployerCVPage({ candidates, user, applications, jobs, employers }) {
  const { candId } = useParams(); const navigate = useNavigate();
  const [downloadMsg, setDownloadMsg] = useState('');
  const c = (candidates || []).find(x => String(x.id) === String(candId));
  if (!c) return (<div className="section"><h2>CV not found</h2><button className="btn-navy" onClick={() => navigate('/login')}>← Back</button></div>);
  if (!user || user.role !== 'employer') return (<div className="section"><h2>Employer Only</h2><Link to="/login"><button className="btn-gold">Employer Login →</button></Link></div>);
  // FIXED: Employer must be PAID + APPROVED to view CVs. FREE listing cannot view CVs.
  const myEmp = (employers || []).find(e => (e.email || '').toLowerCase() === (user.email || '').toLowerCase());
  if (myEmp && !myEmp.paid) return (<div className="section" style={{ maxWidth: 700, margin: '0 auto' }}><button onClick={() => navigate('/login')}>← Back to Dashboard</button><div className="card" style={{ borderLeft: '5px solid #D4AF37', textAlign: 'center' }}><h2>💳 Payment Required</h2><p style={{ fontSize: 18 }}>You are listed FREE. Pay ₦10,000 to view CVs.</p><Link to="/pricing"><button className="btn-gold">Pay ₦10,000 To Hire →</button></Link><p style={{ fontSize: 12.5, color: '#6B7280', marginTop: 12, lineHeight: 1.6 }}>⚠️ DISCLAIMER: All funds received are <b>non-refundable</b>. Please confirm before paying.</p></div></div>);
  if (myEmp && myEmp.paid && !myEmp.canInvite) return (<div className="section" style={{ maxWidth: 700, margin: '0 auto' }}><button onClick={() => navigate('/login')}>← Back to Dashboard</button><div className="card" style={{ borderLeft: '5px solid #D4AF37', textAlign: 'center' }}><h2>⏳ Waiting Admin Approval</h2><p style={{ fontSize: 18 }}>You paid. Wait for Admin approval before viewing CVs.</p></div></div>);
  // SECURITY: Employer can only see CV if candidate applied to HIS job - ONE check, not two duplicate checks
  const myJobIds = (jobs || []).filter(j => j.employerEmail && user.email && j.employerEmail.toLowerCase() === user.email.toLowerCase()).map(j => String(j.id));
  const appliedToMyJob = (applications || []).some(a => String(a.candidateId) === String(candId) && myJobIds.indexOf(String(a.jobId)) !== -1);
  if (!appliedToMyJob) return (<div className="section" style={{ maxWidth: 700, margin: '0 auto' }}><button onClick={() => navigate('/login')}>← Back to Dashboard</button><div className="card" style={{ borderLeft: '5px solid #DC3545', textAlign: 'center' }}><h2>⛔ Access Denied</h2><p style={{ fontSize: 18 }}>You can only view CVs of candidates who <b>applied to YOUR job</b>.</p><p>This candidate did not apply to any of your jobs yet.</p><p style={{ color: '#6B7280' }}>Post a job, candidates apply, then you can view their CV here.</p><button className="btn-gold" onClick={() => navigate('/login')}>Post a Job →</button></div></div>);
  const hasCV = c.cvVersions && c.cvVersions.length > 0 && c.cvVersions.some(v => v.fileData && v.fileData !== 'real-upload' && v.fileData.length > 100);
  const currentCV = hasCV ? c.cvVersions[c.cvVersions.length - 1] : null;
  const openCVInNewTab = (fileName) => {
    if (!hasCV || !fileName) { setDownloadMsg('CV not uploaded yet!!'); return; }
    const fileObj = c.cvVersions.find(v => v.name === fileName);
    if (!fileObj || !fileObj.fileData || fileObj.fileData.length < 100) { setDownloadMsg('CV not uploaded yet!!'); return; }
    try {
      const newTab = window.open('', '_blank');
      if (!newTab) { setDownloadMsg('Browser blocked new tab. Allow popups, then click View again.'); return; }
      newTab.document.title = fileName;
      const iframe = newTab.document.createElement('iframe');
      iframe.src = fileObj.fileData;
      iframe.style.cssText = 'width:100%;height:100vh;border:none;';
      newTab.document.body.style.margin = '0';
      newTab.document.body.appendChild(iframe);
      setDownloadMsg('Opening: ' + fileName + ' - CV opened in another tab.');
    } catch (e) { setDownloadMsg('Could not open CV. Try Download instead.'); }
  };
  const handleDownload = (fileName) => {
    if (!hasCV || !fileName) { setDownloadMsg('CV not uploaded yet!!'); return; }
    const fileObj = c.cvVersions.find(v => v.name === fileName);
    if (!fileObj || !fileObj.fileData || fileObj.fileData.length < 100) { setDownloadMsg('CV not uploaded yet!!'); return; }
    const link = document.createElement('a'); link.href = fileObj.fileData; link.download = fileName; document.body.appendChild(link); link.click(); document.body.removeChild(link);
    setDownloadMsg('Downloading: ' + fileName + ' - Check your Downloads folder.');
  };
  return (
    <div className="section" style={{ maxWidth: 700, margin: '0 auto' }}>
      <button onClick={() => navigate('/login')}>← Back</button>
      {downloadMsg && <div style={{ background: downloadMsg.indexOf('not uploaded') > -1 ? '#FFE5E5' : '#E6F4EA', border: downloadMsg.indexOf('not uploaded') > -1 ? '2px solid #DC3545' : '2px solid #0E7A3E', padding: 16, borderRadius: 8, textAlign: 'center', fontWeight: 800, fontSize: 18, color: downloadMsg.indexOf('not uploaded') > -1 ? '#DC3545' : '#0E7A3E', margin: '12px 0' }}>📄 {downloadMsg} <span style={{ cursor: 'pointer', marginLeft: 10 }} onClick={() => setDownloadMsg('')}>✕</span></div>}
      <div className="card"><p style={{ color: '#D4AF37', fontWeight: 800 }}>EMPLOYER VIEW - CV ONLY</p><h2>CV - Candidate #{c.id}</h2><p style={{ color: '#6B7280' }}>You see CV only because this candidate applied to YOUR job. Name, email, phone, address hidden until you Invite.</p><p><b>Role:</b> {c.role} | <b>Location:</b> {c.location}</p></div>
      <div className="card" style={{ marginTop: 20 }}><h3>CV Document</h3>{!hasCV ? (<div><div style={{ background: '#FFE5E5', padding: 20, textAlign: 'center', borderRadius: 8, fontWeight: 800, fontSize: 18, color: '#DC3545' }}>📄 CV not uploaded yet!!</div><p style={{ textAlign: 'center' }}>This candidate has not uploaded a CV yet.</p><button className="btn-gold" onClick={() => handleDownload(null)}>📄 Try Download CV</button></div>) : (<div><p><b>CURRENT CV:</b> {currentCV.name} ({currentCV.size})</p><button className="btn-gold" onClick={() => openCVInNewTab(currentCV.name)}>👁️ View CV in Another Tab</button><button className="btn-navy" style={{ marginLeft: 8 }} onClick={() => handleDownload(currentCV.name)}>⬇️ Download CV</button><p style={{ marginTop: 12 }}><b>ARCHIVE:</b></p>{c.cvVersions.slice(0, -1).map((v, i) => <span key={i}><button className="btn-gold" style={{ marginRight: 8, marginBottom: 8 }} onClick={() => openCVInNewTab(v.name)}>👁️ View: {v.name}</button><button className="btn-navy" style={{ marginRight: 8, marginBottom: 8 }} onClick={() => handleDownload(v.name)}>⬇️ Download: {v.name}</button><br /></span>)}{c.cvVersions.length === 1 && <p>No archive yet.</p>}</div>)}</div>
    </div>
  );
}

// End Part 2

// START PART 3 / 6 - App State + Register / Login / CV Click - App STAYS OPEN
// ===== SUPER ADMIN PASSWORD BEGIN =====
// Initial password is STILL "Admin123" for first-time setup ONLY.
// SUPER ADMIN MUST CHANGE IT IMMEDIATELY AFTER FIRST LOGIN.
// NEVER share this password in chat, screenshots, or GitHub.
// ===== SUPER ADMIN PASSWORD END =====
const SUPER_ADMIN_PASSWORD = 'Admin123';

// CORRECTED: Added hashPassword - Part 3 used it in handleLogin but it was never defined anywhere. Without this, Render fails with "hashPassword is not defined" on Super Admin login.
const hashPassword = async (pw) => {
  try {
    const enc = new TextEncoder().encode(pw || '');
    const buf = await crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) { return 'hash_' + (pw || ''); }
};

function EyeWrap({ show, onToggle, children }) { return (<div style={{ position: 'relative', width: '100%' }}>{children}<button type="button" onClick={onToggle} style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 18 }}>{show ? 'X' : 'EYE'}</button></div>); }
function ChangePasswordBox({ title, current, setCurrent, showCurrent, setShowCurrent, newPass, setNewPass, showNew, setShowNew, confirm, setConfirm, showConfirm, setShowConfirm, onSubmit }) { return (<div style={{ border: '2px solid #D4AF37', padding: 14, borderRadius: 8, marginTop: 14 }}><h3>{title}</h3><label>Current Password</label><EyeWrap show={showCurrent} onToggle={() => setShowCurrent(!showCurrent)}><input type={showCurrent ? 'text' : 'password'} value={current} onChange={e => setCurrent(e.target.value)} placeholder="Enter current password" style={{ width: '100%', paddingRight: 42 }} /></EyeWrap><label>New Password (min 6)</label><EyeWrap show={showNew} onToggle={() => setShowNew(!showNew)}><input type={showNew ? 'text' : 'password'} value={newPass} onChange={e => setNewPass(e.target.value)} placeholder="New password" style={{ width: '100%', paddingRight: 42 }} /></EyeWrap><label>Confirm New Password</label><EyeWrap show={showConfirm} onToggle={() => setShowConfirm(!showConfirm)}><input type={showConfirm ? 'text' : 'password'} value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Type new password again" style={{ width: '100%', paddingRight: 42 }} /></EyeWrap><button className="btn-gold" style={{ marginTop: 10, width: '100%' }} onClick={onSubmit}>Change Password</button></div>); }

function App() {
  // ===== APP STATE - DATABASE BEGIN =====
  const [candidates, setCandidates] = useState(() => loadDB('jobskillsnigeria_candidates', initialCandidates));
  const [employers, setEmployers] = useState(() => loadDB('jobskillsnigeria_employers', initialEmployers));
  const [usersDB, setUsersDB] = useState(() => loadDB('jobskillsnigeria_users', []));
  const [applicationsDB, setApplicationsDB] = useState(() => loadDB('jobskillsnigeria_applications', []));
  const [outbox, setOutbox] = useState(() => loadDB('jobskillsnigeria_emails', []));
  const [activities, setActivities] = useState(() => loadDB('jobskillsnigeria_activities', []));
  const [views, setViews] = useState(() => loadDB('jobskillsnigeria_views', 0));
  const [user, setUser] = useState(() => loadDB('jobskillsnigeria_session', null));
  const [jobs, setJobs] = useState(() => loadDB('jobskillsnigeria_jobs', initialJobs));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false); //***LOCALHOST MENU - dropdown on mobile only***
  const [jasperInvites, setJasperInvites] = useState(() => loadDB('jobskillsnigeria_jasper', []));
  // ===== APP STATE - DATABASE END =====

  // PART 3   =========== APP STATE - FORMS BEGIN =====

  useEffect(() => {
    const tick = async () => {
      if (!navigator.onLine) return;
      let queue = [];
      try { queue = JSON.parse(localStorage.getItem('jobskillsnigeria_pending_emails') || '[]'); } catch { queue = []; }
      if (!queue.length) return;
      const item = queue[0];
      try {
        const r = await fetch(API + item.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item.payload) });
        const data = await r.json().catch(() => ({}));
        if (r.ok && (data.success || data.ok)) {
          queue.shift();
          localStorage.setItem('jobskillsnigeria_pending_emails', JSON.stringify(queue));
          console.log('✅ Queued email sent:', item.endpoint, '->', item.payload.to || item.payload.candidateEmail || item.payload.employerEmail || '');
        } else {
          item.tries = (item.tries || 0) + 1;
          if (item.tries >= 10) { queue.shift(); localStorage.setItem('jobskillsnigeria_pending_emails', JSON.stringify(queue)); console.log('❌ Queued email gave up after 10 tries:', item.endpoint); }
          else { queue[0] = item; localStorage.setItem('jobskillsnigeria_pending_emails', JSON.stringify(queue)); }
        }
      } catch (e) {}
    };
    const t = setInterval(tick, 30000);
    const onOnline = () => { console.log('📶 Network back - retrying queued emails...'); tick(); };
    window.addEventListener('online', onOnline);
    return () => { clearInterval(t); window.removeEventListener('online', onOnline); };
  }, []);
  // ===== EMAIL QUEUE AUTO-RETRY - END =====
  const [newJob, setNewJob] = useState({ title: '', location: '', salary: '', desc: '' });
  const [editJob, setEditJob] = useState(null);
  const formatNaira = (s) => { if (!s) return '₦0'; if ((s + '').includes('₦')) return s; if ((s + '').toLowerCase().includes('negotiable')) return 'Negotiable'; const n = (s + '').replace(/[^0-9]/g, ''); if (!n) return s; return '₦' + Number(n).toLocaleString('en-NG'); };
  const isOlderThan14Days = (dateStr) => { const d = new Date(dateStr); if (isNaN(d)) return false; return (Date.now() - d.getTime()) > 14 * 24 * 60 * 60 * 1000; };
  const [search, setSearch] = useState(''); const [jobSearch, setJobSearch] = useState('');
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [role, setRole] = useState('candidate');
  const [reg, setReg] = useState({ name: '', email: '', password: '', role: 'candidate' }); const [regPhone, setRegPhone] = useState(''); const [regAddress, setRegAddress] = useState('');
  // ===== APP STATE - FORMS END =====

  // ===== EMPLOYER ID VERIFICATION BEGIN =====
  // NIN / BVN / PVC / PASSPORT - Free Listing, Paid to Hire
  const [regIdType, setRegIdType] = useState('NIN'); const [regIdNumber, setRegIdNumber] = useState('');
  const checkIdNumber = (type, num) => { const n = (num || '').trim().toUpperCase(); if (type === 'NIN') return /^[0-9]{11}$/.test(n); if (type === 'BVN') return /^[0-9]{11}$/.test(n); if (type === 'PVC') return /^[A-Z0-9]{19}$/.test(n); if (type === 'PASSPORT') return /^[A-Z][0-9]{8}$/.test(n) || /^[A-Z0-9]{9}$/.test(n); return false; };
  const [verifyStep, setVerifyStep] = useState(false); const [verifyCode, setVerifyCode] = useState(''); const [genCode, setGenCode] = useState('');
  // ===== EMPLOYER ID VERIFICATION END =====

  // ===== APP STATE - EDIT / ADMIN BEGIN =====
  const [editCand, setEditCand] = useState(null); const [editEmp, setEditEmp] = useState(null);
  const [editAdmin, setEditAdmin] = useState(null);
  const [empProfile, setEmpProfile] = useState({ company: '', phone: '', location: '', about: '' });
  const [campaignTo, setCampaignTo] = useState('ALL'); const [campaignSubject, setCampaignSubject] = useState(''); const [campaignBody, setCampaignBody] = useState('');
  const [selectedFile, setSelectedFile] = useState(null); const [pageError, setPageError] = useState(null); const [successMsg, setSuccessMsg] = useState(''); const [uploadStatus, setUploadStatus] = useState('');
  const [showPayment, setShowPayment] = useState(false); const [paymentFor, setPaymentFor] = useState('Employer - ₦10,000 / 3 Months');
  const [paying, setPaying] = useState(false);
  const [newAdminName, setNewAdminName] = useState(''); const [newAdminEmail, setNewAdminEmail] = useState(''); const [newAdminPass, setNewAdminPass] = useState('');
  const [newEmpName, setNewEmpName] = useState(''); const [newEmpEmail, setNewEmpEmail] = useState(''); const [newEmpPass, setNewEmpPass] = useState(''); const [newEmpPhone, setNewEmpPhone] = useState('');
  const [newCandName, setNewCandName] = useState(''); const [newCandEmail, setNewCandEmail] = useState(''); const [newCandPass, setNewCandPass] = useState(''); const [newCandPhone, setNewCandPhone] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [cvNotice, setCvNotice] = useState('');
  const [adminTab, setAdminTab] = useState('employers');
  const [adminPage, setAdminPage] = useState(1);
  // ===== APP STATE - EDIT / ADMIN END =====

  // ===== ARCHIVE - EVERYTHING RECORDED - BEGIN =====
  // Delete = Archive, never erase. Full original post kept for trace / scam proof.
  const [jobArchive, setJobArchive] = useState(() => loadDB('jobskillsnigeria_job_archive', []));
  const [employerArchive, setEmployerArchive] = useState(() => loadDB('jobskillsnigeria_employer_archive', []));
  const [candidateArchive, setCandidateArchive] = useState(() => loadDB('jobskillsnigeria_candidate_archive', []));
  const [jobEditHistory, setJobEditHistory] = useState(() => loadDB('jobskillsnigeria_job_edit_history', []));
  // ===== ARCHIVE - EVERYTHING RECORDED - END =====

  // ===== ARCHIVE BACKUP - BEGIN =====
  // Periodic backup to Super Admin + SUPER backup any period to any period. Once CONFIRMED sent, storage cleared for that period.
  const [backupFrom, setBackupFrom] = useState('');
  const [backupTo, setBackupTo] = useState('');
  const [archiveBackupLogs, setArchiveBackupLogs] = useState(() => loadDB('jobskillsnigeria_archive_backups', []));
  const [lastArchiveBackupAt, setLastArchiveBackupAt] = useState(() => loadDB('jobskillsnigeria_last_archive_backup', ''));
  // ===== ARCHIVE BACKUP - END =====

 
const [editMyProfile, setEditMyProfile] = useState(null); const [pageViews, setPageViews] = useState(() => loadDB('jobskillsnigeria_page_views', [])); const [pageViewCounts, setPageViewCounts] = useState(() => loadDB('jobskillsnigeria_page_view_counts', {})); const [cvDeleteConfirm, setCvDeleteConfirm] = useState(null);
const [candidateEditHistory, setCandidateEditHistory] = useState(() => loadDB('jobskillsnigeria_candidate_edit_history', []));
const [candidateLoginLogs, setCandidateLoginLogs] = useState(() => loadDB('jobskillsnigeria_candidate_logins', []));

  // ===== CANDIDATE SUBSCRIPTION HELPERS BEGIN =====
  // 10 FREE Applications, Then ₦5,000 / 3 Months Unlimited - Reminder 1 week before expiry
  const candidateFreeAppsLeft = () => { if (!user || user.role !== 'candidate') return 999; const myApps = (applicationsDB || []).filter(a => a.candidateEmail === user.email); return Math.max(0, 10 - myApps.length); };
  const candidateAppsCount = () => { if (!user || user.role !== 'candidate') return 0; return (applicationsDB || []).filter(a => a.candidateEmail === user.email).length; };
  const candidateSub = () => { if (!user) return null; return candidates.find(c => (c.email || '').toLowerCase() === (user.email || '').toLowerCase()); };
  const candidateHasActiveSub = () => { const c = candidateSub(); if (!c?.candidatePaid) return false; if (!c?.candidateAccessUntil || c.candidateAccessUntil === '-') return false; return new Date(c.candidateAccessUntil) >= new Date(); };
  const candidateDaysLeft = () => { const c = candidateSub(); if (!c?.candidateAccessUntil || c.candidateAccessUntil === '-') return 999; return Math.ceil((new Date(c.candidateAccessUntil) - new Date()) / (1000 * 60 * 60 * 24)); };
  const candidateIsExpired = () => { const c = candidateSub(); if (!c?.candidatePaid) return false; if (!c?.candidateAccessUntil || c.candidateAccessUntil === '-') return false; return new Date(c.candidateAccessUntil) < new Date(); };
  // ===== CANDIDATE SUBSCRIPTION HELPERS END =====

  // ===== PAGINATION BEGIN - 25 per page =====
  const [adminJobsPage, setAdminJobsPage] = useState(1);
  const [adminCandPage, setAdminCandPage] = useState(1);
  const [adminAppsPage, setAdminAppsPage] = useState(1);

  const [adminEmpPage, setAdminEmpPage] = useState(1);

  const [adminLoginPage, setAdminLoginPage] = useState(1);
  const [adminVisitPage, setAdminVisitPage] = useState(1);
  const ADMIN_JOBS_PER_PAGE = 25;
  const ADMIN_CAND_PER_PAGE = 25;
  const ADMIN_APPS_PER_PAGE = 25;
  const ADMIN_EMP_PER_PAGE = 25;
  const ADMIN_LOGIN_PER_PAGE = 25;
  const ADMIN_VISIT_PER_PAGE = 25;
  const [jobsPage, setJobsPage] = useState(1);
  const JOBS_PER_PAGE = 25;
  // ===== PAGINATION END =====

  // ===== ADMIN LOGS BEGIN =====
  const [loginLogs, setLoginLogs] = useState(() => loadDB('jobskillsnigeria_login_logs', []));
  const [adminPageLogs, setAdminPageLogs] = useState(() => loadDB('jobskillsnigeria_admin_pages', []));
  const prevUserRef = useRef(null);
  const isSuperAdmin = user?.email === SUPER_ADMIN_EMAIL || user?.role === 'super_admin';
  const isAdmin = user?.role === 'admin' || isSuperAdmin;
  // ===== ADMIN LOGS END =====

  // ===== EFFECTS - SAVE TO LOCALSTORAGE BEGIN =====
  useEffect(() => { const n = views + 1; setViews(n); saveDB('jobskillsnigeria_views', n); }, []);
  useEffect(() => { saveDB('jobskillsnigeria_candidates', candidates); }, [candidates]);
  useEffect(() => { saveDB('jobskillsnigeria_employers', employers); }, [employers]);
  useEffect(() => { saveDB('jobskillsnigeria_users', usersDB); }, [usersDB]);
  useEffect(() => { saveDB('jobskillsnigeria_applications', applicationsDB); }, [applicationsDB]);
  useEffect(() => { saveDB('jobskillsnigeria_jobs', jobs); }, [jobs]);
  useEffect(() => { saveDB('jobskillsnigeria_session', user); }, [user]);
  useEffect(() => { saveDB('jobskillsnigeria_activities', activities); }, [activities]);
  useEffect(() => { saveDB('jobskillsnigeria_login_logs', loginLogs); }, [loginLogs]);
  useEffect(() => { saveDB('jobskillsnigeria_admin_pages', adminPageLogs); }, [adminPageLogs]);
  useEffect(() => { saveDB('jobskillsnigeria_jasper', jasperInvites); }, [jasperInvites]);
  useEffect(() => { saveDB('jobskillsnigeria_job_archive', jobArchive); }, [jobArchive]);
  useEffect(() => { saveDB('jobskillsnigeria_employer_archive', employerArchive); }, [employerArchive]);
  useEffect(() => { saveDB('jobskillsnigeria_candidate_archive', candidateArchive); }, [candidateArchive]);
  useEffect(() => { saveDB('jobskillsnigeria_job_edit_history', jobEditHistory); }, [jobEditHistory]);
  useEffect(() => { saveDB('jobskillsnigeria_archive_backups', archiveBackupLogs); }, [archiveBackupLogs]);
  useEffect(() => { saveDB('jobskillsnigeria_last_archive_backup', lastArchiveBackupAt); }, [lastArchiveBackupAt]);
  useEffect(() => { saveDB('jobskillsnigeria_candidate_edit_history', candidateEditHistory); }, [candidateEditHistory]); useEffect(() => { saveDB('jobskillsnigeria_page_views', pageViews); }, [pageViews]); useEffect(() => { saveDB('jobskillsnigeria_page_view_counts', pageViewCounts); }, [pageViewCounts]);
useEffect(() => { saveDB('jobskillsnigeria_candidate_logins', candidateLoginLogs); }, [candidateLoginLogs]);
  // ===== EFFECTS - SAVE TO LOCALSTORAGE END =====

  

  // ===== EFFECT - AUTO LOG ADMIN LOGIN / LOGOUT BEGIN =====
  useEffect(() => { const prev = prevUserRef.current; if (!prev && user && user.role === 'admin') { setLoginLogs(l => [...l, { id: Date.now(), name: user.name, email: user.email, role: user.role, loginAt: new Date().toLocaleString(), logoutAt: '' }]); } if (prev && !user && prev.role === 'admin') { setLoginLogs(l => { const copy = [...l]; for (let i = copy.length - 1; i >= 0; i--) { if ((copy[i].email || '').toLowerCase() === (prev.email || '').toLowerCase() && !copy[i].logoutAt) { copy[i] = { ...copy[i], logoutAt: new Date().toLocaleString() }; break; } } return copy; }); } prevUserRef.current = user; }, [user]);
  const logAdminPage = (visit) => { setAdminPageLogs(prev => [...prev, { id: Date.now() + Math.random(), ...visit }]); }; const logPageView = (visit) => { setPageViews(prev => [{ id: Date.now() + Math.random(), ...visit }, ...(prev || [])]); setPageViewCounts(prev => ({ ...(prev || {}), [visit.page]: ((prev || {})[visit.page] || 0) + 1 })); };
  useEffect(() => { setJobsPage(1); }, [jobSearch]);
  useEffect(() => { if (user && user.role === 'candidate') { setCandidateLoginLogs(prev => [{ candidateName: user.name, candidateEmail: user.email, candidateId: user.candidateId || '', loginAt: new Date().toLocaleString() }, ...(prev || [])]); } }, [user?.email]);
  // ===== EFFECT - AUTO LOG ADMIN LOGIN / LOGOUT END =====
  

  // ===== EFFECT - AUTO CLEAR OLD TRACKS BEGIN =====
  useEffect(() => { setCandidates(prev => { const hasExpired = (prev || []).some(c => (c.cvViews || []).some(v => isOlderThan14Days(v.date))); if (!hasExpired) return prev; return (prev || []).map(c => ({ ...c, cvViews: (c.cvViews || []).filter(v => !isOlderThan14Days(v.date)) })); }); setActivities(prev => { const hasExpired = (prev || []).some(a => isOlderThan14Days(a.date)); if (!hasExpired) return prev; return (prev || []).filter(a => !isOlderThan14Days(a.date)); }); }, []);
  // ===== EFFECT - AUTO CLEAR OLD TRACKS END =====

  // ===== EFFECT - AUTO SCROLL TO EDIT FORM BEGIN =====
  useEffect(() => { if (editEmp || editCand || editAdmin || editJob || pendingDelete) { setTimeout(() => { const el = document.getElementById('edit-form-top'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); else window.scrollTo({ top: 0, behavior: 'smooth' }); }, 120); } }, [editEmp, editCand, editAdmin, editJob, pendingDelete]);
  // ===== EFFECT - AUTO SCROLL TO EDIT FORM END =====

  // ===== EFFECT - AUTO LOGOUT DISABLED ADMIN BEGIN =====
  useEffect(() => { if (!user || user.role !== 'admin') return; const stillThere = (usersDB || []).find(u => (u.email || '').toLowerCase() === (user.email || '').toLowerCase() && u.role === 'admin'); if (!stillThere) { setUser(null); setPageError({ title: 'Account Disabled', message: 'Your Account is disabled for Security Reasons!!! Contact the Administrator to reverse this condition!!!', actionText: 'Back to Home', actionLink: '/' }); return; } if (stillThere.suspended || stillThere.disabled) { setUser(null); setPageError({ title: 'Account Disabled', message: 'Your Account is disabled for Security Reasons!!! Contact the Administrator to reverse this condition!!!', actionText: 'Back to Home', actionLink: '/' }); } }, [usersDB, user?.email, user?.role]);
  // ===== EFFECT - AUTO LOGOUT DISABLED ADMIN END =====

  // ===== HELPERS - ACTIVITY / ERROR / SUCCESS BEGIN =====
  const addActivity = (text) => { const a = { text, date: new Date().toLocaleString() }; setActivities(prev => [a, ...prev]); };
  const showError = (title, message, actionText, actionLink) => setPageError({ title, message, actionText, actionLink }); const clearError = () => setPageError(null);
  const showSuccess = (msg) => { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(''), 7000); };
  // ===== HELPERS - ACTIVITY / ERROR / SUCCESS END =====

  // ===== ARCHIVE BACKUP FUNCTIONS - FIXED - BEGIN =====
  // FIXED 1: No more "if total===0 return" - even empty period sends a TEST email so you know backup works.
  // FIXED 2: NEVER delete until backend CONFIRMS sent. If email fails, download file instead, keep archive.
  const buildArchiveBackup = (from, to) => {
    const fromT = from ? new Date(from + 'T00:00:00').getTime() : 0;
    const toT = to ? new Date(to + 'T23:59:59').getTime() : Date.now();
    const inRange = (d) => { const t = new Date(d || '').getTime(); if (isNaN(t)) return true; return t >= fromT && t <= toT; };
    return { from: from || 'START', to: to || new Date().toISOString().slice(0, 10), jobs: (jobArchive || []).filter(j => inRange(j.archivedAt)), employers: (employerArchive || []).filter(e => inRange(e.archivedAt)), candidates: (candidateArchive || []).filter(c => inRange(c.archivedAt)), editHistory: (jobEditHistory || []).filter(h => inRange(h.editedAt)), activities: (activities || []).filter(a => inRange(a.date)), loginLogs: (loginLogs || []).filter(l => inRange(l.loginAt)) };
  };
  const sendArchiveBackup = async (from, to, isAuto) => {
    const data = buildArchiveBackup(from, to);
    const total = data.jobs.length + data.employers.length + data.candidates.length + data.activities.length + data.loginLogs.length + data.editHistory.length;
    const subject = 'ARCHIVE BACKUP FILES FROM ' + data.from + ' TO ' + data.to;
    const body = subject + '\n\nJobs: ' + data.jobs.length + ' | Employers: ' + data.employers.length + ' | Candidates: ' + data.candidates.length + ' | Edit History: ' + data.editHistory.length + ' | Activities: ' + data.activities.length + ' | Logins: ' + data.loginLogs.length + '\n\nFULL DATA (JSON - keep this email as evidence):\n' + JSON.stringify(data, null, 2);
    let sent = false;
    try {
      const r = await fetch(API + '/api/send-archive-backup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: SUPER_ADMIN_EMAIL, subject, body, from: data.from, to: data.to, data }) });
      const res = await r.json().catch(() => ({}));
      if (r.ok && (res.success || res.ok || res.sent)) sent = true; else throw new Error('Backend said: ' + (res.error || r.status));
    } catch (e) { console.log('Archive backup backend failed:', e.message); sent = false; }
    if (!sent) {
      try { const blob = new Blob([body], { type: 'text/plain' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'ARCHIVE-BACKUP-' + data.from + '-TO-' + data.to + '.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url); } catch (err) {}
      if (!isAuto) showError('Backup Email FAILED', 'Backend /api/send-archive-backup is missing or failed. Backup DOWNLOADED as file instead - keep it. Archive NOT deleted. Add backend endpoint, then try again.', 'Back', '/dashboard');
      else addActivity('ARCHIVE BACKUP FAILED: ' + subject + ' - backend missing - file downloaded, archive NOT deleted');
      return;
    }
    const fromT = from ? new Date(from + 'T00:00:00').getTime() : 0;
    const toT = to ? new Date(to + 'T23:59:59').getTime() : Date.now();
    const outOfRange = (d) => { const t = new Date(d || '').getTime(); if (isNaN(t)) return true; return t < fromT || t > toT; };
    setJobArchive(prev => (prev || []).filter(j => outOfRange(j.archivedAt)));
    setEmployerArchive(prev => (prev || []).filter(e => outOfRange(e.archivedAt)));
    setCandidateArchive(prev => (prev || []).filter(c => outOfRange(c.archivedAt)));
    setJobEditHistory(prev => (prev || []).filter(h => outOfRange(h.editedAt)));
    setLastArchiveBackupAt(new Date().toLocaleString());
    setArchiveBackupLogs(prev => [{ id: Date.now(), from: data.from, to: data.to, sentAt: new Date().toLocaleString(), jobs: data.jobs.length, employers: data.employers.length, candidates: data.candidates.length, activities: data.activities.length, auto: isAuto ? 'AUTO' : 'MANUAL' }, ...(prev || [])]);
    addActivity('ARCHIVE BACKUP SENT + CONFIRMED: ' + subject + ' - ' + total + ' records - storage cleared for that period');
    if (!isAuto) showSuccess('✅ ' + subject + ' CONFIRMED sent to ' + SUPER_ADMIN_EMAIL + '. That period is now cleared. Check inbox + spam.');
  };
  // ===== AUTO BACKUP - FIXED - Every 7 days, reads last backup from localStorage, not empty state =====
  useEffect(() => {
    const lastRaw = localStorage.getItem('jobskillsnigeria_last_archive_backup') || '';
    const last = lastRaw ? new Date(lastRaw.replace(/\"/g, '')).getTime() : 0;
    if (last && Date.now() - last < 7 * 24 * 60 * 60 * 1000) return;
    const to = new Date().toISOString().slice(0, 10);
    const fromD = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    setTimeout(() => sendArchiveBackup(fromD, to, true), 3000);
  }, []);
  // ===== ARCHIVE BACKUP FUNCTIONS - FIXED - END =====

  // ===== FILTERED JOBS / CANDIDATES BEGIN =====
  const filteredJobs = sortJobsNewestFirst((jobs || []).filter(j => { const emp = (employers || []).find(e => (e.email || '').toLowerCase() === (j.employerEmail || '').toLowerCase()); if (emp && (!emp.paid || !emp.canInvite || emp.suspended || (emp.accessUntil && emp.accessUntil !== '-' && new Date(emp.accessUntil) < new Date()))) return false; return ((j.title || '') + ' ' + (j.company || '') + ' ' + (j.location || '')).toLowerCase().includes((jobSearch || '').toLowerCase()); }));
  const filtered = candidates.filter(c => { if (c.visibility === 'private' && user?.role !== 'admin' && user?.role !== 'super_admin' && user?.candidateId !== c.id) return false; if (!search.trim()) return true; return ((c.name || '') + ' ' + (c.role || '') + ' ' + (c.location || '')).toLowerCase().includes(search.toLowerCase()); });
  const myCand = candidates.find(c => c.id === user?.candidateId); const currentEmployer = employers.find(e => (e.email || '').toLowerCase() === (user?.email || '').toLowerCase()) || null;
  useEffect(() => { if (currentEmployer) setEmpProfile({ company: currentEmployer.name || '', phone: currentEmployer.phone || '', location: currentEmployer.location || 'Lagos', about: currentEmployer.about || '' }); }, [user?.email]);
  const isExpired = (emp) => { if (!emp?.accessUntil || emp.accessUntil === '-') return false; return new Date(emp.accessUntil) < new Date(); };
  const daysLeft = (emp) => { if (!emp?.accessUntil || emp.accessUntil === '-') return 999; return Math.ceil((new Date(emp.accessUntil) - new Date()) / (1000 * 60 * 60 * 24)); };
  // ===== FILTERED JOBS / CANDIDATES END =====

  // ===== HANDLE CV CLICK BEGIN =====
  const handleCVClick = (c) => {
    const hasCV = c.cvVersions && c.cvVersions.length > 0 && c.cvVersions.some(v => v.fileData && v.fileData !== 'real-upload' && v.fileData.length > 100);
    if (!hasCV) { setCvNotice('CV not uploaded yet!! - ' + c.name + ' has not uploaded a CV yet.'); setTimeout(() => setCvNotice(''), 6000); return; }
    setCvNotice('');
    if (!user) return showError('Login Required', 'Login as Approved Employer or Admin to view CV.', 'Login', '/login');
    if (user.role === 'candidate' && user.candidateId !== c.id) return showError('Access Denied', 'Candidates cannot view other CVs.', 'Back', '/dashboard');
    if (user.role === 'candidate' && user.candidateId === c.id) { window.location.href = '/dashboard'; return; }
    if (isAdmin) { window.location.href = '/admin-candidate/' + c.id; return; }
    if (user.role === 'employer') {
      const emp = employers.find(e => (e.email || '').toLowerCase() === (user.email || '').toLowerCase());
      if (!emp) return showError('Not Found', 'Employer record not found. Register + Pay first. Note: All funds received are non-refundable.', 'Pay Now', '/pricing');
      if (emp.suspended) return showError('Account Disabled', 'Your Account is disabled for Security Reasons!!! Contact the Administrator to reverse this condition!!!', 'Back', '/dashboard');
      if (!emp?.canInvite) return showError('Not Approved Yet', 'Pay ₦10,000 and wait for Admin approval. Note: All funds received are non-refundable.', 'Pay Now', '/pricing');
      if (isExpired(emp)) return showError('Subscription Expired', 'Your access expired on ' + emp.accessUntil + '. Renew ₦10,000 to continue viewing CVs. Note: All funds received are non-refundable.', 'Renew Now', '/pricing');
      const myJobIds = (jobs || []).filter(j => (j.employerEmail || '').toLowerCase() === (user.email || '').toLowerCase()).map(j => String(j.id));
      const appliedToMe = (applicationsDB || []).some(a => String(a.candidateId) === String(c.id) && myJobIds.indexOf(String(a.jobId)) !== -1);
      if (!appliedToMe) return showError('Not Your Applicant', 'You can only view CVs of candidates who applied to YOUR job. Post a job first, let them apply.', 'Back', '/dashboard');
      const view = { employer: user.name, date: new Date().toLocaleString(), status: 'Reviewing - Reply within 2 weeks or assume Not Interested' };
      setCandidates(candidates.map(x => x.id === c.id ? { ...x, cvViews: [...(x.cvViews || []), view] } : x));
      addActivity('Employer ' + user.name + ' viewed CV of ' + c.name);
      sendEmail(c.email, 'JobSkillsNigeria - Employer Viewed Your CV', 'Hello ' + c.name + ',\n\n' + user.name + ' has viewed your CV and is reviewing it.', outbox, setOutbox);
      window.location.href = '/cv-only/' + c.id; return;
    }
  };
  // ===== HANDLE CV CLICK END =====

  // ===== HANDLE REGISTER BEGIN =====
  const handleRegister = () => {
    if (!reg.name || !reg.email || !reg.password || !regPhone) return showError('Registration Incomplete', 'Fill Name, Email, Phone, Password.', 'Back', '/register');
    const newEmail = (reg.email || '').toLowerCase().trim();
    const exists = usersDB.find(u => (u.email || '').toLowerCase() === newEmail) || candidates.find(c => (c.email || '').toLowerCase() === newEmail) || employers.find(e => (e.email || '').toLowerCase() === newEmail);
    if (exists) return showError('Email Already Registered', 'Email ' + reg.email + ' already exists. One email = One account. Login instead.', 'Login', '/login');
    if (reg.role === 'employer') { if (!regIdNumber || !checkIdNumber(regIdType, regIdNumber)) return showError('Invalid ID', regIdType + ' number is not correct format. NIN / BVN = 11 digits, PVC = 19 characters, Passport = e.g. A12345678. Check and try again.', 'Back', '/register'); const idUsed = (employers || []).some(e => (e.idNumber || '').toLowerCase() === regIdNumber.trim().toLowerCase()) || (usersDB || []).some(u => (u.idNumber || '').toLowerCase() === regIdNumber.trim().toLowerCase()); if (idUsed) return showError('ID Already Used', 'This ' + regIdType + ' number is already registered. One ID = One Employer account.', 'Back', '/register'); }
    const code = Math.floor(100000 + Math.random() * 900000).toString(); setGenCode(code); setVerifyStep(true); sendVerificationEmail(reg.email, reg.name, code); showSuccess('Code sent to ' + reg.email);
  };
  // ===== HANDLE REGISTER END =====

  // ===== CONFIRM VERIFY BEGIN - CORRECTED =====
  // Candidate now saves password: reg.password. Employer saves idType + idNumber + idVerified: true - Super Admin CAN see full NIN.
  const confirmVerify = () => {
    if (verifyCode !== genCode) return showError('Wrong Code', 'Code incorrect. Check email.', 'Try Again', '/register');
    const newUser = { name: reg.name, email: reg.email, password: reg.password, role: reg.role, verified: true, idType: reg.role === 'employer' ? regIdType : '', idNumber: reg.role === 'employer' ? regIdNumber.trim() : '' };
    setUsersDB([...usersDB, newUser]);
    if (reg.role === 'candidate') { const nid = Date.now(); setCandidates([...candidates, { id: nid, name: reg.name, email: reg.email, password: reg.password, phone: regPhone, address: regAddress, role: 'New Candidate', location: 'Lagos', education: 'To Update', exp: '0 yrs', skills: 'To Update', status: 'Available', visibility: 'public', disabled: false, flagged: false, cvViews: [], cvVersions: [], applications: [], candidatePaid: false, candidateAccessUntil: '-' }]); setUser({ role: 'candidate', email: reg.email, name: reg.name, candidateId: nid }); sendEmail(reg.email, 'JobSkillsNigeria - Welcome! You Have 10 FREE Applications', 'Hello ' + reg.name + ',\n\nWelcome to JobSkillsNigeria.com!\n\nYou have 10 FREE job applications.\nApply for any 10 jobs FREE.\n\nAfter your 10 FREE applications, pay just ₦5,000 ONCE to apply UNLIMITED for 3 Months.\nYou will get a reminder email 1 week before your 3 months expires.\n\nStart applying now: jobskillsnigeria.com/jobs\n\nGood luck!', outbox, setOutbox); }
    else { setEmployers([...employers, { id: Date.now(), name: reg.name, email: reg.email, password: reg.password, idType: regIdType, idNumber: regIdNumber.trim(), idVerified: true, listedFree: true, status: 'FREE LISTING - Pay To Post Jobs / Invite', canInvite: false, paid: false, accessUntil: '-', suspended: false, suspendReason: '' }]); setUser({ role: 'employer', email: reg.email, name: reg.name }); setPaymentFor('Employer - ₦10,000 / 3 Months'); setShowPayment(true); }
    addActivity('New ' + reg.role + ' registered: ' + reg.name + ' (' + reg.email + ')' + (reg.role === 'employer' ? ' - ' + regIdType + ' Verified - FREE LISTING' : '')); setVerifyStep(false); setRegIdNumber(''); showSuccess('Email verified! Welcome.' + (reg.role === 'employer' ? ' You are listed FREE. Pay ₦10,000 to Post Jobs / Invite. Note: All funds received are non-refundable.' : ' You have 10 FREE applications. After that ₦5,000 for 3 Months Unlimited. Note: All funds received are non-refundable.'));
    window.location.href = '/dashboard';
  };
  // ===== CONFIRM VERIFY END =====

  // ===== HANDLE LOGIN BEGIN =====
  const handleLogin = async () => {
    const emailLower = (email || '').toLowerCase().trim();
    const checkUser = usersDB.find(u => (u.email || '').toLowerCase() === emailLower);
    if (emailLower !== SUPER_ADMIN_EMAIL.toLowerCase() && checkUser?.disabled) return showError('Account Disabled', 'Your Account is disabled for Security Reasons!!! Contact the Administrator to reverse this condition!!!', 'Back', '/login');
    const checkCand = candidates.find(c => (c.email || '').toLowerCase() === emailLower); if (checkCand?.disabled) return showError('Account Disabled', 'Your Account is disabled for Security Reasons!!! Contact the Administrator to reverse this condition!!!', 'Back', '/login');
    if (role === 'admin' && checkUser?.role === 'admin' && (checkUser.suspended || checkUser.disabled)) return showError('Account Disabled', 'Your Account is disabled for Security Reasons!!! Contact the Administrator to reverse this condition!!!', 'Back', '/login');
    if (role === 'admin' && checkUser && checkUser.role !== 'admin' && emailLower !== SUPER_ADMIN_EMAIL.toLowerCase()) return showError('Not An Admin', 'This email is not an Admin account.', 'Back', '/login');
    const checkEmp = employers.find(e => (e.email || '').toLowerCase() === emailLower);
    if (role === 'employer' && checkEmp?.suspended) return showError('Account Disabled', 'Your Account is disabled for Security Reasons!!! Contact the Administrator to reverse this condition!!!', 'Back', '/login');
    if (role === 'employer' && checkEmp && checkEmp.accessUntil && checkEmp.accessUntil !== '-' && isExpired(checkEmp)) return showError('Subscription Expired', 'Your 3 months has elapsed on ' + checkEmp.accessUntil + '. Please renew ₦10,000 to login again. Note: All funds received are non-refundable.', 'Renew Now', '/pricing');
    const found = usersDB.find(u => (u.email || '').toLowerCase() === emailLower && u.password === password && u.role === role);
    if (found) { if (found.role === 'admin' && (found.suspended || found.disabled)) return showError('Account Disabled', 'Your Account is disabled for Security Reasons!!! Contact the Administrator to reverse this condition!!!', 'Back', '/login'); const cand = candidates.find(c => (c.email || '').toLowerCase() === emailLower); setUser({ role: found.role, email: found.email, name: found.name, candidateId: cand?.id }); showSuccess('Welcome back, ' + found.name + '!'); window.location.href = '/dashboard'; return; }
    if (role === 'employer' && checkEmp && checkEmp.password && checkEmp.password === password) { setUser({ role: 'employer', email: checkEmp.email, name: checkEmp.name }); showSuccess('Welcome back, ' + checkEmp.name + '!'); window.location.href = '/dashboard'; return; }
    if (emailLower === SUPER_ADMIN_EMAIL.toLowerCase()) {
      if (role !== 'super_admin') return showError('Wrong Role', 'This is a Super Admin email. Select Role = Super Admin to login. Admin cannot use Super Admin login.', 'Back', '/login');
      const storedHash = localStorage.getItem('jobskillsnigeria_super_admin_hash');
      if (storedHash) { const typedHash = await hashPassword(password); if (typedHash !== storedHash) return showError('Login Failed', 'Email, password or role incorrect. If you forgot it, use Reset via jonaoze@gmail.com.', 'Try Again', '/login'); }
      else { if (password !== SUPER_ADMIN_PASSWORD) return showError('Login Failed', 'Email, password or role incorrect.', 'Try Again', '/login'); showSuccess('⚠️ You are using the INITIAL password Admin123. Go to Menu > Change Password NOW for protection!'); }
      setUser({ role: 'super_admin', email, name: 'Super Admin - Jonathan Oze' });
      window.location.href = '/dashboard';
      return;
    }
    showError('Login Failed', 'Email, password or role incorrect.', 'Try Again', '/login');
  };
  // ===== HANDLE LOGIN END =====

  // End Part 3

// PART 4 / 6 - Upload / Invite / Disable / Admin / Apply / Delete / Payment

  // ===== PART 4 - ARCHIVE STATES - BEGIN =====
  const [applicationArchive, setApplicationArchive] = useState(() => loadDB('jobskillsnigeria_application_archive', []));
  const [adminArchive, setAdminArchive] = useState(() => loadDB('jobskillsnigeria_admin_archive', []));
  useEffect(() => { saveDB('jobskillsnigeria_application_archive', applicationArchive); }, [applicationArchive]);
  useEffect(() => { saveDB('jobskillsnigeria_admin_archive', adminArchive); }, [adminArchive]);
  // ===== PART 4 - ARCHIVE STATES - END =====

  const uploadCV = (cid) => {
    if (!selectedFile) return showError('No File Selected', 'Choose CV first.', 'Back', '/login');
    const duplicateOwner = candidates.find(c => c.id !== cid && (c.cvVersions || []).some(v => (v.name || '').toLowerCase() === selectedFile.name.toLowerCase()));
    const r = new FileReader();
    r.onload = (e) => {
      const nv = { name: selectedFile.name, size: (selectedFile.size / 1024).toFixed(0) + 'KB', date: new Date().toLocaleDateString(), hash: selectedFile.name.toLowerCase() + '-' + selectedFile.size, uploaded: true, fileData: e.target.result };
      setCandidates(candidates.map(c => { if (c.id !== cid) return c; if (duplicateOwner) return { ...c, cvVersions: [...(c.cvVersions || []), nv], flagged: true, flagReason: 'Duplicate CV - Same CV as ' + duplicateOwner.name + ' (' + duplicateOwner.email + '). Investigate.' }; return { ...c, cvVersions: [...(c.cvVersions || []), nv] }; }));
      if (duplicateOwner) { sendEmail(SUPER_ADMIN_EMAIL, '⚠️ FRAUD ALERT - Duplicate CV', 'Candidate ' + user.name + ' uploaded CV ' + selectedFile.name + ' matching ' + duplicateOwner.name + '. Investigate.', outbox, setOutbox); showSuccess('CV uploaded BUT FLAGGED: Same as ' + duplicateOwner.name + '. Admin notified.'); }

      else { setUploadStatus('✅ UPLOADED: ' + selectedFile.name + ' is now CURRENT. Old CVs in Archive. Employers see BOTH.'); sendEmail(user.email, 'JobSkillsNigeria - CV Uploaded', 'Your CV ' + selectedFile.name + ' uploaded successfully.', outbox, setOutbox); }
      addActivity('Candidate ' + user.name + ' uploaded CV ' + selectedFile.name); setSelectedFile(null);
    };
    r.readAsDataURL(selectedFile);
  };
  const inviteCandidate = (c, app) => {
    if (user?.role === 'employer' && !currentEmployer?.paid) return showError('FREE Listing Only', 'You are listed FREE. Pay ₦10,000 to Invite candidates. Note: All funds received are non-refundable.', 'Pay Now', '/pricing');
    if (user?.role === 'employer' && !currentEmployer?.canInvite) return showError('Not Approved', 'Wait for Admin approval after payment.', 'Back', '/login');
    const targetApp = app || (applicationsDB || []).find(a => String(a.candidateId) === String(c.id) && (jobs || []).some(j => String(j.id) === String(a.jobId) && (j.employerEmail || '').toLowerCase() === (user?.email || '').toLowerCase()));
    if (user?.role === 'employer' && !targetApp) return showError('Not Your Applicant', 'You can only invite candidates who applied to YOUR job.', 'Back', '/login');
    sendInviteEmail(c, user.name, user.email);
    if (targetApp) setApplicationsDB((applicationsDB || []).map(a => a.id === targetApp.id ? { ...a, status: 'Invited' } : a));
    addActivity('Employer ' + user.name + ' invited ' + c.name + ' for interview'); showSuccess('Invitation sent to ' + c.name + '.');
  };
  const rejectCandidate = (c, app) => {
    if (user?.role === 'employer' && !currentEmployer?.paid) return showError('FREE Listing Only', 'You are listed FREE. Pay ₦10,000 to Reject / Manage applicants. Note: All funds received are non-refundable.', 'Pay Now', '/pricing');
    if (user?.role === 'employer' && !currentEmployer?.canInvite) return showError('Not Approved', 'FREE Listing only. Pay ₦10,000 + Wait for Admin approval to Invite / Reject. Note: All funds received are non-refundable.', 'Back', '/login');
    const targetApp = app || (applicationsDB || []).find(a => String(a.candidateId) === String(c.id) && (jobs || []).some(j => String(j.id) === String(a.jobId) && (j.employerEmail || '').toLowerCase() === (user?.email || '').toLowerCase()));
    if (user?.role === 'employer' && !targetApp) return showError('Not Your Applicant', 'You can only reject candidates who applied to YOUR job.', 'Back', '/login');
    const rs = 'Did not qualify for this role - Employer review'; sendRejectEmail(c, user.name, user.email, rs);
    if (targetApp) setApplicationsDB((applicationsDB || []).map(a => a.id === targetApp.id ? { ...a, status: 'Rejected' } : a));
    addActivity('Employer ' + user.name + ' rejected ' + c.name); showSuccess('Rejection sent to ' + c.name + '.');
  };
  const postNewJob = () => {
    if (!user || user.role !== 'employer') return showError('Employer Only', 'Login as Employer to post.', 'Login', '/login');
    if (!currentEmployer?.paid) return showError('Payment Required', 'You are listed FREE. Pay ₦10,000 first to Post Jobs. Listing is FREE, Hiring is Paid. Note: All funds received are non-refundable.', 'Pay Now', '/pricing');
    if (!currentEmployer?.canInvite) return showError('Not Approved Yet', 'Wait for Admin approval after payment.', 'Back', '/login');
    if (currentEmployer?.suspended) return showError('Account Suspended', 'Your account is suspended: ' + (currentEmployer.suspendReason || 'Contact Admin'), 'Back', '/login');
    if (currentEmployer && isExpired(currentEmployer)) return showError('Subscription Expired', 'Your 3 months has elapsed. Please renew ₦10,000. Note: All funds received are non-refundable.', 'Back', '/login');
    if (!newJob.title || !newJob.location) return showError('Missing', 'Fill Job Title + Location.', 'Back', '/login');
    const jobToAdd = { id: Date.now(), title: newJob.title, company: currentEmployer?.name || user.company || user.name, location: newJob.location, salary: formatNaira(newJob.salary || 'Negotiable'), desc: newJob.desc || '', description: newJob.desc || '', employerEmail: user.email, createdAt: Date.now(), isNew: true, date: new Date().toLocaleString() };
    setJobs([jobToAdd, ...jobs]);
    setNewJob({ title: '', location: '', salary: '', desc: '' });
    addActivity('Employer ' + user.name + ' posted job ' + jobToAdd.title + ' - now on Home as NEW');
    showSuccess('Job Posted! Now FIRST on Home Page as Most Current.');
  };
  const approveEmployer = (id) => { const emp = (employers || []).find(e => e.id === id); if (emp && !emp.paid) return showError('FREE Listing - Not Paid', emp.name + ' is FREE LISTING only. They must Pay ₦10,000 first. You cannot Approve a FREE employer to Hire. Note: All funds received are non-refundable.', 'Back', '/login'); setEmployers(employers.map(e => e.id === id ? { ...e, status: 'APPROVED', canInvite: true, suspended: false, suspendReason: '', accessUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] } : e)); showSuccess('Employer approved - 3 months access started'); };
  //***SUPER ADMIN WAIVE - FOR TESTING DUMMY EMPLOYERS ONLY - Added to FINAL ONE FILE***
  const waiveEmployerPayment = (id) => { if (!isSuperAdmin) return showError('Super Admin Only', 'Only Super Admin can waive payment.', 'Back', '/login'); const emp = (employers || []).find(e => e.id === id); if (!emp) return; const until = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]; setEmployers(employers.map(e => e.id === id ? { ...e, paid: true, status: 'APPROVED - PAYMENT WAIVED BY SUPER ADMIN', canInvite: true, suspended: false, suspendReason: '', accessUntil: until, payRef: 'WAIVED-BY-SUPER-ADMIN-' + Date.now(), waived: true } : e)); addActivity('Super Admin WAIVED 10000 for employer ' + emp.name + ' (' + emp.email + ') - TEST / DUMMY - Can now post jobs'); showSuccess('Payment WAIVED for ' + emp.name + ' - They can now Post Jobs / Invite for 3 months. Marked as WAIVED in Archive.'); };
const waiveCandidatePayment = (id) => { if (!isSuperAdmin) return showError('Super Admin Only', 'Only Super Admin can waive payment', 'Back', '/login'); const cand = candidates.find(c => c.id === id); const pass = (cand && cand.password) || 'Test123'; if (cand) { setUsersDB(prev => { const exists = prev.find(u => (u.email || '').toLowerCase() === (cand.email || '').toLowerCase()); if (exists) return prev; return [...prev, { id: 'user-' + cand.id, email: cand.email, password: pass, role: 'candidate', name: cand.name }]; }); } const until = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]; setCandidates(candidates.map(c => c.id === id ? { ...c, candidatePaid: true, candidateAccessUntil: until, candidateAwaitVerification: false, waived: true, waivedAmount: 5000 } : c)); addActivity('Super Admin WAIVED 5000 for candidate ' + id + ' - TEST / DUMMY - Login password: ' + pass); showSuccess('Payment WAIVED - Candidate now has UNLIMITED for 3 months. Login password: ' + pass); };
const viewCandidateCV = (cand) => { if (!cand) return; logCVView(cand, (cand.cvVersions && cand.cvVersions.length > 0 ? cand.cvVersions[cand.cvVersions.length - 1].name : cand.cvFileName || 'CV')); const versions = cand.cvVersions || []; let fileObj = null; if (versions.length > 0) fileObj = versions[versions.length - 1]; if (!fileObj) { const fileName = cand.cvFileName || cand.cvName || cand.cv || cand.lastCV; if (fileName && typeof fileName === 'string' && fileName.length > 100) fileObj = { name: cand.cvFileName || 'CV', fileData: fileName }; } if (!fileObj || !fileObj.fileData || fileObj.fileData === 'real-upload' || String(fileObj.fileData).length < 100) return showError('No CV Found', 'This candidate has not uploaded a CV yet.', 'Back', ''); try { const newTab = window.open('', '_blank'); if (!newTab) return showError('Popup Blocked', 'Please allow popups to view CV.', 'Back', ''); newTab.document.title = (fileObj.name || cand.name + ' - CV'); const iframe = newTab.document.createElement('iframe'); iframe.src = fileObj.fileData; iframe.style.cssText = 'width:100%;height:100vh;border:none;'; newTab.document.body.style.margin = '0'; newTab.document.body.appendChild(iframe); } catch (e) { return showError('Could Not Open CV', 'Could not open CV. Try Download instead.', 'Back', ''); } };
const logCVView = (cand, fileName) => { if (!cand) return; const viewer = user?.name + ' (' + (user?.email || 'Guest') + ') - ' + (user?.role || 'guest'); setCandidates(prev => (prev || []).map(c => String(c.id) === String(cand.id) ? { ...c, cvViews: [...(c.cvViews || []), { viewer: viewer, viewerEmail: user?.email || '', viewerRole: user?.role || 'guest', fileName: fileName || '', viewedAt: new Date().toLocaleString() }], cvViewCount: (c.cvViewCount || 0) + 1 } : c)); };
const askDeleteCV = (candId, fileName) => { setCvDeleteConfirm({ candId, fileName }); }; const confirmDeleteCV = () => { if (!cvDeleteConfirm) return; const candId = cvDeleteConfirm.candId; const fileName = cvDeleteConfirm.fileName; const cand = (candidates || []).find(c => String(c.id) === String(candId)); if (!cand) return; const ver = (cand.cvVersions || []).find(v => v.name === fileName); if (!ver) return;  const deletedRec = { candidateId: cand.id, candidateName: cand.name, candidateEmail: cand.email, fileName: ver.name, fileSize: ver.size || '', fileDate: ver.date || '', deletedBy: user?.name + ' (' + (user?.email || '') + ') - ' + (user?.role || ''), deletedAt: new Date().toLocaleString(), reason: 'Candidate deleted wrong document' }; setCandidates(prev => (prev || []).map(c => String(c.id) === String(candId) ? { ...c, cvVersions: (c.cvVersions || []).filter(v => v.name !== fileName) } : c)); setCandidateArchive(prev => [deletedRec, ...(prev || [])]); addActivity('CV DELETED + ARCHIVED - ' + cand.name + ' deleted CV ' + fileName + ' by ' + (user?.email || '')); setCvDeleteConfirm(null); showSuccess('CV deleted: ' + fileName + '. Record kept in Archive.'); };
const toggleSuspendEmployer = (emp) => {
    if (emp.suspended) {
      setEmployers(employers.map(e => e.id === emp.id ? { ...e, suspended: false, suspendReason: '', status: 'APPROVED', canInvite: true } : e));
      setUsersDB(usersDB.map(u => (u.email || '').toLowerCase() === (emp.email || '').toLowerCase() ? { ...u, suspended: false } : u));
      addActivity('Admin unsuspended employer ' + emp.name);
      showSuccess('Employer ' + emp.name + ' UNSUSPENDED - Can login again.');
    } else {
      setEmployers(employers.map(e => e.id === emp.id ? { ...e, suspended: true, suspendReason: 'Suspended by Admin - Contact Admin', status: 'SUSPENDED', canInvite: false } : e));
      setUsersDB(usersDB.map(u => (u.email || '').toLowerCase() === (emp.email || '').toLowerCase() ? { ...u, suspended: true } : u));
      addActivity('Admin suspended employer ' + emp.name);
      showSuccess('Employer ' + emp.name + ' SUSPENDED.');
    }
  };
  const toggleDisableCandidate = (cand) => {
    if (cand.disabled) { setCandidates(candidates.map(c => c.id === cand.id ? { ...c, disabled: false, disableReason: '' } : c)); setUsersDB(usersDB.map(u => (u.email || '').toLowerCase() === (cand.email || '').toLowerCase() ? { ...u, disabled: false } : u)); showSuccess('Login ENABLED for ' + cand.name); }
    else { const reason = 'Disabled by Admin - Fraudulent registration / Duplicate identity - Under investigation'; setCandidates(candidates.map(c => c.id === cand.id ? { ...c, disabled: true, disableReason: reason, visibility: 'private' } : c)); setUsersDB(usersDB.map(u => (u.email || '').toLowerCase() === (cand.email || '').toLowerCase() ? { ...u, disabled: true } : u)); if ((user?.email || '').toLowerCase() === (cand.email || '').toLowerCase() && user?.role === 'candidate') setUser(null); addActivity('Admin disabled ' + cand.name + ' - ' + reason); showSuccess('Login DISABLED for ' + cand.name + '.'); }
  };
  const createAdmin = () => {
    if (!isSuperAdmin) return showError('Super Admin Only', 'Only Super Admin can create Admins.', 'Back', '/login');
    if (!newAdminName || !newAdminEmail || !newAdminPass) return showError('Incomplete', 'Fill Admin Name, Email, Password.', 'Back', '/login');
    if ((newAdminEmail || '').toLowerCase().trim() === SUPER_ADMIN_EMAIL.toLowerCase()) return showError('Reserved', 'You cannot create an Admin with the Super Admin email. There is ONLY ONE Super Admin. Use a different email.', 'Back', '/login');
    if (usersDB.find(u => (u.email || '').toLowerCase() === (newAdminEmail || '').toLowerCase()) || (employers || []).find(e => (e.email || '').toLowerCase() === (newAdminEmail || '').toLowerCase()) || (candidates || []).find(c => (c.email || '').toLowerCase() === (newAdminEmail || '').toLowerCase())) return showError('Exists', 'Email already exists. One email = One account.', 'Back', '/login');
    setUsersDB([...usersDB, { name: newAdminName, email: newAdminEmail, password: newAdminPass, role: 'admin', verified: true, suspended: false, disabled: false }]); addActivity('Super Admin created Admin ' + newAdminName + ' (' + newAdminEmail + ')'); setNewAdminName(''); setNewAdminEmail(''); setNewAdminPass(''); showSuccess('Admin ' + newAdminName + ' created. They can Disable but NEVER Delete.');
  };
  const toggleSuspendAdmin = (adminUser) => {
    if (!isSuperAdmin) return showError('Super Admin Only', 'Only Super Admin can suspend Admins.', 'Back', '/login');
    const em = (adminUser.email || '').toLowerCase();
    const isSuspended = adminUser.suspended || adminUser.disabled;
    setUsersDB(usersDB.map(u => (u.email || '').toLowerCase() === em ? { ...u, suspended: !isSuspended, disabled: !isSuspended } : u));
    if (!isSuspended && (user?.email || '').toLowerCase() === em && user?.role === 'admin') setUser(null);
    addActivity('Super Admin ' + (isSuspended ? 'unsuspended' : 'suspended') + ' Admin ' + adminUser.name + ' (' + adminUser.email + ')');
    showSuccess('Admin ' + adminUser.name + (isSuspended ? ' UNSUSPENDED - Can login again.' : ' SUSPENDED - Logged out immediately, cannot login.'));
  };
  const deleteAdmin = (adminUser) => {
    if (!isSuperAdmin) return showError('Super Admin Only', 'Only Super Admin can delete Admins.', 'Back', '/login');
    const em = (adminUser.email || '').toLowerCase();
    setAdminArchive(prev => [{ ...adminUser, archivedAt: new Date().toLocaleString(), archivedBy: user?.name + ' (' + (user?.email || '') + ')' }, ...(prev || [])]);
    setUsersDB(usersDB.filter(u => (u.email || '').toLowerCase() !== em));
    if ((user?.email || '').toLowerCase() === em && user?.role === 'admin') setUser(null);
    addActivity('Super Admin deleted Admin ' + adminUser.name + ' (' + adminUser.email + ') - ARCHIVED');
    showSuccess('Admin ' + adminUser.name + ' deleted - Access removed immediately. Record kept in Archive.');
  };
  const createEmployerByAdmin = () => {
    if (!newEmpName || !newEmpEmail || !newEmpPass) return showError('Incomplete', 'Fill Company Name, Email, Password.', 'Back', '/login');
    const em = (newEmpEmail || '').toLowerCase().trim();
    if (usersDB.find(u => (u.email || '').toLowerCase() === em) || employers.find(e => (e.email || '').toLowerCase() === em)) return showError('Exists', 'Email already exists.', 'Back', '/login');
    setEmployers([...employers, { id: Date.now(), name: newEmpName, email: newEmpEmail, password: newEmpPass, phone: newEmpPhone, idType: '', idNumber: '', idVerified: false, listedFree: true, status: 'FREE LISTING - Ask them to add NIN / BVN / PVC / Passport + Pay', canInvite: false, paid: false, accessUntil: '-', suspended: false, suspendReason: '' }]);
    setUsersDB([...usersDB, { name: newEmpName, email: newEmpEmail, password: newEmpPass, role: 'employer', verified: true }]);
    addActivity('Admin added employer ' + newEmpName + ' (' + newEmpEmail + ') - FREE LISTING until payment');
    setNewEmpName(''); setNewEmpEmail(''); setNewEmpPass(''); setNewEmpPhone('');
    showSuccess('Employer ' + newEmpName + ' added as FREE LISTING. Tell them to login and Pay ₦10,000 to become Active. Note: All funds received are non-refundable.');
  };
  const handleApplyClick = (job) => { if (!user) return showError('Login Required', 'Login as Candidate to apply.', 'Login', '/login'); if (user.role !== 'candidate') return showError('Candidates Only', 'Only Candidates can apply.', 'Back', '/jobs'); window.location.href = '/apply/' + job.id; };
  const submitApplicationFromPage = async (job, coverLetterText) => {
    if (!coverLetterText || !coverLetterText.trim()) return showError('Cover Letter Required', 'Write a cover letter.', 'Back', '/jobs');
    const already = applicationsDB.find(a => String(a.jobId) === String(job.id) && a.candidateEmail === user.email); if (already) return showError('Already Applied', 'You already applied for ' + job.title + ' on ' + already.date + '. Cannot apply twice.', 'Back', '/jobs');
    const myAppsCount = (applicationsDB || []).filter(a => a.candidateEmail === user.email).length;
    const candRec = candidates.find(c => (c.email || '').toLowerCase() === (user.email || '').toLowerCase());
    const hasActiveSub = candRec?.candidatePaid && candRec?.candidateAccessUntil && candRec.candidateAccessUntil !== '-' && new Date(candRec.candidateAccessUntil) >= new Date();
    if (myAppsCount >= 10 && !hasActiveSub) { setPaymentFor('Candidate - ₦5,000 / 3 Months Unlimited'); setShowPayment(true); return showError('10 FREE Applications Used', 'You have used your 10 FREE applications. Pay ₦5,000 ONCE to apply UNLIMITED for 3 Months. Reminder 1 week before expiry. Note: All funds received are non-refundable.', 'Pay ₦5,000 Now', '/pricing'); }
    const newApp = { id: Date.now(), jobId: job.id, jobTitle: job.title, company: job.company, candidateName: user.name, candidateEmail: user.email, candidateId: user.candidateId, coverLetter: coverLetterText, status: 'Received', date: new Date().toLocaleString(), employerEmail: job.employerEmail || '' };
    setApplicationsDB([...applicationsDB, newApp]); const targetId = user.candidateId || candidates.find(c => (c.email || '').toLowerCase() === (user.email || '').toLowerCase())?.id; if (targetId) setCandidates(candidates.map(c => c.id === targetId ? { ...c, applications: [...(c.applications || []), { job: job.title + ' - ' + job.company, status: 'Received' }] } : c));
    const employerEmail = job.employerEmail || employers.find(e => e.name === job.company)?.email || 'hr@jobskillsnigeria.com'; try { await fetch(API + '/api/apply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ employerEmail, employerName: job.company, candidateName: user.name, candidateEmail: user.email, jobTitle: job.title, coverLetter: coverLetterText }) }); } catch (e) { console.log(e); }
    addActivity('Candidate ' + user.name + ' applied for ' + job.title + (myAppsCount < 10 ? ' (FREE ' + (myAppsCount + 1) + '/10)' : ' (UNLIMITED 3 Months)')); showSuccess('Application sent to ' + job.company + '! ' + (myAppsCount < 10 ? 'FREE ' + (myAppsCount + 1) + '/10 - ' + (10 - (myAppsCount + 1)) + ' FREE left.' : 'UNLIMITED - 3 Months Active.')); window.location.href = '/login';
  };

  const askDeleteEmployer = (e) => { setPendingDelete({ type: 'employer', item: e }); setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50); };
  const askDeleteCandidate = (c) => { setPendingDelete({ type: 'candidate', item: c }); setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50); };
  const confirmDelete = () => {
    if (!pendingDelete) return;
    const by = user?.name + ' (' + (user?.email || '') + ')';
    const at = new Date().toLocaleString();
    if (pendingDelete.type === 'employer') {
      setEmployerArchive(prev => [{ ...pendingDelete.item, archivedAt: at, archivedBy: by, archivedReason: 'Deleted by Super Admin' }, ...(prev || [])]);
      const empJobs = (jobs || []).filter(j => (j.employerEmail || '').toLowerCase() === (pendingDelete.item.email || '').toLowerCase());
      if (empJobs.length) setJobArchive(prev => [...empJobs.map(j => ({ ...j, archivedAt: at, archivedBy: by, archivedReason: 'Employer deleted - job archived' })), ...(prev || [])]);
      setJobs((jobs || []).filter(j => (j.employerEmail || '').toLowerCase() !== (pendingDelete.item.email || '').toLowerCase()));
      setEmployers(employers.filter(x => x.id !== pendingDelete.item.id));
      addActivity('Super Admin deleted employer ' + pendingDelete.item.name + ' - ARCHIVED with ' + empJobs.length + ' jobs');
      showSuccess('Employer ' + pendingDelete.item.name + ' deleted from live list. Full record + jobs kept in Archive.');
    } else {
      const delEmail = (pendingDelete.item.email || '').toLowerCase().trim();
      setCandidateArchive(prev => [{ ...pendingDelete.item, archivedAt: at, archivedBy: by, archivedReason: 'Deleted by Super Admin' }, ...(prev || [])]);
      if (!delEmail) {
        setCandidates(candidates.filter(x => x.id !== pendingDelete.item.id));
      } else {
        setCandidates(candidates.filter(x => x.id !== pendingDelete.item.id && (x.email || '').toLowerCase().trim() !== delEmail));
        if (delEmail !== SUPER_ADMIN_EMAIL.toLowerCase()) {
          setUsersDB(usersDB.filter(u => (u.email || '').toLowerCase().trim() !== delEmail));
        }
      }
      addActivity('Super Admin deleted candidate ' + pendingDelete.item.name + ' - ARCHIVED');
      showSuccess('Candidate ' + pendingDelete.item.name + ' deleted from live list. Full record kept in Archive.');
    }
    setPendingDelete(null);
  };
  const cancelDelete = () => { setPendingDelete(null); };
  const deleteApplication = (id) => {
    const a = (applicationsDB || []).find(x => x.id === id);
    if (a) setApplicationArchive(prev => [{ ...a, archivedAt: new Date().toLocaleString(), archivedBy: user?.name + ' (' + (user?.email || '') + ')' }, ...(prev || [])]);
    setApplicationsDB(applicationsDB.filter(a => a.id !== id)); addActivity('Super Admin deleted application ID ' + id + ' - ARCHIVED'); showSuccess('Application deleted from live list. Kept in Archive.');
  };
  const deleteJob = (id) => {
    const j = (jobs || []).find(x => String(x.id) === String(id));
    if (j) {
      setJobArchive(prev => [{ ...j, archivedAt: new Date().toLocaleString(), archivedBy: user?.name + ' (' + (user?.email || '') + ')', archivedReason: 'Deleted by ' + (user?.role || 'user') }, ...(prev || [])]);
      const relatedApps = (applicationsDB || []).filter(a => String(a.jobId) === String(id));
      if (relatedApps.length) setApplicationArchive(prev => [...relatedApps.map(a => ({ ...a, archivedAt: new Date().toLocaleString(), archivedBy: user?.name + ' (' + (user?.email || '') + ')', archivedReason: 'Job deleted - application archived' })), ...(prev || [])]);
    }
    setJobs((jobs || []).filter(x => String(x.id) !== String(id)));
    setApplicationsDB((applicationsDB || []).filter(a => String(a.jobId) !== String(id)));
    addActivity('Admin deleted job ' + (j ? j.title + ' - ' + j.company : id) + ' - ARCHIVED');
    showSuccess('Job deleted from live list: ' + (j ? j.title : '') + '. Full post kept in Archive.');
  };
  const saveEditedJob = () => {
    if (!editJob.title || !editJob.location) return showError('Incomplete', 'Fill Job Title + Location.', 'Back', '/login');
    const oldJob = (jobs || []).find(j => String(j.id) === String(editJob.id));
    if (oldJob) setJobEditHistory(prev => [{ jobId: oldJob.id, jobTitle: oldJob.title, company: oldJob.company, employerEmail: oldJob.employerEmail || '', oldSalary: oldJob.salary, newSalary: formatNaira(editJob.salary), oldDesc: oldJob.desc || oldJob.description || '', newDesc: editJob.desc || editJob.description || '', oldTitle: oldJob.title, newTitle: editJob.title, oldLocation: oldJob.location, newLocation: editJob.location, editedBy: user?.name + ' (' + (user?.email || '') + ')', editedAt: new Date().toLocaleString() }, ...(prev || [])]);
    setJobs((jobs || []).map(j => String(j.id) === String(editJob.id) ? { ...editJob, salary: formatNaira(editJob.salary) } : j));
    addActivity('Admin edited job ' + editJob.title + ' - ' + editJob.company + ' - Old vs New saved in Edit History');
    setEditJob(null); showSuccess('Job updated - Spelling / Salary corrected. Old vs New saved in Archive Edit History.');
  };
  // ===== PART 4 - BIT - saveMyProfile - START - Every Change Archived =====
  const saveMyProfile = () => {
    if (!editMyProfile) return;
    const old = (candidates || []).find(c => String(c.id) === String(editMyProfile.id));
    if (!old) return;
    setCandidateEditHistory(prev => [{
      candidateId: old.id, candidateName: old.name, candidateEmail: old.email,
      oldPhone: old.phone, newPhone: editMyProfile.phone,
      oldAddress: old.address, newAddress: editMyProfile.address,
      oldLocation: old.location, newLocation: editMyProfile.location,
      oldEducation: old.education, newEducation: editMyProfile.education,
      oldExp: old.exp, newExp: editMyProfile.exp,
      oldSkills: old.skills, newSkills: editMyProfile.skills,
      oldRole: old.role, newRole: editMyProfile.role,
      oldVisibility: old.visibility, newVisibility: editMyProfile.visibility,
      oldName: old.name, newName: editMyProfile.name,
      passwordChanged: (editMyProfile.password || '') !== (old.password || '') ? 'YES' : 'NO',
      editedBy: user?.name + ' (' + (user?.email || '') + ')',
      editedAt: new Date().toLocaleString(),
      loginAt: new Date().toLocaleString()
    }, ...(prev || [])]);
    setCandidates((candidates || []).map(c => String(c.id) === String(editMyProfile.id) ? { ...c, ...editMyProfile } : c));
    if ((editMyProfile.password || '') !== (old.password || '') || (editMyProfile.name || '') !== (old.name || '')) {
      setUsersDB((usersDB || []).map(u => (u.email || '').toLowerCase() === (old.email || '').toLowerCase() ? { ...u, name: editMyProfile.name, password: editMyProfile.password || u.password } : u));
    }
    addActivity('Candidate ' + old.name + ' edited own profile - Old vs New saved in Candidate Edit History');
    setEditMyProfile(null);
    showSuccess('Profile updated. Change recorded in Archive for trace.');
  };
  // ===== PART 4 - BIT - saveMyProfile - END =====
  const clearExpiredTracks = () => {
    let removed = 0;
    const newCands = (candidates || []).map(c => { const kept = (c.cvViews || []).filter(v => !isOlderThan14Days(v.date)); removed += (c.cvViews || []).length - kept.length; return { ...c, cvViews: kept }; });
    setCandidates(newCands);
    addActivity('Admin cleared expired tracks - ' + removed + ' old CV views removed (older than 14 days). Activities / Archive NOT deleted - they go to ARCHIVE BACKUP.');
    showSuccess('Expired tracks cleared: ' + removed + ' old CV views removed. Activities + Archive kept for backup - NOT deleted.');
  };
  const backupLoginLogs = () => { if (!isSuperAdmin) return showError('Super Admin Only', 'Only Super Admin can backup Login Archive.', 'Back', '/login'); const now = new Date(); const mm = String(now.getMonth() + 1).padStart(2, '0'); const yyyy = now.getFullYear(); const fileName = 'archive_' + mm + '_' + yyyy + '.txt'; let text = 'JOBSKILLSNIGERIA - ADMIN LOGIN / LOGOUT + PAGE VISITS ARCHIVE - ' + mm + '/' + yyyy + '\nTotal Login Logs: ' + loginLogs.length + ' | Total Page Visits: ' + adminPageLogs.length + '\n\n--- LOGIN / LOGOUT (by Email) ---\n'; loginLogs.forEach((l, i) => { text += (i + 1) + '. ' + l.name + ' | ' + l.email + ' | ' + l.role + ' | LOGIN: ' + l.loginAt + ' | LOGOUT: ' + (l.logoutAt || 'Still Logged In') + '\n'; }); text += '\n--- ADMIN PAGE VISITS (by Email) ---\n'; adminPageLogs.forEach((p, i) => { text += (i + 1) + '. ' + p.email + ' | ' + p.name + ' | Visited: ' + p.page + ' | ' + p.time + '\n'; }); const blob = new Blob([text], { type: 'text/plain' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url); addActivity('Super Admin backed up Admin Login Archive to \\data\\archive\\' + mm + '\\' + yyyy + ' - ' + fileName + ' - ' + loginLogs.length + ' logins + ' + adminPageLogs.length + ' page visits'); setLoginLogs(prev => prev.slice(-200)); setAdminPageLogs(prev => prev.slice(-200)); showSuccess('Backup downloaded: ' + fileName + ' - Save it to \\data\\archive\\' + mm + '\\' + yyyy + ' - Most recent 200 kept on screen. Full history is in the file, never deleted.'); };

  // ===== PAYSTACK - NEW TAB ONLY - NO POPUP - AWAIT VERIFICATION BEGIN =====
  useEffect(() => { const params = new URLSearchParams(window.location.search); const hasRef = params.get('reference') || params.get('trxref'); const hasSaved = localStorage.getItem('jobskillsnigeria_pending_paystack_ref'); if (hasRef || hasSaved) checkPaystackReturn(true); }, []);

  const verifyPaystackPayment = async (reference, payerEmailOverride) => {
    const payerEmail = (payerEmailOverride || user?.email || reg.email || '').trim();
    const payerEmailLower = payerEmail.toLowerCase();
    const savedPaymentFor = localStorage.getItem('jobskillsnigeria_pending_paystack_for') || '';
    const effectivePaymentFor = (paymentFor || savedPaymentFor || '');
    const isCandidate = effectivePaymentFor.includes('Candidate');
    const amountNaira = isCandidate ? 5000 : 10000;
    if (!reference) { setPaying(false); return showError('No Reference', 'No Paystack reference found. Click Pay Again, or contact Admin on ' + CONSULTANT_PHONE, 'Pay Again →', '/pricing'); }
    const until = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const markAwaitVerification = (paidAmount) => {
      localStorage.removeItem('jobskillsnigeria_pending_paystack_ref');
      localStorage.removeItem('jobskillsnigeria_pending_paystack_email');
      localStorage.removeItem('jobskillsnigeria_pending_paystack_for');
      if (isCandidate) {
        setCandidates(candidates.map(c => (c.email || '').toLowerCase() === payerEmailLower ? { ...c, candidatePaid: true, candidateAccessUntil: until, candidateAwaitVerification: true, candidatePayRef: reference, candidatePayAmount: paidAmount || '' } : c));
        sendEmail(payerEmail, 'JobSkillsNigeria - Payment Received - Await Verification - Ref: ' + reference, 'We received your payment. Ref: ' + reference + ' Status: AWAIT VERIFICATION - Admin will confirm and activate you. Do NOT pay again.', outbox, setOutbox);
        addActivity('Candidate ' + payerEmail + ' paid - AWAIT VERIFICATION - Ref: ' + reference);
        setShowPayment(false); setPaying(false);
        showSuccess('Payment received! Ref: ' + reference + '. Status: AWAIT VERIFICATION - Admin will confirm and activate you. Do NOT pay again.');
        window.location.href = '/login';
        return true;
      }
      const exists = employers.find(e => (e.email || '').toLowerCase() === payerEmailLower);
      if (exists) {
        setEmployers(employers.map(e => (e.email || '').toLowerCase() === payerEmailLower ? { ...e, paid: true, status: 'AWAIT VERIFICATION', accessUntil: until, canInvite: false, suspended: false, suspendReason: '', payRef: reference } : e));
      } else {
        setEmployers([...employers, { id: Date.now(), name: user?.name || reg.name || payerEmail, email: payerEmail, password: '', status: 'AWAIT VERIFICATION', canInvite: false, paid: true, accessUntil: until, payRef: reference, idType: '', idNumber: '', idVerified: false }]);
      }
      sendEmail(payerEmail, 'JobSkillsNigeria - Payment Received - Await Verification - Ref: ' + reference, 'We received your payment. Ref: ' + reference + ' Plan: ' + effectivePaymentFor + ' Status: AWAIT VERIFICATION - Admin will confirm and approve you. Do NOT pay again.', outbox, setOutbox);
      addActivity('Employer ' + payerEmail + ' paid - AWAIT VERIFICATION - Ref: ' + reference + ' - ' + effectivePaymentFor);
      setShowPayment(false); setPaying(false);

      showSuccess('Payment received! Ref: ' + reference + '. Status: AWAIT VERIFICATION - Admin will confirm and approve you. Do NOT pay again.');
      return true;
    };
    try {
      const v = await fetch(API + '/api/paystack/verify?reference=' + reference);
      const data = await v.json();
      if (!data || !data.success) return markAwaitVerification(data?.amount);
      if (Number(data.amount) < amountNaira * 100) return markAwaitVerification(Number(data.amount));
      const ref = reference;
      localStorage.removeItem('jobskillsnigeria_pending_paystack_ref');
      localStorage.removeItem('jobskillsnigeria_pending_paystack_email');
      localStorage.removeItem('jobskillsnigeria_pending_paystack_for');
      if (isCandidate) {
        setCandidates(candidates.map(c => (c.email || '').toLowerCase() === payerEmailLower ? { ...c, candidatePaid: true, candidateAccessUntil: until, candidateAwaitVerification: false } : c));
        sendEmail(payerEmail, 'JobSkillsNigeria - Payment Verified ₦5,000 - 3 Months Unlimited', 'Payment verified! Ref: ' + ref + ' You can now apply UNLIMITED for 3 Months until ' + until + '. Note: All funds received are non-refundable.', outbox, setOutbox);
        addActivity('Candidate ' + payerEmail + ' paid ₦5,000 verified - Until ' + until + ' - Ref: ' + ref);
        setShowPayment(false); setPaying(false);
        showSuccess('Payment verified! Ref: ' + ref + '. UNLIMITED for 3 Months until ' + until + '. Go apply!');
        window.location.href = '/login';
        return true;
      }
      const exists2 = employers.find(e => (e.email || '').toLowerCase() === payerEmailLower);
      if (exists2) {
        setEmployers(employers.map(e => (e.email || '').toLowerCase() === payerEmailLower ? { ...e, paid: true, status: 'PAID - Waiting Admin Approval', accessUntil: until, canInvite: e.canInvite, suspended: false } : e));
      } else {
        setEmployers([...employers, { id: Date.now(), name: user?.name || reg.name || payerEmail, email: payerEmail, password: '', status: 'PAID - Waiting Admin Approval', canInvite: false, paid: true, accessUntil: until, idType: '', idNumber: '', idVerified: false }]);
      }
      sendEmail(payerEmail, 'JobSkillsNigeria - Payment Verified ₦10,000 - ' + effectivePaymentFor, 'Payment verified! Ref: ' + ref + ' Plan: ' + effectivePaymentFor + ' Access until: ' + until + ' Note: All funds received are non-refundable.', outbox, setOutbox);
      addActivity('Employer ' + payerEmail + ' paid ₦10,000 verified - ' + effectivePaymentFor + ' - Access until ' + until);
      setShowPayment(false); setPaying(false);
      showSuccess('Payment verified! Ref: ' + ref + '. ' + effectivePaymentFor + ' - Access until ' + until + '. Admin will approve you.');
      return true;
    } catch (e) {
      return markAwaitVerification(null);
    }
  };

  const checkPaystackReturn = (isAuto = false) => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('reference') || params.get('trxref');
    const savedRef = localStorage.getItem('jobskillsnigeria_pending_paystack_ref');
    const savedEmail = localStorage.getItem('jobskillsnigeria_pending_paystack_email');
    if (ref) {
      window.history.replaceState({}, '', window.location.pathname);
      verifyPaystackPayment(ref, savedEmail);
    } else if (savedRef) {
      verifyPaystackPayment(savedRef, savedEmail);
    } else {
      if (isAuto) return;
      showError('No Payment Found', 'No Paystack reference found. Click Pay Again to start a new payment.', 'Pay Again →', '/pricing');
    }
  };

  const payWithPaystack = async () => {
    const payerEmail = (user?.email || reg.email || '').trim();
    if (!payerEmail) return showError('Login Required', 'Login or enter your email first.', 'Back', '/pricing');
    const isCandidate = (paymentFor || '').includes('Candidate');
    const amountNaira = isCandidate ? 5000 : 10000;
    if (paying) return;
    setPaying(true);
    setTimeout(() => setPaying(false), 15000);
    let lastErr = '';
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const r = await fetch(API + '/api/paystack/initialize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: payerEmail, amount: amountNaira * 100, paymentFor: paymentFor, callback_url: window.location.origin + '/pricing?paystack_return=1' })
        });
        const data = await r.json().catch(() => ({}));
        if (data?.authorization_url) {
          if (data?.reference) localStorage.setItem('jobskillsnigeria_pending_paystack_ref', data.reference);
          localStorage.setItem('jobskillsnigeria_pending_paystack_email', payerEmail);
          localStorage.setItem('jobskillsnigeria_pending_paystack_for', paymentFor);
          window.open(data.authorization_url, '_blank');
          setPaying(false);
          showSuccess('Paystack opened in a NEW TAB. Complete payment there, then come back here and click "I Have Paid - Verify".');
          return;
        }
        throw new Error(data?.error || 'No checkout URL from backend');
      } catch (e) {
        lastErr = e.message;
        console.log('Paystack initialize attempt ' + attempt + ' failed:', e.message, 'API=', API);
        if (attempt === 1) await new Promise(res => setTimeout(res, 3000));
      }
    }
    setPaying(false);
    return showError('Paystack Could Not Start', 'Could not reach backend: ' + lastErr + '. API used: ' + API + '. Check: 1) Backend is running on Render, 2) Backend has /api/paystack/initialize redeployed.', 'Try Again', '/pricing');
  };
  // ===== PAYSTACK - NEW TAB ONLY - NO POPUP - AWAIT VERIFICATION END =====

  // End Part 4

// PART 5 / 6 - Error + Payment + Navbar + Public Pages + JASPER - App STILL OPEN

  const [saCurrentPass, setSaCurrentPass] = useState('');
  const [saNewPass, setSaNewPass] = useState('');
  const [saConfirmPass, setSaConfirmPass] = useState('');
  const [saPassMsg, setSaPassMsg] = useState('');
  const changeSuperAdminPassword = async () => {
    if (!isSuperAdmin) return setSaPassMsg('⛔ Super Admin Only.');
    if (!saCurrentPass || !saNewPass || !saConfirmPass) return setSaPassMsg('Fill all 3 fields.');
    if (saNewPass.length < 10) return setSaPassMsg('New password must be at least 10 characters. Use letters + numbers + symbols.');
    if (saNewPass !== saConfirmPass) return setSaPassMsg('New passwords do not match.');
    const storedHash = localStorage.getItem('jobskillsnigeria_super_admin_hash');
    const currentHash = await hashPassword(saCurrentPass);
    const isCorrect = storedHash ? (currentHash === storedHash) : (saCurrentPass === SUPER_ADMIN_PASSWORD);
    if (!isCorrect) return setSaPassMsg('Current password is wrong.');
    if (saCurrentPass === saNewPass) return setSaPassMsg('New password must be different from old one.');
    const newHash = await hashPassword(saNewPass);
    localStorage.setItem('jobskillsnigeria_super_admin_hash', newHash);
    setUsersDB(prev => prev.map(u => (u.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() ? { ...u, passwordHash: newHash, password: 'HASHED - SEE LOCALSTORAGE' } : u));
    setSaCurrentPass(''); setSaNewPass(''); setSaConfirmPass('');
    setSaPassMsg('✅ Password changed! Old password in code is now DEAD. Logout and login with new password.');
    addActivity('Super Admin changed Super Admin password (hashed)');
    showSuccess('Super Admin password changed and hashed. Old password no longer works.');
  };

  const SuperAdminPasswordForm = (
    <div className="section" style={{ maxWidth: 560, margin: '0 auto' }}>
      <button onClick={() => window.history.back()}>← Back</button>
      <h2>🔐 Change Super Admin Password</h2>
      <p style={{ color: '#6B7280' }}>Change the initial password once. After this, only the new hashed password works. The old password in the code will be dead.</p>
      <div className="card">
        <label>Current Password</label><br />
        <input type="password" value={saCurrentPass} onChange={e => setSaCurrentPass(e.target.value)} placeholder="Enter current Super Admin password" style={{ width: '100%' }} /><br /><br />
        <label>New Password (min 10 chars)</label><br />
        <input type="password" value={saNewPass} onChange={e => setSaNewPass(e.target.value)} placeholder="New strong password" style={{ width: '100%' }} /><br /><br />
        <label>Confirm New Password</label><br />
        <input type="password" value={saConfirmPass} onChange={e => setSaConfirmPass(e.target.value)} placeholder="Type new password again" style={{ width: '100%' }} /><br /><br />
        <button className="btn-gold" style={{ width: '100%', padding: 14 }} onClick={changeSuperAdminPassword}>Change Password & Hash It →</button>
        {saPassMsg && <p style={{ marginTop: 12, fontWeight: 700, color: saPassMsg.includes('✅') ? '#0E7A3E' : '#DC3545' }}>{saPassMsg}</p>}
        <p style={{ fontSize: 13, color: '#6B7280', marginTop: 12 }}>⚠️ After changing, you MUST logout and login with the NEW password. If you forget it, use the Reset link — code goes ONLY to jonaoze@gmail.com. Keep it in a safe place, not in chat.</p>
        <Link to="/reset-super-password"><p style={{ textAlign: 'center', marginTop: 12 }}>Forgot password? Reset via jonaoze@gmail.com →</p></Link>
      </div>
    </div>
  );

  // === SUPER ADMIN - FORGOT PASSWORD / RESET - ONLY jonaoze@gmail.com ===
  const [resetStep, setResetStep] = useState(1);
  const [resetCodeSent, setResetCodeSent] = useState('');
  const [resetCodeInput, setResetCodeInput] = useState('');
  const [resetCodeExpiry, setResetCodeExpiry] = useState(0);
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetConfirmPass, setResetConfirmPass] = useState('');
  const [resetMsg, setResetMsg] = useState('');

  const requestSuperAdminReset = () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setResetCodeSent(code);
    setResetCodeExpiry(Date.now() + 10 * 60 * 1000);
    setResetStep(2);
    sendVerificationEmail(SUPER_ADMIN_EMAIL, 'Super Admin', code);
    sendEmail(SUPER_ADMIN_EMAIL, 'JobSkillsNigeria - Super Admin Password Reset Code', 'Your reset code is: ' + code + '\nIt expires in 10 minutes.\nIf you did not request this, ignore it and DO NOT share it.', outbox, setOutbox);
    setResetMsg('✅ Reset code sent to ' + SUPER_ADMIN_EMAIL + ' ONLY. Check that inbox. It expires in 10 minutes.');
  };

  const confirmSuperAdminReset = async () => {
    if (!resetCodeInput || resetCodeInput !== resetCodeSent) return setResetMsg('⛔ Wrong code. Check jonaoze@gmail.com again.');
    if (Date.now() > resetCodeExpiry) return setResetMsg('⛔ Code expired. Request a new one.');
    if (!resetNewPass || resetNewPass.length < 10) return setResetMsg('New password must be at least 10 characters.');
    if (resetNewPass !== resetConfirmPass) return setResetMsg('New passwords do not match.');
    const newHash = await hashPassword(resetNewPass);
    localStorage.setItem('jobskillsnigeria_super_admin_hash', newHash);
    setUsersDB(prev => prev.map(u => (u.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() ? { ...u, passwordHash: newHash, password: 'HASHED - SEE LOCALSTORAGE' } : u));
    setResetStep(1); setResetCodeSent(''); setResetCodeInput(''); setResetNewPass(''); setResetConfirmPass('');
    setResetMsg('✅ Password RESET! Old password is dead. Login now with your NEW password.');
    addActivity('Super Admin password RESET via email code to ' + SUPER_ADMIN_EMAIL);
    showSuccess('Super Admin password reset. Login with new password.');
  };

  const SuperAdminResetForm = (
    <div className="section" style={{ maxWidth: 560, margin: '0 auto' }}>
      <button onClick={() => window.history.back()}>← Back</button>
      <h2>🔑 Reset Super Admin Password</h2>
      <p style={{ color: '#6B7280' }}>This reset works <b>ONLY</b> for <b>{SUPER_ADMIN_EMAIL}</b>. Code goes to that inbox only. No other email can reset it.</p>
      <div className="card">
        {resetStep === 1 ? (
          <>
            <p>You will receive a 6-digit code at <b>{SUPER_ADMIN_EMAIL}</b></p>
            <button className="btn-gold" style={{ width: '100%', padding: 14 }} onClick={requestSuperAdminReset}>Send Reset Code to {SUPER_ADMIN_EMAIL} →</button>
          </>
        ) : (
          <>
            <label>Reset Code (from {SUPER_ADMIN_EMAIL})</label><br />
            <input value={resetCodeInput} onChange={e => setResetCodeInput(e.target.value)} placeholder="Enter 6-digit code" style={{ width: '100%' }} /><br /><br />
            <label>New Password (min 10 chars)</label><br />
            <input type="password" value={resetNewPass} onChange={e => setResetNewPass(e.target.value)} placeholder="New strong password" style={{ width: '100%' }} /><br /><br />
            <label>Confirm New Password</label><br />
            <input type="password" value={resetConfirmPass} onChange={e => setResetConfirmPass(e.target.value)} placeholder="Type again" style={{ width: '100%' }} /><br /><br />
            <button className="btn-gold" style={{ width: '100%', padding: 14 }} onClick={confirmSuperAdminReset}>Reset Password & Hash It →</button>
            <button style={{ width: '100%', marginTop: 10, padding: 10 }} onClick={() => { setResetStep(1); setResetMsg(''); }}>← Request New Code</button>
          </>
        )}
        {resetMsg && <p style={{ marginTop: 12, fontWeight: 700, color: resetMsg.includes('✅') ? '#0E7A3E' : '#DC3545' }}>{resetMsg}</p>}
        <p style={{ fontSize: 13, color: '#6B7280', marginTop: 12 }}>⚠️ Never share the code. If you did not request it, ignore the email.</p>
      </div>
    </div>
  );

    const ErrorPage = (<div style={{ maxWidth: 560, margin: '80px auto', textAlign: 'center', background: 'white', padding: 36, borderRadius: 8 }}><h1 style={{ fontSize: 64 }}>⚠️</h1><h2 style={{ color: C.navy }}>{pageError?.title || 'Error'}</h2><p style={{ color: C.muted, lineHeight: 1.7, fontSize: 18 }}>{pageError?.message || ''}</p><Link to={pageError?.actionLink || '/'}><button className="btn-gold" onClick={clearError}>{pageError?.actionText || 'Back'}</button></Link><br /><br /><button onClick={clearError}>Go Back</button></div>);
  const PaymentPage = (
    <div style={{ minHeight: '100vh', background: C.light, padding: '24px 5%' }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <div style={{ background: C.navy, color: 'white', padding: '22px 28px', borderRadius: '8px 8px 0 0' }}>
          <h2 style={{ color: 'white', margin: 0 }}>JOBSKILLS<span style={{ color: C.gold }}>NIGERIA</span>.COM - Secure Checkout • Paystack</h2>
          <p style={{ margin: '6px 0 0', opacity: 0.9 }}>Paying for: <b>{paymentFor}</b> | Paying as: <b>{user?.email || reg.email}</b></p>
        </div>
        <div style={{ background: 'white', padding: 28, border: '1px solid ' + C.border }}>
          <h3>{paymentFor}</h3>
          <div style={{ background: '#FFF8E1', padding: 16, borderRadius: 8, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 19 }}><span>Total to Pay</span><span style={{ fontWeight: 900 }}>{paymentFor.includes('Candidate') ? '₦5,000' : '₦10,000'}</span></div>
            <p style={{ fontSize: 14, color: '#6B7280', margin: 0 }}>Access: 3 Months from today. Reminder email 1 week before expiry. {paymentFor.includes('Candidate') ? 'Unlimited applications for 3 Months.' : 'Unlimited jobs + CV access for 3 Months.'}</p>
          </div>
          <div style={{ background: '#FFF3CD', padding: 12, borderRadius: 8, marginBottom: 16, textAlign: 'center', fontSize: 14, fontWeight: 700 }}>⚠️ DISCLAIMER: All funds received are non-refundable. Please confirm before paying.</div>
          <div style={{ background: '#E6F4EA', padding: 16, borderRadius: 8, marginBottom: 16, textAlign: 'center' }}>
            <p style={{ margin: 0, fontWeight: 700, fontSize: 17 }}>🔒 You will pay inside Paystack's secure NEW TAB</p>
            <p style={{ margin: '6px 0 0', fontSize: 14, color: '#555' }}>Card • Bank Transfer • USSD • Visa • Mastercard • Verve<br />Your card details go to Paystack only, never to JobSkillsNigeria.</p>
          </div>
          <p style={{ textAlign: 'center', fontSize: 15 }}>Paying as: <b>{user?.email || reg.email}</b></p>
          <button className="btn-gold" style={{ width: '100%', fontSize: 20, padding: 16, marginTop: 10 }} onClick={payWithPaystack} disabled={paying}>{paying ? 'Opening Paystack in New Tab...' : paymentFor.includes('Candidate') ? 'Pay ₦5,000 Securely →' : 'Pay ₦10,000 Securely →'}</button>
          <button onClick={() => setShowPayment(false)} style={{ width: '100%', marginTop: 10, padding: 12 }}>← Cancel & Go Back</button>
          <p style={{ textAlign: 'center', fontSize: 14, color: '#888' }}>🔒 256-bit SSL Secured • Visa • Mastercard • Verve • Paystack</p>
          <p style={{ textAlign: 'center', fontSize: 13, color: '#888' }}>Questions? {CONSULTANT_TITLE} - {CONSULTANT_NAME} | {SUPPORT_EMAIL} | {CONSULTANT_PHONE}</p>
        </div>
      </div>
    </div>
  );
 
  return (
    <Router>
      <EmailQueueRunner />

      <TrackPageViews user={user} onVisit={logPageView} /> 
      {pageError ? ErrorPage : showPayment ? PaymentPage : (<>
        <div className="top-strip"><span>📞 {CONSULTANT_PHONE} | WhatsApp Same</span><span>✉️ {SUPPORT_EMAIL}</span><span>📍 Lagos, Nigeria | {CONSULTANT_NAME}</span></div>
        <nav className="main-nav"><Link to="/" className="logo" onClick={() => setMobileMenuOpen(false)}><img src="/logo-jobskillsnigeria.png" alt="JobSkillsNigeria.com" className="logo-img" /><span className="logo-text"><span className="logo-name">JobSkillsNigeria<span>.com</span></span><span className="logo-tag">JOB SKILLS IN NIGERIA</span><span className="brand-slogan">...displaying genuine opportunities for Skilled job Seekers and Professional Employers of labour in Nigeria today!</span></span></Link><div className="nav-right"><button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>{mobileMenuOpen ? "Close Menu" : "Menu"} </button><div className={`nav-links ${mobileMenuOpen ? "mobile-open" : "mobile-closed"}`}><Link to="/" onClick={() => setMobileMenuOpen(false)}>Home</Link><Link to="/about" onClick={() => setMobileMenuOpen(false)}>About</Link><Link to="/how-it-works" onClick={() => setMobileMenuOpen(false)}>How It Works</Link><Link to="/jobs" onClick={() => { setJobsPage(1); setMobileMenuOpen(false); }}>Jobs</Link><Link to="/candidates-page" onClick={() => setMobileMenuOpen(false)}>For Candidates</Link><Link to="/employers-page" onClick={() => setMobileMenuOpen(false)}>For Employers</Link><Link to="/pricing" onClick={() => setMobileMenuOpen(false)}>Pricing</Link><Link to="/faq" onClick={() => setMobileMenuOpen(false)}>FAQ</Link><Link to="/contact" onClick={() => setMobileMenuOpen(false)}>Contact Us</Link>{isSuperAdmin && <Link to="/jasper" onClick={() => setMobileMenuOpen(false)}>Jasper</Link>}{isSuperAdmin && <Link to="/change-super-password" onClick={() => setMobileMenuOpen(false)}>Change Password</Link>}</div><div className="nav-login-row">{user ? <button onClick={() => setUser(null)}>Logout ({user.name} {isSuperAdmin ? "SUPER ADMIN" : ""})</button> : <Link to="/login"><button>Login / Register</button></Link>}</div></div></nav>
        {successMsg && <div style={{ background: '#E6F4EA', color: '#0E7A3E', padding: 16, textAlign: 'center', fontWeight: '700', fontSize: 18 }}>{successMsg} <span style={{ cursor: 'pointer' }} onClick={() => setSuccessMsg('')}>✕</span></div>}
        {user?.role === 'candidate' && uploadStatus && <div style={{ background: '#E8F0FE', padding: 16, textAlign: 'center', fontWeight: '700', fontSize: 18 }}>{uploadStatus}</div>}
        {user?.role === 'candidate' && candidateHasActiveSub() && candidateDaysLeft() <= 7 && candidateDaysLeft() >= 0 && <div style={{ background: '#FFF3CD', padding: 14, textAlign: 'center', fontWeight: 700 }}>⏰ REMINDER: Your UNLIMITED access expires in {candidateDaysLeft()} days ({candidateSub()?.candidateAccessUntil}). Renew now. <Link to="/pricing"><button className="btn-gold">Renew ₦5,000</button></Link></div>}
        {user?.role === 'candidate' && candidateIsExpired() && <div style={{ background: '#FFE5E5', padding: 14, textAlign: 'center', fontWeight: 700 }}>⛔ EXPIRED: Your UNLIMITED access expired on {candidateSub()?.candidateAccessUntil}. <Link to="/pricing"><button className="btn-navy" onClick={() => setShowPayment(true)}>Renew Now ₦5,000</button></Link></div>}
        {user?.role === 'employer' && currentEmployer && daysLeft(currentEmployer) <= 7 && daysLeft(currentEmployer) >= 0 && <div style={{ background: '#FFF3CD', padding: 14, textAlign: 'center', fontWeight: 700 }}>⏰ REMINDER: Your access expires in {daysLeft(currentEmployer)} days ({currentEmployer.accessUntil}). Renew now. <Link to="/pricing"><button className="btn-gold">Renew ₦10,000</button></Link></div>}
        {user?.role === 'employer' && currentEmployer && isExpired(currentEmployer) && <div style={{ background: '#FFE5E5', padding: 14, textAlign: 'center', fontWeight: 700 }}>⛔ EXPIRED: Your access expired on {currentEmployer.accessUntil}. <Link to="/pricing"><button className="btn-gold">Renew Now ₦10,000</button></Link></div>}
        <Routes>
          <Route path="/" element={<><div className="hero"><div><p className="hero-eyebrow">TRUSTED RECRUITMENT • NIGERIA</p><h1>Find The Right Talent.<br />Find The <span>Right Job.</span></h1><p>Verified candidates, verified employers, real jobs in all 36 states + FCT.</p><p className="brand-slogan">{SLOGAN}</p><Link to="/jobs" onClick={() => setJobsPage(1)}><button className="btn-gold">Browse 120+ Jobs →</button></Link> {user?.role === 'employer' && currentEmployer?.paid && !isExpired(currentEmployer) ? (<Link to="/login"><button className="btn-navy">Go To My Dashboard →</button></Link>) : (<Link to="/pricing"><button className="btn-navy">For Employers - ₦10,000</button></Link>)}<div className="stats"><div className="stat"><b>2,400+</b><br />Candidates</div><div className="stat"><b>350+</b><br />Employers</div><div className="stat"><b>1,200+</b><br />Jobs Filled</div></div></div><div className="hero-img-wrap"><img src={HERO_IMAGE_URL} className="hero-img" alt="JobSkillsNigeria.com" /></div></div><div className="section"><h2>Featured Jobs - Most Recent First</h2>{filteredJobs.slice(0, 3).map(j => <div key={j.id} className="card" style={{ marginBottom: 14 }}><h4>{j.title} - {j.company} {j.isNew && <span style={{ background: '#D4AF37', color: 'white', padding: '2px 8px', borderRadius: 10, fontSize: 12 }}>NEW</span>}</h4><p>{j.location} | {formatNaira(j.salary)}</p><p style={{ fontSize: 14, color: '#6B7280' }}>{j.desc || j.description || ''}</p><button className="btn-gold" onClick={() => handleApplyClick(j)}>Apply Now</button> <Link to="/jobs" onClick={() => setJobsPage(1)}><button className="btn-navy">View All Jobs</button></Link></div>)}</div><div className="cta-band"><h2>Are you an Employer? Hire verified talent in 7 days.</h2>{user?.role === 'employer' && currentEmployer?.paid && !isExpired(currentEmployer) ? (<Link to="/login"><button className="btn-white">Go To My Dashboard →</button></Link>) : (<Link to="/pricing"><button className="btn-white">Get Started - ₦10,000 →</button></Link>)}</div></>} />
          <Route path="/about" element={<div className="section"><h2>About JobSkillsNigeria.com</h2><p>JobSkillsNigeria.com is a Nigerian recruitment platform built for speed and trust.</p><p className="brand-slogan">{SLOGAN}</p><h3>Our Mission</h3><p>End job scams in Nigeria. Every job real, every candidate real.</p><ul><li>All candidates verified</li><li>All employers verified</li><li>Candidates get 10 FREE applications, then ₦5,000 for 3 Months Unlimited</li><li>Admin approves every employer</li></ul><div className="card" style={{ background: C.navy, color: 'white', marginTop: 20 }}><h3 style={{ color: C.gold, marginTop: 0 }}>{CONSULTANT_TITLE}</h3><p style={{ margin: '4px 0' }}><b>{CONSULTANT_NAME}</b></p><p style={{ margin: '4px 0' }}>📞 Phone / WhatsApp: {CONSULTANT_PHONE}</p><p style={{ margin: '4px 0' }}>✉️ E-mail: {SUPPORT_EMAIL}</p></div></div>} />
          <Route path="/how-it-works" element={<div className="section"><h2>How It Works - 3 Steps</h2><div className="cards"><div className="card"><h4>For Candidates</h4><p>1. Register Free + Verify Email<br />2. Upload CV (old CVs auto-archived)<br />3. Apply 10 FREE, then ₦5,000 for 3 Months Unlimited + Track: Received → Review → Interview → Hired</p></div><div className="card"><h4>For Employers</h4><p>1. Register FREE with NIN / BVN / PVC / Passport - Listed FREE<br />2. Pay ₦10,000 + Admin Approves You<br />3. Post Jobs, View CV Only, Invite or Reject</p></div><div className="card"><h4>For Admin</h4><p>1. Approve Paid Employers Only<br />2. Manage records (Super Admin can Delete)<br />3. Bulk Email (Super Admin Only)</p></div></div></div>} />
          <Route path="/jobs" element={<div className="section"><h2>Latest Jobs - {filteredJobs.length} Jobs - Most Recent First - Page {jobsPage} of {Math.max(1, Math.ceil(filteredJobs.length / JOBS_PER_PAGE))}</h2><input placeholder="🔍 Search jobs..." value={jobSearch} onChange={e => setJobSearch(e.target.value)} /><br />{filteredJobs.slice((jobsPage - 1) * JOBS_PER_PAGE, jobsPage * JOBS_PER_PAGE).map(j => <div key={j.id} className="card" style={{ marginBottom: 14 }}><h4>{j.title} - {j.company} {j.isNew && <span style={{ background: '#D4AF37', color: 'white', padding: '2px 8px', borderRadius: 10, fontSize: 12 }}>NEW</span>}</h4><p>{j.location} | {formatNaira(j.salary)}</p><p style={{ fontSize: 14, color: '#6B7280' }}>{j.desc || j.description || ''}</p><button className="btn-gold" onClick={() => handleApplyClick(j)}>Apply Now</button></div>)} {filteredJobs.length === 0 && <div className="card"><h4>No jobs found for "{jobSearch}"</h4><button className="btn-navy" onClick={() => setJobSearch('')}>Show All Jobs</button></div>}{filteredJobs.length > 0 && (<><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginTop: 16, alignItems: 'center' }}><button className="btn-navy" disabled={jobsPage === 1} onClick={() => setJobsPage(p => Math.max(1, p - 1))}>← Prev</button>{Array.from({ length: Math.ceil(filteredJobs.length / JOBS_PER_PAGE) }, (_, i) => i + 1).slice(Math.max(0, jobsPage - 3), Math.min(Math.ceil(filteredJobs.length / JOBS_PER_PAGE), jobsPage + 2)).map(n => <button key={n} onClick={() => setJobsPage(n)} style={{ background: n === jobsPage ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>{n}</button>)}<button className="btn-navy" disabled={jobsPage >= Math.ceil(filteredJobs.length / JOBS_PER_PAGE)} onClick={() => setJobsPage(p => p + 1)}>Next →</button></div><p style={{ textAlign: 'center', fontSize: 13, color: '#6B7280' }}>Showing {(jobsPage - 1) * JOBS_PER_PAGE + 1} - {Math.min(jobsPage * JOBS_PER_PAGE, filteredJobs.length)} of {filteredJobs.length} jobs</p></>)}</div>} />
          <Route path="/apply/:jobId" element={<ApplyPage jobs={jobs} user={user} onSubmit={submitApplicationFromPage} />} />
          <Route path="/admin-candidate/:candId" element={<AdminCandidatePage candidates={candidates} setCandidates={setCandidates} user={user} />} />
          <Route path="/cv-only/:candId" element={<EmployerCVPage candidates={candidates} user={user} applications={applicationsDB} jobs={jobs} employers={employers} />} />
          <Route path="/change-super-password" element={!isSuperAdmin ? <div className="section"><h2>Super Admin Only</h2><Link to="/login"><button className="btn-navy">Login as Super Admin</button></Link></div> : SuperAdminPasswordForm} />
          <Route path="/reset-super-password" element={SuperAdminResetForm} />
          <Route path="/candidates-page" element={<div className="section"><h2>For Candidates - 10 FREE Applications</h2><p>Register, Upload CV, Apply 10 FREE, then ₦5,000 for 3 Months Unlimited. Track if Employer saw your CV.</p><p style={{ background: '#FFF8E1', padding: 12, borderRadius: 6, fontWeight: 700 }}>🎁 First 10 applications FREE. After that ₦5,000 ONCE for 3 Months Unlimited + Reminder 1 week before expiry.</p><p style={{ fontSize: 13, color: '#6B7280' }}>Note: All funds received are non-refundable.</p>{user?.role === 'candidate' ? (<Link to="/login"><button className="btn-navy">Go To My Profile →</button></Link>) : (<Link to="/login"><button className="btn-gold">Register FREE - Get 10 FREE Applications</button></Link>)}</div>} />
          <Route path="/employers-page" element={<div className="section"><h2>For Employers - Hire in 7 Days</h2><p>Register FREE with NIN / BVN / PVC / Passport → Listed FREE below. Pay ₦10,000 to Post Jobs, Invite or Reject.</p><p style={{ fontSize: 13, color: '#6B7280' }}>Note: All funds received are non-refundable.</p>{user?.role === 'employer' && currentEmployer?.paid && !isExpired(currentEmployer) ? (<><div className="card" style={{ background: '#E6F4EA' }}><h3>✅ You Already Paid - Active Until {currentEmployer.accessUntil}</h3><p>Status: {currentEmployer.status} | {currentEmployer.canInvite ? 'Approved - You can post jobs + view CVs' : 'Paid - Waiting Admin Approval'}</p></div><Link to="/login"><button className="btn-navy">Go To My Employer Dashboard →</button></Link></>) : user?.role === 'employer' && currentEmployer && !currentEmployer.paid ? (<><div className="card" style={{ background: '#FFF3CD', border: '2px solid #D4AF37' }}><h3>🆓 You Are Listed FREE - {currentEmployer.idType || 'ID'} Verified ✅</h3><p>Status: {currentEmployer.status}</p><p>You cannot Post Jobs / Invite / Reject yet. Pay to unlock hiring.</p></div><Link to="/pricing"><button className="btn-gold">Pay ₦10,000 To Hire →</button></Link></>) : user?.role === 'employer' && currentEmployer && isExpired(currentEmployer) ? (<Link to="/pricing"><button className="btn-gold">Renew ₦10,000 - 3 Months →</button></Link>) : (<Link to="/pricing"><button className="btn-gold">See Pricing - ₦10,000 / 3 Months</button></Link>)}<h3 style={{ marginTop: 24 }}>🏢 Verified Employers - FREE Listing ({(employers || []).filter(e => !e.suspended).length})</h3><p style={{ color: '#6B7280' }}>These employers verified with NIN / BVN / PVC / Passport. ID numbers are NEVER shown publicly. FREE listing only — they cannot hire until they Pay + Admin Approves.</p>{(employers || []).filter(e => !e.suspended).map(e => <div key={e.id} className="card" style={{ marginBottom: 10 }}><b>{e.name}</b> - {e.location || 'Lagos'}<br /><small>🪪 {e.idType || 'ID'} Verified ✅ | {e.paid && e.canInvite ? '✅ PAID - Can Hire' : e.paid ? '⏳ PAID - Waiting Approval' : '🆓 FREE LISTING - Pay To Hire'}</small>{e.paid && e.canInvite ? <span style={{ background: '#E6F4EA', padding: '2px 8px', borderRadius: 4, marginLeft: 8 }}>Can Post Jobs</span> : <span style={{ background: '#FFF3CD', padding: '2px 8px', borderRadius: 4, marginLeft: 8 }}>Cannot Post / Invite Yet</span>}</div>)}{(employers || []).filter(e => !e.suspended).length === 0 && <p>No employers listed yet. Be the first — Register FREE with NIN / BVN / PVC / Passport.</p>}{!user && <Link to="/login"><button className="btn-gold" style={{ marginTop: 12 }}>Register As Employer FREE →</button></Link>}</div>} />
          <Route path="/pricing" element={<div className="section"><h2>Simple Pricing</h2><div className="cards"><div className="card" style={{ textAlign: 'center', border: '2px solid #0E7A3E' }}><h4>Candidate</h4><h2>10 FREE</h2><p>First 10 Applications FREE<br />Then ₦5,000 for 3 Months Unlimited<br />Job alerts<br />Track CV views</p><p style={{ fontSize: 13, color: '#6B7280' }}>Reminder 1 week before expiry.<br />⚠️ All funds received are non-refundable.</p>{user?.role === 'candidate' && candidateHasActiveSub() ? (<><div style={{ background: '#E6F4EA', padding: 10, borderRadius: 6 }}><b>✅ UNLIMITED Active</b><br />Until {candidateSub()?.candidateAccessUntil} ({candidateDaysLeft()} days left)</div><Link to="/login"><button className="btn-navy" style={{ marginTop: 10 }}>Go To My Profile →</button></Link></>) : user?.role === 'candidate' && candidateAppsCount() >= 10 ? (<button className="btn-gold" onClick={() => { setPaymentFor('Candidate - ₦5,000 / 3 Months Unlimited'); setShowPayment(true); }}>Pay ₦5,000 - 3 Months Unlimited</button>) : user?.role === 'candidate' ? (<><p>🎁 {candidateFreeAppsLeft()} FREE left</p><Link to="/login"><button className="btn-navy">Go To My Profile →</button></Link></>) : (<Link to="/login"><button className="btn-navy">Register Free - Get 10 FREE</button></Link>)}</div><div className="card" style={{ textAlign: 'center', border: '2px solid #D4AF37' }}><h4>Employer ⭐</h4><h2>₦10,000</h2><p>3 Months Access<br />Unlimited Jobs<br />Full CV Database<br />Invite / Reject</p><p style={{ fontSize: 13, color: '#6B7280' }}>Listing with NIN / BVN / PVC / Passport is FREE.<br />Pay only to Hire.<br />⚠️ All funds received are non-refundable.</p>{user?.role === 'employer' && currentEmployer?.paid && !isExpired(currentEmployer) ? (<><div style={{ background: '#E6F4EA', padding: 10, borderRadius: 6 }}><b>✅ Already Paid</b><br />Active until {currentEmployer.accessUntil}</div><Link to="/login"><button className="btn-navy" style={{ marginTop: 10 }}>Go To Dashboard →</button></Link></>) : user?.role === 'employer' && currentEmployer && isExpired(currentEmployer) ? (<button className="btn-gold" onClick={() => { setPaymentFor('Renewal - ₦10,000 / 3 Months'); setShowPayment(true); }}>Renew ₦10,000</button>) : (<button className="btn-gold" onClick={() => { if (!user) return showError('Login Required', 'Login as Employer to pay.', 'Login', '/login'); setPaymentFor('Employer - ₦10,000 / 3 Months'); setShowPayment(true); }}>Pay ₦10,000</button>)}</div><div className="card" style={{ textAlign: 'center' }}><h4>Bulk Sender (Super Admin Only)</h4><h2>₦5,000 / Campaign</h2><p>Send your job to ALL candidates<br />Super Admin sends for you<br />Paid via Paystack</p><p style={{ fontSize: 13, color: '#6B7280' }}>⚠️ All funds received are non-refundable.</p><button className="btn-navy" onClick={() => { if (!user) return showError('Login Required', 'Login to request Bulk Campaign.', 'Login', '/login'); showSuccess('Bulk Campaign Request sent to Super Admin. Pay ₦5,000 after approval.'); }}>Request Bulk Campaign - ₦5,000</button></div></div></div>} />
          <Route path="/faq" element={<div className="section"><h2>FAQ</h2><div className="card"><b>Do candidates pay?</b><p>First 10 applications FREE. After that ₦5,000 for 3 Months Unlimited. Reminder 1 week before expiry.</p></div><br /><div className="card"><b>How long is employer access?</b><p>3 months for ₦10,000. Renew anytime.</p></div><br /><div className="card"><b>How long is candidate unlimited?</b><p>3 months for ₦5,000. Renew anytime.</p></div><br /><div className="card"><b>Is employer listing free?</b><p>Yes. Register with NIN / BVN / PVC / Passport and you are listed FREE. Pay only to Post Jobs / Invite / Reject.</p></div><br /><div className="card"><b>Can candidate delete profile?</b><p>No. Only Super Admin can delete. You can make it Private.</p></div><br /><div className="card"><b>Who is the Official Consultant?</b><p>{CONSULTANT_TITLE} - {CONSULTANT_NAME} | Phone / WhatsApp: {CONSULTANT_PHONE} | E-mail: {SUPPORT_EMAIL}</p></div></div>} />
          <Route path="/contact" element={<ContactPage outbox={outbox} setOutbox={setOutbox} />} />
          <Route path="/claim/:inviteId" element={<ClaimPage jasperInvites={jasperInvites} setJasperInvites={setJasperInvites} outbox={outbox} setOutbox={setOutbox} />} />
          <Route path="/jasper" element={!isSuperAdmin ? <div className="section"><button onClick={() => window.history.back()}>← Back</button><h2>Super Admin Only</h2><Link to="/login"><button className="btn-navy">Login as Super Admin</button></Link></div> : <div className="section"><button onClick={() => window.history.back()}>← Back</button><h2>🤖 JASPER - Auto-Marketing</h2><p>Alerts to: <b>jonaoze@gmail.com</b> + WhatsApp <b>08137834328</b></p><div className="cards"><div className="card"><h3>📊 Today</h3><p>Invited: <b>{(jasperInvites || []).length}</b> | Claimed: <b>{(jasperInvites || []).filter(i => i.status === 'CLAIMED').length}</b> | Pending: <b>{(jasperInvites || []).filter(i => i.status === 'INVITED').length}</b></p></div><div className="card"><h3>➕ Add Invite</h3><form onSubmit={e => { e.preventDefault(); const n = e.target[0].value; const sk = e.target[1].value; const loc = e.target[2].value; const link = e.target[3].value; const inv = createJasperInvite(n, sk, loc, link); const upd = [inv, ...(jasperInvites || [])]; setJasperInvites(upd); saveDB('jobskillsnigeria_jasper', upd); e.target.reset(); showSuccess('Jasper Invite created for ' + n + '! Claim Link: ' + inv.claimLink); }}><input required placeholder="Full Name * e.g. Ada Okafor" /><input required placeholder="Skill * e.g. Driver" defaultValue="Driver" /><input required placeholder="Location * e.g. Lekki, Lagos" defaultValue="Lekki, Lagos" /><input placeholder="Public Link (LinkedIn / Facebook / X) *" /><button className="btn-gold" style={{ width: '100%' }}>Create Invite + Copy Link →</button></form><p style={{ fontSize: 13, color: '#888' }}>You find them on LinkedIn "Open to work", paste name here. DO NOT copy their photo. They upload it when they claim.</p></div></div><h3 style={{ marginTop: 24 }}>All Invites</h3>{(jasperInvites || []).map(inv => <div key={inv.id} className="card" style={{ marginBottom: 10 }}><b>{inv.name}</b> - {inv.skill} in {inv.location} - <b>{inv.status}</b><br /><small>Claim Link: <b>{window.location.origin + inv.claimLink}</b> | Source: {inv.publicLink}</small><br /><button className="btn-navy" style={{ marginTop: 8 }} onClick={() => { navigator.clipboard.writeText(window.location.origin + inv.claimLink); showSuccess('Claim link copied for ' + inv.name); }}>Copy Claim Link</button> <a href={'https://wa.me/2348137834328?text=' + encodeURIComponent('Hi ' + inv.name + ', we saw you are open to ' + inv.skill + ' work in ' + inv.location + '. Claim your FREE Verified Profile here: ' + window.location.origin + inv.claimLink)} target="_blank" rel="noreferrer"><button className="btn-green">Send via WhatsApp</button></a></div>)}{(jasperInvites || []).length === 0 && <p>No invites yet. Add your first Invite above.</p>}<button onClick={() => window.history.back()} style={{ marginTop: 16 }}>← Back</button></div>} />
          <Route path="/terms" element={<div className="section"><h2>Terms & Privacy</h2><p>Candidates must provide true info. Employers must not charge candidates. CVs only visible to approved employers. Employer ID numbers (NIN / BVN / PVC / Passport) are NEVER shown publicly — only Verified ✅ badge is shown.</p><p>Official Consultant: {CONSULTANT_TITLE} - {CONSULTANT_NAME} | {SUPPORT_EMAIL} | {CONSULTANT_PHONE}</p><p style={{ marginTop: 12, fontWeight: 700 }}>Refund Policy: All funds received are non-refundable. By paying, you agree to this policy.</p></div>} />

        // End Part 5

{/* ===== PART 6 - BIT 1/4 - START - Forgot / Register / Login / Candidate Edit + In-App Notification ===== */}
{/* ===== START PART 6 - TABS + PAGINATED 25 + ARCHIVE + CANDIDATE EDIT + WHATSAPP + IN-APP NOTIFICATION - CORRECTED ===== */}
<Route path="/forgot-password" element={<div className="login-box"><h2>Forgot Password?</h2><p style={{ fontSize: 13, color: '#6B7280' }}>For Candidate / Employer / Admin. Super Admin uses its own separate reset.</p><select id="fpRole"><option value="candidate">Candidate</option><option value="employer">Employer</option><option value="admin">Admin</option></select><input id="fpEmail" type="email" placeholder="Your registered Email" /><button className="btn-navy" onClick={async () => { const em = (document.getElementById('fpEmail').value || '').trim().toLowerCase(); if (!em || !em.includes('@')) return showError('Enter Email', 'Enter a valid email.', 'Back', '/forgot-password'); const code = String(Math.floor(100000 + Math.random() * 900000)); window._fpCode = code; window._fpEmail = em; window._fpExpiry = Date.now() + 10 * 60 * 1000; try { const r = await fetch(API + '/api/send-verification', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: em, name: em, code: code }) }); if (!r.ok) throw new Error('send failed'); showSuccess('Code sent to ' + em + '. Check inbox / spam. Expires in 10 mins. Now enter code + new password below.'); } catch (e) { showSuccess('Code saved. If email did not arrive, contact Admin. Code expires in 10 mins. Enter code + new password below.'); } }}>Send Reset Code →</button><hr /><input id="fpCode" placeholder="Enter 6-digit code from email" /><input id="fpNew" type="password" placeholder="New Password (min 6)" /><input id="fpConfirm" type="password" placeholder="Confirm New Password" /><button className="btn-gold" onClick={() => { const em = (window._fpEmail || document.getElementById('fpEmail').value || '').trim().toLowerCase(); const codeIn = (document.getElementById('fpCode').value || '').trim(); const np = document.getElementById('fpNew').value; const cf = document.getElementById('fpConfirm').value; if (!window._fpCode) return showError('No Code', 'Click Send Reset Code first.', 'Back', '/forgot-password'); if (Date.now() > window._fpExpiry) return showError('Expired', 'Code expired. Send a new code.', 'Back', '/forgot-password'); if (codeIn !== window._fpCode) return showError('Wrong Code', 'Check email and try again.', 'Back', '/forgot-password'); if (!np || np.length < 6) return showError('Too Short', 'New password must be at least 6 characters.', 'Back', '/forgot-password'); if (np !== cf) return showError('No Match', 'Passwords do not match.', 'Back', '/forgot-password'); try { setUsersDB((prev) => (prev || []).map((u) => ((u.email || '').toLowerCase() === em ? { ...u, password: np } : u))); } catch (e) {} try { setEmployers((prev) => (prev || []).map((u) => ((u.email || '').toLowerCase() === em ? { ...u, password: np } : u))); } catch (e) {} try { setCandidates((prev) => (prev || []).map((u) => ((u.email || '').toLowerCase() === em ? { ...u, password: np } : u))); } catch (e) {} window._fpCode = ''; showSuccess('✅ Password reset successful! Go to Login and login with your new password.'); window.location.href = '/login'; }}>Reset Password →</button><p style={{ fontSize: 13, textAlign: 'center', marginTop: 12 }}><Link to="/login">← Back to Login</Link></p></div>} />
{/* ===== FORGOT-PASSWORD END ===== */}
<Route path="/register" element={<div className="login-box"><h2>Register - JobSkillsNigeria.com</h2><p className="brand-slogan">{SLOGAN}</p>{!verifyStep ? (<><input placeholder="Full Name / Company" value={reg.name} onChange={e => setReg({ ...reg, name: e.target.value })} /><input type="email" placeholder="Email" value={reg.email} onChange={e => setReg({ ...reg, email: e.target.value })} /><input placeholder="Phone / WhatsApp *" value={regPhone} onChange={e => setRegPhone(e.target.value)} /><input placeholder="Address *" value={regAddress} onChange={e => setRegAddress(e.target.value)} /><input type="password" autoComplete="new-password" placeholder="Create Password (min 6 characters)" value={reg.password} onChange={e => setReg({ ...reg, password: e.target.value })} /><select value={reg.role} onChange={e => setReg({ ...reg, role: e.target.value })}><option value="candidate">Candidate - 10 FREE, Then ₦5,000 / 3 Months Unlimited</option><option value="employer">Employer - FREE Listing + ₦10,000 To Hire</option></select>{reg.role === 'candidate' && <p style={{ fontSize: 13, color: '#0E7A3E', fontWeight: 700 }}>🎁 You get 10 FREE job applications. After that, pay ₦5,000 ONCE for 3 Months UNLIMITED + Reminder 1 week before expiry. Note: All funds received are non-refundable.</p>}{reg.role === 'employer' && (<><select value={regIdType} onChange={e => setRegIdType(e.target.value)}><option value="NIN">NIN - National ID (11 digits)</option><option value="BVN">BVN - Bank Verification (11 digits)</option><option value="PVC">PVC - Voter Card (19 chars)</option><option value="PASSPORT">International Passport (e.g. A12345678)</option></select><input placeholder={regIdType + ' Number * - Required for FREE Listing'} value={regIdNumber} onChange={e => setRegIdNumber(e.target.value)} /><p style={{ fontSize: 13, color: '#6B7280' }}>✅ You will be listed FREE on For Employers page. You cannot Post Jobs / Invite / Reject until you Pay ₦10,000. Your ID number is NEVER shown publicly. Note: All funds received are non-refundable.</p></>)}<button className="btn-gold" onClick={handleRegister}>Register - Send Verification Email</button><p style={{ fontSize: 13, textAlign: 'center', marginTop: 10 }}>Already have account? <Link to="/login">Login here →</Link></p></>) : (<><h3>Check Your Email</h3><p>Code sent to <b>{reg.email}</b> from {SUPPORT_EMAIL}</p><input placeholder="Enter 6-digit code" value={verifyCode} onChange={e => setVerifyCode(e.target.value)} /><button className="btn-navy" onClick={confirmVerify}>Verify Email</button><button className="btn-gold" style={{ marginLeft: 8 }} onClick={() => { const code = Math.floor(100000 + Math.random() * 900000).toString(); setGenCode(code); sendVerificationEmail(reg.email, reg.name, code); showSuccess('New code sent to ' + reg.email + ' - Check Spam too.'); }}>↻ Resend Code</button><button className="btn-outline" style={{ marginLeft: 8 }} onClick={() => { setVerifyStep(false); setVerifyCode(''); }}>← Back</button></>)}</div>} />
{/* ===== REGISTER END ===== */}
<Route path="/login" element={<div className="login-box"><h2>Login to JobSkillsNigeria.com</h2><p className="brand-slogan">{SLOGAN}</p>{!user ? (<><select value={role} onChange={e => setRole(e.target.value)}><option value="candidate">Candidate</option><option value="employer">Employer</option><option value="admin">Admin</option><option value="super_admin">Super Admin</option></select><input type="email" autoComplete="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} /><input type="password" autoComplete="current-password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} /><button className="btn-navy" onClick={handleLogin}>Login →</button><p style={{ fontSize: 13, textAlign: 'center', marginTop: 10 }}><Link to="/forgot-password">🔑 Forgot Password? Reset for Candidate / Employer / Admin →</Link></p><p style={{ fontSize: 13, textAlign: 'center', marginTop: 6 }}><Link to="/reset-super-password">🔑 Forgot Super Admin Password? Reset via jonaoze@gmail.com →</Link></p><p style={{ fontSize: 13, textAlign: 'center', marginTop: 10 }}>Don't have account? <Link to="/register">Register here →</Link></p></>) : (<><p>You are already logged in as <b>{user.name}</b> ({user.role}).</p><button className="btn-navy" onClick={() => { window.location.href = '/dashboard'; }}>Go to My Dashboard →</button></>)}</div>} />
{/* ===== LOGIN END ===== */}
{/* ===== DASHBOARD BEGIN ===== */}
<Route path="/dashboard" element={<>
  {!user ? (<div className="login-box"><h2>Please Login First</h2><p>You must login to see your dashboard.</p><button className="btn-navy" onClick={() => { window.location.href = '/login'; }}>Go to Login →</button></div>) : (<>
    {user?.role === 'candidate' && myCand && (<div className="section"><h2>My Profile - {myCand.name} (ID: {myCand.id})</h2>
    <p>Phone: {myCand.phone} | Address: {myCand.address} | Email: {myCand.email} (🔒 Locked - cannot change, One email = One account)</p>
    <p>Location: {myCand.location} | Education: {myCand.education} | Exp: {myCand.exp} | Skills: {myCand.skills} | Role: {myCand.role}</p>
    {(myCand && myCand.cvVersions && myCand.cvVersions.length > 0) ? <button type="button" onClick={() => viewCandidateCV(myCand)} style={{ background: '#0d6efd', color: '#fff', padding: '10px', border: 'none', borderRadius: '6px', width: '100%', marginBottom: '10px', cursor: 'pointer' }}>📄 VIEW My Last Uploaded CV</button> : <p style={{ color: '#888' }}>No CV uploaded yet</p>}<button className="btn-navy" onClick={() => setEditMyProfile({ ...myCand })}>✏️ Edit My Profile</button>
    {editMyProfile && (<div style={{ border: '3px solid #0B2C4A', padding: 14, borderRadius: 8, marginTop: 12 }}>
      <h3>✏️ Edit My Records - Every Change Is Recorded In Archive</h3>{((myCand && myCand.cvVersions && myCand.cvVersions.length > 0) ? <button type="button" onClick={() => viewCandidateCV(myCand)} style={{ background: '#0d6efd', color: '#fff', padding: '10px', border: 'none', borderRadius: '6px', width: '100%', marginBottom: '10px', cursor: 'pointer' }}>📄 VIEW My Last Uploaded CV</button> : <p style={{ color: '#888' }}>No CV uploaded yet - Upload a CV to view it here</p>)}
      <p style={{ fontSize: 13, color: '#DC3545', fontWeight: 700 }}>⚠️ Every login + every change is recorded: old vs new, who, when. If you change skills to scam an employer, Super Admin will see it.</p>
      <label>Full Name</label><input value={editMyProfile.name || ''} onChange={e => setEditMyProfile({ ...editMyProfile, name: e.target.value })} />
      <label>Email - LOCKED</label><input value={editMyProfile.email || ''} disabled style={{ background: '#F0F0F0', color: '#888' }} />
      <label>Phone / WhatsApp *</label><input value={editMyProfile.phone || ''} onChange={e => setEditMyProfile({ ...editMyProfile, phone: e.target.value })} />
      <label>Address *</label><input value={editMyProfile.address || ''} onChange={e => setEditMyProfile({ ...editMyProfile, address: e.target.value })} />
      <label>Location</label><input value={editMyProfile.location || ''} onChange={e => setEditMyProfile({ ...editMyProfile, location: e.target.value })} />
      <label>Education</label><input value={editMyProfile.education || ''} onChange={e => setEditMyProfile({ ...editMyProfile, education: e.target.value })} />
      <label>Experience e.g. 3 yrs</label><input value={editMyProfile.exp || ''} onChange={e => setEditMyProfile({ ...editMyProfile, exp: e.target.value })} />
      <label>Role / Skill Title</label><input value={editMyProfile.role || ''} onChange={e => setEditMyProfile({ ...editMyProfile, role: e.target.value })} />
      <label>Skills</label><input value={editMyProfile.skills || ''} onChange={e => setEditMyProfile({ ...editMyProfile, skills: e.target.value })} />
      <label>My Password - Change if you want</label><input value={editMyProfile.password || ''} onChange={e => setEditMyProfile({ ...editMyProfile, password: e.target.value })} placeholder="Leave same if you don't want to change" />
      <label>Visibility</label><select value={editMyProfile.visibility || 'public'} onChange={e => setEditMyProfile({ ...editMyProfile, visibility: e.target.value })}><option value="public">🌍 Public - Employers can see my CV</option><option value="private">🔒 Private - Employers cannot see my CV</option></select>
      <button className="btn-navy" style={{ marginTop: 10 }} onClick={saveMyProfile}>💾 Save My Changes - Recorded In Archive</button>
      <button className="btn-outline" style={{ marginLeft: 8 }} onClick={() => setEditMyProfile(null)}>Cancel</button>
    </div>)}
    
    {(applicationsDB || []).filter(a => a.candidateEmail === user.email && (a.status === 'Invited' || a.status === 'Rejected')).length > 0 && (
      <div style={{ background: '#FFF8E1', border: '3px solid #D4AF37', padding: 14, borderRadius: 8, marginBottom: 16, marginTop: 16 }}>
        <h3 style={{ margin: 0 }}>🔔 Notifications - No Email Needed</h3>
        {(applicationsDB || []).filter(a => a.candidateEmail === user.email && (a.status === 'Invited' || a.status === 'Rejected')).map(a => (
          <p key={a.id} style={{ fontSize: 14, margin: '8px 0 0' }}>
            {a.status === 'Invited' ? '✅ ' : '❌ '}
            <b>{a.status} - {a.jobTitle} - {a.company}</b>
            {a.status === 'Invited' ? ' - Employer invited you for interview! Reply to their email / WhatsApp to confirm.' : ' - Employer reviewed your application.'}
            {a.invitedAt ? (<span style={{ color: '#6B7280' }}> ({a.invitedAt})</span>) : null}
          </p>
        ))}
        <p style={{ fontSize: 13, color: '#6B7280', margin: '8px 0 0' }}>You see this even if email never arrives. This is your backup when network / email is down.</p>
      </div>
    )}
    
    <div style={{ background: candidateFreeAppsLeft() > 0 ? '#E6F4EA' : candidateHasActiveSub() ? '#E6F4EA' : '#FFF3CD', border: candidateFreeAppsLeft() > 0 || candidateHasActiveSub() ? '2px solid #0E7A3E' : '2px solid #D4AF37', padding: 16, borderRadius: 8, marginBottom: 16, marginTop: 16 }}>{candidateFreeAppsLeft() > 0 ? (<><h3 style={{ margin: 0 }}>🎁 FREE Applications Left: {candidateFreeAppsLeft()} / 10</h3><p style={{ margin: '6px 0 0' }}>You have applied for {candidateAppsCount()} job(s). After 10 FREE, pay ₦5,000 ONCE for 3 Months UNLIMITED.</p></>) : candidateHasActiveSub() ? (<><h3 style={{ margin: 0 }}>✅ UNLIMITED Active Until {candidateSub()?.candidateAccessUntil} - {candidateDaysLeft()} days left</h3></>) : (<><h3 style={{ margin: 0 }}>⛔ 10 FREE Used - Pay ₦5,000 for 3 Months UNLIMITED</h3><button className="btn-gold" style={{ marginTop: 10 }} onClick={() => { setPaymentFor('Candidate - ₦5,000 / 3 Months Unlimited'); setShowPayment(true); }}>Pay ₦5,000 - 3 Months Unlimited →</button></>)}</div>
    <p style={{ fontSize: 14, color: '#6B7280' }}>Visibility: <b>{myCand.visibility === 'private' ? '🔒 Private (Employers cannot see your CV)' : '🌍 Public (Employers can see your CV)'}</b> | CV Status: <b>{(myCand.cvVersions || []).length ? (myCand.cvVersions[myCand.cvVersions.length - 1].name + ' - CURRENT') : '❌ No CV Uploaded Yet'}</b></p>
    <h3>📤 Upload / Replace CV</h3>{cvDeleteConfirm && (<div style={{ background: '#FFF3CD', border: '2px solid #DC3545', padding: 12, borderRadius: 8, marginBottom: 10 }}><p style={{ margin: 0, fontWeight: 700 }}>Delete this CV: {cvDeleteConfirm.fileName}?</p><p style={{ fontSize: 13, color: '#666', margin: '6px 0' }}>It will be recorded in Archive, not truly erased.</p><button type="button" onClick={confirmDeleteCV} style={{ background: '#DC3545', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', marginRight: '8px' }}>Yes, Delete</button><button type="button" onClick={() => setCvDeleteConfirm(null)} style={{ background: '#6B7280', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer' }}>No, Keep It</button></div>)}{(myCand && myCand.cvVersions && myCand.cvVersions.length > 0) ? <div style={{ border: '1px solid #DDD', padding: 10, borderRadius: 6, marginBottom: 10 }}>{myCand.cvVersions.map((v, i) => (<div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid #EEE' }}><span><b>{v.name}</b> {i === myCand.cvVersions.length - 1 ? '(CURRENT)' : '(ARCHIVE)'} - {v.size || ''}</span><span><button type="button" onClick={() => viewCandidateCV(myCand)} style={{ background: '#0d6efd', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer', marginRight: '5px' }}>VIEW</button><button type="button" onClick={() => askDeleteCV(myCand.id, v.name)} style={{ background: '#DC3545', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer' }}>🗑️ Delete</button></span></div>))}<p style={{ fontSize: 12, color: '#888' }}>Wrong document? Click Delete. It is recorded in Archive - who deleted, what file, when.</p></div> : <p>No CV uploaded yet</p>}<input type="file" accept=".pdf,.doc,.docx" onChange={e => setSelectedFile(e.target.files[0])} /><button className="btn-navy" onClick={() => uploadCV(myCand.id)} disabled={!selectedFile}>Upload CV</button>{uploadStatus && <p style={{ color: '#0E7A3E', fontWeight: 700 }}>{uploadStatus}</p>}
    <h3>📩 My Applications - {candidateAppsCount()} Total</h3>{(applicationsDB || []).filter(a => a.candidateEmail === user.email).map(a => (<div key={a.id} style={{ border: '1px solid #DDD', padding: 10, marginBottom: 8, borderRadius: 6 }}><b>{a.jobTitle} - {a.company}</b> - Status: <b>{a.status}</b> - {a.date}</div>))}
    <button className="btn-navy" onClick={() => { window.location.href = '/jobs'; }}>Browse Jobs →</button></div>)}
    {user?.role === 'employer' && currentEmployer && (<div className="section"><h2>My Company - {currentEmployer.name}</h2>
    <p>Email: {currentEmployer.email} | Phone: {currentEmployer.phone || '-'}</p>
    <div style={{ background: currentEmployer.paid ? '#E6F4EA' : '#FFF3CD', border: '2px solid #D4AF37', padding: 16, borderRadius: 8, marginBottom: 16 }}>
      <h3 style={{ margin: 0 }}>Status: {currentEmployer.status} | Paid: {currentEmployer.paid ? 'YES ✅' : 'NO ❌'} | Access Until: {currentEmployer.accessUntil || '-'}</h3>
      {!currentEmployer.paid && <><p>Listing is FREE. Pay ₦10,000 to Post Jobs / Invite / Reject. Note: All funds received are non-refundable.</p><button className="btn-gold" onClick={() => { setPaymentFor('Employer - ₦10,000 / 3 Months'); setShowPayment(true); }}>Pay ₦10,000 →</button></>}
      {currentEmployer.paid && !currentEmployer.canInvite && <p>⏳ Paid - Waiting Admin Approval. Admin will approve you shortly.</p>}
      {currentEmployer.paid && currentEmployer.canInvite && <p>✅ Approved - You can Post Jobs / Invite / Reject.</p>}
    </div>
    <h3>🪪 My Identification</h3>
    <p style={{ fontSize: 13, color: '#6B7280' }}>Your ID is LOCKED at registration. You cannot change it. Only Super Admin can see the full number.</p>
    <p><b>{currentEmployer.idType || 'None'} - {currentEmployer.idNumber ? '****' + String(currentEmployer.idNumber).slice(-4) : 'No ID'}</b> {currentEmployer.idVerified ? ' ✅ Verified' : ''}</p>
    <h3>📝 Post New Job</h3>
    <input placeholder="Job Title *" value={newJob.title} onChange={e => setNewJob({ ...newJob, title: e.target.value })} />
    <input placeholder="Location *" value={newJob.location} onChange={e => setNewJob({ ...newJob, location: e.target.value })} />
    <input placeholder="Salary e.g. 150000" value={newJob.salary} onChange={e => setNewJob({ ...newJob, salary: e.target.value })} />
    <textarea placeholder="Job Description" value={newJob.desc} onChange={e => setNewJob({ ...newJob, desc: e.target.value })} rows={3} style={{ width: '100%' }} />
    <button className="btn-navy" onClick={postNewJob}>Post Job →</button>
    <h3>📋 My Jobs - {(jobs || []).filter(j => (j.employerEmail || '').toLowerCase() === (user.email || '').toLowerCase()).length}</h3>
    <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Title</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Location</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Salary</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Applicants</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Action</th></tr></thead><tbody>
    {(jobs || []).filter(j => (j.employerEmail || '').toLowerCase() === (user.email || '').toLowerCase()).map(j => (
      <tr key={j.id}><td style={{ border: '1px solid #DDD', padding: 8 }}><b>{j.title}</b></td><td style={{ border: '1px solid #DDD', padding: 8 }}>{j.location}</td><td style={{ border: '1px solid #DDD', padding: 8 }}>{j.salary}</td><td style={{ border: '1px solid #DDD', padding: 8 }}>{(applicationsDB || []).filter(a => String(a.jobId) === String(j.id)).length} applied</td><td style={{ border: '1px solid #DDD', padding: 8 }}><button className="btn-outline" onClick={() => deleteJob(j.id)}>Delete</button></td></tr>
    ))}
    </tbody></table>
    <h3>📩 Applicants To MY Jobs Only - {(applicationsDB || []).filter(a => (a.employerEmail || '').toLowerCase() === (user.email || '').toLowerCase()).length}</h3>
    <p style={{ fontSize: 13, color: '#6B7280' }}>You see ONLY candidates who applied to YOUR jobs. You do NOT see all candidates.</p>
    {(applicationsDB || []).filter(a => (a.employerEmail || '').toLowerCase() === (user.email || '').toLowerCase()).length === 0 && <p>No applicants yet. Share your job link - when candidates apply, they appear here.</p>}
    <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Candidate</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Job</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Status</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Date</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Actions</th></tr></thead><tbody>
    {(applicationsDB || []).filter(a => (a.employerEmail || '').toLowerCase() === (user.email || '').toLowerCase()).map(a => (
      <tr key={a.id}><td style={{ border: '1px solid #DDD', padding: 8 }}><b>{a.candidateName}</b><br /><span style={{ fontSize: 12, color: '#6B7280' }}>{a.candidateEmail}</span></td><td style={{ border: '1px solid #DDD', padding: 8 }}>{a.jobTitle}</td><td style={{ border: '1px solid #DDD', padding: 8 }}><b>{a.status}</b></td><td style={{ border: '1px solid #DDD', padding: 8 }}>{a.date}</td><td style={{ border: '1px solid #DDD', padding: 8 }}><button className="btn-navy" onClick={() => { const c = candidates.find(x => (x.email || '').toLowerCase() === (a.candidateEmail || '').toLowerCase()); if (c) handleCVClick(c); }}>View CV</button> <button className="btn-gold" onClick={() => { const c = candidates.find(x => (x.email || '').toLowerCase() === (a.candidateEmail || '').toLowerCase()); if (c) inviteCandidate(c, a); }}>Invite</button> <button className="btn-outline" onClick={() => { const c = candidates.find(x => (x.email || '').toLowerCase() === (a.candidateEmail || '').toLowerCase()); if (c) rejectCandidate(c, a); }}>Reject</button> <button className="btn-gold" style={{ background: '#25D366', color: '#FFF', border: '1px solid #25D366' }} onClick={() => { const c = candidates.find(x => (x.email || '').toLowerCase() === (a.candidateEmail || '').toLowerCase()); if (!c) return; const msg = 'Hello ' + c.name + ', ' + user.name + ' invited you for an interview for ' + a.jobTitle + ' on JobSkillsNigeria.com. Login to your dashboard to view details. Good luck! - JobSkillsNigeria.com'; const link = (typeof buildWhatsAppLink === 'function') ? buildWhatsAppLink(c.phone, msg) : ''; if (!link) return showError('No WhatsApp Number', (c.name || 'This candidate') + ' has no phone / WhatsApp number saved. Email + In-App invite already sent.', 'Back', '/dashboard'); window.open(link, '_blank'); }}>📱 WhatsApp</button></td></tr>
    ))}
    </tbody></table>
    </div>)}

    
    {(user?.role === 'admin' || user?.role === 'super_admin') && (<div className="section"><h2>{isSuperAdmin ? '👑 Super Admin Dashboard' : '🛡️ Admin Dashboard'} - {user.name}</h2>
    <p>Employers: {(employers || []).length} | Candidates: {(candidates || []).length} | Jobs: {(jobs || []).length} | Applications: {(applicationsDB || []).length}</p>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16, borderBottom: '2px solid #0B2C4A', paddingBottom: 10 }}>
      <button className={adminTab === 'employers' ? 'btn-navy' : 'btn-outline'} onClick={() => { setAdminTab('employers'); setEditEmp(null); setEditCand(null); setEditJob(null); setAdminPage(1); }}>🏢 Employers ({(employers || []).length})</button>
      <button className={adminTab === 'candidates' ? 'btn-navy' : 'btn-outline'} onClick={() => { setAdminTab('candidates'); setEditEmp(null); setEditCand(null); setEditJob(null); setAdminPage(1); }}>👥 Candidates ({(candidates || []).length})</button>
      <button className={adminTab === 'jobs' ? 'btn-navy' : 'btn-outline'} onClick={() => { setAdminTab('jobs'); setEditEmp(null); setEditCand(null); setEditJob(null); setAdminPage(1); }}>💼 Jobs ({(jobs || []).length})</button>
      <button className={adminTab === 'applications' ? 'btn-navy' : 'btn-outline'} onClick={() => { setAdminTab('applications'); setEditEmp(null); setEditCand(null); setEditJob(null); setAdminPage(1); }}>📩 Applications ({(applicationsDB || []).length})</button>
      <button className={adminTab === 'add' ? 'btn-navy' : 'btn-outline'} onClick={() => { setAdminTab('add'); setEditEmp(null); setEditCand(null); setEditJob(null); setAdminPage(1); }}>➕ Add / Admins</button>
      <button className={adminTab === 'activity' ? 'btn-navy' : 'btn-outline'} onClick={() => { setAdminTab('activity'); setEditEmp(null); setEditCand(null); setEditJob(null); setAdminPage(1); }}>📊 Activity</button>
      <button className={adminTab === 'archive' ? 'btn-navy' : 'btn-outline'} onClick={() => { setAdminTab('archive'); setEditEmp(null); setEditCand(null); setEditJob(null); setAdminPage(1); }}>🗄️ Archive ({(jobArchive || []).length + (employerArchive || []).length + (candidateArchive || []).length + (applicationArchive || []).length})</button>
    </div>
    <div id="edit-form-top"></div>

    {adminTab === 'employers' && editEmp && (<div className="section" style={{ border: '3px solid #0B2C4A' }}><h2>✏️ Edit Employer - {editEmp.name}</h2>
    <p style={{ fontSize: 13, color: '#6B7280' }}>ID: {editEmp.id} | Email: {editEmp.email} | Phone: {editEmp.phone || '-'} | Paid: {editEmp.paid ? 'YES ✅' : 'NO ❌'}</p>
    <label>Company Name {isSuperAdmin ? '- Super Admin Can Change' : '- 🔒 LOCKED - Only Super Admin Can Change Name'}</label>
    <input value={editEmp.name} disabled={!isSuperAdmin} style={isSuperAdmin ? {} : { background: '#F0F0F0', color: '#888', cursor: 'not-allowed' }} onChange={e => setEditEmp({ ...editEmp, name: e.target.value })} />
    <label>Email {isSuperAdmin ? '- Super Admin Can Change' : '- 🔒 LOCKED - Only Super Admin Can Change Email'}</label>
    <input value={editEmp.email} disabled={!isSuperAdmin} style={isSuperAdmin ? {} : { background: '#F0F0F0', color: '#888', cursor: 'not-allowed' }} onChange={e => setEditEmp({ ...editEmp, email: e.target.value })} />
    <label>Identification - {isSuperAdmin ? '👑 SUPER ADMIN - View Only - Cannot Change If Saved' : '🔒 LOCKED'}</label>
    {isSuperAdmin ? (<><input value={editEmp.idNumber || editEmp.nin || editEmp.NIN || editEmp.idNo || ''} disabled readOnly placeholder="No ID Saved - Add Once Below" style={{ background: '#FFF8E1', fontWeight: 700, width: '100%' }} /><p style={{ fontSize: 13, color: '#6B7280', margin: '4px 0 10px' }}>Full NIN / BVN / PVC / Passport shown to Super Admin ONLY.{!(editEmp.idNumber || editEmp.nin || editEmp.NIN || editEmp.idNo) && ' This employer has NO ID saved - registered before NIN was required.'}</p>{!(editEmp.idNumber || editEmp.nin || editEmp.NIN || editEmp.idNo) && (<><label>⚠️ No ID Found - Super Admin Add Once (Locks After Save)</label><select value={editEmp.idType || 'NIN'} onChange={e => setEditEmp({ ...editEmp, idType: e.target.value })} style={{ width: '100%' }}><option value="NIN">NIN</option><option value="BVN">BVN</option><option value="PVC">PVC</option><option value="Passport">Passport</option></select><input value={editEmp.newIdNumber || ''} onChange={e => setEditEmp({ ...editEmp, newIdNumber: e.target.value })} placeholder="Enter Full NIN / ID Number Once" style={{ width: '100%', marginTop: 8 }} /><p style={{ fontSize: 13, color: '#DC3545', margin: '4px 0 10px' }}>After you save once, this field locks forever. Double-check before saving.</p></>)}</>) : (<><input value={(editEmp.idType || 'None') + ' - ' + (editEmp.idNumber ? '****' + String(editEmp.idNumber).slice(-4) : 'No ID')} disabled style={{ background: '#F0F0F0', color: '#888', cursor: 'not-allowed', width: '100%' }} /></>)}
    <label>Password - Admin Can Change</label><input value={editEmp.password || ''} onChange={e => setEditEmp({ ...editEmp, password: e.target.value })} placeholder="New password for this employer" />
    <label>Suspend Account?</label><select value={editEmp.suspended ? 'YES' : 'NO'} onChange={e => setEditEmp({ ...editEmp, suspended: e.target.value === 'YES', status: e.target.value === 'YES' ? 'SUSPENDED' : 'APPROVED', canInvite: e.target.value === 'YES' ? false : editEmp.canInvite })}><option value="NO">NO - Active</option><option value="YES">YES - Suspended / Blocked</option></select>
    <label>Suspend Reason</label><input value={editEmp.suspendReason || ''} onChange={e => setEditEmp({ ...editEmp, suspendReason: e.target.value })} placeholder="e.g. Defaulted / Fraud / Abuse" />
    <label>Status</label><input value={editEmp.status} onChange={e => setEditEmp({ ...editEmp, status: e.target.value })} />
    <label>Access Until (YYYY-MM-DD)</label><input value={editEmp.accessUntil || ''} onChange={e => setEditEmp({ ...editEmp, accessUntil: e.target.value })} />
    <label>Paid?</label><select value={editEmp.paid ? 'YES' : 'NO'} onChange={e => setEditEmp({ ...editEmp, paid: e.target.value === 'YES' })}><option value="YES">YES - Paid</option><option value="NO">NO - Not Paid</option></select>
    <label>Can Invite / View CVs?</label><select value={editEmp.canInvite ? 'YES' : 'NO'} onChange={e => setEditEmp({ ...editEmp, canInvite: e.target.value === 'YES' })}><option value="YES">YES - Approved</option><option value="NO">NO - Not approved</option></select>
    <button className="btn-navy" style={{ marginTop: 10 }} onClick={() => { const oldEmp = (employers || []).find(e => e.id === editEmp.id); const oldEmail = (oldEmp?.email || '').toLowerCase(); const newEmail = (editEmp.email || '').toLowerCase(); const emailChanged = oldEmail && newEmail !== oldEmail; if (emailChanged && !isSuperAdmin) return showError('Super Admin Only', 'Only Super Admin can change employer email. Email not changed.', 'Back', '/dashboard'); if (!isSuperAdmin && (editEmp.name || '') !== (oldEmp?.name || '')) return showError('Super Admin Only', 'Only Super Admin can change employer name. Name not changed.', 'Back', '/dashboard'); const oneTimeId = (isSuperAdmin && editEmp.newIdNumber && !(oldEmp?.idNumber || oldEmp?.nin)) ? editEmp.newIdNumber.trim() : null; const finalEmp = { ...editEmp, name: isSuperAdmin ? editEmp.name : oldEmp?.name || editEmp.name, email: emailChanged ? editEmp.email : oldEmp?.email || editEmp.email, idType: oldEmp?.idType || editEmp.idType, idNumber: oldEmp?.idNumber || oldEmp?.nin || oneTimeId || editEmp.idNumber, idVerified: (oldEmp?.idNumber || oldEmp?.nin || oneTimeId) ? true : (oldEmp?.idVerified || false) }; delete finalEmp.newIdNumber; delete finalEmp.nin; delete finalEmp.NIN; delete finalEmp.idNo; setEmployers((employers || []).map(e => e.id === finalEmp.id ? finalEmp : e)); setUsersDB((usersDB || []).map(u => (u.email || '').toLowerCase() === oldEmail ? { ...u, name: finalEmp.name, email: finalEmp.email, password: finalEmp.password || u.password } : u)); if (emailChanged) { setJobs((jobs || []).map(j => (j.employerEmail || '').toLowerCase() === oldEmail ? { ...j, employerEmail: finalEmp.email, company: finalEmp.name } : j)); setApplicationsDB((applicationsDB || []).map(a => (a.employerEmail || '').toLowerCase() === oldEmail ? { ...a, employerEmail: finalEmp.email, company: finalEmp.name } : a)); } addActivity('Admin edited employer ' + finalEmp.name + ' (' + finalEmp.email + ')' + (oneTimeId ? ' - Super Admin added ID once - now LOCKED' : '')); setEditEmp(null); showSuccess('Employer updated' + (oneTimeId ? ' - ID added once and LOCKED. Full NIN now visible to Super Admin only.' : '.')); }}>💾 Save Employer</button>
    <button className="btn-outline" style={{ marginLeft: 8 }} onClick={() => setEditEmp(null)}>Close</button></div>)}

    {adminTab === 'candidates' && editCand && (<div className="section" style={{ border: '3px solid #0B2C4A' }}><h2>✏️ Edit Candidate - {editCand.name}</h2>
    <p style={{ fontSize: 13, color: '#6B7280' }}>ID: {editCand.id} | Email: {editCand.email} | Paid: {editCand.candidatePaid ? 'YES ✅' : 'NO ❌'}</p>
    <label>Full Name</label><input value={editCand.name || ''} onChange={e => setEditCand({ ...editCand, name: e.target.value })} />
    <label>Email</label><input value={editCand.email || ''} onChange={e => setEditCand({ ...editCand, email: e.target.value })} />
    <label>Password - Admin Can Change (Forgot Password backup)</label><input value={editCand.password || ''} onChange={e => setEditCand({ ...editCand, password: e.target.value })} placeholder="New password for this candidate" />
    <label>Phone</label><input value={editCand.phone || ''} onChange={e => setEditCand({ ...editCand, phone: e.target.value })} />
    <label>Location</label><input value={editCand.location || ''} onChange={e => setEditCand({ ...editCand, location: e.target.value })} />
    <label>Role / Skill</label><input value={editCand.role || ''} onChange={e => setEditCand({ ...editCand, role: e.target.value })} />
    <label>Skills</label><input value={editCand.skills || ''} onChange={e => setEditCand({ ...editCand, skills: e.target.value })} />
    <label>Paid? - Candidate ₦5,000</label><select value={editCand.candidatePaid ? 'YES' : 'NO'} onChange={e => setEditCand({ ...editCand, candidatePaid: e.target.value === 'YES' })}><option value="YES">YES - Paid</option><option value="NO">NO - Not Paid</option></select>
    <label>Access Until (YYYY-MM-DD or -)</label><input value={editCand.candidateAccessUntil || ''} onChange={e => setEditCand({ ...editCand, candidateAccessUntil: e.target.value })} />
    <label>Visibility</label><select value={editCand.visibility || 'public'} onChange={e => setEditCand({ ...editCand, visibility: e.target.value })}><option value="public">🌍 Public</option><option value="private">🔒 Private</option></select>
    <button className="btn-navy" style={{ marginTop: 10 }} onClick={() => { setCandidates((candidates || []).map(x => x.id === editCand.id ? { ...editCand } : x)); setUsersDB((usersDB || []).map(u => (u.email || '').toLowerCase() === (editCand.email || '').toLowerCase() ? { ...u, name: editCand.name, email: editCand.email, password: editCand.password || u.password } : u)); addActivity('Admin edited candidate ' + editCand.name + ' (' + editCand.email + ')'); setEditCand(null); showSuccess('Candidate updated.'); }}>💾 Save Candidate</button>
    <button className="btn-outline" style={{ marginLeft: 8 }} onClick={() => setEditCand(null)}>Close</button></div>)}

    {adminTab === 'jobs' && editJob && (<div style={{ border: '2px solid #0B2C4A', padding: 12, borderRadius: 8, marginTop: 10 }}><h4>✏️ Edit Job - {editJob.title}</h4><input placeholder="Job Title" value={editJob.title} onChange={e => setEditJob({ ...editJob, title: e.target.value })} /><input placeholder="Location" value={editJob.location} onChange={e => setEditJob({ ...editJob, location: e.target.value })} /><input placeholder="Salary" value={editJob.salary} onChange={e => setEditJob({ ...editJob, salary: e.target.value })} /><textarea placeholder="Description" value={editJob.desc || editJob.description || ''} onChange={e => setEditJob({ ...editJob, desc: e.target.value, description: e.target.value })} rows={3} style={{ width: '100%' }} /><button className="btn-navy" onClick={saveEditedJob}>Save Job</button> <button className="btn-outline" style={{ marginLeft: 8 }} onClick={() => setEditJob(null)}>Close</button></div>)}

    {adminTab === 'employers' && (<><h3>🏢 Employers - {(employers || []).length}</h3><p style={{ fontSize: 13, color: '#6B7280' }}>Page {adminPage} of {Math.max(1, Math.ceil((employers || []).length / 25))}</p><table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Name</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Email</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Status</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Paid</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>ID</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Actions</th></tr></thead><tbody>{(employers || []).slice((adminPage - 1) * 25, adminPage * 25).map(e => (<tr key={e.id}><td style={{ border: '1px solid #DDD', padding: 8 }}><b>{e.name}</b></td><td style={{ border: '1px solid #DDD', padding: 8 }}>{e.email}</td><td style={{ border: '1px solid #DDD', padding: 8 }}><b>{e.status}</b></td><td style={{ border: '1px solid #DDD', padding: 8 }}>{e.paid ? 'YES ✅' : 'NO ❌'}</td><td style={{ border: '1px solid #DDD', padding: 8 }}>{e.idType || 'None'} - {e.idNumber ? '****' + String(e.idNumber).slice(-4) : 'No ID'}</td><td style={{ border: '1px solid #DDD', padding: 8 }}><button className="btn-navy" onClick={() => setEditEmp({ ...e })}>Edit →</button> <button className="btn-gold" onClick={() => approveEmployer(e.id)}>✅ Approve</button> {isSuperAdmin && <button className="btn-gold" style={{ background: "#0E7A3E" }} onClick={() => waiveEmployerPayment(e.id)}>Waive 10000 - Allow Posting</button>} {isSuperAdmin && <button className="btn-outline" onClick={() => askDeleteEmployer(e)}>Delete</button>}</td></tr>))}</tbody></table><div style={{ marginTop: 10 }}><button className="btn-outline" disabled={adminPage <= 1} onClick={() => setAdminPage(adminPage - 1)}>← Prev</button> <span style={{ margin: '0 10px' }}>Page {adminPage} / {Math.max(1, Math.ceil((employers || []).length / 25))}</span> <button className="btn-outline" disabled={adminPage >= Math.ceil((employers || []).length / 25)} onClick={() => setAdminPage(adminPage + 1)}>Next →</button></div></>)}

    {adminTab === 'candidates' && (<><h3>👥 Candidates - {(candidates || []).length}</h3><p style={{ fontSize: 13, color: '#6B7280' }}>Page {adminPage} of {Math.max(1, Math.ceil((candidates || []).length / 25))}</p><table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Name</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Email</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Paid</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Access Until</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Status</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Actions</th></tr></thead><tbody>{(candidates || []).slice((adminPage - 1) * 25, adminPage * 25).map(c => (<tr key={c.id}><td style={{ border: '1px solid #DDD', padding: 8 }}><b>{c.name}</b></td><td style={{ border: '1px solid #DDD', padding: 8 }}>{c.email}</td><td style={{ border: '1px solid #DDD', padding: 8 }}>{c.candidatePaid ? 'YES ✅' : 'NO ❌'}</td><td style={{ border: '1px solid #DDD', padding: 8 }}>{c.candidateAccessUntil || '-'}</td><td style={{ border: '1px solid #DDD', padding: 8 }}>{c.candidateAwaitVerification ? '⏳ AWAIT VERIFICATION' : ''} {c.disabled ? '🚫 DISABLED' : ''}</td><td style={{ border: '1px solid #DDD', padding: 8 }}><button className="btn-navy" onClick={() => setEditCand({ ...c })}>Edit →</button> <button className="btn-outline" onClick={() => viewCandidateCV(c)} style={{ background: '#198754', color: '#fff' }}>VIEW CV</button> <button className="btn-outline" onClick={() => toggleDisableCandidate(c)}>{c.disabled ? 'Enable' : 'Disable'}</button> {isSuperAdmin && <button className="btn-gold" style={{ background: "#0E7A3E" }} onClick={() => waiveCandidatePayment(c.id)}>Waive 5000</button>} {isSuperAdmin && <button className="btn-outline" onClick={() => askDeleteCandidate(c)}>Delete</button>}</td></tr>))}</tbody></table><div style={{ marginTop: 10 }}><button className="btn-outline" disabled={adminPage <= 1} onClick={() => setAdminPage(adminPage - 1)}>← Prev</button> <span style={{ margin: '0 10px' }}>Page {adminPage} / {Math.max(1, Math.ceil((candidates || []).length / 25))}</span> <button className="btn-outline" disabled={adminPage >= Math.ceil((candidates || []).length / 25)} onClick={() => setAdminPage(adminPage + 1)}>Next →</button></div></>)}

    {adminTab === 'jobs' && (<><h3>💼 Jobs - {(jobs || []).length}</h3><p style={{ fontSize: 13, color: '#6B7280' }}>Page {adminPage} of {Math.max(1, Math.ceil((jobs || []).length / 25))} - 25 per page</p><table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Title</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Company</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Location</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Salary</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Actions</th></tr></thead><tbody>{(jobs || []).slice((adminPage - 1) * 25, adminPage * 25).map(j => (<tr key={j.id}><td style={{ border: '1px solid #DDD', padding: 8 }}><b>{j.title}</b></td><td style={{ border: '1px solid #DDD', padding: 8 }}>{j.company}</td><td style={{ border: '1px solid #DDD', padding: 8 }}>{j.location}</td><td style={{ border: '1px solid #DDD', padding: 8 }}>{j.salary}</td><td style={{ border: '1px solid #DDD', padding: 8 }}><button className="btn-outline" onClick={() => setEditJob({ ...j })}>Edit Job</button> <button className="btn-outline" onClick={() => deleteJob(j.id)}>Delete Job</button></td></tr>))}</tbody></table><div style={{ marginTop: 10 }}><button className="btn-outline" disabled={adminPage <= 1} onClick={() => setAdminPage(adminPage - 1)}>← Prev</button> <span style={{ margin: '0 10px' }}>Page {adminPage} / {Math.max(1, Math.ceil((jobs || []).length / 25))}</span> <button className="btn-outline" disabled={adminPage >= Math.ceil((jobs || []).length / 25)} onClick={() => setAdminPage(adminPage + 1)}>Next →</button></div></>)}

    {adminTab === 'applications' && (<><h3>📩 Applications - {(applicationsDB || []).length}</h3><p style={{ fontSize: 13, color: '#6B7280' }}>Page {adminPage} of {Math.max(1, Math.ceil((applicationsDB || []).length / 25))}</p><table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Candidate</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Job</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Company</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Status</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Date</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Action</th></tr></thead><tbody>{(applicationsDB || []).slice((adminPage - 1) * 25, adminPage * 25).map(a => (<tr key={a.id}><td style={{ border: '1px solid #DDD', padding: 8 }}><b>{a.candidateName}</b></td><td style={{ border: '1px solid #DDD', padding: 8 }}>{a.jobTitle}</td><td style={{ border: '1px solid #DDD', padding: 8 }}>{a.company}</td><td style={{ border: '1px solid #DDD', padding: 8 }}><b>{a.status}</b></td><td style={{ border: '1px solid #DDD', padding: 8 }}>{a.date}</td><td style={{ border: '1px solid #DDD', padding: 8 }}><button className="btn-outline" onClick={() => deleteApplication(a.id)}>Delete</button></td></tr>))}</tbody></table><div style={{ marginTop: 10 }}><button className="btn-outline" disabled={adminPage <= 1} onClick={() => setAdminPage(adminPage - 1)}>← Prev</button> <span style={{ margin: '0 10px' }}>Page {adminPage} / {Math.max(1, Math.ceil((applicationsDB || []).length / 25))}</span> <button className="btn-outline" disabled={adminPage >= Math.ceil((applicationsDB || []).length / 25)} onClick={() => setAdminPage(adminPage + 1)}>Next →</button></div></>)}

    {adminTab === 'add' && (<div><h3>➕ Add Candidate (Manual - No Email Verification Needed)</h3><p style={{ fontSize: 13, color: '#6B7280' }}>Use when candidate email has issues / code never arrives. They can login immediately.</p><input placeholder="Candidate Full Name *" value={newCandName} onChange={e => setNewCandName(e.target.value)} /><input placeholder="Candidate Email *" value={newCandEmail} onChange={e => setNewCandEmail(e.target.value)} /><input placeholder="Password * - Give to candidate" value={newCandPass} onChange={e => setNewCandPass(e.target.value)} /><input placeholder="Phone" value={newCandPhone} onChange={e => setNewCandPhone(e.target.value)} /><button className="btn-gold" onClick={() => { const nm = (newCandName || '').trim(); const em = (newCandEmail || '').trim().toLowerCase(); const pw = newCandPass || ''; if (!nm || !em || !em.includes('@')) return showError('Missing', 'Enter candidate name + valid email.', 'Back', '/dashboard'); if (!pw || pw.length < 6) return showError('Password Too Short', 'Password must be at least 6 characters.', 'Back', '/dashboard'); if ((candidates || []).some(c => (c.email || '').toLowerCase() === em)) return showError('Exists', 'Candidate already exists. Use Edit on Candidates tab to change password.', 'Back', '/dashboard'); const newC = { id: 'CAND-' + Date.now(), name: nm, email: em, password: pw, phone: newCandPhone || '', role: 'candidate', candidatePaid: false, candidateAccessUntil: '-', visibility: 'public', cvVersions: [], candidateAwaitVerification: false }; setCandidates([...(candidates || []), newC]); setUsersDB([...(usersDB || []), { name: nm, email: em, password: pw, role: 'candidate' }]); addActivity('Admin manually created candidate ' + nm + ' (' + em + ') - no email verification'); setNewCandName(''); setNewCandEmail(''); setNewCandPass(''); setNewCandPhone(''); showSuccess('Candidate created. They can login NOW with ' + em + ' / password you set.'); }}>Add Candidate - Manual →</button><hr /><h3>➕ Add Employer (FREE LISTING)</h3><input placeholder="Company Name *" value={newEmpName} onChange={e => setNewEmpName(e.target.value)} /><input placeholder="Company Email *" value={newEmpEmail} onChange={e => setNewEmpEmail(e.target.value)} /><input placeholder="Password *" value={newEmpPass} onChange={e => setNewEmpPass(e.target.value)} /><input placeholder="Phone" value={newEmpPhone} onChange={e => setNewEmpPhone(e.target.value)} /><button className="btn-navy" onClick={createEmployerByAdmin}>Add Employer - FREE LISTING →</button>{isSuperAdmin && (<><h3 style={{ marginTop: 20 }}>👑 Create Admin (Super Admin Only)</h3><input placeholder="Admin Name *" value={newAdminName} onChange={e => setNewAdminName(e.target.value)} /><input placeholder="Admin Email *" value={newAdminEmail} onChange={e => setNewAdminEmail(e.target.value)} /><input placeholder="Admin Password *" value={newAdminPass} onChange={e => setNewAdminPass(e.target.value)} /><button className="btn-gold" onClick={createAdmin}>Create Admin →</button><h4 style={{ marginTop: 16 }}>Admins - Manage</h4><table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Name</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Email</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Status</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Actions</th></tr></thead><tbody>{(usersDB || []).filter(u => u.role === 'admin').map(a => (<tr key={a.email}><td style={{ border: '1px solid #DDD', padding: 8 }}><b>{a.name}</b></td><td style={{ border: '1px solid #DDD', padding: 8 }}>{a.email}</td><td style={{ border: '1px solid #DDD', padding: 8 }}>{a.suspended || a.disabled ? '🚫 SUSPENDED' : '✅ Active'}</td><td style={{ border: '1px solid #DDD', padding: 8 }}><button className="btn-outline" onClick={() => toggleSuspendAdmin(a)}>{a.suspended || a.disabled ? 'Unsuspend' : 'Suspend'}</button> <button className="btn-outline" onClick={() => deleteAdmin(a)}>Delete</button></td></tr>))}</tbody></table></>)}</div>)}

    {adminTab === 'activity' && (<div><h3>📊 Activity Log - Recent</h3>{(activities || []).slice(-20).reverse().map((a, i) => (<p key={i} style={{ fontSize: 13, borderBottom: '1px solid #EEE', padding: '4px 0' }}>{a.date || ''} - {a.text || a.message || JSON.stringify(a)}</p>))}<button className="btn-outline" onClick={clearExpiredTracks}>Clear Expired Tracks (14+ Days)</button>{isSuperAdmin && <button className="btn-navy" style={{ marginLeft: 8 }} onClick={backupLoginLogs}>📥 Backup Login Archive</button>}</div>)}

    {adminTab === 'archive' && (<div>
    <div style={{ border: '3px solid #D4AF37', padding: 14, borderRadius: 8, marginBottom: 16, background: '#FFF8E1' }}>
      <h3 style={{ margin: 0 }}>📥 SUPER Backup - Any Period To Any Period</h3>
      <p style={{ fontSize: 13 }}>Sends ARCHIVE BACKUP FILES FROM [DATE] TO [DATE] to Super Admin email. Once CONFIRMED sent, that period is deleted from site storage to create space. Keep the email - it IS your evidence. Auto Backup: Every 7 days.</p>
      <p style={{ fontSize: 13 }}>Last Auto Backup: <b>{lastArchiveBackupAt || 'Never - will auto-send on load if 7+ days'}</b></p>
      <label>From Date</label><input type="date" value={backupFrom} onChange={e => setBackupFrom(e.target.value)} />
      <label>To Date</label><input type="date" value={backupTo} onChange={e => setBackupTo(e.target.value)} />
      <button className="btn-gold" style={{ marginTop: 10 }} onClick={() => sendArchiveBackup(backupFrom, backupTo, false)}>📥 SUPER Backup From - To → Send To Super Admin</button>
      <button className="btn-outline" style={{ marginLeft: 8 }} onClick={() => { const to = new Date().toISOString().slice(0, 10); const fromD = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10); sendArchiveBackup(fromD, to, false); }}>Send Last 7 Days Now</button>
      <h4 style={{ marginTop: 16 }}>Backup History - What Was Sent + When</h4>
      {(archiveBackupLogs || []).slice(0, 10).map((b, i) => (<p key={i} style={{ fontSize: 13, borderBottom: '1px solid #EEE', padding: '4px 0' }}><b>ARCHIVE BACKUP FILES FROM {b.from} TO {b.to}</b> - Sent: {b.sentAt} - {b.auto} - Jobs: {b.jobs} Employers: {b.employers} Candidates: {b.candidates} - Storage cleared ✅</p>))}
    </div>
    <h3>🗄️ Archive - Deleted Posts Are KEPT Here As Proof</h3>
    <p style={{ fontSize: 13, color: '#DC3545', fontWeight: 700 }}>Nothing here is truly erased. If an employer scams someone, this is your evidence - full original post, who posted it, when, and when it was deleted.</p>
    <h4>📊 Site Views Per Page - Every Single View Recorded</h4><table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}><thead><tr><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Page</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Total Views</th></tr></thead><tbody>{Object.entries(pageViewCounts || {}).map(([p, n]) => (<tr key={p}><td style={{ border: '1px solid #DDD', padding: 8 }}>{p}</td><td style={{ border: '1px solid #DDD', padding: 8 }}><b>{n}</b></td></tr>))}</tbody></table><p style={{ fontSize: 13, color: '#6B7280' }}>Latest views: {(pageViews || []).slice(0, 5).map(v => v.page + ' by ' + v.viewer + ' at ' + v.viewedAt).join(' | ')}</p><h4>Deleted Jobs - {(jobArchive || []).length}</h4>
    <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Job / Original Post</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Company / Who Posted</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Posted / Deleted</th><th style={{ border: '1px solid #DDD', padding: 8, textAlign: 'left' }}>Deleted By</th></tr></thead><tbody>
    {(jobArchive || []).slice((adminPage - 1) * 25, adminPage * 25).map((j, i) => (<tr key={i}><td style={{ border: '1px solid #DDD', padding: 8 }}><b>{j.title}</b><br />{j.location} - {j.salary}<br /><span style={{ fontSize: 12, color: '#333' }}>{j.desc || j.description || ''}</span></td><td style={{ border: '1px solid #DDD', padding: 8 }}>{j.company}<br />{j.employerEmail}</td><td style={{ border: '1px solid #DDD', padding: 8 }}>Posted: {j.date || '-'}<br />Deleted: {j.archivedAt || '-'}</td><td style={{ border: '1px solid #DDD', padding: 8 }}>{j.archivedBy || '-'}</td></tr>))}
    </tbody></table>
    <h4 style={{ marginTop: 20 }}>Edit History - Old vs New Salary / Description - Proves Scam Intent</h4>
    {(jobEditHistory || []).slice(0, 10).map((h, i) => (<p key={i} style={{ fontSize: 13, borderBottom: '1px solid #EEE', padding: '4px 0' }}><b>{h.jobTitle} - {h.company}</b> - {h.editedAt} by {h.editedBy}<br />Old Salary: {h.oldSalary} → New Salary: {h.newSalary}<br />Old Desc: {(h.oldDesc || '').slice(0, 120)}<br />New Desc: {(h.newDesc || '').slice(0, 120)}</p>))}
    <h4 style={{ marginTop: 20 }}>Candidate Profile Changes - Every Login To Change Recorded</h4>
    {(candidateEditHistory || []).slice(0, 20).map((h, i) => (<p key={i} style={{ fontSize: 13, borderBottom: '1px solid #EEE', padding: '4px 0' }}><b>{h.candidateName} - {h.candidateEmail}</b> - {h.editedAt} by {h.editedBy}<br />Phone: {h.oldPhone} → {h.newPhone} | Address: {h.oldAddress} → {h.newAddress} | Location: {h.oldLocation} → {h.newLocation}<br />Skills: {h.oldSkills} → {h.newSkills} | Role: {h.oldRole} → {h.newRole} | Visibility: {h.oldVisibility} → {h.newVisibility} | Password Changed: {h.passwordChanged}</p>))}
    <h4>Candidate Logins - {(candidateLoginLogs || []).length} Total</h4>
    {(candidateLoginLogs || []).slice(0, 20).map((l, i) => (<p key={i} style={{ fontSize: 13, borderBottom: '1px solid #EEE', padding: '4px 0' }}><b>{l.candidateName}</b> - {l.candidateEmail} - Login: {l.loginAt}</p>))}
    <h4 style={{ marginTop: 20 }}>Deleted Employers - {(employerArchive || []).length}</h4>
    {(employerArchive || []).map((e, i) => (<p key={i} style={{ fontSize: 13, borderBottom: '1px solid #EEE', padding: '4px 0' }}><b>{e.name}</b> - {e.email} - ID: {e.idType} - ****{String(e.idNumber || '').slice(-4)} - Deleted: {e.archivedAt} by {e.archivedBy}</p>))}
    <h4>Deleted Candidates - {(candidateArchive || []).length}</h4>
    {(candidateArchive || []).map((c, i) => (<p key={i} style={{ fontSize: 13, borderBottom: '1px solid #EEE', padding: '4px 0' }}><b>{c.name}</b> - {c.email} - Deleted: {c.archivedAt} by {c.archivedBy}</p>))}
    <h4>Deleted Applications - {(applicationArchive || []).length}</h4>
    {(applicationArchive || []).slice(0, 25).map((a, i) => (<p key={i} style={{ fontSize: 13, borderBottom: '1px solid #EEE', padding: '4px 0' }}><b>{a.candidateName}</b> applied for <b>{a.jobTitle} - {a.company}</b> - Status: {a.status} - Deleted: {a.archivedAt} by {a.archivedBy}</p>))}
    <h4>Deleted Admins - {(adminArchive || []).length}</h4>
    {(adminArchive || []).map((a, i) => (<p key={i} style={{ fontSize: 13, borderBottom: '1px solid #EEE', padding: '4px 0' }}><b>{a.name}</b> - {a.email} - Deleted: {a.archivedAt} by {a.archivedBy}</p>))}
    </div>)}
    </div>)}

    {pendingDelete && (<div className="section" style={{ border: '3px solid #DC3545', background: '#FFF5F5' }}><h2 style={{ color: '#DC3545' }}>⚠️ DELETE {pendingDelete.type === 'employer' ? 'EMPLOYER' : 'CANDIDATE'} - Are You Sure?</h2><p><b>{pendingDelete.item.name}</b> - {pendingDelete.item.email}</p><p style={{ color: '#DC3545', fontWeight: 700 }}>This removes them from the live list, BUT full record + posts are kept in Archive tab as proof. Not truly erased. One email = One account - they can register again with same email after deletion.</p><button className="btn-navy" style={{ background: '#DC3545' }} onClick={confirmDelete}>YES - Delete From Live List - Keep In Archive</button><button className="btn-outline" style={{ marginLeft: 8 }} onClick={cancelDelete}>Cancel - Keep Them</button></div>)}

    {showPayment && (<div className="section" style={{ border: '3px solid #D4AF37' }}><h2>💳 Pay - {paymentFor}</h2><p>{paymentFor && paymentFor.includes('Candidate') ? 'Candidate - ₦5,000 ONCE for 3 Months UNLIMITED applications + Reminder 1 week before expiry.' : 'Employer - ₦10,000 for 3 Months - Post Jobs / Invite / Reject. Listing is FREE, Hiring is Paid.'}</p><p style={{ fontSize: 13, color: '#DC3545', fontWeight: 700 }}>Note: All funds received are non-refundable.</p><p style={{ fontSize: 13, color: '#6B7280' }}>Paying as: <b>{user?.email || reg.email || ''}</b> | Paystack opens in a NEW TAB. Complete payment there, then come back here and click "I Have Paid - Verify". Do NOT pay again if you already paid - check your email / AWAIT VERIFICATION status.</p><button className="btn-gold" onClick={payWithPaystack} disabled={paying}>{paying ? 'Opening Paystack... Please Wait...' : 'Pay With Paystack - New Tab →'}</button><button className="btn-navy" style={{ marginLeft: 8 }} onClick={() => checkPaystackReturn(false)}>I Have Paid - Verify →</button><button className="btn-outline" style={{ marginLeft: 8 }} onClick={() => { setShowPayment(false); setPaying(false); }}>Close</button></div>)}

  </>)}
</>} />
</Routes>

<footer style={{ textAlign: 'center', padding: 20, fontSize: 13, color: '#6B7280' }}>
  <b>JobSkillsNigeria.com</b> - {SLOGAN}<br />
  {CONSULTANT_TITLE} - <a href={CONSULTANT_WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" style={{ color: '#0E7A3E', fontWeight: 700, textDecoration: 'underline' }}>{CONSULTANT_NAME}</a> | {SUPPORT_EMAIL} | {CONSULTANT_PHONE}<br />
  Note: All funds received are non-refundable.
</footer>
{successMsg && (<div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}><div style={{ background: '#FFF', padding: 24, borderRadius: 12, maxWidth: 420, width: '90%' }}><h3 style={{ color: '#0E7A3E', marginTop: 0 }}>✅ Success</h3><p>{successMsg}</p><button className="btn-navy" onClick={() => setSuccessMsg('')}>OK</button></div></div>)}
</>)}
</Router>
);
}
export default App;
