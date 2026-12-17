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

  try {
    await model.loadFee(feeId); // 404 from the server → error message below
    const fee = model.getFee(feeId);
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

  if (feeId) {
    try {
      await model.loadFee(feeId);
    } catch (error) {
      feeFormView.renderPageError(`This fee cannot be edited. ${error.message}`);
      return;
    }
    feeFormView.showEditMode(model.getFee(feeId));
  }

  feeFormView.addHandlerSubmit((data) => controlSaveFee(feeId, data));
};

// ===================== Log in / register =====================

const controlAuth = () => {
  authView.renderMessage('Looks good! Accounts are added in the next version (Activity 6).');
};

// ===================== Start =====================

const init = () => {
  const { page } = document.body.dataset;
  if (page === 'list') controlFeeList();
  if (page === 'detail') initDetailPage();
  if (page === 'form') initFeeFormPage();
  if (page === 'login' || page === 'register') authView.addHandlerSubmit(controlAuth);
};

init();
