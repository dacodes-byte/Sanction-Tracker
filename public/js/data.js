// data.js — sample data for Activity 1.
// There is no server or database yet, so the pages read these arrays.
// Names and student IDs below are made up (no real student data — RA 10173).

export const ORG_NAME = 'BSIT Student Society';

export const fees = [
  {
    id: 'fee-1',
    title: 'Membership Fee — 1st Sem AY 2026–2027',
    description: 'Yearly membership fee for all BSIT students. Covers org IDs and general assembly snacks.',
    category: 'Membership Due',
    amount: 150,
    dueDate: '2026-09-30',
    penaltyPerDay: 0,
    penaltyCap: 0,
  },
  {
    id: 'fee-2',
    title: 'Intramurals 2026 Event Fee',
    description: 'Includes the department shirt and team registration for Intramurals week.',
    category: 'Event Fee',
    amount: 250,
    dueDate: '2026-11-15',
    penaltyPerDay: 5,
    penaltyCap: 50,
  },
  {
    id: 'fee-3',
    title: 'Org Polo Shirt',
    description: 'Official org polo. Sizes are collected by your block representative.',
    category: 'Uniform',
    amount: 450,
    dueDate: '2027-01-15',
    penaltyPerDay: 0,
    penaltyCap: 0,
  },
  {
    id: 'fee-4',
    title: 'Absence — General Assembly (Oct 10)',
    description: 'Sanction for members who missed the General Assembly without an excuse letter.',
    category: 'Sanction',
    amount: 50,
    dueDate: '2026-11-30',
    penaltyPerDay: 2,
    penaltyCap: 20,
  },
  {
    id: 'fee-5',
    title: 'Late — Foundation Day Parade',
    description: 'Sanction for arriving after the 7:00 AM call time at the Foundation Day parade.',
    category: 'Sanction',
    amount: 20,
    dueDate: '2026-12-20',
    penaltyPerDay: 0,
    penaltyCap: 0,
  },
  {
    id: 'fee-6',
    title: 'Christmas Party Contribution',
    description: 'Food and venue for the department Christmas party. Exchange gift not included.',
    category: 'Event Fee',
    amount: 100,
    dueDate: '2026-12-19',
    penaltyPerDay: 0,
    penaltyCap: 0,
  },
];

// Each payment points to its fee through feeId (one fee has many payments).
export const payments = [
  { id: 'pay-1', feeId: 'fee-1', studentName: 'Andrea Mae Villanueva', studentId: '2024-01234', amountPaid: 150, paidDate: '2026-08-28', orNumber: 'OR-0001' },
  { id: 'pay-2', feeId: 'fee-1', studentName: 'John Carlo Dela Peña', studentId: '2023-00871', amountPaid: 150, paidDate: '2026-09-02', orNumber: 'OR-0002' },
  { id: 'pay-3', feeId: 'fee-1', studentName: 'Kristine Joy Bautista', studentId: '2025-02211', amountPaid: 100, paidDate: '2026-09-10', orNumber: 'OR-0003' },
  { id: 'pay-4', feeId: 'fee-1', studentName: 'Mark Anthony Sarmiento', studentId: '2022-00456', amountPaid: 150, paidDate: '2026-09-29', orNumber: 'OR-0004' },
  { id: 'pay-5', feeId: 'fee-2', studentName: 'Andrea Mae Villanueva', studentId: '2024-01234', amountPaid: 250, paidDate: '2026-11-03', orNumber: 'OR-0015' },
  { id: 'pay-6', feeId: 'fee-2', studentName: 'Rhea Lyn Cabahug', studentId: '2024-01577', amountPaid: 150, paidDate: '2026-11-10', orNumber: 'OR-0016' },
  { id: 'pay-7', feeId: 'fee-2', studentName: 'Jerome Lumbab', studentId: '2023-00342', amountPaid: 250, paidDate: '2026-11-14', orNumber: 'OR-0017' },
  { id: 'pay-8', feeId: 'fee-3', studentName: 'Kristine Joy Bautista', studentId: '2025-02211', amountPaid: 200, paidDate: '2026-12-01', orNumber: 'OR-0031' },
  { id: 'pay-9', feeId: 'fee-4', studentName: 'Jerome Lumbab', studentId: '2023-00342', amountPaid: 50, paidDate: '2026-11-20', orNumber: 'OR-0040' },
  { id: 'pay-10', feeId: 'fee-4', studentName: 'Princess Anne Gonzaga', studentId: '2025-03019', amountPaid: 50, paidDate: '2026-12-04', orNumber: 'OR-0041' },
  { id: 'pay-11', feeId: 'fee-6', studentName: 'Mark Anthony Sarmiento', studentId: '2022-00456', amountPaid: 100, paidDate: '2026-12-12', orNumber: 'OR-0050' },
];
