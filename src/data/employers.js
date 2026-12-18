// src/data/employers.js - ONLY Employers
export const initialEmployers = [
  { id: 1, name: 'Prime Consulting Ltd', email: 'employer@test.com', status: 'APPROVED', canInvite: true, canReject: true, accessUntil: '2027-03-05', jobsPosted: 5, paid: true },
  { id: 2, name: 'TechHive NG', email: 'hr@techhive.ng', status: 'APPROVED', canInvite: true, canReject: true, accessUntil: '2027-03-05', jobsPosted: 3, paid: true },
  { id: 3, name: 'PixelCraft Studio', email: 'hr@pixelcraft.ng', status: 'PENDING', canInvite: false, canReject: false, accessUntil: '-', jobsPosted: 0, paid: false },
];