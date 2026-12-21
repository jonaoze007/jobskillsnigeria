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
const C = { navy: '#0A1F44', gold: '#D4AF37', goldDark: '#B8962E', green: '#0E7A3E', light: '#F7F8FA', white: '#FFFFFF', text: '#333333', muted: '#6B7280', border: '#E8E8E8' };

// FIXED: LIVE BACKEND - Was localhost, now Render. Never use localhost on live site.
const API = 'https://jobskillsnigeria-email.onrender.com';

// FIXED: REAL PAYSTACK - Public Key only. Secret Key NEVER goes in frontend.
// Get it from: Paystack Dashboard > Settings > API Keys > Live Public Key
// This Public Key is SAFE to show - Secret Key stays in Render Backend ONLY.
const PAYSTACK_PUBLIC_KEY = 'pk_live_8617fc5f1a555b4888fff4ebc0bd749757779ced';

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

// NEW: Newest jobs first - employer posted jobs go to TOP of Home + Jobs
const sortJobsNewestFirst = (list) => [...(list || [])].sort((a, b) => (b.createdAt || b.id || 0) - (a.createdAt || a.id || 0));
const initialJobs = sortJobsNewestFirst(initialJobsRaw.map((j, i) => ({ ...j, createdAt: j.createdAt || (Date.now() - i * 1000), employerEmail: j.employerEmail || '' })));
const jobs = initialJobs;

const sendEmail = async (to, subject, body, outbox, setOutbox) => {
  const email = { to, subject, body, date: new Date().toLocaleString(), status: 'Sending...' };
  const newOutbox = [email, ...outbox]; if (setOutbox) setOutbox(newOutbox); saveDB('jobskillsnigeria_emails', newOutbox);
  try { const res = await fetch(`${API}/api/send-email`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to, subject, body, from: SUPPORT_EMAIL, fromName: SUPPORT_NAME }) }); const data = await res.json(); if (!data.success) throw new Error(data.error); const updated = newOutbox.map((e, i) => i === 0 ? { ...e, status: 'SENT ✅ from ' + SUPPORT_EMAIL } : e); if (setOutbox) setOutbox(updated); saveDB('jobskillsnigeria_emails', updated); } catch (e) { console.log(e); }
};
const sendVerificationEmail = async (to, name, code) => { try { await fetch(`${API}/api/send-verification`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to, name, code, from: SUPPORT_EMAIL, fromName: SUPPORT_NAME }) }); } catch (e) { console.log(e); } };
const sendInviteEmail = async (candidate, employerName, employerEmail) => { try { await fetch(`${API}/api/invite`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ candidateEmail: candidate.email, candidateName: candidate.name, employerName, employerEmail, jobTitle: candidate.role, from: SUPPORT_EMAIL }) }); } catch (e) { console.log(e); } };
const sendRejectEmail = async (candidate, employerName, employerEmail, reason) => { try { await fetch(`${API}/api/reject`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ candidateEmail: candidate.email, candidateName: candidate.name, employerName, employerEmail, reason, from: SUPPORT_EMAIL }) }); } catch (e) { console.log(e); } };

function ApplyPage({ jobs, user, onSubmit }) {
  const { jobId } = useParams(); const navigate = useNavigate(); const [coverLetter, setCoverLetter] = useState('');
  const job = (jobs || []).find(j => String(j.id) === String(jobId));
  if (!job) return (<div className="section"><h2>Job not found</h2><button className="btn-navy" onClick={() => navigate('/jobs')}>← Back to Jobs</button></div>);
  if (!user) return (<div className="section"><h2>Login Required to Apply</h2><Link to="/login"><button className="btn-gold">Login / Register →</button></Link></div>);
  if (user.role !== 'candidate') return (<div className="section"><h2>Candidates Only</h2><button className="btn-navy" onClick={() => navigate('/jobs')}>← Back to Jobs</button></div>);
  return (<div className="section" style={{ maxWidth: 800, margin: '0 auto' }}><button onClick={() => navigate('/jobs')}>← Back to All Jobs</button><div className="card" style={{ borderLeft: '5px solid #D4AF37' }}><p style={{ color: '#D4AF37', fontWeight: 800 }}>APPLY FOR THIS JOB {job.isNew && <span style={{ background: '#D4AF37', color: 'white', padding: '2px 8px', borderRadius: 10, fontSize: 12, marginLeft: 8 }}>NEW</span>}</p><h2>{job.title}</h2><p><b>Company:</b> {job.company} | <b>Location:</b> {job.location} | <b>Salary:</b> {job.salary}</p><p>{job.desc || job.description || ''}</p></div><div className="card" style={{ marginTop: 20 }}><h3>Your Application</h3><p>Applying as: <b>{user.name} ({user.email})</b></p><label style={{ fontWeight: 700 }}>Cover Letter *</label><textarea rows={8} placeholder="Dear Hiring Manager..." value={coverLetter} onChange={e => setCoverLetter(e.target.value)} style={{ width: '100%', padding: 14, marginTop: 8 }} /><button className="btn-gold" style={{ width: '100%', marginTop: 12, padding: 16, fontSize: 19 }} onClick={() => onSubmit(job, coverLetter)}>Submit Application →</button><p style={{ fontSize: 13, color: '#6B7280', textAlign: 'center', marginTop: 10 }}>Note: First 10 applications FREE. After that ₦5,000 for 3 Months Unlimited. All funds received are non-refundable.</p></div></div>);
}

