// controller.js — connects the model (data) and the views (screen).
//
// This is the ONLY file that imports both. Each page loads just this script;
// <body data-page="..."> tells it which page it is on, and only that page is set up.
//
// Flow:  user acts → view calls the handler we gave it → controller asks the model
//        to change data → controller gives the views the new data to show.
//
// Activity 5: the model talks to the server, so its load/change functions are async.
// The controller awaits them; nothing else about the flow changed.
//
// Activity 6: every page first asks the model who is logged in, and the controller
// shows or hides officer-only parts. The SERVER is what really protects the data (401/403);
// hiding buttons just keeps the screen honest.
import * as model from './model.js';
import { formatPeso } from './format.js';
import {
  groupByStudent, summarizeStudent, summarizeCollection, acceptedMethods, ACCOUNT_FIELDS,
  getFeeDueStatus, daysUntilDue, summarizeFees,
} from './logic.js';

import feeListView from './views/FeeListView.js';
import feeDetailView from './views/FeeDetailView.js';
import summaryView from './views/SummaryView.js';
import paymentListView from './views/PaymentListView.js';
import paymentFormView from './views/PaymentFormView.js';
import feeFormView from './views/FeeFormView.js';
import authView from './views/AuthView.js';
import navView from './views/NavView.js';
import heroView from './views/HeroView.js';
import howItWorksView from './views/HowItWorksView.js';
import homeSummaryView from './views/HomeSummaryView.js';
import accountDetailsView from './views/AccountDetailsView.js';
import submissionFormView from './views/SubmissionFormView.js';
import submissionListView from './views/SubmissionListView.js';
import submissionReviewView from './views/SubmissionReviewView.js';

// ?id=2 in the address bar → '2' (or null when there is none)
const getIdFromUrl = () => new URLSearchParams(window.location.search).get('id');

// ===================== Home page: fee list =====================

const controlFeeList = async () => {
  try {
    feeListView.renderSpinner(); // shown while the server answers
    await model.loadFees();
    const today = new Date();

    // Give each fee its "x of y fully paid" numbers (logic.js may throw on bad data)
    const fees = model.getFees().map((fee) => {
      const { paidCount, studentCount } = summarizeCollection(fee, model.getPaymentsForFee(fee.id), today);
      // Due status badge and "in 3 days" for the card
      return {
        ...fee, paidCount, studentCount,
        dueStatus: getFeeDueStatus(fee.dueDate, today),
        daysLeft: daysUntilDue(fee.dueDate, today),
      };
    });

    // Summary cards: only for logged-in users
    const user = model.getCurrentUser();
    if (user) {
      homeSummaryView.render({
        name: user.name,
        isOfficer: user.role === 'officer',
        ...summarizeFees(fees, today, user.id),
      });
      homeSummaryView.show();
    }

    // Only officers get the "Post the first fee" button when there are no fees
    feeListView.render({ fees, canPost: model.getCurrentUser()?.role === 'officer' });
  } catch (error) {
    feeListView.renderError(error.message);
  }
};

// ===================== Fee detail page =====================

// Work out everything the payment table and summary need for one fee
const buildPaymentData = (fee) => {
  const today = new Date();
  const payments = model.getPaymentsForFee(fee.id);

  // One summary per student, because a student may pay in parts
  const students = {};
  Object.entries(groupByStudent(payments)).forEach(([studentId, list]) => {
    students[studentId] = summarizeStudent(fee, list, today);
  });

  return {
    rows: payments.map((payment) => ({ ...payment, student: students[payment.studentId] })),
    summary: {
      fee,
      ...summarizeCollection(fee, payments, today),
      // Same badge and "in 3 days" as the home page cards
      dueStatus: getFeeDueStatus(fee.dueDate, today),
      daysLeft: daysUntilDue(fee.dueDate, today),
    },
    students,
  };
};

// Redraw only the parts that depend on payments. The form is NOT touched.
const refreshPayments = (fee) => {
  const { rows, summary, students } = buildPaymentData(fee);
  summaryView.update(summary); // targeted: only changed numbers/attributes
  // The table has no inputs, so a full redraw is safe. Delete buttons only for the owner.
  paymentListView.render({ payments: rows, canEdit: model.canChangeFee(fee) });
  return students;
};

