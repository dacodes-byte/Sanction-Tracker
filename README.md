# Sanction Tracker

**A Web-Based Student Organization Dues and Sanctions Management System**

<p align="center">

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Railway-purple?style=for-the-badge)](https://sanction-tracker-production.up.railway.app)
[![GitHub Repository](https://img.shields.io/badge/GitHub-Repository-black?style=for-the-badge&logo=github)](https://github.com/dacodes-byte/Sanction-Tracker)

</p>

## Project Overview

Sanction Tracker is a web-based application developed for Davao Oriental State University (DOrSU) student organizations. It provides a centralized platform for managing membership dues, event fees, uniform fees, and student sanctions.

The system allows organization officers to post fees, record payments with official receipt (OR) numbers, and review online payment submissions. Members can browse their dues and sanctions, monitor their payment status, and submit payment references for verification.

## Live Application

**Website:** https://sanction-tracker-production.up.railway.app

**GitHub Repository:** https://github.com/dacodes-byte/Sanction-Tracker

## Key Features

### Officer
- Create, edit, and delete organization fees and sanctions.
- Record student payments with OR numbers.
- Monitor payment records and collection summaries.
- Review online payment submissions.
- Confirm or reject reported payments.

### Member
- Browse available dues and sanctions.
- View payment balances and statuses.
- Check payment history.
- Submit GCash, Maya, or bank transfer payment references.
- Monitor submission status.

### System Features
- User registration and authentication.
- Role-based access for officers and members.
- Automatic balance and late-penalty calculations.
- Search and category filtering.
- Responsive, mobile-first interface.
- Input validation and error handling.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| JavaScript Architecture | ES Modules, MVC |
| Backend | Node.js, Express 5 |
| Database | SQLite, better-sqlite3 |
| Authentication | bcrypt, JSON Web Token |
| Deployment | Railway |
| Version Control | Git and GitHub |

## Database Structure

The system uses four primary relational tables:

| Table | Purpose |
|---|---|
| users | Officer and member accounts |
| fees | Organization dues, event fees, uniforms, and sanctions |
| payments | Recorded student payments and OR numbers |
| payment_submissions | Online payment reports and review statuses |

## Screenshots

Screenshots of the application will be added here to demonstrate the interface and major system functions.

Suggested screenshots:
- Home Page
- Officer Dashboard
- Member Dashboard
- Fee and Sanction Details
- Payment Recording
- Online Payment Submission
- Payment Review

## Installation Guide

### Requirements
- Node.js 22.9 or later
- npm
- Git

### Clone the repository

```bash
git clone https://github.com/dacodes-byte/Sanction-Tracker.git
cd Sanction-Tracker
```

### Install dependencies

```bash
npm install
```

### Configure environment variables

Create a `.env` file using `.env.example` as a guide.

```env
DB_FILE=data/sanction-tracker.db
JWT_SECRET=your-secure-random-secret
JWT_EXPIRES_IN=1d
```

Keep your actual `.env` file and secrets private.

### Initialize sample data (local development only)

```bash
npm run seed
```

**Warning:** The seed command resets existing users, fees, payments, and payment submissions. Only use it with a fresh or disposable local database.

### Start the application

```bash
npm start
```

Open:

`http://localhost:3000`

## Security and Data Privacy

- Passwords are hashed using bcrypt.
- JWT protects authenticated API routes.
- Database relationships use foreign key constraints.
- Parameterized SQL queries help prevent SQL injection.
- Role and ownership checks protect restricted operations.
- Environment secrets are excluded from version control.

The project follows the principles of the Philippine Data Privacy Act of 2012 (RA 10173).

## Project Information

| Item | Details |
|---|---|
| Institution | Davao Oriental State University |
| Faculty | Faculty of Computing, Engineering, and Technology |
| Course | ITPFE 1 – Web Systems and Technologies 2 |
| Section | IT 3F |
| Academic Year | 2026–2027 |
| Semester | First Semester |
| Instructor | Kaarlo Ruy P. Sasiang |

## Team Members and Contributions

| Name | Role | GitHub |
|---|---|---|
| Miqueas Vajay S. Malintad | Team Lead / Repository Owner | [@dacodes-byte](https://github.com/dacodes-byte) |
| Jian Beaver Carlos Aguelo | QA Tester | [@jianaguelo934-rgb](https://github.com/jianaguelo934-rgb) |
| Kenneth Santiago | UI/UX Reviewer | [@santiagoken922](https://github.com/santiagoken922) |
| Dave Harry Liparanon | Research & AI Log Officer | [@daveliparanon](https://github.com/daveliparanon) |
| Aira S. Esarza | Documentation Writer | [@akirasolis18-glitch](https://github.com/akirasolis18-glitch) |

## Academic Project

Developed as a group project for ITPFE 1 – Web Systems and Technologies 2.

**Sanction Tracker — Making Student Organization Finance Management Easier.**