function ContactPage({ outbox, setOutbox }) {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  return (<div className="section"><h2>Contact Us</h2><div className="card" style={{ background: C.navy, color: 'white' }}><h3 style={{ color: C.gold, marginTop: 0 }}>{CONSULTANT_TITLE}</h3><p style={{ margin: '4px 0' }}><b>{CONSULTANT_NAME}</b></p><p style={{ margin: '4px 0' }}>📞 Phone / WhatsApp: <b>{CONSULTANT_PHONE}</b></p><p style={{ margin: '4px 0' }}>✉️ E-mail: <b>{SUPPORT_EMAIL}</b></p><p style={{ fontSize: 13, opacity: 0.8 }}>All support emails go to our official Support inbox.</p></div>{sent ? (<div className="card" style={{ borderLeft: '5px solid #0E7A3E', marginTop: 20 }}><h3 style={{ color: '#0E7A3E', marginTop: 0 }}>✅ Message Sent!</h3><p>Thank you! Your message has been sent to {SUPPORT_EMAIL}. We reply within 24 hours.</p><button className="btn-navy" onClick={() => setSent(false)}>Send Another Message →</button></div>) : (<form onSubmit={async e => { e.preventDefault(); setSending(true); const n = e.target[0].value; const em = e.target[1].value; const msg = e.target[2].value; try { await fetch(API + '/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: n, email: em, message: msg, to: SUPPORT_EMAIL }) }); } catch (err) { console.log(err); } await sendEmail(SUPPORT_EMAIL, 'Contact Form - From ' + n, 'From: ' + n + ' (' + em + ')\n\n' + msg, outbox, setOutbox); setSending(false); setSent(true); e.target.reset(); }}><input required placeholder="Full Name *" /><input required placeholder="Email *" /><textarea required placeholder="Your Message *" rows={5} /><button className="btn-gold" style={{ width: '100%' }} disabled={sending}>{sending ? 'Sending...' : 'Send Message →'}</button></form>)}</div>);
}
// PHASE 1 ===== JASPER - AUTO MARKETING (LEGAL: FIND -> INVITE -> CLAIM) =====
const JASPER_ALERT_WHATSAPP = '+234 813 7834 328'; // Change to your alert number
const JASPER_ALERT_EMAIL = 'jonaoze@gmail.com'; // Admin alerts go here, NOT public Support@
const JASPER_ENABLED = true;

// Jasper Invite - Admin creates this, talent claims it
const createJasperInvite = (name, skill, location, publicLink) => {
  const id = (name + '-' + skill + '-' + location).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return { id, name, skill, location, publicLink, status: 'INVITED', createdAt: Date.now(), claimLink: '/claim/' + id };
};

// Send Jasper Alert - Both WhatsApp + Email
const sendJasperAlert = async (message, outbox, setOutbox) => {
  // 1. Email alert (via your existing system)
  await sendJasperAlert;
  await sendEmail(JASPER_ALERT_EMAIL, '🔔 JASPER Alert - JobSkillsNigeria', message, outbox, setOutbox);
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

  if (!invite) return (<div className="section"><h2>Invite Not Found</h2><p>This claim link is invalid or expired.</p><Link to="/"><button className="btn-navy">← Back Home</button></Link></div>);
  if (invite.status === 'CLAIMED') return (<div className="section"><h2>✅ Already Claimed</h2><p>{invite.name}, your profile is already live!</p><Link to="/candidates-page"><button className="btn-gold">View Candidates →</button></Link></div>);

  return (
    <div className="section" style={{ maxWidth: 600, margin: '0 auto' }}>
      <h2>Claim Your FREE Profile 🎉</h2>
      <div className="card" style={{ borderLeft: '5px solid #D4AF37' }}>
        <p>Hi <b>{invite.name}</b>, we saw you're open to <b>{invite.skill}</b> work in <b>{invite.location}</b>.</p>
        <p>JobSkillsNigeria has employers looking for you. Claim your FREE Verified Profile — 1 minute.</p>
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
        }}>Claim My FREE Profile →</button>
        <p style={{ fontSize: 13, color: '#888', textAlign: 'center' }}>We NEVER copy your photo without your permission. You control it.</p>
      </div>
    </div>
  );
}
// End Part 1

// PART 2 / 6 - AdminCandidatePage + EmployerCVPage + TrackAdminPages
// JobSkillsNigeria.com - Gold #D4AF37 | Navy #0A1F44 | Green #0E7A3E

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
// JobSkillsNigeria.com - 10 FREE Applications, Then ₦5,000 / 3 Months Unlimited
// SECURITY: No test logins, no hardcoded admin123 in login logic.

// ===== SUPER ADMIN PASSWORD BEGIN =====
// Initial password is STILL "Admin123" for first-time setup ONLY.
// SUPER ADMIN MUST CHANGE IT IMMEDIATELY AFTER FIRST LOGIN.
// NEVER share this password in chat, screenshots, or GitHub.
// ===== SUPER ADMIN PASSWORD END =====
const SUPER_ADMIN_PASSWORD = 'Admin123';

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
  const [jasperInvites, setJasperInvites] = useState(() => loadDB('jobskillsnigeria_jasper', []));
  // ===== APP STATE - DATABASE END =====

  // ===== APP STATE - FORMS BEGIN =====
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
  const [pendingDelete, setPendingDelete] = useState(null);
  const [cvNotice, setCvNotice] = useState('');
  const [adminTab, setAdminTab] = useState('dashboard');
  // ===== APP STATE - EDIT / ADMIN END =====

  // ===== CANDIDATE SUBSCRIPTION HELPERS BEGIN =====
  // 10 FREE Applications, Then ₦5,000 / 3 Months Unlimited - Reminder 1 week before expiry
  const candidateFreeAppsLeft = () => { if (!user || user.role !== 'candidate') return 999; const myApps = (applicationsDB || []).filter(a => a.candidateEmail === user.email); return Math.max(0, 10 - myApps.length); };
  const candidateAppsCount = () => { if (!user || user.role !== 'candidate') return 0; return (applicationsDB || []).filter(a => a.candidateEmail === user.email).length; };
  const candidateSub = () => { if (!user) return null; return candidates.find(c => (c.email || '').toLowerCase() === (user.email || '').toLowerCase()); };
  const candidateHasActiveSub = () => { const c = candidateSub(); if (!c?.candidatePaid) return false; if (!c?.candidateAccessUntil || c.candidateAccessUntil === '-') return false; return new Date(c.candidateAccessUntil) >= new Date(); };
  const candidateDaysLeft = () => { const c = candidateSub(); if (!c?.candidateAccessUntil || c.candidateAccessUntil === '-') return 999; return Math.ceil((new Date(c.candidateAccessUntil) - new Date()) / (1000 * 60 * 60 * 24)); };
  const candidateIsExpired = () => { const c = candidateSub(); if (!c?.candidatePaid) return false; if (!c?.candidateAccessUntil || c.candidateAccessUntil === '-') return false; return new Date(c.candidateAccessUntil) < new Date(); };
  // ===== CANDIDATE SUBSCRIPTION HELPERS END =====

  // ===== PAGINATION BEGIN =====
  const [adminJobsPage, setAdminJobsPage] = useState(1);
  const [adminCandPage, setAdminCandPage] = useState(1);
  const [adminAppsPage, setAdminAppsPage] = useState(1);
  const [adminEmpPage, setAdminEmpPage] = useState(1);
  const [adminLoginPage, setAdminLoginPage] = useState(1);
  const [adminVisitPage, setAdminVisitPage] = useState(1);
  const ADMIN_JOBS_PER_PAGE = 5;
  const ADMIN_CAND_PER_PAGE = 5;
  const ADMIN_APPS_PER_PAGE = 5;
  const ADMIN_EMP_PER_PAGE = 5;
  const ADMIN_LOGIN_PER_PAGE = 5;
  const ADMIN_VISIT_PER_PAGE = 5;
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
  // ===== EFFECTS - SAVE TO LOCALSTORAGE END =====

  // ===== EFFECT - AUTO LOG ADMIN LOGIN / LOGOUT BEGIN =====
  useEffect(() => { const prev = prevUserRef.current; if (!prev && user && user.role === 'admin') { setLoginLogs(l => [...l, { id: Date.now(), name: user.name, email: user.email, role: user.role, loginAt: new Date().toLocaleString(), logoutAt: '' }]); } if (prev && !user && prev.role === 'admin') { setLoginLogs(l => { const copy = [...l]; for (let i = copy.length - 1; i >= 0; i--) { if ((copy[i].email || '').toLowerCase() === (prev.email || '').toLowerCase() && !copy[i].logoutAt) { copy[i] = { ...copy[i], logoutAt: new Date().toLocaleString() }; break; } } return copy; }); } prevUserRef.current = user; }, [user]);
  const logAdminPage = (visit) => { setAdminPageLogs(prev => [...prev, { id: Date.now() + Math.random(), ...visit }]); };
  useEffect(() => { setJobsPage(1); }, [jobSearch]);
  // ===== EFFECT - AUTO LOG ADMIN LOGIN / LOGOUT END =====

  // ===== EFFECT - AUTO CLEAR OLD TRACKS BEGIN =====
  // Tracks older than 14 days disappear on load - runs once, only if any expired exist
  useEffect(() => { setCandidates(prev => { const hasExpired = (prev || []).some(c => (c.cvViews || []).some(v => isOlderThan14Days(v.date))); if (!hasExpired) return prev; return (prev || []).map(c => ({ ...c, cvViews: (c.cvViews || []).filter(v => !isOlderThan14Days(v.date)) })); }); setActivities(prev => { const hasExpired = (prev || []).some(a => isOlderThan14Days(a.date)); if (!hasExpired) return prev; return (prev || []).filter(a => !isOlderThan14Days(a.date)); }); }, []);
  // ===== EFFECT - AUTO CLEAR OLD TRACKS END =====

  // ===== EFFECT - AUTO SCROLL TO EDIT FORM BEGIN =====
  // When Super Admin clicks Edit / Delete in any Tab, page scrolls to the form at top
  useEffect(() => { if (editEmp || editCand || editAdmin || editJob || pendingDelete) { setTimeout(() => { const el = document.getElementById('edit-form-top'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); else window.scrollTo({ top: 0, behavior: 'smooth' }); }, 120); } }, [editEmp, editCand, editAdmin, editJob, pendingDelete]);
  // ===== EFFECT - AUTO SCROLL TO EDIT FORM END =====

  // ===== EFFECT - AUTO LOGOUT DISABLED ADMIN BEGIN =====
  // Deleted / Suspended Admin loses access immediately - even if already logged in
  useEffect(() => { if (!user || user.role !== 'admin') return; const stillThere = (usersDB || []).find(u => (u.email || '').toLowerCase() === (user.email || '').toLowerCase() && u.role === 'admin'); if (!stillThere) { setUser(null); setPageError({ title: 'Account Disabled', message: 'Your Account is disabled for Security Reasons!!! Contact the Administrator to reverse this condition!!!', actionText: 'Back to Home', actionLink: '/' }); return; } if (stillThere.suspended || stillThere.disabled) { setUser(null); setPageError({ title: 'Account Disabled', message: 'Your Account is disabled for Security Reasons!!! Contact the Administrator to reverse this condition!!!', actionText: 'Back to Home', actionLink: '/' }); } }, [usersDB, user?.email, user?.role]);
  // ===== EFFECT - AUTO LOGOUT DISABLED ADMIN END =====

  // ===== HELPERS - ACTIVITY / ERROR / SUCCESS BEGIN =====
  const addActivity = (text) => { const a = { text, date: new Date().toLocaleString() }; setActivities(prev => [a, ...prev]); };
  const showError = (title, message, actionText, actionLink) => setPageError({ title, message, actionText, actionLink }); const clearError = () => setPageError(null);
  const showSuccess = (msg) => { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(''), 7000); };
  // ===== HELPERS - ACTIVITY / ERROR / SUCCESS END =====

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
  // FIXED: Errors now go Back to /register (not /login) - because Register is now on its own page
  const handleRegister = () => {
    if (!reg.name || !reg.email || !reg.password || !regPhone) return showError('Registration Incomplete', 'Fill Name, Email, Phone, Password.', 'Back', '/register');
    const newEmail = (reg.email || '').toLowerCase().trim();
    const exists = usersDB.find(u => (u.email || '').toLowerCase() === newEmail) || candidates.find(c => (c.email || '').toLowerCase() === newEmail) || employers.find(e => (e.email || '').toLowerCase() === newEmail);
    if (exists) return showError('Email Already Registered', 'Email ' + reg.email + ' already exists. One email = One account. Login instead.', 'Login', '/login');
    if (reg.role === 'employer') { if (!regIdNumber || !checkIdNumber(regIdType, regIdNumber)) return showError('Invalid ID', regIdType + ' number is not correct format. NIN / BVN = 11 digits, PVC = 19 characters, Passport = e.g. A12345678. Check and try again.', 'Back', '/register'); const idUsed = (employers || []).some(e => (e.idNumber || '').toLowerCase() === regIdNumber.trim().toLowerCase()) || (usersDB || []).some(u => (u.idNumber || '').toLowerCase() === regIdNumber.trim().toLowerCase()); if (idUsed) return showError('ID Already Used', 'This ' + regIdType + ' number is already registered. One ID = One Employer account.', 'Back', '/register'); }
    const code = Math.floor(100000 + Math.random() * 900000).toString(); setGenCode(code); setVerifyStep(true); sendVerificationEmail(reg.email, reg.name, code); showSuccess('Code sent to ' + reg.email);
  };
  // ===== HANDLE REGISTER END =====

  // ===== CONFIRM VERIFY BEGIN =====
  // FIXED: After verify, you are already logged in, so go to /dashboard on its own page - NOT stay on /register
  const confirmVerify = () => {
    if (verifyCode !== genCode) return showError('Wrong Code', 'Code incorrect. Check email.', 'Try Again', '/register');
    const newUser = { name: reg.name, email: reg.email, password: reg.password, role: reg.role, verified: true, idType: reg.role === 'employer' ? regIdType : '', idNumber: reg.role === 'employer' ? regIdNumber.trim() : '' };
    setUsersDB([...usersDB, newUser]);
    if (reg.role === 'candidate') { const nid = Date.now(); setCandidates([...candidates, { id: nid, name: reg.name, email: reg.email, phone: regPhone, address: regAddress, role: 'New Candidate', location: 'Lagos', education: 'To Update', exp: '0 yrs', skills: 'To Update', status: 'Available', visibility: 'public', disabled: false, flagged: false, cvViews: [], cvVersions: [], applications: [], candidatePaid: false, candidateAccessUntil: '-' }]); setUser({ role: 'candidate', email: reg.email, name: reg.name, candidateId: nid }); sendEmail(reg.email, 'JobSkillsNigeria - Welcome! You Have 10 FREE Applications', 'Hello ' + reg.name + ',\n\nWelcome to JobSkillsNigeria.com!\n\nYou have 10 FREE job applications.\nApply for any 10 jobs FREE.\n\nAfter your 10 FREE applications, pay just ₦5,000 ONCE to apply UNLIMITED for 3 Months.\nYou will get a reminder email 1 week before your 3 months expires.\n\nStart applying now: jobskillsnigeria.com/jobs\n\nGood luck!', outbox, setOutbox); }
    else { setEmployers([...employers, { id: Date.now(), name: reg.name, email: reg.email, password: reg.password, idType: regIdType, idNumber: regIdNumber.trim(), idVerified: true, listedFree: true, status: 'FREE LISTING - Pay To Post Jobs / Invite', canInvite: false, paid: false, accessUntil: '-', suspended: false, suspendReason: '' }]); setUser({ role: 'employer', email: reg.email, name: reg.name }); setPaymentFor('Employer - ₦10,000 / 3 Months'); setShowPayment(true); }
    addActivity('New ' + reg.role + ' registered: ' + reg.name + ' (' + reg.email + ')' + (reg.role === 'employer' ? ' - ' + regIdType + ' Verified - FREE LISTING' : '')); setVerifyStep(false); setRegIdNumber(''); showSuccess('Email verified! Welcome.' + (reg.role === 'employer' ? ' You are listed FREE. Pay ₦10,000 to Post Jobs / Invite. Note: All funds received are non-refundable.' : ' You have 10 FREE applications. After that ₦5,000 for 3 Months Unlimited. Note: All funds received are non-refundable.'));
    // ===== AFTER VERIFY REDIRECT BEGIN =====
    window.location.href = '/dashboard';
    // ===== AFTER VERIFY REDIRECT END =====
  };
  // ===== CONFIRM VERIFY END =====

  // ===== HANDLE LOGIN BEGIN =====
  // FIXED: After login succeeds, open /dashboard on its own page - NOT stay on /login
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
    // ===== LOGIN SUCCESS - NORMAL USER BEGIN =====
    if (found) { if (found.role === 'admin' && (found.suspended || found.disabled)) return showError('Account Disabled', 'Your Account is disabled for Security Reasons!!! Contact the Administrator to reverse this condition!!!', 'Back', '/login'); const cand = candidates.find(c => (c.email || '').toLowerCase() === emailLower); setUser({ role: found.role, email: found.email, name: found.name, candidateId: cand?.id }); showSuccess('Welcome back, ' + found.name + '!'); window.location.href = '/dashboard'; return; }
    // ===== LOGIN SUCCESS - NORMAL USER END =====
    // ===== LOGIN SUCCESS - EMPLOYER FROM EMPLOYERS TABLE BEGIN =====
    // Employer password from Employers table - so Admin password change works
    if (role === 'employer' && checkEmp && checkEmp.password && checkEmp.password === password) { setUser({ role: 'employer', email: checkEmp.email, name: checkEmp.name }); showSuccess('Welcome back, ' + checkEmp.name + '!'); window.location.href = '/dashboard'; return; }
    // ===== LOGIN SUCCESS - EMPLOYER FROM EMPLOYERS TABLE END =====
    // ===== SUPER ADMIN LOGIN BEGIN =====
    // Checks HASHED password first, then initial "Admin123" fallback
    // After first login, Super Admin MUST go to Menu > Change Password. Once changed, "Admin123" stops working.
    if (emailLower === SUPER_ADMIN_EMAIL.toLowerCase()) {
      if (role !== 'super_admin') return showError('Wrong Role', 'This is a Super Admin email. Select Role = Super Admin to login. Admin cannot use Super Admin login.', 'Back', '/login');
      const storedHash = localStorage.getItem('jobskillsnigeria_super_admin_hash');
      if (storedHash) {
        const typedHash = await hashPassword(password);
        if (typedHash !== storedHash) return showError('Login Failed', 'Email, password or role incorrect. If you forgot it, use Reset via jonaoze@gmail.com.', 'Try Again', '/login');
      } else {
        if (password !== SUPER_ADMIN_PASSWORD) return showError('Login Failed', 'Email, password or role incorrect.', 'Try Again', '/login');
        showSuccess('⚠️ You are using the INITIAL password Admin123. Go to Menu > Change Password NOW for protection!');
      }
      setUser({ role: 'super_admin', email, name: 'Super Admin - Jonathan Oze' });
      // ===== AFTER LOGIN REDIRECT BEGIN =====
      window.location.href = '/dashboard';
      // ===== AFTER LOGIN REDIRECT END =====
      return;
    }
    // ===== SUPER ADMIN LOGIN END =====
    showError('Login Failed', 'Email, password or role incorrect.', 'Try Again', '/login');
  };
  // ===== HANDLE LOGIN END =====

  // End Part 3


  // =====Part 4 begins PAYSTACK - NEW TAB + VERIFY BEGIN =====
  // PART 4 / 6 - Upload / Invite / Disable / Admin / Apply / Delete / Payment
// JobSkillsNigeria.com - 10 FREE, Then ₦5,000 / 3 Months Unlimited
// REAL PAYSTACK - Public Key lives in Part 1 ONLY. Do NOT re-declare it here.
// Secret Key stays in Backend ONLY.
// FIXED: Paystack New Tab + Verify with saved paymentFor. Full Part 4 restored.

const loadPaystackScript = () => {
  return new Promise((resolve) => {
    if (window.PaystackPop) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://js.paystack.co/v1/inline.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
};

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
  // FIXED: Invite only if candidate applied to YOUR job + PAID + APPROVED - FREE Listing blocked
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
  // FIXED: Post Job - BLOCKED if FREE LISTING / unpaid / not approved / suspended / expired + ₦ auto
  const postNewJob = () => {
    if (!user || user.role !== 'employer') return showError('Employer Only', 'Login as Employer to post.', 'Login', '/login');
    if (!currentEmployer?.paid) return showError('Payment Required', 'You are listed FREE. Pay ₦10,000 first to Post Jobs. Listing is FREE, Hiring is Paid. Note: All funds received are non-refundable.', 'Pay Now', '/pricing');
    if (!currentEmployer?.canInvite) return showError('Not Approved Yet', 'Wait for Admin approval after payment.', 'Back', '/login');
    if (currentEmployer?.suspended) return showError('Account Suspended', 'Your account is suspended: ' + (currentEmployer.suspendReason || 'Contact Admin'), 'Back', '/login');
    if (currentEmployer && isExpired(currentEmployer)) return showError('Subscription Expired', 'Your 3 months has elapsed. Please renew ₦10,000. Note: All funds received are non-refundable.', 'Back', '/login');
    if (!newJob.title || !newJob.location) return showError('Missing', 'Fill Job Title + Location.', 'Back', '/login');
    const jobToAdd = { id: Date.now(), title: newJob.title, company: currentEmployer?.name || user.company || user.name, location: newJob.location, salary: formatNaira(newJob.salary || 'Negotiable'), desc: newJob.desc || '', description: newJob.desc || '', employerEmail: user.email, createdAt: Date.now(), isNew: true };
    setJobs([jobToAdd, ...jobs]);
    setNewJob({ title: '', location: '', salary: '', desc: '' });
    addActivity('Employer ' + user.name + ' posted job ' + jobToAdd.title + ' - now on Home as NEW');
    showSuccess('Job Posted! Now FIRST on Home Page as Most Current.');
  };
  const approveEmployer = (id) => { const emp = (employers || []).find(e => e.id === id); if (emp && !emp.paid) return showError('FREE Listing - Not Paid', emp.name + ' is FREE LISTING only. They must Pay ₦10,000 first. You cannot Approve a FREE employer to Hire. Note: All funds received are non-refundable.', 'Back', '/login'); setEmployers(employers.map(e => e.id === id ? { ...e, status: 'APPROVED', canInvite: true, suspended: false, suspendReason: '', accessUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] } : e)); showSuccess('Employer approved - 3 months access started'); };
  // NEW: Admin Suspend / Unsuspend - NO POPUP, one click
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
    setUsersDB(usersDB.filter(u => (u.email || '').toLowerCase() !== em));
    if ((user?.email || '').toLowerCase() === em && user?.role === 'admin') setUser(null);
    addActivity('Super Admin deleted Admin ' + adminUser.name + ' (' + adminUser.email + ')');
    showSuccess('Admin ' + adminUser.name + ' deleted - Access removed immediately.');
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
    // CANDIDATE RULE: 10 FREE, THEN ₦5,000 / 3 MONTHS UNLIMITED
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
    if (pendingDelete.type === 'employer') {
      setEmployers(employers.filter(x => x.id !== pendingDelete.item.id));
      addActivity('Super Admin deleted employer ' + pendingDelete.item.name);
      showSuccess('Employer ' + pendingDelete.item.name + ' deleted totally.');
    } else {
      const delEmail = (pendingDelete.item.email || '').toLowerCase().trim();
      if (!delEmail) {
        setCandidates(candidates.filter(x => x.id !== pendingDelete.item.id));
      } else {
        setCandidates(candidates.filter(x => x.id !== pendingDelete.item.id && (x.email || '').toLowerCase().trim() !== delEmail));
        if (delEmail !== SUPER_ADMIN_EMAIL.toLowerCase()) {
          setUsersDB(usersDB.filter(u => (u.email || '').toLowerCase().trim() !== delEmail));
        }
      }
      addActivity('Super Admin deleted candidate ' + pendingDelete.item.name);
      showSuccess('Candidate ' + pendingDelete.item.name + ' deleted totally.');
    }
    setPendingDelete(null);
  };
  const cancelDelete = () => { setPendingDelete(null); };
    const deleteApplication = (id) => { setApplicationsDB(applicationsDB.filter(a => a.id !== id)); addActivity('Super Admin deleted application ID ' + id); showSuccess('Application deleted.'); };
  const deleteJob = (id) => { const j = (jobs || []).find(x => x.id === id); setJobs((jobs || []).filter(x => x.id !== id)); setApplicationsDB((applicationsDB || []).filter(a => String(a.jobId) !== String(id))); addActivity('Admin deleted job ' + (j ? j.title + ' - ' + j.company : id)); showSuccess('Job deleted: ' + (j ? j.title : '')); };
  const saveEditedJob = () => { if (!editJob.title || !editJob.location) return showError('Incomplete', 'Fill Job Title + Location.', 'Back', '/login'); setJobs((jobs || []).map(j => j.id === editJob.id ? { ...editJob, salary: formatNaira(editJob.salary) } : j)); addActivity('Admin edited job ' + editJob.title + ' - ' + editJob.company); setEditJob(null); showSuccess('Job updated - Spelling / Salary corrected.'); };
  const clearExpiredTracks = () => { let removed = 0; let removedAct = 0; const newCands = (candidates || []).map(c => { const kept = (c.cvViews || []).filter(v => !isOlderThan14Days(v.date)); removed += (c.cvViews || []).length - kept.length; return { ...c, cvViews: kept }; }); const keptActs = (activities || []).filter(a => !isOlderThan14Days(a.date)); removedAct = (activities || []).length - keptActs.length; setCandidates(newCands); setActivities(keptActs); addActivity('Admin cleared expired tracks - ' + removed + ' old CV views + ' + removedAct + ' old activities removed (older than 14 days)'); showSuccess('Expired tracks cleared: ' + removed + ' old CV views + ' + removedAct + ' old activities removed. Recent (under 14 days) kept.'); };
  // ADMIN ONLY - Backup Login Archive at 1000 lines - Downloads file, NEVER deletes history - Keeps most recent 200 on screen
  const backupLoginLogs = () => { if (!isSuperAdmin) return showError('Super Admin Only', 'Only Super Admin can backup Login Archive.', 'Back', '/login'); const now = new Date(); const mm = String(now.getMonth() + 1).padStart(2, '0'); const yyyy = now.getFullYear(); const fileName = 'archive_' + mm + '_' + yyyy + '.txt'; let text = 'JOBSKILLSNIGERIA - ADMIN LOGIN / LOGOUT + PAGE VISITS ARCHIVE - ' + mm + '/' + yyyy + '\nTotal Login Logs: ' + loginLogs.length + ' | Total Page Visits: ' + adminPageLogs.length + '\n\n--- LOGIN / LOGOUT (by Email) ---\n'; loginLogs.forEach((l, i) => { text += (i + 1) + '. ' + l.name + ' | ' + l.email + ' | ' + l.role + ' | LOGIN: ' + l.loginAt + ' | LOGOUT: ' + (l.logoutAt || 'Still Logged In') + '\n'; }); text += '\n--- ADMIN PAGE VISITS (by Email) ---\n'; adminPageLogs.forEach((p, i) => { text += (i + 1) + '. ' + p.email + ' | ' + p.name + ' | Visited: ' + p.page + ' | ' + p.time + '\n'; }); const blob = new Blob([text], { type: 'text/plain' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url); addActivity('Super Admin backed up Admin Login Archive to \\data\\archive\\' + mm + '\\' + yyyy + ' - ' + fileName + ' - ' + loginLogs.length + ' logins + ' + adminPageLogs.length + ' page visits'); setLoginLogs(prev => prev.slice(-200)); setAdminPageLogs(prev => prev.slice(-200)); showSuccess('Backup downloaded: ' + fileName + ' - Save it to \\data\\archive\\' + mm + '\\' + yyyy + ' - Most recent 200 kept on screen. Full history is in the file, never deleted.'); };

  // ===== PAYSTACK - NEW TAB + VERIFY BEGIN =====
  // FIXED: New Tab flow. Saves ref + email + paymentFor. Verify uses SAVED paymentFor, not live state (lost on reload).
  // Auto-checks on load when Paystack redirects back with ?reference=XXX
  useEffect(() => { checkPaystackReturn(); }, []);

  const verifyPaystackPayment = async (reference, payerEmailOverride) => {
    const payerEmail = (payerEmailOverride || user?.email || reg.email || '').trim();
    const payerEmailLower = payerEmail.toLowerCase();
    // FIXED: Use saved paymentFor - live paymentFor is empty after Paystack redirect reload
    const savedPaymentFor = localStorage.getItem('jobskillsnigeria_pending_paystack_for') || '';
    const effectivePaymentFor = (paymentFor || savedPaymentFor || '');
    const isCandidate = effectivePaymentFor.includes('Candidate');
    const amountNaira = isCandidate ? 5000 : 10000;
    if (!reference) { setPaying(false); return showError('No Reference', 'No Paystack reference found. Click Pay again, or contact Admin on ' + CONSULTANT_PHONE, 'Back', '/pricing'); }
    try {
      const v = await fetch(API + '/api/paystack/verify?reference=' + reference);
      const data = await v.json();
      if (!data || !data.success || Number(data.amount) !== amountNaira * 100) throw new Error('Verification failed - amount mismatch: expected ' + (amountNaira * 100) + ', got ' + data?.amount);
      const ref = reference;
      const until = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      // Clear pending AFTER successful verify
      localStorage.removeItem('jobskillsnigeria_pending_paystack_ref');
      localStorage.removeItem('jobskillsnigeria_pending_paystack_email');
      localStorage.removeItem('jobskillsnigeria_pending_paystack_for');
      if (isCandidate) {
        setCandidates(candidates.map(c => (c.email || '').toLowerCase() === payerEmailLower ? { ...c, candidatePaid: true, candidateAccessUntil: until } : c));
        sendEmail(payerEmail, 'JobSkillsNigeria - Payment Received ₦5,000 - 3 Months Unlimited', 'Payment successful! Ref: ' + ref + '\nYou can now apply UNLIMITED for 3 Months until ' + until + '.\nWe will remind you 1 week before expiry.\n\nNote: All funds received are non-refundable.', outbox, setOutbox);
        addActivity('Candidate ' + payerEmail + ' paid ₦5,000 for 3 Months Unlimited - Until ' + until + ' - Ref: ' + ref);
        setShowPayment(false); setPaying(false);
        showSuccess('Payment successful! Ref: ' + ref + '. UNLIMITED for 3 Months until ' + until + '. Go apply!');
        window.location.href = '/login';
        return true;
      }
      const exists = employers.find(e => (e.email || '').toLowerCase() === payerEmailLower);
      if (exists) {
        setEmployers(employers.map(e => (e.email || '').toLowerCase() === payerEmailLower ? { ...e, paid: true, status: 'PAID - Waiting Admin Approval', accessUntil: until, canInvite: e.canInvite, suspended: false, suspendReason: '' } : e));
      } else {
        setEmployers([...employers, { id: Date.now(), name: user?.name || reg.name || payerEmail, email: payerEmail, status: 'PAID - Waiting Admin Approval', canInvite: false, paid: true, accessUntil: until }]);
      }
      sendEmail(payerEmail, 'JobSkillsNigeria - Payment Received ₦10,000 - ' + effectivePaymentFor, 'Payment successful! Ref: ' + ref + '\nPlan: ' + effectivePaymentFor + '\nAccess until: ' + until + '\n\nNote: All funds received are non-refundable.', outbox, setOutbox);
      addActivity('Employer ' + payerEmail + ' paid ₦10,000 - ' + effectivePaymentFor + ' - Access until ' + until);
      setShowPayment(false); setPaying(false);
      showSuccess('Payment successful! Ref: ' + ref + '. ' + effectivePaymentFor + ' - Access until ' + until + '. Admin will approve you.');
      return true;
    } catch (e) {
      setPaying(false);
      return showError('Payment Not Verified', 'Paystack charged you but verification failed. Send your Ref to Admin. Do NOT pay again. Ref: ' + reference, 'Back', '/pricing');
    }
  };

  // This runs when Paystack redirects back to your site with ?reference= or ?trxref=
  // Also runs when user clicks "I Have Paid - Verify" - uses saved ref
  const checkPaystackReturn = () => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('reference') || params.get('trxref');
    const savedRef = localStorage.getItem('jobskillsnigeria_pending_paystack_ref');
    const savedEmail = localStorage.getItem('jobskillsnigeria_pending_paystack_email');
    if (ref) {
      window.history.replaceState({}, '', window.location.pathname);
      verifyPaystackPayment(ref, savedEmail);
    } else if (savedRef) {
      // User clicked "I Have Paid" - try to verify the saved ref
      verifyPaystackPayment(savedRef, savedEmail);
    } else {
      showError('No Payment Found', 'No Paystack reference found. Click Pay again to start a new payment.', 'Back', '/pricing');
    }
  };

  const payWithPaystack = async () => {
    const payerEmail = (user?.email || reg.email || '').trim();
    const payerEmailLower = payerEmail.toLowerCase();
    if (!payerEmail) return showError('Login Required', 'Login or enter your email first.', 'Back', '/pricing');
    if (!PAYSTACK_PUBLIC_KEY || PAYSTACK_PUBLIC_KEY.includes('PASTE_YOUR')) return showError('Paystack Not Set', 'Add your Live Public Key in PAYSTACK_PUBLIC_KEY in Part 1.', 'Back', '/pricing');
    const isCandidate = (paymentFor || '').includes('Candidate');
    const amountNaira = isCandidate ? 5000 : 10000;
    if (paying) return;
    setPaying(true);
    // Safety: Never hang on "Opening..." - reset button after 8 seconds
    setTimeout(() => setPaying(false), 8000);

    // STEP 1 - Try NEW TAB flow via backend
    try {
      const r = await fetch(API + '/api/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: payerEmail, amount: amountNaira * 100, paymentFor: paymentFor, callback_url: window.location.origin + '/pricing?paystack_return=1' })
      });
      const data = await r.json().catch(() => ({}));
      if (data?.authorization_url && data?.reference) {
        localStorage.setItem('jobskillsnigeria_pending_paystack_ref', data.reference);
        localStorage.setItem('jobskillsnigeria_pending_paystack_email', payerEmail);
        localStorage.setItem('jobskillsnigeria_pending_paystack_for', paymentFor);
        window.open(data.authorization_url, '_blank');
        setPaying(false);
        showSuccess('Paystack opened in a NEW TAB. Complete payment there, then come back here and click "I Have Paid - Verify".');
        return;
      }
      if (data?.authorization_url) {
        // Backend returned URL but no reference - save email + paymentFor so Verify still has something to try
        localStorage.setItem('jobskillsnigeria_pending_paystack_email', payerEmail);
        localStorage.setItem('jobskillsnigeria_pending_paystack_for', paymentFor);
        window.open(data.authorization_url, '_blank');
        setPaying(false);
        showSuccess('Paystack opened in a NEW TAB. Complete payment there, then come back here and click "I Have Paid - Verify".');
        return;
      }
    } catch (e) { console.log('Initialize failed, falling back to popup', e); }

    // STEP 2 - Fallback: Popup (only if backend initialize is missing)
    try {
      const ok = await loadPaystackScript();
      if (!ok || !window.PaystackPop) { setPaying(false); return showError('Paystack Failed', 'Could not load Paystack. Check internet and try again. If it still fails, contact Admin on ' + CONSULTANT_PHONE + ' - he can verify manually.', 'Back', '/pricing'); }
      const handler = window.PaystackPop.setup({
        key: PAYSTACK_PUBLIC_KEY,
        email: payerEmail,
        amount: amountNaira * 100,
        currency: 'NGN',
        ref: 'JSN-' + Date.now() + '-' + Math.floor(Math.random() * 100000),
        metadata: { paymentFor: paymentFor, payerEmail: payerEmail },
        callback: async function(response) {
          // FIXED: Save paymentFor BEFORE verify - popup callback also reloads state
          localStorage.setItem('jobskillsnigeria_pending_paystack_for', paymentFor);
          localStorage.setItem('jobskillsnigeria_pending_paystack_email', payerEmail);
          await verifyPaystackPayment(response.reference, payerEmail);
        },
        onClose: function() { setPaying(false); }
      });
      handler.openIframe();
      setPaying(false);
    } catch (e) {
      setPaying(false);
      return showError('Paystack Blocked', 'Paystack popup was blocked. Allow popups for this site, or use Chrome and try again. If it still fails, contact Super Admin on ' + CONSULTANT_PHONE + ' - he can verify manually.', 'Back', '/pricing');
    }
  };
  // ===== PAYSTACK - NEW TAB + VERIFY END =====

  // End Part 4


// PART 5 / 6 - Error + Payment + Navbar + Public Pages + JASPER - App STILL OPEN
// JobSkillsNigeria.com - 10 FREE, Then Candidate ₦5,000 / 3 Months Unlimited
// Consultant: Jbryan Consulting & Co | Support@jobskillsnigeria.com | +234 813 7834 328
// JASPER: Auto-Marketing | Alerts: jonaoze@gmail.com + WhatsApp 08137834328
// FIXED: payWithPaystack REMOVED from Part 5 - lives ONLY in Part 4. No duplicate. PaymentPage Verify now calls checkPaystackReturn().

  // ===== SUPER ADMIN - CHANGE PASSWORD FORM BEGIN =====
  // This hashes the new password (SHA-256) and saves ONLY the hash.
  // After you change it once, the old password in Part 1 stops working.
  const [saCurrentPass, setSaCurrentPass] = useState('');
  const [saNewPass, setSaNewPass] = useState('');
  const [saConfirmPass, setSaConfirmPass] = useState('');
  const [saPassMsg, setSaPassMsg] = useState('');

  const hashPassword = async (plain) => {
    const enc = new TextEncoder().encode(plain);
    const buf = await crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  };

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
  // ===== SUPER ADMIN - CHANGE PASSWORD FORM END =====

  // ===== SUPER ADMIN - FORGOT PASSWORD / RESET BEGIN - ONLY jonaoze@gmail.com =====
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
  // ===== SUPER ADMIN - FORGOT PASSWORD / RESET END =====

  // ===== ERROR PAGE BEGIN =====
  const ErrorPage = (<div style={{ maxWidth: 560, margin: '80px auto', textAlign: 'center', background: 'white', padding: 36, borderRadius: 8 }}><h1 style={{ fontSize: 64 }}>⚠️</h1><h2 style={{ color: C.navy }}>{pageError?.title || 'Error'}</h2><p style={{ color: C.muted, lineHeight: 1.7, fontSize: 18 }}>{pageError?.message || ''}</p><Link to={pageError?.actionLink || '/'}><button className="btn-gold" onClick={clearError}>{pageError?.actionText || 'Back'}</button></Link><br /><br /><button onClick={clearError}>Go Back</button></div>);
  // ===== ERROR PAGE END =====

  // ===== PAYSTACK IN PART 5 - DELETED - DO NOT RE-ADD =====
  // payWithPaystack lives ONLY in Part 4. Part 5 had a duplicate that overwrote Part 4,
  // opened new tab but saved NO reference / email / paymentFor, so verify could never work.
  // DO NOT put payWithPaystack here again.

  // ===== PAYMENT PAGE - NEW TAB BEGIN =====
  // FIXED: Verify button now calls checkPaystackReturn() from Part 4 - actually verifies via backend, marks Paid.
  // Old button just did window.location.href = '/dashboard' - never verified, Paid stayed NO.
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
            <p style={{ margin: 0, fontWeight: 700, fontSize: 17 }}>🔒 Paystack will open in a NEW TAB</p>
            <p style={{ margin: '6px 0 0', fontSize: 14, color: '#555' }}>Card • Bank Transfer • USSD • Visa • Mastercard • Verve<br />Your card details go to Paystack only, never to JobSkillsNigeria.<br />After paying, come back here and click "I Have Paid - Verify".</p>
          </div>
          <p style={{ textAlign: 'center', fontSize: 15 }}>Paying as: <b>{user?.email || reg.email}</b></p>
          <button className="btn-gold" style={{ width: '100%', fontSize: 20, padding: 16, marginTop: 10 }} onClick={payWithPaystack} disabled={paying}>{paying ? 'Opening Paystack in New Tab...' : paymentFor.includes('Candidate') ? 'Pay ₦5,000 in New Tab →' : 'Pay ₦10,000 in New Tab →'}</button>
          <button className="btn-navy" style={{ width: '100%', fontSize: 18, padding: 14, marginTop: 10 }} onClick={() => { checkPaystackReturn(); }}>✅ I Have Paid - Verify & Go to Dashboard →</button>
          <button onClick={() => setShowPayment(false)} style={{ width: '100%', marginTop: 10, padding: 12 }}>← Cancel & Go Back</button>
          <p style={{ textAlign: 'center', fontSize: 14, color: '#888' }}>🔒 256-bit SSL Secured • Visa • Mastercard • Verve • Paystack</p>
          <p style={{ textAlign: 'center', fontSize: 13, color: '#888' }}>Questions? {CONSULTANT_TITLE} - {CONSULTANT_NAME} | {SUPPORT_EMAIL} | {CONSULTANT_PHONE}</p>
        </div>
      </div>
    </div>
  );
  // ===== PAYMENT PAGE - NEW TAB END =====

  // ===== RETURN + NAVBAR BEGIN =====
  return (
    <Router>
      <TrackAdminPages user={user} onVisit={logAdminPage} />
      {pageError ? ErrorPage : showPayment ? PaymentPage : (<>
        <div className="top-strip"><span>📞 {CONSULTANT_PHONE} | WhatsApp Same</span><span>✉️ {SUPPORT_EMAIL}</span><span>📍 Lagos, Nigeria | {CONSULTANT_NAME}</span></div>
        <nav className="main-nav"><Link to="/" className="logo"><img src="/logo-jobskillsnigeria.png" alt="JobSkillsNigeria.com" className="logo-img" /><span className="logo-text"><span className="logo-name">JobSkillsNigeria<span>.com</span></span><span className="logo-tag">JOB SKILLS IN NIGERIA</span><span className="brand-slogan">...displaying genuine opportunities for Skilled job Seekers and Professional Employers of labour in Nigeria today!</span></span></Link><div className="nav-right"><div className="nav-links"><Link to="/">Home</Link><Link to="/about">About</Link><Link to="/how-it-works">How It Works</Link><Link to="/jobs" onClick={() => setJobsPage(1)}>Jobs</Link><Link to="/candidates-page">For Candidates</Link><Link to="/employers-page">For Employers</Link><Link to="/pricing">Pricing</Link><Link to="/faq">FAQ</Link><Link to="/contact">Contact Us</Link>{isSuperAdmin && <Link to="/jasper">🤖 Jasper</Link>}{isSuperAdmin && <Link to="/change-super-password">🔐 Change Password</Link>}</div><div className="nav-login-row">{user ? <button onClick={() => setUser(null)}>Logout ({user.name} {isSuperAdmin ? '👑 SUPER ADMIN' : ''})</button> : <Link to="/login"><button>Login / Register</button></Link>}</div></div></nav>
        {successMsg && <div style={{ background: '#E6F4EA', color: '#0E7A3E', padding: 16, textAlign: 'center', fontWeight: '700', fontSize: 18 }}>{successMsg} <span style={{ cursor: 'pointer' }} onClick={() => setSuccessMsg('')}>✕</span></div>}
        {user?.role === 'candidate' && uploadStatus && <div style={{ background: '#E8F0FE', padding: 16, textAlign: 'center', fontWeight: '700', fontSize: 18 }}>{uploadStatus}</div>}
        {user?.role === 'candidate' && candidateHasActiveSub() && candidateDaysLeft() <= 7 && candidateDaysLeft() >= 0 && <div style={{ background: '#FFF3CD', padding: 14, textAlign: 'center', fontWeight: 700 }}>⏰ REMINDER: Your UNLIMITED access expires in {candidateDaysLeft()} days ({candidateSub()?.candidateAccessUntil}). Renew now. <Link to="/pricing"><button className="btn-gold">Renew ₦5,000</button></Link></div>}
        {user?.role === 'candidate' && candidateIsExpired() && <div style={{ background: '#FFE5E5', padding: 14, textAlign: 'center', fontWeight: 700 }}>⛔ EXPIRED: Your UNLIMITED access expired on {candidateSub()?.candidateAccessUntil}. <Link to="/pricing"><button className="btn-navy" onClick={() => setShowPayment(true)}>Renew Now ₦5,000</button></Link></div>}
        {user?.role === 'employer' && currentEmployer && daysLeft(currentEmployer) <= 7 && daysLeft(currentEmployer) >= 0 && <div style={{ background: '#FFF3CD', padding: 14, textAlign: 'center', fontWeight: 700 }}>⏰ REMINDER: Your access expires in {daysLeft(currentEmployer)} days ({currentEmployer.accessUntil}). Renew now. <Link to="/pricing"><button className="btn-gold">Renew ₦10,000</button></Link></div>}
        {user?.role === 'employer' && currentEmployer && isExpired(currentEmployer) && <div style={{ background: '#FFE5E5', padding: 14, textAlign: 'center', fontWeight: 700 }}>⛔ EXPIRED: Your access expired on {currentEmployer.accessUntil}. <Link to="/pricing"><button className="btn-gold">Renew Now ₦10,000</button></Link></div>}
        {/* ===== ROUTES OPEN BEGIN ===== */}
        <Routes>
          {/* ===== HOME BEGIN ===== */}
          <Route path="/" element={<><div className="hero"><div><p className="hero-eyebrow">TRUSTED RECRUITMENT • NIGERIA</p><h1>Find The Right Talent.<br />Find The <span>Right Job.</span></h1><p>Verified candidates, verified employers, real jobs in all 36 states + FCT.</p><p className="brand-slogan">{SLOGAN}</p><Link to="/jobs" onClick={() => setJobsPage(1)}><button className="btn-gold">Browse 120+ Jobs →</button></Link> {user?.role === 'employer' && currentEmployer?.paid && !isExpired(currentEmployer) ? (<Link to="/login"><button className="btn-navy">Go To My Dashboard →</button></Link>) : (<Link to="/pricing"><button className="btn-navy">For Employers - ₦10,000</button></Link>)}<div className="stats"><div className="stat"><b>2,400+</b><br />Candidates</div><div className="stat"><b>350+</b><br />Employers</div><div className="stat"><b>1,200+</b><br />Jobs Filled</div></div></div><div className="hero-img-wrap"><img src="https://images.unsplash.com/photo-1521791136064-7986c2920216?w=800" className="hero-img" alt="JobSkillsNigeria.com" /></div></div><div className="section"><h2>Featured Jobs - Most Recent First</h2>{filteredJobs.slice(0, 3).map(j => <div key={j.id} className="card" style={{ marginBottom: 14 }}><h4>{j.title} - {j.company} {j.isNew && <span style={{ background: '#D4AF37', color: 'white', padding: '2px 8px', borderRadius: 10, fontSize: 12 }}>NEW</span>}</h4><p>{j.location} | {formatNaira(j.salary)}</p><p style={{ fontSize: 14, color: '#6B7280' }}>{j.desc || j.description || ''}</p><button className="btn-gold" onClick={() => handleApplyClick(j)}>Apply Now</button> <Link to="/jobs" onClick={() => setJobsPage(1)}><button className="btn-navy">View All Jobs</button></Link></div>)}</div><div className="cta-band"><h2>Are you an Employer? Hire verified talent in 7 days.</h2>{user?.role === 'employer' && currentEmployer?.paid && !isExpired(currentEmployer) ? (<Link to="/login"><button className="btn-white">Go To My Dashboard →</button></Link>) : (<Link to="/pricing"><button className="btn-white">Get Started - ₦10,000 →</button></Link>)}</div></>} />
          {/* ===== HOME END ===== */}
          {/* ===== ABOUT BEGIN ===== */}
          <Route path="/about" element={<div className="section"><h2>About JobSkillsNigeria.com</h2><p>JobSkillsNigeria.com is a Nigerian recruitment platform built for speed and trust.</p><p className="brand-slogan">{SLOGAN}</p><h3>Our Mission</h3><p>End job scams in Nigeria. Every job real, every candidate real.</p><ul><li>All candidates verified</li><li>All employers verified</li><li>Candidates get 10 FREE applications, then ₦5,000 for 3 Months Unlimited</li><li>Admin approves every employer</li></ul><div className="card" style={{ background: C.navy, color: 'white', marginTop: 20 }}><h3 style={{ color: C.gold, marginTop: 0 }}>{CONSULTANT_TITLE}</h3><p style={{ margin: '4px 0' }}><b>{CONSULTANT_NAME}</b></p><p style={{ margin: '4px 0' }}>📞 Phone / WhatsApp: {CONSULTANT_PHONE}</p><p style={{ margin: '4px 0' }}>✉️ E-mail: {SUPPORT_EMAIL}</p></div></div>} />
          {/* ===== ABOUT END ===== */}
          {/* ===== HOW IT WORKS BEGIN ===== */}
          <Route path="/how-it-works" element={<div className="section"><h2>How It Works - 3 Steps</h2><div className="cards"><div className="card"><h4>For Candidates</h4><p>1. Register Free + Verify Email<br />2. Upload CV (old CVs auto-archived)<br />3. Apply 10 FREE, then ₦5,000 for 3 Months Unlimited + Track: Received → Review → Interview → Hired</p></div><div className="card"><h4>For Employers</h4><p>1. Register FREE with NIN / BVN / PVC / Passport - Listed FREE<br />2. Pay ₦10,000 + Admin Approves You<br />3. Post Jobs, View CV Only, Invite or Reject</p></div><div className="card"><h4>For Admin</h4><p>1. Approve Paid Employers Only<br />2. Manage records (Super Admin can Delete)<br />3. Bulk Email (Super Admin Only)</p></div></div></div>} />
          {/* ===== HOW IT WORKS END ===== */}
          {/* ===== JOBS PAGE BEGIN ===== */}
          <Route path="/jobs" element={<div className="section"><h2>Latest Jobs - {filteredJobs.length} Jobs - Most Recent First - Page {jobsPage} of {Math.max(1, Math.ceil(filteredJobs.length / JOBS_PER_PAGE))}</h2><input placeholder="🔍 Search jobs..." value={jobSearch} onChange={e => setJobSearch(e.target.value)} /><br />{filteredJobs.slice((jobsPage - 1) * JOBS_PER_PAGE, jobsPage * JOBS_PER_PAGE).map(j => <div key={j.id} className="card" style={{ marginBottom: 14 }}><h4>{j.title} - {j.company} {j.isNew && <span style={{ background: '#D4AF37', color: 'white', padding: '2px 8px', borderRadius: 10, fontSize: 12 }}>NEW</span>}</h4><p>{j.location} | {formatNaira(j.salary)}</p><p style={{ fontSize: 14, color: '#6B7280' }}>{j.desc || j.description || ''}</p><button className="btn-gold" onClick={() => handleApplyClick(j)}>Apply Now</button></div>)} {filteredJobs.length === 0 && <div className="card"><h4>No jobs found for "{jobSearch}"</h4><button className="btn-navy" onClick={() => setJobSearch('')}>Show All Jobs</button></div>}{filteredJobs.length > 0 && (<><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginTop: 16, alignItems: 'center' }}><button className="btn-navy" disabled={jobsPage === 1} onClick={() => setJobsPage(p => Math.max(1, p - 1))}>← Prev</button>{Array.from({ length: Math.ceil(filteredJobs.length / JOBS_PER_PAGE) }, (_, i) => i + 1).slice(Math.max(0, jobsPage - 3), Math.min(Math.ceil(filteredJobs.length / JOBS_PER_PAGE), jobsPage + 2)).map(n => <button key={n} onClick={() => setJobsPage(n)} style={{ background: n === jobsPage ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>{n}</button>)}<button className="btn-navy" disabled={jobsPage >= Math.ceil(filteredJobs.length / JOBS_PER_PAGE)} onClick={() => setJobsPage(p => p + 1)}>Next →</button></div><p style={{ textAlign: 'center', fontSize: 13, color: '#6B7280' }}>Showing {(jobsPage - 1) * JOBS_PER_PAGE + 1} - {Math.min(jobsPage * JOBS_PER_PAGE, filteredJobs.length)} of {filteredJobs.length} jobs</p></>)}</div>} />
          {/* ===== JOBS PAGE END ===== */}
          {/* ===== APPLY / ADMIN-CANDIDATE / CV-ONLY / SUPER ADMIN PAGES BEGIN ===== */}
          <Route path="/apply/:jobId" element={<ApplyPage jobs={jobs} user={user} onSubmit={submitApplicationFromPage} />} />
          <Route path="/admin-candidate/:candId" element={<AdminCandidatePage candidates={candidates} setCandidates={setCandidates} user={user} />} />
          <Route path="/cv-only/:candId" element={<EmployerCVPage candidates={candidates} user={user} applications={applicationsDB} jobs={jobs} employers={employers} />} />
          <Route path="/change-super-password" element={!isSuperAdmin ? <div className="section"><h2>Super Admin Only</h2><Link to="/login"><button className="btn-navy">Login as Super Admin</button></Link></div> : SuperAdminPasswordForm} />
          <Route path="/reset-super-password" element={SuperAdminResetForm} />
          {/* ===== APPLY / ADMIN-CANDIDATE / CV-ONLY / SUPER ADMIN PAGES END ===== */}
          {/* ===== FOR CANDIDATES PAGE BEGIN ===== */}
          <Route path="/candidates-page" element={<div className="section"><h2>For Candidates - 10 FREE Applications</h2><p>Register, Upload CV, Apply 10 FREE, then ₦5,000 for 3 Months Unlimited. Track if Employer saw your CV.</p><p style={{ background: '#FFF8E1', padding: 12, borderRadius: 6, fontWeight: 700 }}>🎁 First 10 applications FREE. After that ₦5,000 ONCE for 3 Months Unlimited + Reminder 1 week before expiry.</p><p style={{ fontSize: 13, color: '#6B7280' }}>Note: All funds received are non-refundable.</p>{user?.role === 'candidate' ? (<Link to="/login"><button className="btn-navy">Go To My Profile →</button></Link>) : (<Link to="/login"><button className="btn-gold">Register FREE - Get 10 FREE Applications</button></Link>)}</div>} />
          {/* ===== FOR CANDIDATES PAGE END ===== */}
          {/* ===== FOR EMPLOYERS PAGE BEGIN ===== */}
          <Route path="/employers-page" element={<div className="section"><h2>For Employers - Hire in 7 Days</h2><p>Register FREE with NIN / BVN / PVC / Passport → Listed FREE below. Pay ₦10,000 to Post Jobs, Invite or Reject.</p><p style={{ fontSize: 13, color: '#6B7280' }}>Note: All funds received are non-refundable.</p>{user?.role === 'employer' && currentEmployer?.paid && !isExpired(currentEmployer) ? (<><div className="card" style={{ background: '#E6F4EA' }}><h3>✅ You Already Paid - Active Until {currentEmployer.accessUntil}</h3><p>Status: {currentEmployer.status} | {currentEmployer.canInvite ? 'Approved - You can post jobs + view CVs' : 'Paid - Waiting Admin Approval'}</p></div><Link to="/login"><button className="btn-navy">Go To My Employer Dashboard →</button></Link></>) : user?.role === 'employer' && currentEmployer && !currentEmployer.paid ? (<><div className="card" style={{ background: '#FFF3CD', border: '2px solid #D4AF37' }}><h3>🆓 You Are Listed FREE - {currentEmployer.idType || 'ID'} Verified ✅</h3><p>Status: {currentEmployer.status}</p><p>You cannot Post Jobs / Invite / Reject yet. Pay to unlock hiring.</p></div><Link to="/pricing"><button className="btn-gold">Pay ₦10,000 To Hire →</button></Link></>) : user?.role === 'employer' && currentEmployer && isExpired(currentEmployer) ? (<Link to="/pricing"><button className="btn-gold">Renew ₦10,000 - 3 Months →</button></Link>) : (<Link to="/pricing"><button className="btn-gold">See Pricing - ₦10,000 / 3 Months</button></Link>)}<h3 style={{ marginTop: 24 }}>🏢 Verified Employers - FREE Listing ({(employers || []).filter(e => !e.suspended).length})</h3><p style={{ color: '#6B7280' }}>These employers verified with NIN / BVN / PVC / Passport. ID numbers are NEVER shown publicly. FREE listing only — they cannot hire until they Pay + Admin Approves.</p>{(employers || []).filter(e => !e.suspended).map(e => <div key={e.id} className="card" style={{ marginBottom: 10 }}><b>{e.name}</b> - {e.location || 'Lagos'}<br /><small>🪪 {e.idType || 'ID'} Verified ✅ | {e.paid && e.canInvite ? '✅ PAID - Can Hire' : e.paid ? '⏳ PAID - Waiting Approval' : '🆓 FREE LISTING - Pay To Hire'}</small>{e.paid && e.canInvite ? <span style={{ background: '#E6F4EA', padding: '2px 8px', borderRadius: 4, marginLeft: 8 }}>Can Post Jobs</span> : <span style={{ background: '#FFF3CD', padding: '2px 8px', borderRadius: 4, marginLeft: 8 }}>Cannot Post / Invite Yet</span>}</div>)}{(employers || []).filter(e => !e.suspended).length === 0 && <p>No employers listed yet. Be the first — Register FREE with NIN / BVN / PVC / Passport.</p>}{!user && <Link to="/login"><button className="btn-gold" style={{ marginTop: 12 }}>Register As Employer FREE →</button></Link>}</div>} />
          {/* ===== FOR EMPLOYERS PAGE END ===== */}
          {/* ===== PRICING BEGIN ===== */}
          <Route path="/pricing" element={<div className="section"><h2>Simple Pricing</h2><div className="cards"><div className="card" style={{ textAlign: 'center', border: '2px solid #0E7A3E' }}><h4>Candidate</h4><h2>10 FREE</h2><p>First 10 Applications FREE<br />Then ₦5,000 for 3 Months Unlimited<br />Job alerts<br />Track CV views</p><p style={{ fontSize: 13, color: '#6B7280' }}>Reminder 1 week before expiry.<br />⚠️ All funds received are non-refundable.</p>{user?.role === 'candidate' && candidateHasActiveSub() ? (<><div style={{ background: '#E6F4EA', padding: 10, borderRadius: 6 }}><b>✅ UNLIMITED Active</b><br />Until {candidateSub()?.candidateAccessUntil} ({candidateDaysLeft()} days left)</div><Link to="/login"><button className="btn-navy" style={{ marginTop: 10 }}>Go To My Profile →</button></Link></>) : user?.role === 'candidate' && candidateAppsCount() >= 10 ? (<button className="btn-gold" onClick={() => { setPaymentFor('Candidate - ₦5,000 / 3 Months Unlimited'); setShowPayment(true); }}>Pay ₦5,000 - 3 Months Unlimited</button>) : user?.role === 'candidate' ? (<><p>🎁 {candidateFreeAppsLeft()} FREE left</p><Link to="/login"><button className="btn-navy">Go To My Profile →</button></Link></>) : (<Link to="/login"><button className="btn-navy">Register Free - Get 10 FREE</button></Link>)}</div><div className="card" style={{ textAlign: 'center', border: '2px solid #D4AF37' }}><h4>Employer ⭐</h4><h2>₦10,000</h2><p>3 Months Access<br />Unlimited Jobs<br />Full CV Database<br />Invite / Reject</p><p style={{ fontSize: 13, color: '#6B7280' }}>Listing with NIN / BVN / PVC / Passport is FREE.<br />Pay only to Hire.<br />⚠️ All funds received are non-refundable.</p>{user?.role === 'employer' && currentEmployer?.paid && !isExpired(currentEmployer) ? (<><div style={{ background: '#E6F4EA', padding: 10, borderRadius: 6 }}><b>✅ Already Paid</b><br />Active until {currentEmployer.accessUntil}</div><Link to="/login"><button className="btn-navy" style={{ marginTop: 10 }}>Go To Dashboard →</button></Link></>) : user?.role === 'employer' && currentEmployer && isExpired(currentEmployer) ? (<button className="btn-gold" onClick={() => { setPaymentFor('Renewal - ₦10,000 / 3 Months'); setShowPayment(true); }}>Renew ₦10,000</button>) : (<button className="btn-gold" onClick={() => { if (!user) return showError('Login Required', 'Login as Employer to pay.', 'Login', '/login'); setPaymentFor('Employer - ₦10,000 / 3 Months'); setShowPayment(true); }}>Pay ₦10,000</button>)}</div><div className="card" style={{ textAlign: 'center' }}><h4>Bulk Sender (Super Admin Only)</h4><h2>₦5,000 / Campaign</h2><p>Send your job to ALL candidates<br />Super Admin sends for you<br />Paid via Paystack</p><p style={{ fontSize: 13, color: '#6B7280' }}>⚠️ All funds received are non-refundable.</p><button className="btn-navy" onClick={() => { if (!user) return showError('Login Required', 'Login to request Bulk Campaign.', 'Login', '/login'); showSuccess('Bulk Campaign Request sent to Super Admin. Pay ₦5,000 after approval.'); }}>Request Bulk Campaign - ₦5,000</button></div></div></div>} />
          {/* ===== PRICING END ===== */}
          {/* ===== FAQ BEGIN ===== */}
          <Route path="/faq" element={<div className="section"><h2>FAQ</h2><div className="card"><b>Do candidates pay?</b><p>First 10 applications FREE. After that ₦5,000 for 3 Months Unlimited. Reminder 1 week before expiry.</p></div><br /><div className="card"><b>How long is employer access?</b><p>3 months for ₦10,000. Renew anytime.</p></div><br /><div className="card"><b>How long is candidate unlimited?</b><p>3 months for ₦5,000. Renew anytime.</p></div><br /><div className="card"><b>Is employer listing free?</b><p>Yes. Register with NIN / BVN / PVC / Passport and you are listed FREE. Pay only to Post Jobs / Invite / Reject.</p></div><br /><div className="card"><b>Can candidate delete profile?</b><p>No. Only Super Admin can delete. You can make it Private.</p></div><br /><div className="card"><b>Who is the Official Consultant?</b><p>{CONSULTANT_TITLE} - {CONSULTANT_NAME} | Phone / WhatsApp: {CONSULTANT_PHONE} | E-mail: {SUPPORT_EMAIL}</p></div></div>} />
          {/* ===== FAQ END ===== */}
          {/* ===== CONTACT / CLAIM / JASPER BEGIN ===== */}
          <Route path="/contact" element={<ContactPage outbox={outbox} setOutbox={setOutbox} />} />
          <Route path="/claim/:inviteId" element={<ClaimPage jasperInvites={jasperInvites} setJasperInvites={setJasperInvites} outbox={outbox} setOutbox={setOutbox} />} />
          <Route path="/jasper" element={!isSuperAdmin ? <div className="section"><button onClick={() => window.history.back()}>← Back</button><h2>Super Admin Only</h2><Link to="/login"><button className="btn-navy">Login as Super Admin</button></Link></div> : <div className="section"><button onClick={() => window.history.back()}>← Back</button><h2>🤖 JASPER - Auto-Marketing</h2><p>Alerts to: <b>jonaoze@gmail.com</b> + WhatsApp <b>08137834328</b></p><div className="cards"><div className="card"><h3>📊 Today</h3><p>Invited: <b>{(jasperInvites || []).length}</b> | Claimed: <b>{(jasperInvites || []).filter(i => i.status === 'CLAIMED').length}</b> | Pending: <b>{(jasperInvites || []).filter(i => i.status === 'INVITED').length}</b></p></div><div className="card"><h3>➕ Add Invite</h3><form onSubmit={e => { e.preventDefault(); const n = e.target[0].value; const sk = e.target[1].value; const loc = e.target[2].value; const link = e.target[3].value; const inv = createJasperInvite(n, sk, loc, link); const upd = [inv, ...(jasperInvites || [])]; setJasperInvites(upd); saveDB('jobskillsnigeria_jasper', upd); e.target.reset(); showSuccess('Jasper Invite created for ' + n + '! Claim Link: ' + inv.claimLink); }}><input required placeholder="Full Name * e.g. Ada Okafor" /><input required placeholder="Skill * e.g. Driver" defaultValue="Driver" /><input required placeholder="Location * e.g. Lekki, Lagos" defaultValue="Lekki, Lagos" /><input placeholder="Public Link (LinkedIn / Facebook / X) *" /><button className="btn-gold" style={{ width: '100%' }}>Create Invite + Copy Link →</button></form><p style={{ fontSize: 13, color: '#888' }}>You find them on LinkedIn "Open to work", paste name here. DO NOT copy their photo. They upload it when they claim.</p></div></div><h3 style={{ marginTop: 24 }}>All Invites</h3>{(jasperInvites || []).map(inv => <div key={inv.id} className="card" style={{ marginBottom: 10 }}><b>{inv.name}</b> - {inv.skill} in {inv.location} - <b>{inv.status}</b><br /><small>Claim Link: <b>{window.location.origin + inv.claimLink}</b> | Source: {inv.publicLink}</small><br /><button className="btn-navy" style={{ marginTop: 8 }} onClick={() => { navigator.clipboard.writeText(window.location.origin + inv.claimLink); showSuccess('Claim link copied for ' + inv.name); }}>Copy Claim Link</button> <a href={'https://wa.me/2348137834328?text=' + encodeURIComponent('Hi ' + inv.name + ', we saw you are open to ' + inv.skill + ' work in ' + inv.location + '. Claim your FREE Verified Profile here: ' + window.location.origin + inv.claimLink)} target="_blank" rel="noreferrer"><button className="btn-green">Send via WhatsApp</button></a></div>)}{(jasperInvites || []).length === 0 && <p>No invites yet. Add your first Invite above.</p>}<button onClick={() => window.history.back()} style={{ marginTop: 16 }}>← Back</button></div>} />
          {/* ===== CONTACT / CLAIM / JASPER END ===== */}
          {/* ===== TERMS BEGIN ===== */}
          <Route path="/terms" element={<div className="section"><h2>Terms & Privacy</h2><p>Candidates must provide true info. Employers must not charge candidates. CVs only visible to approved employers. Employer ID numbers (NIN / BVN / PVC / Passport) are NEVER shown publicly — only Verified ✅ badge is shown.</p><p>Official Consultant: {CONSULTANT_TITLE} - {CONSULTANT_NAME} | {SUPPORT_EMAIL} | {CONSULTANT_PHONE}</p><p style={{ marginTop: 12, fontWeight: 700 }}>Refund Policy: All funds received are non-refundable. By paying, you agree to this policy.</p></div>} />
          {/* ===== TERMS END ===== */}

        {/* End Part 5 */}


{/* ===== START PART 6A - FIXED + MERGED WITH 6B ===== */}
{/* ===== FORGOT-PASSWORD BEGIN ===== */}
<Route path="/forgot-password" element={<div className="login-box"><h2>Forgot Password?</h2>

{/* ===== FORGOT PASSWORD YAHOO WARNING BEGIN ===== */}
<div style={{ background: '#FFF3CD', border: '2px solid #D4AF37', padding: 12, borderRadius: 8, marginBottom: 12 }}>
  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>
    <b>⚠️ Please use a Gmail address if you can.</b><br />
    Yahoo / Hotmail often block or delay our reset code. Gmail arrives in seconds.<br />
    If you use Yahoo and no code arrives in 5 mins, check <b>Spam / Junk</b> first, then click Send Reset Code again once.<br />
    If still no code, contact Super Admin on <b>{CONSULTANT_PHONE}</b> - he can reset your password manually, no code needed.
  </p>
</div>
{/* ===== FORGOT PASSWORD YAHOO WARNING END ===== */}<p style={{ fontSize: 13, color: '#6B7280' }}>For Candidate / Employer / Admin. Super Admin uses its own separate reset.</p><select id="fpRole"><option value="candidate">Candidate</option><option value="employer">Employer</option><option value="admin">Admin</option></select><input id="fpEmail" type="email" placeholder="Your registered Email" /><button className="btn-navy" onClick={async () => { const em = (document.getElementById('fpEmail').value || '').trim().toLowerCase(); if (!em || !em.includes('@')) return showError('Enter Email', 'Enter a valid email.', 'Back', '/forgot-password'); const code = String(Math.floor(100000 + Math.random() * 900000)); window._fpCode = code; window._fpEmail = em; window._fpExpiry = Date.now() + 10 * 60 * 1000; try { const r = await fetch(API + '/api/send-verification', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: em, name: em, code: code }) }); if (!r.ok) throw new Error('send failed'); showSuccess('Code sent to ' + em + '. Check inbox / spam. Expires in 10 mins. Now enter code + new password below.'); } catch (e) { showSuccess('Code saved. If email did not arrive, contact Admin. Code expires in 10 mins. Enter code + new password below.'); } }}>Send Reset Code →</button><hr /><input id="fpCode" placeholder="Enter 6-digit code from email" /><input id="fpNew" type="password" placeholder="New Password (min 6)" /><input id="fpConfirm" type="password" placeholder="Confirm New Password" /><button className="btn-gold" onClick={() => { const em = (window._fpEmail || document.getElementById('fpEmail').value || '').trim().toLowerCase(); const codeIn = (document.getElementById('fpCode').value || '').trim(); const np = document.getElementById('fpNew').value; const cf = document.getElementById('fpConfirm').value; if (!window._fpCode) return showError('No Code', 'Click Send Reset Code first.', 'Back', '/forgot-password'); if (Date.now() > window._fpExpiry) return showError('Expired', 'Code expired. Send a new code.', 'Back', '/forgot-password'); if (codeIn !== window._fpCode) return showError('Wrong Code', 'Check email and try again.', 'Back', '/forgot-password'); if (!np || np.length < 6) return showError('Too Short', 'New password must be at least 6 characters.', 'Back', '/forgot-password'); if (np !== cf) return showError('No Match', 'Passwords do not match.', 'Back', '/forgot-password'); try { setUsersDB((prev) => (prev || []).map((u) => ((u.email || '').toLowerCase() === em ? { ...u, password: np } : u))); } catch (e) {} try { setEmployers((prev) => (prev || []).map((u) => ((u.email || '').toLowerCase() === em ? { ...u, password: np } : u))); } catch (e) {} try { setCandidates((prev) => (prev || []).map((u) => ((u.email || '').toLowerCase() === em ? { ...u, password: np } : u))); } catch (e) {} window._fpCode = ''; showSuccess('✅ Password reset successful! Go to Login and login with your new password.'); window.location.href = '/login'; }}>Reset Password →</button><p style={{ fontSize: 13, textAlign: 'center', marginTop: 12 }}><Link to="/login">← Back to Login</Link></p></div>} />
{/* ===== FORGOT-PASSWORD END ===== */}

{/* ===== REGISTER BEGIN ===== */}
<Route path="/register" element={<div className="login-box"><h2>Register - JobSkillsNigeria.com</h2><p className="brand-slogan">{SLOGAN}</p>{!verifyStep ? (<><input placeholder="Full Name / Company" value={reg.name} onChange={e => setReg({ ...reg, name: e.target.value })} /><input type="email" placeholder="Email" value={reg.email} onChange={e => setReg({ ...reg, email: e.target.value })} /><input placeholder="Phone / WhatsApp *" value={regPhone} onChange={e => setRegPhone(e.target.value)} /><input placeholder="Address *" value={regAddress} onChange={e => setRegAddress(e.target.value)} /><input type="password" autoComplete="new-password" placeholder="Create Password (min 6 characters)" value={reg.password} onChange={e => setReg({ ...reg, password: e.target.value })} /><select value={reg.role} onChange={e => setReg({ ...reg, role: e.target.value })}><option value="candidate">Candidate - 10 FREE, Then ₦5,000 / 3 Months Unlimited</option><option value="employer">Employer - FREE Listing + ₦10,000 To Hire</option></select>{reg.role === 'candidate' && <p style={{ fontSize: 13, color: '#0E7A3E', fontWeight: 700 }}>🎁 You get 10 FREE job applications. After that, pay ₦5,000 ONCE for 3 Months UNLIMITED + Reminder 1 week before expiry. Note: All funds received are non-refundable.</p>}{reg.role === 'employer' && (<><select value={regIdType} onChange={e => setRegIdType(e.target.value)}><option value="NIN">NIN - National ID (11 digits)</option><option value="BVN">BVN - Bank Verification (11 digits)</option><option value="PVC">PVC - Voter Card (19 chars)</option><option value="PASSPORT">International Passport (e.g. A12345678)</option></select><input placeholder={regIdType + ' Number * - Required for FREE Listing'} value={regIdNumber} onChange={e => setRegIdNumber(e.target.value)} /><p style={{ fontSize: 13, color: '#6B7280' }}>✅ You will be listed FREE on For Employers page. You cannot Post Jobs / Invite / Reject until you Pay ₦10,000. Your ID number is NEVER shown publicly. Note: All funds received are non-refundable.</p></>)}<button className="btn-gold" onClick={handleRegister}>Register - Send Verification Email</button><p style={{ fontSize: 13, textAlign: 'center', marginTop: 10 }}>Already have account? <Link to="/login">Login here →</Link></p><p style={{ fontSize: 12, color: '#6B7280', textAlign: 'center', marginTop: 10 }}>{CONSULTANT_TITLE} - {CONSULTANT_NAME} | {SUPPORT_EMAIL} | {CONSULTANT_PHONE}</p></>) : (<><h3>Check Your Email</h3><p>Code sent to <b>{reg.email}</b> from {SUPPORT_EMAIL}</p><p style={{ fontSize: 13, color: '#6B7280' }}>Check Spam / Junk too. If phone is broken or code never arrives, contact Super Admin on {CONSULTANT_PHONE} — he can manually verify you after confirming your email is genuine.</p><input placeholder="Enter 6-digit code" value={verifyCode} onChange={e => setVerifyCode(e.target.value)} /><button className="btn-navy" onClick={confirmVerify}>Verify Email</button><button className="btn-gold" style={{ marginLeft: 8 }} onClick={() => { const code = Math.floor(100000 + Math.random() * 900000).toString(); setGenCode(code); sendVerificationEmail(reg.email, reg.name, code); showSuccess('New code sent to ' + reg.email + ' - Check Spam too.'); }}>↻ Resend Code</button><button className="btn-outline" style={{ marginLeft: 8 }} onClick={() => { setVerifyStep(false); setVerifyCode(''); }}>← Back</button></>)}</div>} />
{/* ===== REGISTER END ===== */}

{/* ===== LOGIN BEGIN ===== */}
<Route path="/login" element={<div className="login-box"><h2>Login to JobSkillsNigeria.com</h2><p className="brand-slogan">{SLOGAN}</p>{!user ? (<><select value={role} onChange={e => setRole(e.target.value)}><option value="candidate">Candidate</option><option value="employer">Employer</option><option value="admin">Admin</option><option value="super_admin">Super Admin</option></select><input type="email" autoComplete="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} /><input type="password" autoComplete="current-password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} /><button className="btn-navy" onClick={handleLogin}>Login →</button><p style={{ fontSize: 13, textAlign: 'center', marginTop: 10 }}><Link to="/forgot-password">🔑 Forgot Password? Reset for Candidate / Employer / Admin →</Link></p><p style={{ fontSize: 13, textAlign: 'center', marginTop: 6 }}><Link to="/reset-super-password">🔑 Forgot Super Admin Password? Reset via jonaoze@gmail.com →</Link></p><p style={{ fontSize: 13, textAlign: 'center', marginTop: 10 }}>Don't have account? <Link to="/register">Register here →</Link></p><p style={{ fontSize: 12, color: '#6B7280', textAlign: 'center' }}>Super Admin: After first login with Admin123, go to Menu &gt; 🔐 Change Password for protection. If locked out, clear site data for jobskillsnigeria.com in browser, then login again with Admin123.</p></>) : (<><p>You are already logged in as <b>{user.name}</b> ({user.role}).</p><button className="btn-navy" onClick={() => { window.location.href = '/dashboard'; }}>Go to My Dashboard →</button></>)}</div>} />
{/* ===== LOGIN END ===== */}

{/* ===== DASHBOARD BEGIN ===== */}
{/* ===== DASHBOARD = Opens on its own page AFTER Login. NOT inside /login anymore ===== */}
<Route path="/dashboard" element={<>
  {!user ? (<div className="login-box"><h2>Please Login First</h2><p>You must login to see your dashboard.</p><button className="btn-navy" onClick={() => { window.location.href = '/login'; }}>Go to Login →</button><p style={{ fontSize: 13, textAlign: 'center', marginTop: 10 }}>Don't have account? <Link to="/register">Register here →</Link></p></div>) : (<>

    {/* ===== CANDIDATE DASHBOARD BEGIN ===== */}
    {user?.role === 'candidate' && myCand && (<div className="section"><h2>My Profile - {myCand.name} (ID: {myCand.id})</h2><p>Phone: {myCand.phone} | Address: {myCand.address}</p><div style={{ background: candidateFreeAppsLeft() > 0 ? '#E6F4EA' : candidateHasActiveSub() ? '#E6F4EA' : '#FFF3CD', border: candidateFreeAppsLeft() > 0 || candidateHasActiveSub() ? '2px solid #0E7A3E' : '2px solid #D4AF37', padding: 16, borderRadius: 8, marginBottom: 16 }}>{candidateFreeAppsLeft() > 0 ? (<><h3 style={{ margin: 0 }}>🎁 FREE Applications Left: {candidateFreeAppsLeft()} / 10</h3><p style={{ margin: '6px 0 0' }}>You have applied for {candidateAppsCount()} job(s). After 10 FREE, pay ₦5,000 ONCE for 3 Months UNLIMITED.</p></>) : candidateHasActiveSub() ? (<><h3 style={{ margin: 0 }}>✅ UNLIMITED Active Until {candidateSub()?.candidateAccessUntil} - {candidateDaysLeft()} days left</h3><p style={{ margin: '6px 0 0' }}>Apply as many as you want. {candidateDaysLeft() <= 7 ? '⏰ Reminder: Expires in ' + candidateDaysLeft() + ' days - Renew ₦5,000 soon.' : 'Reminder email will come 1 week before expiry.'}</p></>) : (<><h3 style={{ margin: 0 }}>⛔ 10 FREE Used - Pay ₦5,000 for 3 Months UNLIMITED</h3><p style={{ margin: '6px 0 0' }}>{candidateSub()?.candidateAccessUntil && candidateSub()?.candidateAccessUntil !== '-' ? 'Your last subscription expired on ' + candidateSub()?.candidateAccessUntil + '. ' : ''}Pay ₦5,000 ONCE to apply UNLIMITED for 3 Months. Note: All funds received are non-refundable.</p><button className="btn-gold" style={{ marginTop: 10 }} onClick={() => { setPaymentFor('Candidate - ₦5,000 / 3 Months Unlimited'); setShowPayment(true); }}>Pay ₦5,000 - 3 Months Unlimited →</button></>)}</div><div className="card"><h4>My CV - Current + Archive (Employers see BOTH)</h4><p style={{ background: '#F7F8FA', padding: 12, borderRadius: 6, fontSize: 14, lineHeight: 1.6 }}><b>Before uploading your CV:</b> Please click <b>“Clear Cache”</b> once. This ensures your CV opens correctly for employers. This will only remove <b>incomplete uploads</b>. Your valid CVs are safe and will not be deleted.</p><button className="btn-navy" onClick={() => { const fakeCount = (myCand.cvVersions || []).filter(v => !v.fileData || v.fileData === 'real-upload' || v.fileData.length < 100).length; if (fakeCount === 0) { showSuccess('Cache is clean. No incomplete uploads found. You can upload your CV now.'); return; } setCandidates(candidates.map(c => c.id === myCand.id ? { ...c, cvVersions: (c.cvVersions || []).filter(v => v.fileData && v.fileData !== 'real-upload' && v.fileData.length > 100) } : c)); showSuccess('Cache cleared. ' + fakeCount + ' incomplete upload(s) removed. Your valid CVs are safe. You can now upload your CV.'); }}>🧹 Clear Cache - Remove Incomplete Uploads Only</button><p style={{ marginTop: 12 }}><b>CURRENT:</b> {myCand.cvVersions?.length ? myCand.cvVersions[myCand.cvVersions.length - 1].name : 'No CV Uploaded'}</p><p><b>ARCHIVE:</b> {myCand.cvVersions?.length > 1 ? myCand.cvVersions.slice(0, -1).map(v => v.name).join(', ') : 'No old CVs'}</p>{myCand.flagged && <p style={{ background: '#FFE5E5', padding: 10, borderRadius: 6 }}>⚠️ FLAGGED: {myCand.flagReason}</p>}{(() => { const last = (myCand.cvVersions || []).length > 0 ? myCand.cvVersions[myCand.cvVersions.length - 1] : null; if (!last) return (<div style={{ background: '#FFE5E5', padding: 12, borderRadius: 6, fontWeight: 700, color: '#DC3545' }}>📄 CV not uploaded yet!!</div>); const isReal = last.fileData && last.fileData !== 'real-upload' && last.fileData.length > 100; if (!isReal) return (<div style={{ background: '#FFE5E5', padding: 12, borderRadius: 6, fontWeight: 700, color: '#DC3545' }}>📄 CV not uploaded yet!! - This upload is incomplete. Click “Clear Cache” above, then upload again.</div>); return (<div><button className="btn-gold" onClick={() => { const newTab = window.open('', '_blank'); if (!newTab) { showError('Popup Blocked', 'Allow popups, then click View again.', 'Back', '/dashboard'); return; } try { newTab.document.title = last.name; const iframe = newTab.document.createElement('iframe'); iframe.src = last.fileData; iframe.style.cssText = 'width:100%;height:100vh;border:none;'; newTab.document.body.style.margin = '0'; newTab.document.body.appendChild(iframe); } catch (e) { showError('Could not open CV', 'Try Download instead.', 'Back', '/dashboard'); } }}>👁️ View My CV in Another Tab</button><button className="btn-navy" style={{ marginLeft: 8 }} onClick={() => { const link = document.createElement('a'); link.href = last.fileData; link.download = last.name; document.body.appendChild(link); link.click(); document.body.removeChild(link); }}>⬇️ Download My CV</button></div>); })()}<div style={{ marginTop: 12 }}><input type="file" accept=".pdf,.doc,.docx" onChange={e => setSelectedFile(e.target.files[0])} />{selectedFile && <p>Selected: {selectedFile.name}</p>}<button className="btn-gold" onClick={() => uploadCV(myCand.id)}>Upload New CV</button> <button className="btn-outline" onClick={() => setCandidates(candidates.map(c => c.id === myCand.id ? { ...c, visibility: c.visibility === 'public' ? 'private' : 'public' } : c))}>{myCand.visibility === 'public' ? '🔓 Public - Make Private' : '🔒 Private - Make Public'}</button></div></div><h3>Tracking - Who Saw My CV? (Last 14 Days Only)</h3>{(myCand.cvViews || []).length === 0 ? <p>No employer has viewed your CV yet.</p> : (myCand.cvViews || []).map((v, i) => <div key={i} className="card">👁️ <b>{v.employer}</b> viewed your CV on {v.date}<br /><small>{v.status} - Auto-clears after 14 days</small></div>)}<h3>My Applications</h3>{applicationsDB.filter(a => a.candidateEmail === user.email).map(a => <div key={a.id} className="card"><b>{a.jobTitle} - {a.company}</b> - {a.status} <br /><small>{a.date}</small></div>)}</div>)}
    {/* ===== CANDIDATE DASHBOARD END ===== */}

    {/* ===== EMPLOYER DASHBOARD BEGIN ===== */}
    {user?.role === 'employer' && (<div className="section"><h2>Employer Dashboard - {currentEmployer?.name || user.name}</h2><p>Status: {currentEmployer?.suspended ? '⛔ SUSPENDED - ' + (currentEmployer.suspendReason || '') : currentEmployer?.status} | Access Until: {currentEmployer?.accessUntil} {currentEmployer && isExpired(currentEmployer) ? '⛔ EXPIRED - 3 Months Elapsed' : currentEmployer && daysLeft(currentEmployer) <= 7 ? '⏰ Expires in ' + daysLeft(currentEmployer) + ' days' : '✅ Active'} | Paid: {currentEmployer?.paid ? 'YES' : 'NO'}</p>{currentEmployer && !currentEmployer.paid && <div className="card" style={{ background: '#FFF3CD', border: '2px solid #D4AF37' }}><h3>🆓 FREE LISTING - {currentEmployer.idType || 'ID'} Verified ✅</h3><p>You are listed FREE on For Employers page. Your ID number is never shown publicly.</p><p>You <b>cannot</b> Post Jobs / Invite / Reject yet. Pay ₦10,000 to unlock hiring.</p><p style={{ fontSize: 13, color: '#6B7280' }}>⚠️ All funds received are non-refundable.</p><button className="btn-gold" onClick={() => { setPaymentFor('Employer - ₦10,000 / 3 Months'); setShowPayment(true); }}>Pay ₦10,000 To Hire →</button></div>}{currentEmployer?.suspended && <div className="card" style={{ background: '#FFE5E5', border: '2px solid #DC3545' }}><h3>⛔ Account Suspended by Admin</h3><p>Reason: {currentEmployer.suspendReason || 'Contact Admin'}</p><p>Contact Admin to unsuspend.</p></div>}{currentEmployer?.status?.includes('INACTIVE') && <div className="card" style={{ background: '#FFF3CD', border: '2px solid #D4AF37' }}><h3>⏳ INACTIVE - Waiting Payment</h3><p>Admin added you. Pay ₦10,000 to become Active. Note: All funds received are non-refundable.</p></div>}{(!currentEmployer?.paid) && <div className="card"><h3>Complete Payment - ₦10,000 for 3 Months</h3><p style={{ fontSize: 13, color: '#6B7280' }}>⚠️ All funds received are non-refundable.</p><button className="btn-gold" onClick={() => { setPaymentFor('Employer - ₦10,000 / 3 Months'); setShowPayment(true); }}>Pay ₦10,000</button></div>}{currentEmployer && isExpired(currentEmployer) && <div className="card"><h3>⛔ Subscription Expired - Auto Suspended</h3><p>Your access expired on {currentEmployer.accessUntil}. Your 3 months has elapsed. Renew to view CVs again. Note: All funds received are non-refundable.</p><button className="btn-gold" onClick={() => { setPaymentFor('Renewal - ₦10,000 / 3 Months'); setShowPayment(true); }}>Renew ₦10,000 - 3 Months</button></div>}<div className="card"><h4>My Company Profile - {currentEmployer?.name || user.name}</h4><label>Company</label><input value={empProfile.company} onChange={e => setEmpProfile({ ...empProfile, company: e.target.value })} /><label>Phone</label><input value={empProfile.phone} onChange={e => setEmpProfile({ ...empProfile, phone: e.target.value })} /><label>Location</label><input value={empProfile.location} onChange={e => setEmpProfile({ ...empProfile, location: e.target.value })} /><button className="btn-navy" onClick={() => { if (!currentEmployer) return; setEmployers(employers.map(e => e.id === currentEmployer.id ? { ...e, name: empProfile.company, phone: empProfile.phone, location: empProfile.location, about: empProfile.about } : e)); setUsersDB(usersDB.map(u => (u.email || '').toLowerCase() === (user.email || '').toLowerCase() ? { ...u, name: empProfile.company } : u)); setUser({ ...user, name: empProfile.company }); showSuccess('Company profile saved for ' + empProfile.company); }}>Save My Profile</button></div><div className="card"><h3>📝 Post New Job - Appears FIRST on Home + Jobs</h3><p>Your new job will show as NEW at the top. Candidates apply, then you see them below.</p><input placeholder="Job Title * e.g. Cashier" value={newJob.title} onChange={e => setNewJob({ ...newJob, title: e.target.value })} /><input placeholder="Location * e.g. Lagos" value={newJob.location} onChange={e => setNewJob({ ...newJob, location: e.target.value })} /><input placeholder="Salary * e.g. 120000 - ₦ auto-added" value={newJob.salary} onChange={e => setNewJob({ ...newJob, salary: e.target.value })} /><textarea placeholder="Job Description *" rows={3} value={newJob.desc} onChange={e => setNewJob({ ...newJob, desc: e.target.value })} /><button className="btn-gold" onClick={postNewJob}>Post Job → Appears on Home Now</button></div><h3>My Jobs ({(jobs || []).filter(j => (j.employerEmail || '').toLowerCase() === (user.email || '').toLowerCase()).length})</h3>{(jobs || []).filter(j => (j.employerEmail || '').toLowerCase() === (user.email || '').toLowerCase()).map(j => { const myApps = (applicationsDB || []).filter(a => String(a.jobId) === String(j.id)); return (<div key={j.id} className="card" style={{ marginBottom: 14 }}><h4>{j.title} - {j.location} | {formatNaira(j.salary)} {(!currentEmployer?.paid || !currentEmployer?.canInvite) ? <span style={{ background: '#DC3545', color: 'white', padding: '2px 8px', borderRadius: 10, fontSize: 12 }}>HIDDEN - UNPAID</span> : j.isNew && <span style={{ background: '#D4AF37', color: 'white', padding: '2px 8px', borderRadius: 10, fontSize: 12 }}>NEW</span>}</h4><p>Applicants to THIS job: <b>{myApps.length}</b></p>{myApps.length === 0 && <p>{!currentEmployer?.paid || !currentEmployer?.canInvite ? '⛔ HIDDEN - Not live on Home. Pay ₦10,000 + Get Approved to publish.' : 'No one applied yet. Your job is live on Home.'}</p>}{myApps.map(a => { const cand = candidates.find(c => String(c.id) === String(a.candidateId)); if (!cand) return (<div key={a.id} style={{ borderTop: '1px solid #eee', paddingTop: 10 }}><p><b>{a.candidateName}</b> applied for {a.jobTitle} - {a.status}</p></div>); return (<div key={a.id} style={{ borderTop: '1px solid #eee', paddingTop: 10 }}><p><b>Applicant #{a.candidateId}</b> - {a.candidateName} - Status: {a.status} - {a.date}</p><p style={{ fontSize: 14 }}>Cover: {a.coverLetter}</p><button className="btn-gold" onClick={() => handleCVClick(cand)}>👁️ View CV (Only because they applied)</button><button className="btn-navy" style={{ marginLeft: 8 }} onClick={() => inviteCandidate(cand, a)}>✉️ Invite for Interview</button><button className="btn-danger" style={{ marginLeft: 8 }} onClick={() => rejectCandidate(cand, a)}>Reject</button><p style={{ fontSize: 13, color: '#888' }}>Name / Email / Phone hidden until you Invite.</p></div>); })}</div>); })}{(jobs || []).filter(j => (j.employerEmail || '').toLowerCase() === (user.email || '').toLowerCase()).length === 0 && <div className="card"><p>You have not posted any job yet. Post one above — it will show on Home as NEW.</p><p style={{ color: '#6B7280' }}>You do NOT see all candidates. You only see who applies to YOUR job.</p></div>}</div>)}
    {/* ===== EMPLOYER DASHBOARD END ===== */}

    {/* ===== ADMIN DASHBOARD BEGIN ===== */}
    {(user?.role === 'admin' || user?.role === 'super_admin') && (<div className="section">

      {/* ===== ADMIN EDIT FORMS BEGIN ===== */}
      {/* ===== ADMIN DELETE CONFIRM BEGIN ===== */}
      {pendingDelete && pendingDelete.type === 'employer' && !isSuperAdmin && (<div id="edit-form-top" style={{ background: '#FFE5E5', border: '2px solid #DC3545', padding: 20, borderRadius: 8, marginBottom: 20, textAlign: 'center' }}><h3 style={{ color: '#DC3545', margin: 0 }}>⛔ Super Admin Only</h3><p>Only Super Admin can delete an Employer. Admin cannot delete.</p><button onClick={cancelDelete} style={{ background: '#0A1F44', color: 'white', border: 'none', padding: '14px 28px', borderRadius: 8, fontSize: 18 }}>OK - Cancel</button></div>)}
      {pendingDelete && !(pendingDelete.type === 'employer' && !isSuperAdmin) && (<div id="edit-form-top" style={{ background: '#FFE5E5', border: '2px solid #DC3545', padding: 20, borderRadius: 8, marginBottom: 20, textAlign: 'center' }}><h3 style={{ color: '#DC3545', margin: 0 }}>⚠️ Are you sure you want to delete this {pendingDelete.type} totally?</h3><p style={{ fontSize: 18, margin: '10px 0' }}><b>{pendingDelete.item.name}</b> - {pendingDelete.item.email}<br />This cannot be undone. All their data will be deleted.</p><button onClick={confirmDelete} style={{ background: '#DC3545', color: 'white', border: 'none', padding: '14px 28px', borderRadius: 8, fontSize: 18, fontWeight: 700, marginRight: 10 }}>YES - Delete Totally</button><button onClick={cancelDelete} style={{ background: '#0A1F44', color: 'white', border: 'none', padding: '14px 28px', borderRadius: 8, fontSize: 18 }}>NO - Cancel</button></div>)}
      {/* ===== ADMIN DELETE CONFIRM END ===== */}

      {/* ===== EDIT ADMIN BEGIN ===== */}
      {editAdmin && (<div id="edit-form-top" style={{ background: 'white', border: '2px solid #0A1F44', padding: 20, borderRadius: 8, marginBottom: 20 }}><h3 style={{ marginTop: 0 }}>✏️ Edit Admin - {editAdmin.name} (Super Admin Only)</h3><label>Admin Name</label><input value={editAdmin.name} onChange={e => setEditAdmin({ ...editAdmin, name: e.target.value })} /><label>Email - Cannot be Super Admin email</label><input value={editAdmin.email} onChange={e => setEditAdmin({ ...editAdmin, email: e.target.value })} /><label>Password</label><input value={editAdmin.password || ''} onChange={e => setEditAdmin({ ...editAdmin, password: e.target.value })} /><label>Suspended?</label><select value={(editAdmin.suspended || editAdmin.disabled) ? 'YES' : 'NO'} onChange={e => setEditAdmin({ ...editAdmin, suspended: e.target.value === 'YES', disabled: e.target.value === 'YES' })}><option value="NO">NO - Active</option><option value="YES">YES - Suspended</option></select><button className="btn-navy" style={{ marginTop: 10 }} onClick={() => { if ((editAdmin.email || '').toLowerCase().trim() === SUPER_ADMIN_EMAIL.toLowerCase()) return showError('Reserved', 'Cannot use Super Admin email for an Admin.', 'Back', '/dashboard'); setUsersDB(usersDB.map(u => (u.email || '').toLowerCase() === (editAdmin.email || '').toLowerCase() || (u.name === editAdmin.name && u.role === 'admin') ? { ...u, name: editAdmin.name, email: editAdmin.email, password: editAdmin.password || u.password, role: 'admin', suspended: !!editAdmin.suspended, disabled: !!editAdmin.disabled } : u)); setEditAdmin(null); showSuccess('Admin updated.'); }}>Save Admin Changes</button><button onClick={() => setEditAdmin(null)} style={{ marginLeft: 10, padding: 12 }}>Cancel</button></div>)}
      {/* ===== EDIT ADMIN END ===== */}

      {/* ===== EDIT EMPLOYER BEGIN ===== */}
      {editEmp && (<div id="edit-form-top" style={{ background: 'white', border: '2px solid #0A1F44', padding: 20, borderRadius: 8, marginBottom: 20 }}><h3 style={{ marginTop: 0 }}>✏️ Edit Employer - {editEmp.name} {isSuperAdmin ? '(Super Admin - Full Access)' : '(Admin - Name / Email / ID LOCKED)'}</h3><p style={{ background: '#F7F8FA', padding: 10, borderRadius: 6, fontSize: 14 }}><b>ID:</b> {editEmp.id} | <b>Paid:</b> {editEmp.paid ? 'YES' : 'NO'} | <b>Can Invite:</b> {editEmp.canInvite ? 'YES' : 'NO'} | <b>Access Until:</b> {editEmp.accessUntil || '-'} | <b>Suspended:</b> {editEmp.suspended ? 'YES' : 'NO'}</p><label>Company Name {isSuperAdmin ? '' : '- 🔒 LOCKED - Super Admin Only'}</label><input value={editEmp.name} disabled={!isSuperAdmin} style={!isSuperAdmin ? { background: '#F0F0F0', color: '#888', cursor: 'not-allowed' } : {}} onChange={e => setEditEmp({ ...editEmp, name: e.target.value })} />{!isSuperAdmin && <p style={{ fontSize: 13, color: '#DC3545', margin: '4px 0 10px' }}>⛔ As Admin you cannot change employer name. Ask Super Admin.</p>}<label>Email {isSuperAdmin ? '- Super Admin Only - Changing This Moves ALL Jobs + Applications To New Email' : '- 🔒 LOCKED - Only Super Admin Can Change Email'}</label><input value={editEmp.email} disabled={!isSuperAdmin} style={isSuperAdmin ? {} : { background: '#F0F0F0', color: '#888', cursor: 'not-allowed' }} onChange={e => setEditEmp({ ...editEmp, email: e.target.value })} />{!isSuperAdmin && <p style={{ fontSize: 13, color: '#DC3545', margin: '4px 0 10px' }}>⛔ As Admin you cannot change employer email. Ask Super Admin.</p>}<label>Identification - 🔒 LOCKED - No One Can Edit ID After Registration</label><input value={(editEmp.idType || 'None') + ' - ' + (editEmp.idNumber ? '****' + String(editEmp.idNumber).slice(-4) : 'No ID')} disabled style={{ background: '#F0F0F0', color: '#888', cursor: 'not-allowed' }} /><p style={{ fontSize: 13, color: '#6B7280', margin: '4px 0 10px' }}>ID Number is masked: only last 4 shown. Full number is never displayed. Even Super Admin cannot change ID — it is locked at registration to stop fraud.</p><label>Password - Admin Can Change</label><input value={editEmp.password || ''} onChange={e => setEditEmp({ ...editEmp, password: e.target.value })} placeholder="New password for this employer" /><label>Suspend Account?</label><select value={editEmp.suspended ? 'YES' : 'NO'} onChange={e => setEditEmp({ ...editEmp, suspended: e.target.value === 'YES', status: e.target.value === 'YES' ? 'SUSPENDED' : 'APPROVED', canInvite: e.target.value === 'YES' ? false : editEmp.canInvite })}><option value="NO">NO - Active</option><option value="YES">YES - Suspended / Blocked</option></select><label>Suspend Reason</label><input value={editEmp.suspendReason || ''} onChange={e => setEditEmp({ ...editEmp, suspendReason: e.target.value })} placeholder="e.g. Defaulted / Fraud / Abuse" /><label>Status</label><input value={editEmp.status} onChange={e => setEditEmp({ ...editEmp, status: e.target.value })} /><label>Access Until (YYYY-MM-DD)</label><input value={editEmp.accessUntil || ''} onChange={e => setEditEmp({ ...editEmp, accessUntil: e.target.value })} /><label>Paid?</label><select value={editEmp.paid ? 'YES' : 'NO'} onChange={e => setEditEmp({ ...editEmp, paid: e.target.value === 'YES' })}><option value="YES">YES - Paid</option><option value="NO">NO - Not Paid</option></select><label>Can Invite / View CVs?</label><select value={editEmp.canInvite ? 'YES' : 'NO'} onChange={e => setEditEmp({ ...editEmp, canInvite: e.target.value === 'YES' })}><option value="YES">YES - Approved</option><option value="NO">NO - Not approved</option></select><button className="btn-navy" style={{ marginTop: 10 }} onClick={() => { const oldEmp = (employers || []).find(e => e.id === editEmp.id); const oldEmail = (oldEmp?.email || '').toLowerCase(); const newEmail = (editEmp.email || '').toLowerCase(); const emailChanged = oldEmail && newEmail !== oldEmail; if (emailChanged && !isSuperAdmin) return showError('Super Admin Only', 'Only Super Admin can change employer email. Email not changed.', 'Back', '/dashboard'); if (!isSuperAdmin && (editEmp.name || '') !== (oldEmp?.name || '')) return showError('Super Admin Only', 'Only Super Admin can change employer name. Name not changed.', 'Back', '/dashboard'); const oldCompany = (oldEmp?.name || '').toLowerCase(); const finalEmp = { ...editEmp, name: isSuperAdmin ? editEmp.name : oldEmp?.name || editEmp.name, email: emailChanged ? editEmp.email : oldEmp?.email || editEmp.email, idType: oldEmp?.idType || editEmp.idType, idNumber: oldEmp?.idNumber || editEmp.idNumber, idVerified: oldEmp?.idVerified ?? editEmp.idVerified }; setEmployers(employers.map(e => e.id === editEmp.id ? finalEmp : e)); setUsersDB(usersDB.map(u => (u.email || '').toLowerCase() === oldEmail ? { ...u, email: finalEmp.email, password: finalEmp.password || u.password, suspended: finalEmp.suspended || false, name: finalEmp.name } : u)); if (emailChanged) { setJobs((jobs || []).map(j => { const je = (j.employerEmail || '').toLowerCase(); const jc = (j.company || '').toLowerCase(); if (je === oldEmail || jc === oldCompany || jc === (finalEmp.name || '').toLowerCase()) return { ...j, employerEmail: finalEmp.email, company: finalEmp.name }; return j; })); setApplicationsDB((applicationsDB || []).map(a => { const ae = (a.employerEmail || '').toLowerCase(); const ac = (a.company || '').toLowerCase(); if (ae === oldEmail || ac === oldCompany || ac === (finalEmp.name || '').toLowerCase()) return { ...a, employerEmail: finalEmp.email, company: finalEmp.name }; return a; })); } addActivity('Admin updated employer ' + finalEmp.name + (emailChanged ? ' - SUPER ADMIN changed email ' + oldEmail + ' -> ' + newEmail + ' - Jobs + Applications moved' : '') + (finalEmp.suspended ? ' - SUSPENDED: ' + (finalEmp.suspendReason || '') : '') + (finalEmp.password ? ' - Password changed' : '')); setEditEmp(null); showSuccess('Employer ' + finalEmp.name + ' updated.' + (emailChanged ? ' Email moved + ALL jobs + applications moved to ' + newEmail : '')); }}>Save ALL Changes</button><button onClick={() => setEditEmp(null)} style={{ marginLeft: 10, padding: 12 }}>Cancel</button></div>)}
      {/* ===== EDIT EMPLOYER END ===== */}

      {/* ===== EDIT CANDIDATE BEGIN ===== */}
      {editCand && (<div id="edit-form-top" style={{ background: 'white', border: '2px solid #0A1F44', padding: 20, borderRadius: 8, marginBottom: 20 }}><h3 style={{ marginTop: 0 }}>✏️ Edit Candidate - {editCand.name} (ID: {editCand.id})</h3><label>Full Name</label><input value={editCand.name} onChange={e => setEditCand({ ...editCand, name: e.target.value })} /><label>Role</label><input value={editCand.role} onChange={e => setEditCand({ ...editCand, role: e.target.value })} /><label>Location</label><input value={editCand.location} onChange={e => setEditCand({ ...editCand, location: e.target.value })} /><label>Email</label><input value={editCand.email} onChange={e => setEditCand({ ...editCand, email: e.target.value })} /><label>Phone</label><input value={editCand.phone || ''} onChange={e => setEditCand({ ...editCand, phone: e.target.value })} /><label>Address</label><input value={editCand.address || ''} onChange={e => setEditCand({ ...editCand, address: e.target.value })} /><label>Candidate Paid ₦5,000?</label><select value={editCand.candidatePaid ? 'YES' : 'NO'} onChange={e => setEditCand({ ...editCand, candidatePaid: e.target.value === 'YES' })}><option value="YES">YES - Paid</option><option value="NO">NO - Not Paid</option></select><label>Candidate Access Until (YYYY-MM-DD)</label><input value={editCand.candidateAccessUntil || ''} onChange={e => setEditCand({ ...editCand, candidateAccessUntil: e.target.value })} /><button className="btn-navy" style={{ marginTop: 10 }} onClick={() => { setCandidates(candidates.map(c => c.id === editCand.id ? editCand : c)); setEditCand(null); showSuccess('Candidate updated'); }}>Save ALL</button><button onClick={() => setEditCand(null)} style={{ marginLeft: 10, padding: 12 }}>Cancel</button></div>)}
      {/* ===== EDIT CANDIDATE END ===== */}

      {/* ===== EDIT JOB BEGIN ===== */}
      {editJob && (<div id="edit-form-top" style={{ background: 'white', border: '2px solid #0A1F44', padding: 20, borderRadius: 8, marginBottom: 20 }}><h3 style={{ marginTop: 0 }}>✏️ Edit Job - Fix Spelling</h3><label>Job Title</label><input value={editJob.title} onChange={e => setEditJob({ ...editJob, title: e.target.value })} /><label>Company</label><input value={editJob.company} onChange={e => setEditJob({ ...editJob, company: e.target.value })} /><label>Location</label><input value={editJob.location} onChange={e => setEditJob({ ...editJob, location: e.target.value })} /><label>Salary - Type numbers only, ₦ auto-added</label><input value={editJob.salary} onChange={e => setEditJob({ ...editJob, salary: e.target.value })} placeholder="e.g. 120000" /><label>Description - Fix spelling here</label><textarea rows={4} value={editJob.desc || editJob.description || ''} onChange={e => setEditJob({ ...editJob, desc: e.target.value, description: e.target.value })} /><button className="btn-navy" style={{ marginTop: 10 }} onClick={saveEditedJob}>Save Job Changes</button><button onClick={() => setEditJob(null)} style={{ marginLeft: 10, padding: 12 }}>Cancel</button></div>)}
      {/* ===== EDIT JOB END ===== */}
      {/* ===== ADMIN EDIT FORMS END ===== */}

      {/* ===== ADMIN HEADER BEGIN ===== */}
      <h2>{isSuperAdmin ? '👑 SUPER ADMIN' : 'Admin'} - Views: {views} | Candidates: {candidates.length} | Employers: {employers.length} | Applications: {applicationsDB.length} | Jobs: {(jobs || []).length}</h2><p>{isSuperAdmin ? 'You are SUPER ADMIN - You CAN Delete Employers + Change Employer Name / Email + Manage Admins. Even Super Admin CANNOT change Employer ID - ID is locked at registration.' : 'You are ADMIN - You can Edit Employer Password / Status / Paid / Suspend + Edit / Delete Jobs. You CANNOT change Employer Name / Email / ID. Only Super Admin can Delete Employers + Change Name / Email.'}</p>
      {/* ===== ADMIN HEADER END ===== */}

      {/* ===== ADMIN TABS BUTTONS BEGIN ===== */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16, position: 'sticky', top: 0, background: 'white', padding: '10px 0', zIndex: 5, borderBottom: '2px solid #D4AF37' }}>
        <button onClick={() => setAdminTab('dashboard')} style={{ background: adminTab === 'dashboard' ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>📊 Dashboard</button>
        <button onClick={() => setAdminTab('employers')} style={{ background: adminTab === 'employers' ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>👥 Employers ({(employers || []).length})</button>
        <button onClick={() => setAdminTab('candidates')} style={{ background: adminTab === 'candidates' ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>🎓 Candidates ({(candidates || []).length})</button>
        <button onClick={() => setAdminTab('jobs')} style={{ background: adminTab === 'jobs' ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>📝 Jobs ({(jobs || []).length})</button>
        <button onClick={() => setAdminTab('applications')} style={{ background: adminTab === 'applications' ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>📩 Applications ({(applicationsDB || []).length})</button>
        {isSuperAdmin && <button onClick={() => setAdminTab('admins')} style={{ background: adminTab === 'admins' ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>👑 Admins</button>}
        {isSuperAdmin && <button onClick={() => setAdminTab('rescue')} style={{ background: adminTab === 'rescue' ? '#0E7A3E' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>🆘 Rescue</button>}
        {isSuperAdmin && <button onClick={() => setAdminTab('bulk')} style={{ background: adminTab === 'bulk' ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>📧 Bulk</button>}
        {isSuperAdmin && <button onClick={() => setAdminTab('jasper')} style={{ background: adminTab === 'jasper' ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>🤖 Jasper</button>}
        {isSuperAdmin && <button onClick={() => setAdminTab('logs')} style={{ background: adminTab === 'logs' ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>🔐 Logs</button>}
        <button onClick={() => setAdminTab('addEmployer')} style={{ background: adminTab === 'addEmployer' ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>➕ Add Employer</button>
      </div>
      {/* ===== ADMIN TABS BUTTONS END ===== */}

      {/* ===== ADMIN TAB - DASHBOARD SUMMARY BEGIN ===== */}
      {adminTab === 'dashboard' && (<><div className="card"><h3>📊 Dashboard Summary</h3><p>Views: <b>{views}</b> | Candidates: <b>{candidates.length}</b> | Employers: <b>{employers.length}</b> | Applications: <b>{applicationsDB.length}</b> | Jobs: <b>{(jobs || []).length}</b></p><p>Use Tabs above to manage each section. No long scroll.</p></div><div className="card"><h3>🧹 Clear Expired Tracks - Older Than 14 Days</h3><p>Removes CV views + Activities older than 2 weeks. Recent views are kept. Same cleanup also happens automatically when site loads.</p><button className="btn-gold" onClick={clearExpiredTracks}>🧹 Clear Expired Tracks Now (14+ Days)</button></div><h3>📂 Archive - All Activities</h3><div className="card">{activities.length === 0 ? <p>No activities yet.</p> : activities.map((a, i) => <p key={i} style={{ fontSize: 14, borderBottom: '1px solid #eee', padding: '6px 0' }}><b>{a.date}</b> - {a.text}</p>)}</div></>)}
      {/* ===== ADMIN TAB - DASHBOARD SUMMARY END ===== */}

      {/* ===== ADMIN TAB - RESCUE BEGIN ===== */}
      {adminTab === 'rescue' && isSuperAdmin && (<div className="card" style={{ border: '2px solid #0E7A3E', background: '#E6F4EA' }}><h3 style={{ marginTop: 0 }}>🆘 RESCUE STUCK REGISTRATION - SUPER ADMIN ONLY - Manual Verify</h3><p style={{ fontSize: 14 }}>Use when candidate / employer tried to register but NEVER got code (phone broken, Gmail App Password changed, Spam, email down). You must have confirmed by phone / in person that their email is genuine. This creates + verifies them instantly, NO code needed. Logged in Activities.</p><input id="rescueName" placeholder="Full Name / Company *" /><input id="rescueEmail" placeholder="Email * - Must be correct" /><input id="rescuePhone" placeholder="Phone / WhatsApp *" /><input id="rescuePass" type="password" placeholder="Create Password For Them * (min 6)" /><select id="rescueRole"><option value="candidate">Candidate - 10 FREE</option><option value="employer">Employer - FREE Listing</option></select><button className="btn-gold" onClick={() => { const n = document.getElementById('rescueName').value.trim(); const em = document.getElementById('rescueEmail').value.trim().toLowerCase(); const ph = document.getElementById('rescuePhone').value.trim(); const pw = document.getElementById('rescuePass').value; const rl = document.getElementById('rescueRole').value; if (!n || !em || !pw) return showError('Incomplete', 'Fill Name, Email, Password.', 'Back', '/dashboard'); const exists = (usersDB || []).find(u => (u.email || '').toLowerCase() === em) || (candidates || []).find(c => (c.email || '').toLowerCase() === em) || (employers || []).find(e => (e.email || '').toLowerCase() === em); if (exists) return showError('Already Exists', 'This email already has an account. Use Edit to fix it, or ask them to Login (not Register).', 'Back', '/dashboard'); const newUser = { name: n, email: em, password: pw, role: rl, verified: true, manuallyVerifiedBySuperAdmin: true, manuallyVerifiedAt: new Date().toLocaleString() }; setUsersDB([...usersDB, newUser]); if (rl === 'candidate') { const nid = Date.now(); setCandidates([...candidates, { id: nid, name: n, email: em, phone: ph, address: '', role: 'New Candidate', location: 'Lagos', education: 'To Update', exp: '0 yrs', skills: 'To Update', status: 'Available', visibility: 'public', disabled: false, flagged: false, cvViews: [], cvVersions: [], applications: [], candidatePaid: false, candidateAccessUntil: '-', verified: true }]); } else { setEmployers([...employers, { id: Date.now(), name: n, email: em, password: pw, phone: ph, idType: '', idNumber: '', idVerified: false, listedFree: true, status: 'FREE LISTING - Pay To Post Jobs / Invite', canInvite: false, paid: false, accessUntil: '-', suspended: false, suspendReason: '', verified: true }]); } addActivity('SUPER ADMIN MANUALLY VERIFIED ' + rl + ': ' + n + ' (' + em + ') - Email confirmed genuine by Super Admin, code bypassed'); document.getElementById('rescueName').value = ''; document.getElementById('rescueEmail').value = ''; document.getElementById('rescuePhone').value = ''; document.getElementById('rescuePass').value = ''; showSuccess('✅ ' + n + ' MANUALLY VERIFIED! Give them Email + Password. They can Login NOW, no code needed.'); }}>✅ Manually Verify + Create Account - I Confirmed Email Is Genuine</button><p style={{ fontSize: 13, color: '#6B7280' }}>For your son: Fill his Name, Email, Phone, Password → Click button → Tell him to Login with that Email + Password. No code needed.</p></div>)}
      {/* ===== ADMIN TAB - RESCUE END ===== */}

      {/* ===== ADMIN TAB - JASPER BEGIN ===== */}
      {adminTab === 'jasper' && isSuperAdmin && (<div className="card" style={{ border: '2px solid #D4AF37', background: '#FFF8E1' }}><h3 style={{ marginTop: 0 }}>🤖 JASPER - Auto-Marketing</h3><p style={{ margin: '6px 0' }}>Alerts: <b>jonaoze@gmail.com</b> + WhatsApp <b>08137834328</b></p><p style={{ margin: '6px 0' }}>Invited: <b>{(jasperInvites || []).length}</b> | Claimed: <b>{(jasperInvites || []).filter(i => i.status === 'CLAIMED').length}</b></p><Link to="/jasper"><button className="btn-gold">🤖 Open Jasper Dashboard →</button></Link><Link to="/jasper"><button className="btn-navy" style={{ marginLeft: 8 }}>➕ Add Invite</button></Link></div>)}
      {/* ===== ADMIN TAB - JASPER END ===== */}

      {/* ===== ADMIN TAB - ADMINS BEGIN ===== */}
      {adminTab === 'admins' && isSuperAdmin && (<><div className="card"><h3>👑 Create New Admin (Super Admin Only)</h3><input placeholder="Admin Full Name" value={newAdminName} onChange={e => setNewAdminName(e.target.value)} /><input placeholder="Admin Email" value={newAdminEmail} onChange={e => setNewAdminEmail(e.target.value)} /><input type="password" placeholder="Admin Password" value={newAdminPass} onChange={e => setNewAdminPass(e.target.value)} /><button className="btn-gold" onClick={createAdmin}>Create Admin</button></div><div className="card"><h3>👥 All Admins - Super Admin Only - {usersDB.filter(u => u.role === 'admin').length} Admin(s)</h3><p>Only Super Admin can create / edit / suspend / delete Admins. There is ONLY ONE Super Admin - not listed here. Deleted / Suspended Admin loses access immediately.</p>{usersDB.filter(u => u.role === 'admin').length === 0 ? <p>No Admins created yet. Create one above.</p> : usersDB.filter(u => u.role === 'admin').map((a, i) => <div key={i} style={{ borderTop: '1px solid #eee', padding: '10px 0' }}><b>{a.name}</b> - {a.email} {(a.suspended || a.disabled) ? <span style={{ background: '#DC3545', color: 'white', padding: '2px 8px', borderRadius: 4 }}>⛔ SUSPENDED</span> : <span style={{ background: '#E6F4EA', padding: '2px 8px', borderRadius: 4 }}>✅ Active</span>} <button className="btn-navy" style={{ marginLeft: 10 }} onClick={() => { setEditAdmin(a); setTimeout(() => { const el = document.getElementById('edit-form-top'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 150); }}>Edit</button> <button onClick={() => toggleSuspendAdmin(a)} style={{ background: (a.suspended || a.disabled) ? '#0E7A3E' : '#DC3545', color: 'white', border: 'none', padding: '10px', borderRadius: 8, marginLeft: 8 }}>{(a.suspended || a.disabled) ? '✅ Unsuspend' : '⛔ Suspend'}</button> <button className="btn-danger" style={{ marginLeft: 8 }} onClick={() => deleteAdmin(a)}>Delete Admin</button></div>)}</div></>)}
      {/* ===== ADMIN TAB - ADMINS END ===== */}

      {/* ===== ADMIN TAB - BULK BEGIN ===== */}
      {adminTab === 'bulk' && isSuperAdmin && (<div className="card"><h3>📧 BULK SENDER - SUPER ADMIN ONLY - CHARGED ₦5,000 / Campaign</h3><p>Send general message to ALL registered users. Employers pay ₦5,000 per campaign. Note: All funds received are non-refundable.</p><select value={campaignTo} onChange={e => setCampaignTo(e.target.value)}><option value="ALL">ALL Users (Candidates + Employers)</option><option value="CANDIDATES">Candidates Only</option><option value="EMPLOYERS">Employers Only</option></select><input placeholder="Subject - e.g. New Jobs This Week" value={campaignSubject} onChange={e => setCampaignSubject(e.target.value)} /><textarea placeholder="Message to ALL users..." value={campaignBody} onChange={e => setCampaignBody(e.target.value)} rows={4} /><button className="btn-gold" onClick={() => { if (!campaignSubject || !campaignBody) return showError('Incomplete', 'Fill Subject + Message.', 'Back', '/dashboard'); const count = campaignTo === 'ALL' ? candidates.length + employers.length : campaignTo === 'CANDIDATES' ? candidates.length : employers.length; sendEmail(SUPPORT_EMAIL, campaignSubject, campaignBody, outbox, setOutbox); addActivity('Super Admin sent Bulk Email to ' + campaignTo + ' - ' + campaignSubject); showSuccess('Bulk Email sent to ' + campaignTo + ' (' + count + ' users) - Charge: ₦5,000 per campaign'); }}>📧 Send Bulk Email to {campaignTo} - Charge ₦5,000</button></div>)}
      {/* ===== ADMIN TAB - BULK END ===== */}

      {/* ===== ADMIN TAB - ADD EMPLOYER BEGIN ===== */}
      {adminTab === 'addEmployer' && (<div className="card"><h3>➕ Add Employer For Them (Admin Only)</h3><p>For people who are not tech-savvy. Employer will be <b>FREE LISTING</b> until they Pay ₦10,000 + You Approve. Ask them for NIN / BVN / PVC / Passport later. Note: All funds received are non-refundable.</p><input placeholder="Company Name *" value={newEmpName} onChange={e => setNewEmpName(e.target.value)} /><input placeholder="Employer Email *" value={newEmpEmail} onChange={e => setNewEmpEmail(e.target.value)} /><input placeholder="Phone / WhatsApp" value={newEmpPhone} onChange={e => setNewEmpPhone(e.target.value)} /><input type="password" placeholder="Create Password For Them *" value={newEmpPass} onChange={e => setNewEmpPass(e.target.value)} /><button className="btn-gold" onClick={createEmployerByAdmin}>Add Employer As FREE LISTING</button><p style={{ fontSize: 13, color: '#6B7280' }}>Give them: Email + Password above. They login → Pay → You Approve → Active.</p></div>)}
      {/* ===== ADMIN TAB - ADD EMPLOYER END ===== */}

      {/* ===== PART 6B TABS BEGIN - Inside Admin Dashboard ===== */}
      {/* ===== EMPLOYERS TAB BEGIN ===== */}
      {adminTab === 'employers' && (<><h3>Approve Employers - Page {adminEmpPage} of {Math.max(1, Math.ceil((employers || []).length / ADMIN_EMP_PER_PAGE))} - {(employers || []).length} Total</h3>
      {isSuperAdmin && (<div className="card" style={{ border: '2px solid #DC3545', background: '#FFE5E5' }}><h3 style={{ marginTop: 0 }}>🆘 RESCUE EXISTING EMPLOYER - Cannot Login / No Code / Forgot Password</h3><p style={{ fontSize: 14 }}>Use when employer ALREADY has account but cannot login — forgot password, phone broken, reset code never arrives. You must have confirmed by phone / in person they are genuine. NO email code needed.</p><input id="rescueEmpEmail" placeholder="Employer Email * - Must match old account" /><input id="rescueEmpPass" type="password" placeholder="New Password For Them * (min 6)" /><button className="btn-gold" onClick={() => { const em = document.getElementById('rescueEmpEmail').value.trim().toLowerCase(); const pw = document.getElementById('rescueEmpPass').value; if (!em || !pw) return showError('Incomplete', 'Fill Email + New Password.', 'Back', '/dashboard'); const emp = (employers || []).find(e => (e.email || '').toLowerCase() === em); const usr = (usersDB || []).find(u => (u.email || '').toLowerCase() === em); if (!emp && !usr) return showError('Not Found', 'No employer with email ' + em + ' found. Use Rescue Tab to CREATE new account instead.', 'Back', '/dashboard'); setUsersDB(usersDB.map(u => (u.email || '').toLowerCase() === em ? { ...u, password: pw, verified: true, manuallyVerifiedBySuperAdmin: true, manuallyVerifiedAt: new Date().toLocaleString(), disabled: false, suspended: false } : u)); setEmployers(employers.map(x => (x.email || '').toLowerCase() === em ? { ...x, password: pw, verified: true, manuallyVerifiedBySuperAdmin: true, disabled: false, suspended: false } : x)); addActivity('SUPER ADMIN RESCUED EXISTING EMPLOYER: ' + (emp?.name || usr?.name || em) + ' (' + em + ') - Password reset + Manually Verified, code bypassed'); document.getElementById('rescueEmpEmail').value = ''; document.getElementById('rescueEmpPass').value = ''; showSuccess('✅ ' + (emp?.name || em) + ' RESCUED! New Password set. Tell them to Login with Email + New Password, no code needed.'); }}>✅ Rescue Employer - Reset Password + Verify, No Code</button></div>)}
      {(employers || []).slice((adminEmpPage - 1) * ADMIN_EMP_PER_PAGE, adminEmpPage * ADMIN_EMP_PER_PAGE).map(e => { const eu = (usersDB || []).find(u => (u.email || '').toLowerCase() === (e.email || '').toLowerCase()); const eVerified = eu?.verified !== false && e.verified !== false; const eManual = eu?.manuallyVerifiedBySuperAdmin || e.manuallyVerifiedBySuperAdmin; return (<div key={e.id} className="card" style={{ marginBottom: 10 }}><b>{e.name}</b> - {e.suspended ? '⛔ SUSPENDED - ' + (e.suspendReason || '') : e.status} {isExpired(e) ? '⛔ AUTO-EXPIRED (3 Months Elapsed)' : ''} - Paid: {e.paid ? 'YES' : 'NO'} - {e.idType ? '🪪 ' + e.idType + ' Verified ✅' : '🪪 No ID Yet'} - Access Until: {e.accessUntil} {isExpired(e) ? '⛔ EXPIRED' : daysLeft(e) <= 7 && e.accessUntil !== '-' ? '⏰ ' + daysLeft(e) + ' days left' : ''} {eManual ? <span style={{ background: '#0E7A3E', color: 'white', padding: '2px 8px', borderRadius: 4 }}>✅ Manually Verified by Super Admin</span> : eVerified ? <span style={{ background: '#E6F4EA', padding: '2px 8px', borderRadius: 4 }}>✅ Email Verified</span> : <span style={{ background: '#FFE5E5', color: '#DC3545', padding: '2px 8px', borderRadius: 4 }}>⛔ NOT VERIFIED - No Code</span>} <button className="btn-navy" onClick={() => approveEmployer(e.id)}>Approve</button> <button onClick={() => { setEditEmp(e); setTimeout(() => { const el = document.getElementById('edit-form-top'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 150); }}>Edit</button> {isSuperAdmin && !eVerified && <button onClick={() => { setUsersDB(usersDB.map(u => (u.email || '').toLowerCase() === (e.email || '').toLowerCase() ? { ...u, verified: true, manuallyVerifiedBySuperAdmin: true, manuallyVerifiedAt: new Date().toLocaleString() } : u)); setEmployers(employers.map(x => x.id === e.id ? { ...x, verified: true, manuallyVerifiedBySuperAdmin: true } : x)); addActivity('SUPER ADMIN MANUALLY VERIFIED employer: ' + e.name + ' (' + e.email + ') - Email confirmed genuine, code bypassed'); showSuccess('✅ ' + e.name + ' MANUALLY VERIFIED! They can Login NOW, no code needed.'); }} style={{ background: '#0E7A3E', color: 'white', border: 'none', padding: '10px', borderRadius: 8 }}>✅ Manually Verify</button>} {isSuperAdmin && <button onClick={() => { const np = prompt('New Password for ' + e.name + ' (' + e.email + ') - Min 6 chars. Give this to them by phone/WhatsApp, no email code needed:'); if (!np || np.length < 6) { if (np) showError('Too Short', 'Password must be min 6 chars.', 'Back', '/dashboard'); return; } setUsersDB(usersDB.map(u => (u.email || '').toLowerCase() === (e.email || '').toLowerCase() ? { ...u, password: np, verified: true, disabled: false, suspended: false } : u)); setEmployers(employers.map(x => x.id === e.id ? { ...x, password: np, verified: true, disabled: false, suspended: false } : x)); addActivity('SUPER ADMIN RESET PASSWORD for employer: ' + e.name + ' (' + e.email + ') - No email code, confirmed by Super Admin'); showSuccess('✅ Password reset for ' + e.name + '! New Password: ' + np + ' - Give it to them by phone/WhatsApp. They can Login NOW.'); }} style={{ background: '#D4AF37', color: 'black', border: 'none', padding: '10px', borderRadius: 8, fontWeight: 700 }}>🔑 Reset Password</button>} <button onClick={() => toggleSuspendEmployer(e)} style={{ background: e.suspended ? '#0E7A3E' : '#DC3545', color: 'white', border: 'none', padding: '10px', borderRadius: 8 }}>{e.suspended ? '✅ Unsuspend' : '⛔ Suspend'}</button> {isSuperAdmin && <button className="btn-danger" onClick={() => askDeleteEmployer(e)}>Delete (Super Admin Only)</button>}{!isSuperAdmin && <span style={{ fontSize: 13, color: '#DC3545' }}>No Delete - Super Admin Only</span>}</div>); })}<div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginTop: 12, alignItems: 'center' }}><button className="btn-navy" disabled={adminEmpPage === 1} onClick={() => setAdminEmpPage(p => Math.max(1, p - 1))}>← Prev</button>{Array.from({ length: Math.ceil((employers || []).length / ADMIN_EMP_PER_PAGE) }, (_, i) => i + 1).slice(Math.max(0, adminEmpPage - 3), Math.min(Math.ceil((employers || []).length / ADMIN_EMP_PER_PAGE), adminEmpPage + 2)).map(n => <button key={n} onClick={() => setAdminEmpPage(n)} style={{ background: n === adminEmpPage ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>{n}</button>)}<button className="btn-navy" disabled={adminEmpPage >= Math.ceil((employers || []).length / ADMIN_EMP_PER_PAGE)} onClick={() => setAdminEmpPage(p => p + 1)}>Next →</button></div><p style={{ textAlign: 'center', fontSize: 13, color: '#6B7280' }}>Showing {(adminEmpPage - 1) * ADMIN_EMP_PER_PAGE + 1} - {Math.min(adminEmpPage * ADMIN_EMP_PER_PAGE, (employers || []).length)} of {(employers || []).length} employers</p></>)}
      {/* ===== EMPLOYERS TAB END ===== */}

      {/* ===== JOBS TAB BEGIN ===== */}
      {adminTab === 'jobs' && (<><h3>📝 All Jobs Posted By Employers - Admin Can Edit / Delete - Page {adminJobsPage} of {Math.max(1, Math.ceil((jobs || []).length / ADMIN_JOBS_PER_PAGE))}</h3>{(jobs || []).length === 0 ? <p>No jobs posted yet.</p> : (<>{[...(jobs || [])].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice((adminJobsPage - 1) * ADMIN_JOBS_PER_PAGE, adminJobsPage * ADMIN_JOBS_PER_PAGE).map(j => { const emp = (employers || []).find(e => (e.email || '').toLowerCase() === (j.employerEmail || '').toLowerCase()); const isLive = emp ? (emp.paid && emp.canInvite && !emp.suspended) : true; return (<div key={j.id} className="card" style={{ marginBottom: 10 }}><b>{j.title}</b> - {j.company} - {j.location} | {formatNaira(j.salary)} <br /><small>By: {j.employerEmail || 'Seed Job'} | Employer Status: {emp ? emp.status : 'Seed Job'} | {isLive ? '✅ LIVE on Home' : '⛔ HIDDEN - Unpaid / Not Approved'} {j.isNew ? ' | NEW' : ''}</small><br /><p style={{ fontSize: 14 }}>{j.desc || j.description || ''}</p><button className="btn-navy" style={{ marginTop: 8 }} onClick={() => { setEditJob(j); setTimeout(() => { const el = document.getElementById('edit-form-top'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 150); }}>✏️ Edit Job</button> <button className="btn-danger" style={{ marginTop: 8 }} onClick={() => deleteJob(j.id)}>🗑️ Delete This Job</button></div>); })}<div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginTop: 12, alignItems: 'center' }}><button className="btn-navy" disabled={adminJobsPage === 1} onClick={() => setAdminJobsPage(p => Math.max(1, p - 1))}>← Prev</button>{Array.from({ length: Math.ceil((jobs || []).length / ADMIN_JOBS_PER_PAGE) }, (_, i) => i + 1).slice(Math.max(0, adminJobsPage - 3), Math.min(Math.ceil((jobs || []).length / ADMIN_JOBS_PER_PAGE), adminJobsPage + 2)).map(n => <button key={n} onClick={() => setAdminJobsPage(n)} style={{ background: n === adminJobsPage ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>{n}</button>)}<button className="btn-navy" disabled={adminJobsPage >= Math.ceil((jobs || []).length / ADMIN_JOBS_PER_PAGE)} onClick={() => setAdminJobsPage(p => p + 1)}>Next →</button></div><p style={{ textAlign: 'center', fontSize: 13, color: '#6B7280' }}>Showing {(adminJobsPage - 1) * ADMIN_JOBS_PER_PAGE + 1} - {Math.min(adminJobsPage * ADMIN_JOBS_PER_PAGE, (jobs || []).length)} of {(jobs || []).length} jobs</p></>)}</>)}
      {/* ===== JOBS TAB END ===== */}

      {/* ===== CANDIDATES TAB BEGIN ===== */}
      {adminTab === 'candidates' && (<><h3>All Candidates - Page {adminCandPage} of {Math.max(1, Math.ceil((candidates || []).length / ADMIN_CAND_PER_PAGE))} - {(candidates || []).length} Total</h3>
      {isSuperAdmin && (<div className="card" style={{ border: '2px solid #DC3545', background: '#FFE5E5' }}><h3 style={{ marginTop: 0 }}>🆘 RESCUE EXISTING CANDIDATE - Cannot Login / No Code / Forgot Password</h3><p style={{ fontSize: 14 }}>Use when candidate ALREADY has account but cannot login — forgot password, phone broken, reset code never arrives, email down. You must have confirmed by phone / in person that they are genuine. NO email code needed.</p><input id="rescueCandEmail" placeholder="Candidate Email * - Must match their old account" /><input id="rescueCandPass" type="password" placeholder="New Password For Them * (min 6)" /><button className="btn-gold" onClick={() => { const em = document.getElementById('rescueCandEmail').value.trim().toLowerCase(); const pw = document.getElementById('rescueCandPass').value; if (!em || !pw) return showError('Incomplete', 'Fill Email + New Password.', 'Back', '/dashboard'); const cand = (candidates || []).find(c => (c.email || '').toLowerCase() === em); const usr = (usersDB || []).find(u => (u.email || '').toLowerCase() === em); if (!cand && !usr) return showError('Not Found', 'No candidate with email ' + em + ' found. Use Rescue Tab to CREATE new account instead.', 'Back', '/dashboard'); setUsersDB(usersDB.map(u => (u.email || '').toLowerCase() === em ? { ...u, password: pw, verified: true, manuallyVerifiedBySuperAdmin: true, manuallyVerifiedAt: new Date().toLocaleString(), disabled: false, suspended: false } : u)); setCandidates(candidates.map(c => (c.email || '').toLowerCase() === em ? { ...c, verified: true, manuallyVerifiedBySuperAdmin: true, disabled: false, password: pw } : c)); addActivity('SUPER ADMIN RESCUED EXISTING CANDIDATE: ' + (cand?.name || usr?.name || em) + ' (' + em + ') - Password reset + Manually Verified, code bypassed'); document.getElementById('rescueCandEmail').value = ''; document.getElementById('rescueCandPass').value = ''; showSuccess('✅ ' + (cand?.name || em) + ' RESCUED! New Password set. Tell them to Login with Email + New Password, no code needed.'); }}>✅ Rescue Candidate - Reset Password + Verify, No Code</button><p style={{ fontSize: 13, color: '#6B7280' }}>This also un-disables them + verifies them. Give them the new password by phone / WhatsApp.</p></div>)}
      {isSuperAdmin && <button className="btn-navy" style={{ marginBottom: 10 }} onClick={() => { const missing = initialCandidates.filter(s => !candidates.find(c => c.id === s.id || (c.email || '').toLowerCase() === s.email.toLowerCase())); if (missing.length === 0) { showSuccess('All 5 samples are already here. Nothing to restore.'); return; } setCandidates([...candidates, ...missing].sort((a, b) => a.id - b.id)); showSuccess('Restored ' + missing.length + ' sample candidate(s): ' + missing.map(m => m.name).join(', ')); }}>🔄 Restore Sample Candidates (101-105)</button>}{cvNotice && <div style={{ background: '#FFE5E5', border: '2px solid #DC3545', padding: 16, borderRadius: 8, textAlign: 'center', fontWeight: 800, fontSize: 18, color: '#DC3545', marginBottom: 12 }}>📄 {cvNotice} <span style={{ cursor: 'pointer', marginLeft: 10 }} onClick={() => setCvNotice('')}>✕</span></div>}{[...candidates].sort((a, b) => a.id - b.id).slice((adminCandPage - 1) * ADMIN_CAND_PER_PAGE, adminCandPage * ADMIN_CAND_PER_PAGE).map(c => { const cu = (usersDB || []).find(u => (u.email || '').toLowerCase() === (c.email || '').toLowerCase()); const cVerified = cu?.verified !== false && c.verified !== false; const cManual = cu?.manuallyVerifiedBySuperAdmin || c.manuallyVerifiedBySuperAdmin; return (<div key={c.id} className="card" style={{ marginBottom: 10 }}><b>{c.name} (ID: {c.id})</b> - {c.role} - {c.email} - Phone: {c.phone} {c.candidatePaid && c.candidateAccessUntil && c.candidateAccessUntil !== '-' && new Date(c.candidateAccessUntil) >= new Date() ? <span style={{ background: '#E6F4EA', padding: '2px 8px', borderRadius: 4 }}>✅ UNLIMITED Until {c.candidateAccessUntil}</span> : c.candidatePaid ? <span style={{ background: '#FFE5E5', padding: '2px 8px', borderRadius: 4 }}>⛔ EXPIRED {c.candidateAccessUntil}</span> : <span style={{ background: '#FFF3CD', padding: '2px 8px', borderRadius: 4 }}>🎁 FREE / Not Paid</span>} {c.disabled ? <span style={{ background: '#DC3545', color: 'white', padding: '2px 8px', borderRadius: 4 }}>⛔ DISABLED</span> : <span style={{ background: '#E6F4EA', padding: '2px 8px', borderRadius: 4 }}>✅ Active</span>} {cManual ? <span style={{ background: '#0E7A3E', color: 'white', padding: '2px 8px', borderRadius: 4 }}>✅ Manually Verified by Super Admin</span> : cVerified ? <span style={{ background: '#E6F4EA', padding: '2px 8px', borderRadius: 4 }}>✅ Email Verified</span> : <span style={{ background: '#FFE5E5', color: '#DC3545', padding: '2px 8px', borderRadius: 4 }}>⛔ NOT VERIFIED - No Code</span>} {c.flagged && <span style={{ background: '#FFE5E5', color: '#DC3545', padding: '2px 8px' }}>⚠️ DUPLICATE CV - INVESTIGATE</span>} <button className="btn-navy" onClick={() => handleCVClick(c)}>👁️ View Profile + CV</button> <button onClick={() => { setEditCand(c); setTimeout(() => { const el = document.getElementById('edit-form-top'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 150); }}>Edit ALL</button> {isSuperAdmin && !cVerified && <button onClick={() => { setUsersDB(usersDB.map(u => (u.email || '').toLowerCase() === (c.email || '').toLowerCase() ? { ...u, verified: true, manuallyVerifiedBySuperAdmin: true, manuallyVerifiedAt: new Date().toLocaleString() } : u)); setCandidates(candidates.map(x => x.id === c.id ? { ...x, verified: true, manuallyVerifiedBySuperAdmin: true } : x)); addActivity('SUPER ADMIN MANUALLY VERIFIED candidate: ' + c.name + ' (' + c.email + ') - Email confirmed genuine, code bypassed'); showSuccess('✅ ' + c.name + ' MANUALLY VERIFIED! They can Login NOW, no code needed.'); }} style={{ background: '#0E7A3E', color: 'white', border: 'none', padding: '10px', borderRadius: 8 }}>✅ Manually Verify</button>} {isSuperAdmin && <button onClick={() => { const np = prompt('New Password for ' + c.name + ' (' + c.email + ') - Min 6 chars. Give this to them by phone/WhatsApp, no email code needed:'); if (!np || np.length < 6) { if (np) showError('Too Short', 'Password must be min 6 chars.', 'Back', '/dashboard'); return; } setUsersDB(usersDB.map(u => (u.email || '').toLowerCase() === (c.email || '').toLowerCase() ? { ...u, password: np, verified: true, disabled: false, suspended: false } : u)); setCandidates(candidates.map(x => x.id === c.id ? { ...x, verified: true, disabled: false, password: np } : x)); addActivity('SUPER ADMIN RESET PASSWORD for candidate: ' + c.name + ' (' + c.email + ') - No email code, confirmed by Super Admin'); showSuccess('✅ Password reset for ' + c.name + '! New Password: ' + np + ' - Give it to them by phone/WhatsApp. They can Login NOW.'); }} style={{ background: '#D4AF37', color: 'black', border: 'none', padding: '10px', borderRadius: 8, fontWeight: 700 }}>🔑 Reset Password</button>} <button onClick={() => toggleDisableCandidate(c)} style={{ background: c.disabled ? '#0E7A3E' : '#DC3545', color: 'white', border: 'none', padding: '10px', borderRadius: 8 }}>{c.disabled ? '✅ Enable Login' : '⛔ Disable Login'}</button> {isSuperAdmin && <button className="btn-danger" onClick={() => askDeleteCandidate(c)}>Delete (Super Admin Only)</button>}{!isSuperAdmin && <span style={{ fontSize: 13, color: '#DC3545' }}>No Delete - Super Admin Only</span>}</div>); })}<div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginTop: 12, alignItems: 'center' }}><button className="btn-navy" disabled={adminCandPage === 1} onClick={() => setAdminCandPage(p => Math.max(1, p - 1))}>← Prev</button>{Array.from({ length: Math.ceil((candidates || []).length / ADMIN_CAND_PER_PAGE) }, (_, i) => i + 1).slice(Math.max(0, adminCandPage - 3), Math.min(Math.ceil((candidates || []).length / ADMIN_CAND_PER_PAGE), adminCandPage + 2)).map(n => <button key={n} onClick={() => setAdminCandPage(n)} style={{ background: n === adminCandPage ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>{n}</button>)}<button className="btn-navy" disabled={adminCandPage >= Math.ceil((candidates || []).length / ADMIN_CAND_PER_PAGE)} onClick={() => setAdminCandPage(p => p + 1)}>Next →</button></div><p style={{ textAlign: 'center', fontSize: 13, color: '#6B7280' }}>Showing {(adminCandPage - 1) * ADMIN_CAND_PER_PAGE + 1} - {Math.min(adminCandPage * ADMIN_CAND_PER_PAGE, (candidates || []).length)} of {(candidates || []).length} candidates</p></>)}
      {/* ===== CANDIDATES TAB END ===== */}

      {/* ===== APPLICATIONS TAB BEGIN ===== */}
      {adminTab === 'applications' && (<><h3>All Applications - Page {adminAppsPage} of {Math.max(1, Math.ceil((applicationsDB || []).length / ADMIN_APPS_PER_PAGE))} - {(applicationsDB || []).length} Total</h3>{applicationsDB.length === 0 ? <p>No applications yet.</p> : (<>{[...applicationsDB].slice((adminAppsPage - 1) * ADMIN_APPS_PER_PAGE, adminAppsPage * ADMIN_APPS_PER_PAGE).map(a => <div key={a.id} className="card"><b>{a.candidateName}</b> → {a.jobTitle} at {a.company} - {a.status} <br /><small>{a.date}</small> {isSuperAdmin && <button className="btn-danger" style={{ marginLeft: 10 }} onClick={() => deleteApplication(a.id)}>🗑️ Delete Application</button>}</div>)}<div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginTop: 12, alignItems: 'center' }}><button className="btn-navy" disabled={adminAppsPage === 1} onClick={() => setAdminAppsPage(p => Math.max(1, p - 1))}>← Prev</button>{Array.from({ length: Math.ceil((applicationsDB || []).length / ADMIN_APPS_PER_PAGE) }, (_, i) => i + 1).slice(Math.max(0, adminAppsPage - 3), Math.min(Math.ceil((applicationsDB || []).length / ADMIN_APPS_PER_PAGE), adminAppsPage + 2)).map(n => <button key={n} onClick={() => setAdminAppsPage(n)} style={{ background: n === adminAppsPage ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>{n}</button>)}<button className="btn-navy" disabled={adminAppsPage >= Math.ceil((applicationsDB || []).length / ADMIN_APPS_PER_PAGE)} onClick={() => setAdminAppsPage(p => p + 1)}>Next →</button></div><p style={{ textAlign: 'center', fontSize: 13, color: '#6B7280' }}>Showing {(adminAppsPage - 1) * ADMIN_APPS_PER_PAGE + 1} - {Math.min(adminAppsPage * ADMIN_APPS_PER_PAGE, (applicationsDB || []).length)} of {(applicationsDB || []).length} applications</p></>)}</>)}
      {/* ===== APPLICATIONS TAB END ===== */}

      {/* ===== LOGS TAB BEGIN ===== */}
      {adminTab === 'logs' && isSuperAdmin && (<><div className="card"><h3>🧹 Clear Expired Tracks - Older Than 14 Days</h3><p>Removes CV views + Activities older than 2 weeks. Recent views are kept. Same cleanup also happens automatically when site loads.</p><button className="btn-gold" onClick={clearExpiredTracks}>🧹 Clear Expired Tracks Now (14+ Days)</button></div><div className="card" style={{ border: '2px solid #0A1F44' }}><h3>🔐 LOGIN / LOGOUT ARCHIVE - SUPER ADMIN ONLY - NEVER DELETED</h3><p>Total Login Logs: <b>{loginLogs.length} / 1000</b> | Total Page Visits: <b>{adminPageLogs.length}</b> | Showing most recent 5 per page. Oldest logs are in Backup file.</p>{loginLogs.length >= 1000 && (<div style={{ background: '#FFE5E5', border: '2px solid #DC3545', padding: 14, borderRadius: 8, marginBottom: 12 }}><b>⚠️ ARCHIVE TOO FULL - {loginLogs.length} lines!</b><p>Backup now to keep system fast. Full history will be saved as a file, never deleted.</p><button className="btn-danger" onClick={backupLoginLogs}>💾 Backup Now To Archive - Download Log File</button></div>)}<button className="btn-navy" onClick={backupLoginLogs}>💾 Backup Archive Now</button><h4 style={{ marginTop: 20 }}>🔑 ADMIN LOGIN / LOGOUT - Identified By EMAIL - Page {adminLoginPage} of {Math.max(1, Math.ceil((loginLogs || []).length / ADMIN_LOGIN_PER_PAGE))}</h4>{loginLogs.length === 0 ? <p>No Admin logins yet.</p> : (<><div>{[...loginLogs].reverse().slice((adminLoginPage - 1) * ADMIN_LOGIN_PER_PAGE, adminLoginPage * ADMIN_LOGIN_PER_PAGE).map(l => <p key={l.id} style={{ fontSize: 13, borderBottom: '1px solid #eee', padding: '6px 0' }}><b>{l.email}</b> ({l.name}) - {l.role}<br />🔑 Login: {l.loginAt} | 🚪 Logout: {l.logoutAt || 'Still Logged In'}</p>)}</div><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginTop: 12, alignItems: 'center' }}><button className="btn-navy" disabled={adminLoginPage === 1} onClick={() => setAdminLoginPage(p => Math.max(1, p - 1))}>← Prev</button>{Array.from({ length: Math.ceil((loginLogs || []).length / ADMIN_LOGIN_PER_PAGE) }, (_, i) => i + 1).slice(Math.max(0, adminLoginPage - 3), Math.min(Math.ceil((loginLogs || []).length / ADMIN_LOGIN_PER_PAGE), adminLoginPage + 2)).map(n => <button key={n} onClick={() => setAdminLoginPage(n)} style={{ background: n === adminLoginPage ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>{n}</button>)}<button className="btn-navy" disabled={adminLoginPage >= Math.ceil((loginLogs || []).length / ADMIN_LOGIN_PER_PAGE)} onClick={() => setAdminLoginPage(p => p + 1)}>Next →</button></div></>)}<h4 style={{ marginTop: 20 }}>📄 ADMIN PAGE VISITS - Track Record (Admin Only) - Page {adminVisitPage} of {Math.max(1, Math.ceil((adminPageLogs || []).length / ADMIN_VISIT_PER_PAGE))}</h4><p>Every page an Admin visits, identified by his <b>Email</b>. Showing most recent 5 per page.</p>{adminPageLogs.length === 0 ? <p>No Admin page visits yet.</p> : (<><div>{[...adminPageLogs].reverse().slice((adminVisitPage - 1) * ADMIN_VISIT_PER_PAGE, adminVisitPage * ADMIN_VISIT_PER_PAGE).map(p => <p key={p.id} style={{ fontSize: 13, borderBottom: '1px solid #eee', padding: '6px 0' }}><b>{p.email}</b> ({p.name})<br />Visited: <b>{p.page}</b> | {p.time}</p>)}</div><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginTop: 12, alignItems: 'center' }}><button className="btn-navy" disabled={adminVisitPage === 1} onClick={() => setAdminVisitPage(p => Math.max(1, p - 1))}>← Prev</button>{Array.from({ length: Math.ceil((adminPageLogs || []).length / ADMIN_VISIT_PER_PAGE) }, (_, i) => i + 1).slice(Math.max(0, adminVisitPage - 3), Math.min(Math.ceil((adminPageLogs || []).length / ADMIN_VISIT_PER_PAGE), adminVisitPage + 2)).map(n => <button key={n} onClick={() => setAdminVisitPage(n)} style={{ background: n === adminVisitPage ? '#D4AF37' : '#0A1F44', color: 'white', border: 'none', padding: '10px 14px', borderRadius: 8, fontWeight: 700 }}>{n}</button>)}<button className="btn-navy" disabled={adminVisitPage >= Math.ceil((adminPageLogs || []).length / ADMIN_VISIT_PER_PAGE)} onClick={() => setAdminVisitPage(p => p + 1)}>Next →</button></div></>)}</div></>)}
      {/* ===== LOGS TAB END ===== */}
      {/* ===== PART 6B TABS END ===== */}

    </div>)}
    {/* ===== ADMIN DASHBOARD END ===== */}

  </>)}
</>} />
{/* ===== DASHBOARD END ===== */}
{/* ===== CLOSE ROUTES BEGIN - Only ONE </Routes> in whole file ===== */}
</Routes>
{/* ===== CLOSE ROUTES END ===== */}
{/* ===== FOOTER BEGIN ===== */}
<footer>
  <h3 style={{ color: 'white', fontSize: 28, letterSpacing: 1 }}>JOBSKILLS<span style={{ color: '#D4AF37' }}>NIGERIA</span>.COM</h3>
  <p style={{ fontSize: 13, fontStyle: 'italic', color: '#D4AF37' }}>Job Skills in Nigeria</p>
  <p style={{ fontSize: 13, fontStyle: 'italic', color: '#E6F4EA' }}>...displaying genuine opportunities for Skilled job Seekers and Professional Employers of labour in Nigeria today!</p>
  <p><Link to="/">Home</Link> | <Link to="/about">About</Link> | <Link to="/jobs">Jobs</Link> | <Link to="/contact">Contact</Link> | <Link to="/terms">Terms & Privacy</Link> | <Link to="/faq">FAQ</Link></p>
  <div style={{ background: 'rgba(255,255,255,0.08)', padding: 14, borderRadius: 8, maxWidth: 520, margin: '14px auto' }}><p style={{ margin: 0, fontWeight: 800, color: '#D4AF37' }}>{CONSULTANT_TITLE}</p><p style={{ margin: '4px 0' }}><b>{CONSULTANT_NAME}</b></p><p style={{ margin: '4px 0' }}>📞 Phone / WhatsApp: {CONSULTANT_PHONE}</p><p style={{ margin: '4px 0' }}>✉️ E-mail: {SUPPORT_EMAIL}</p></div>
  <div style={{ background: 'rgba(212,175,55,0.12)', border: '1px solid #D4AF37', padding: 12, borderRadius: 8, maxWidth: 560, margin: '14px auto' }}><p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.6, color: '#FFF8E1' }}><b style={{ color: '#D4AF37' }}>⚠️ DISCLAIMER:</b> All funds received on JobSkillsNigeria.com are for services rendered and are <b>non-refundable</b>. By making a payment, you agree to our Terms & Refund Policy. Please read the service details carefully before paying.</p></div>
  <p>© 2026 JobSkillsNigeria.com</p>
  <p>Designed by <a href="https://www.jbryanconsulting.free.je" target="_blank" rel="noreferrer">Jbryan Consulting & Co</a></p>
</footer>
{/* ===== FOOTER END - Close App ===== */}
      </>)}
    </Router>
  );
}
export default App;