const controlAddPayment = async (feeId, data) => {
  try {
    const fee = model.getFee(feeId);
    const payment = await model.addPayment(feeId, data); // throws on bad data or a used OR number
    const students = refreshPayments(fee);
    const { balance, status } = students[payment.studentId];

    paymentFormView.reset();
    paymentFormView.renderMessage(
      `Recorded ${formatPeso(payment.amountPaid)} from ${payment.studentName} (OR ${payment.orNumber}). ` +
        `Balance now ${formatPeso(balance)} · ${status}.`,
    );
  } catch (error) {
    // Only the status line changes, so everything the officer typed is still there to fix
    paymentFormView.renderError(error.message);
  }
};

const controlDeletePayment = async (feeId, paymentId) => {
  try {
    await model.deletePayment(paymentId);
    refreshPayments(model.getFee(feeId));
  } catch (error) {
    paymentListView.renderError(error.message);
  }
};

const controlDeleteFee = async (feeId) => {
  try {
    await model.deleteFee(feeId);
    window.location.assign('index.html');
  } catch (error) {
    feeDetailView.renderError(error.message);
  }
};

// ----- Online payments (manual verification) -----

// Member: send "I paid ₱X by GCash, reference Y". It starts as Pending.
const controlSubmitOnline = async (feeId, data) => {
  try {
    const submission = await model.submitOnlinePayment(feeId, data); // 409 if the reference was used
    submissionListView.render(model.getSubmissions()); // no inputs in the list → full redraw is fine
    submissionFormView.clearPaymentFields();
    submissionFormView.renderMessage(
      `Sent! ${formatPeso(submission.amount)} by ${submission.method} is now Pending until the officer checks it.`,
    );
  } catch (error) {
    submissionFormView.renderError(error.message); // typed values stay in the form
  }
};

// Owner: Confirm (→ a recorded payment) or Reject (with a reason)
const controlReview = async (fee, submissionId, action, data) => {
  try {
    if (action === 'confirm') {
      const { submission } = await model.confirmSubmission(submissionId, data);
      submissionReviewView.replaceRow(submission);
      refreshPayments(fee); // the new payment appears in the table and the summary
    } else {
      submissionReviewView.replaceRow(await model.rejectSubmission(submissionId, data));
    }
  } catch (error) {
    submissionReviewView.renderRowError(submissionId, error.message);
  }
};

const initOnlinePayments = async (fee, canEdit) => {
  const user = model.getCurrentUser();

  try {
    // The fee's owner checks submissions; they do not pay their own fee online
    if (canEdit) {
      await model.loadSubmissions(fee.id);
      submissionReviewView.render(model.getSubmissions());
      submissionReviewView.show();
      submissionReviewView.addHandlerReview((id, action, data) => controlReview(fee, id, action, data));
      return;
    }

    // Everyone else: show where to pay, if the officer filled in any account details
    const methods = acceptedMethods(fee);
    if (methods.length === 0) return; // paid in person only → the section stays hidden
    accountDetailsView.render(methods.map((method) => ({ method, details: fee[ACCOUNT_FIELDS[method]] })));
    accountDetailsView.showSection();

    if (user?.role !== 'member') {
      submissionFormView.renderPageMessage(
        user ? 'Only members can submit online payments.' : 'Log in as a member to submit your online payment.',
      );
      return;
    }

    submissionFormView.setFee({ methods, studentName: user.name, feeAmount: fee.amount, allowQuantity: fee.allowQuantity });
    submissionFormView.addHandlerSubmit((data) => controlSubmitOnline(fee.id, data));
    await model.loadSubmissions(fee.id);
    submissionListView.render(model.getSubmissions());
  } catch (error) {
    // e.g. the server is down: say so where the list would be
    (canEdit ? submissionReviewView : submissionListView).renderError(error.message);
  }
};

// The fee cannot be shown: show the message and hide the parts that need a fee
const showDetailError = (message) => {
  feeDetailView.renderError(message); // no message → the view's default "Fee not found"
  paymentListView.hide();
  paymentFormView.hide();
};

