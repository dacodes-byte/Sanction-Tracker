// sampleData.js — sample accounts, fees and payments for `npm run seed` (server/seed.js).
// Names, emails and student IDs below are made up (no real student data — RA 10173).
// The .test email domain is reserved for testing, so these can never be real addresses.

// Passwords are written here ONLY because these are demo accounts; seed.js stores
// bcrypt hashes in the database, never these plain passwords.
export const users = [
  { id: 1, name: 'Carlo Reyes', email: 'officer@sanction.test', password: 'officer123', role: 'officer', orgName: 'BSIT Student Society' },
  { id: 2, name: 'Andrea Mae Villanueva', email: 'member@sanction.test', password: 'member123', role: 'member', orgName: 'BSIT Student Society' },
];

// Every sample fee is owned by the officer (user 1); payments are recorded by them too.

export const fees = [
  {
    id: 1,
    title: 'Membership Fee — 1st Sem AY 2026–2027',
    description: 'Yearly membership fee for all BSIT students. Covers org IDs and general assembly snacks.',
    category: 'Membership Due',
    amount: 150,
    dueDate: '2026-09-30',
    penaltyPerDay: 0,
    penaltyCap: 0,
  },
  {
    id: 2,
    title: 'Intramurals 2026 Event Fee',
    description: 'Includes the department shirt and team registration for Intramurals week.',
    category: 'Event Fee',
    amount: 250,
    dueDate: '2026-11-15',
    penaltyPerDay: 5,
    penaltyCap: 50,
  },
  {
    id: 3,
    title: 'Org Polo Shirt',
    description: 'Official org polo. Sizes are collected by your block representative.',
    category: 'Uniform',
    amount: 450,
    dueDate: '2027-01-15',
    penaltyPerDay: 0,
    penaltyCap: 0,
    allowQuantity: true, // a student may buy more than one shirt
    // Made-up account details (not real accounts)
    gcashAccount: '0900 000 0001 (Carlo Reyes)',
    mayaAccount: '0900 000 0002 (Carlo Reyes)',
    bankAccount: 'Sample Bank · Acct 0000-1234-5678 · BSIT Student Society',
  },
  {
    id: 4,
    title: 'Absence — General Assembly (Oct 10)',
    description: 'Sanction for members who missed the General Assembly without an excuse letter.',
    category: 'Sanction',
    amount: 50,
    dueDate: '2026-11-30',
    penaltyPerDay: 2,
    penaltyCap: 20,
  },
  {
    id: 5,
    title: 'Late — Foundation Day Parade',
    description: 'Sanction for arriving after the 7:00 AM call time at the Foundation Day parade.',
    category: 'Sanction',
    amount: 20,
    dueDate: '2026-12-20',
    penaltyPerDay: 0,
    penaltyCap: 0,
    gcashAccount: '0900 000 0001 (Carlo Reyes)', // made up; only GCash for this one
  },
  {
    id: 6,
    title: 'Christmas Party Contribution',
    description: 'Food and venue for the department Christmas party. Exchange gift not included.',
    category: 'Event Fee',
    amount: 100,
    dueDate: '2026-12-19',
    penaltyPerDay: 0,
    penaltyCap: 0,
    // Made-up account details (not real accounts)
    gcashAccount: '0900 000 0001 (Carlo Reyes)',
    mayaAccount: '0900 000 0002 (Carlo Reyes)',
    bankAccount: 'Sample Bank · Acct 0000-1234-5678 · BSIT Student Society',
  },
];

// Each payment points to its fee through feeId (one fee has many payments).
export const payments = [
  { id: 1, feeId: 1, studentName: 'Andrea Mae Villanueva', studentId: '2024-1234', amountPaid: 150, paidDate: '2026-08-28', orNumber: 'OR-0001' },
  { id: 2, feeId: 1, studentName: 'John Carlo Dela Peña', studentId: '2023-0871', amountPaid: 150, paidDate: '2026-09-02', orNumber: 'OR-0002' },
  { id: 3, feeId: 1, studentName: 'Kristine Joy Bautista', studentId: '2025-2211', amountPaid: 100, paidDate: '2026-09-10', orNumber: 'OR-0003' },
  { id: 4, feeId: 1, studentName: 'Mark Anthony Sarmiento', studentId: '2022-0456', amountPaid: 150, paidDate: '2026-09-29', orNumber: 'OR-0004' },
  { id: 5, feeId: 2, studentName: 'Andrea Mae Villanueva', studentId: '2024-1234', amountPaid: 250, paidDate: '2026-11-03', orNumber: 'OR-0015' },
  { id: 6, feeId: 2, studentName: 'Rhea Lyn Cabahug', studentId: '2024-1577', amountPaid: 150, paidDate: '2026-11-10', orNumber: 'OR-0016' },
  { id: 7, feeId: 2, studentName: 'Jerome Lumbab', studentId: '2023-0342', amountPaid: 250, paidDate: '2026-11-14', orNumber: 'OR-0017' },
  { id: 8, feeId: 3, studentName: 'Kristine Joy Bautista', studentId: '2025-2211', amountPaid: 200, paidDate: '2026-12-01', orNumber: 'OR-0031' },
  { id: 9, feeId: 4, studentName: 'Jerome Lumbab', studentId: '2023-0342', amountPaid: 50, paidDate: '2026-11-20', orNumber: 'OR-0040' },
  { id: 10, feeId: 4, studentName: 'Princess Anne Gonzaga', studentId: '2025-3019', amountPaid: 50, paidDate: '2026-12-04', orNumber: 'OR-0041' },
  { id: 11, feeId: 6, studentName: 'Mark Anthony Sarmiento', studentId: '2022-0456', amountPaid: 100, paidDate: '2026-12-12', orNumber: 'OR-0050' },
];

// Online payment submissions from the sample member (user 2). They are claims, not money:
// the officer checks the account, then confirms or rejects. Reference numbers are made up.
export const submissions = [
  { id: 1, feeId: 3, submittedBy: 2, studentName: 'Andrea Mae Villanueva', studentId: '2024-1234', method: 'GCash', quantity: 2, amount: 900, referenceNumber: '9011 2233 4455', status: 'Pending', rejectReason: '' },
  { id: 2, feeId: 6, submittedBy: 2, studentName: 'Andrea Mae Villanueva', studentId: '2024-1234', method: 'Maya', amount: 100, referenceNumber: 'MAYA-55102', status: 'Pending', rejectReason: '' },
  { id: 3, feeId: 5, submittedBy: 2, studentName: 'Andrea Mae Villanueva', studentId: '2024-1234', method: 'GCash', amount: 10, referenceNumber: '9011 0000 1111', status: 'Rejected', rejectReason: 'The amount is ₱10.00 but the sanction is ₱20.00. Please send the rest and submit again.' },
];
