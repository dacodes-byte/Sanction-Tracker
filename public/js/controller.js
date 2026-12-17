// controller.js — connects the model (data) and the views (screen).
//
// This is the ONLY file that imports both. Each page loads just this script;
// <body data-page="..."> tells it which page it is on, and only that page is set up.
//
// Flow:  user acts → view calls the handler we gave it → controller asks the model
//        to change data → controller gives the views the new data to show.
import * as model from './model.js';
import { formatPeso } from './format.js';
import { groupByStudent, summarizeStudent, summarizeCollection } from './logic.js';

import feeListView from './views/FeeListView.js';
import feeDetailView from './views/FeeDetailView.js';
import summaryView from './views/SummaryView.js';
import paymentListView from './views/PaymentListView.js';
import paymentFormView from './views/PaymentFormView.js';
import feeFormView from './views/FeeFormView.js';
import authView from './views/AuthView.js';

// ?id=fee-2 in the address bar → 'fee-2' (or null when there is none)
const getIdFromUrl = () => new URLSearchParams(window.location.search).get('id');

// ===================== Home page: fee list =====================

const controlFeeList = () => {
  try {
    feeListView.renderSpinner(); // instant with localStorage; matters once we fetch from a server
    const today = new Date();

    // Give each fee its "x of y fully paid" numbers (logic.js may throw on bad data)
    const fees = model.getFees().map((fee) => {
      const { paidCount, studentCount } = summarizeCollection(fee, model.getPaymentsForFee(fee.id), today);
      return { ...fee, paidCount, studentCount };
    });

    feeListView.render(fees);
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
    summary: { fee, ...summarizeCollection(fee, payments, today) },
    students,
  };
};

// Redraw only the parts that depend on payments. The form is NOT touched.
const refreshPayments = (fee) => {
  const { rows, summary, students } = buildPaymentData(fee);
  summaryView.update(summary);    // targeted: only changed numbers/attributes
  paymentListView.render(rows);   // the table has no inputs, so a full redraw is safe
  return students;
};

const controlAddPayment = (feeId, data) => {
  try {
    const fee = model.getFee(feeId);
    const payment = model.addPayment(feeId, data); // validates; throws on bad data or used OR number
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

const controlDeletePayment = (feeId, paymentId) => {
  try {
    model.deletePayment(paymentId);
    refreshPayments(model.getFee(feeId));
  } catch (error) {
    paymentListView.renderError(error.message);
  }
};

const controlDeleteFee = (feeId) => {
  try {
    model.deleteFee(feeId);
    window.location.assign('index.html');
  } catch (error) {
    feeDetailView.renderError(error.message);
  }
};

// The fee cannot be shown: show the message and hide the parts that need a fee
const showDetailError = (message) => {
  feeDetailView.renderError(message); // no message → the view's default "Fee not found"
  paymentListView.hide();
  paymentFormView.hide();
};

const initDetailPage = () => {
  const feeId = getIdFromUrl();
  const fee = model.getFee(feeId);

  if (!fee) {
    showDetailError();
    return;
  }

  try {
    feeDetailView.render(fee);
    refreshPayments(fee);
  } catch (error) {
    showDetailError(error.message);
    return;
  }

  // Subscribe to user actions. Arrow functions "remember" feeId for later.
  feeDetailView.addHandlerDelete(() => controlDeleteFee(feeId));
  paymentListView.addHandlerDelete((paymentId) => controlDeletePayment(feeId, paymentId));
  paymentFormView.addHandlerSubmit((data) => controlAddPayment(feeId, data));
};

// ===================== Create / edit fee page =====================

const controlSaveFee = (feeId, data) => {
  try {
    // feeId is null when creating. Both functions validate and throw on bad data.
    const fee = feeId ? model.updateFee(feeId, data) : model.addFee(data);
    window.location.assign(`fee.html?id=${encodeURIComponent(fee.id)}`);
  } catch (error) {
    feeFormView.renderError(error.message);
  }
};

const initFeeFormPage = () => {
  const feeId = getIdFromUrl();

  if (feeId) {
    const fee = model.getFee(feeId);
    if (!fee) {
      feeFormView.renderPageError('This fee was not found, so it cannot be edited.');
      return;
    }
    feeFormView.showEditMode(fee);
  }

  feeFormView.addHandlerSubmit((data) => controlSaveFee(feeId, data));
};

// ===================== Log in / register =====================

const controlAuth = () => {
  authView.renderMessage('Looks good! Accounts will work once the server is added in a later version.');
};

// ===================== Start =====================

const init = () => {
  model.loadState();

  const { page } = document.body.dataset;
  if (page === 'list') controlFeeList();
  if (page === 'detail') initDetailPage();
  if (page === 'form') initFeeFormPage();
  if (page === 'login' || page === 'register') authView.addHandlerSubmit(controlAuth);
};

init();