const initDetailPage = async () => {
  const feeId = getIdFromUrl();

  if (!feeId) {
    showDetailError(); // no ?id= at all → the view's default "Fee not found"
    return;
  }

  let canEdit;
  try {
    await model.loadFee(feeId); // 404 from the server → error message below
    const fee = model.getFee(feeId);
    canEdit = model.canChangeFee(fee); // only the officer who posted it
    feeDetailView.render({ ...fee, canEdit });
    refreshPayments(fee);
  } catch (error) {
    showDetailError(error.message);
    return;
  }

  initOnlinePayments(model.getFee(feeId), canEdit); // runs on its own; it catches its own errors

  if (!canEdit) {
    // Members and visitors cannot record payments; they can only submit online ones for checking
    paymentFormView.renderPageMessage(
      model.getCurrentUser()
        ? 'Only the officer who posted this fee can record payments for it.'
        : 'Officers: log in to record payments for your fees.',
    );
    return;
  }

  // Subscribe to user actions. Arrow functions "remember" feeId for later.
  feeDetailView.addHandlerDelete(() => controlDeleteFee(feeId));
  paymentListView.addHandlerDelete((paymentId) => controlDeletePayment(feeId, paymentId));
  paymentFormView.addHandlerSubmit((data) => controlAddPayment(feeId, data));
};

// ===================== Create / edit fee page =====================

const controlSaveFee = async (feeId, data) => {
  try {
    // feeId is null when creating. Both functions validate and throw on bad data.
    const fee = feeId ? await model.updateFee(feeId, data) : await model.addFee(data);
    window.location.assign(`fee.html?id=${encodeURIComponent(fee.id)}`);
  } catch (error) {
    feeFormView.renderError(error.message);
  }
};

const initFeeFormPage = async () => {
  const feeId = getIdFromUrl();
  const user = model.getCurrentUser();

  // Only logged-in officers may post fees (the server answers 401/403 otherwise)
  if (!user) {
    feeFormView.renderPageMessage('Please log in as an officer to post or edit fees.');
    return;
  }
  if (user.role !== 'officer') {
    feeFormView.renderPageMessage('Only officers can post or edit fees.');
    return;
  }

  if (feeId) {
    try {
      await model.loadFee(feeId);
    } catch (error) {
      feeFormView.renderPageError(`This fee cannot be edited. ${error.message}`);
      return;
    }
    const fee = model.getFee(feeId);
    if (!model.canChangeFee(fee)) {
      feeFormView.renderPageMessage('Only the officer who posted this fee can edit it.');
      return;
    }
    feeFormView.showEditMode(fee);
  }

  feeFormView.enableQuantityToggle();
  feeFormView.addHandlerSubmit((data) => controlSaveFee(feeId, data));
};

// ===================== Log in / register / log out =====================

// login and register both save the token in the model, then go to the fee list
const controlAuth = async (data) => {
  try {
    const isRegister = document.body.dataset.page === 'register';
    if (isRegister) await model.register(data);
    else await model.login(data);
    window.location.assign('index.html');
  } catch (error) {
    // e.g. "Wrong email or password." — the typed email stays in the box
    authView.renderError(error.message);
  }
};

const controlLogout = () => {
  model.logout();
  window.location.assign('index.html');
};

// ===================== Start =====================

const init = async () => {
  // Who is logged in? Decides the menu and which buttons each page shows.
  await model.loadCurrentUser();
  navView.render(model.getCurrentUser());
  navView.addHandlerLogout(controlLogout);

  const { page } = document.body.dataset;
  if (page === 'list') {
    const user = model.getCurrentUser();
    heroView.render(user); // visitor: Log in / Create account; member: View my dues; officer: Post a new fee
    if (user) howItWorksView.hide(); // the steps are for first-time visitors
    controlFeeList();
  }
  if (page === 'detail') initDetailPage();
  if (page === 'form') initFeeFormPage();
  if (page === 'login' || page === 'register') authView.addHandlerSubmit(controlAuth);
};

init();
