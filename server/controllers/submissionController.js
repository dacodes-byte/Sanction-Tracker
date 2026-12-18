// submissionController.js — online payments that members SAY they made (GCash, Maya, bank).
//
// The app never touches money. A member submits the method, amount and reference number;
// the officer who owns the fee checks their own GCash/Maya/bank app, then:
//   Confirm → it becomes a normal recorded payment (with the OR number the officer issues)
//   Reject  → it stays in the list as Rejected, with a reason the member can read
import * as store from '../store.js';
import {
  validateSubmission,
  validateConfirmation,
  validateRejection,
  acceptedMethods,
} from '../../public/js/logic.js';
import { httpError, validateOr400, parseId } from '../httpError.js';
import { requireOwnFee } from './feeController.js';

// Find a submission (404), check the user owns its fee (403), and that it is still Pending (409)
const requirePendingOwnSubmission = async (id, user) => {
  const submission = await store.findSubmission(id);
  if (!submission) throw httpError(404, 'Submission not found.');
  await requireOwnFee(submission.feeId, user);
  if (submission.status !== 'Pending') {
    throw httpError(409, `This submission was already ${submission.status.toLowerCase()}.`);
  }
  return submission;
};

// GET /api/fees/:id/submissions → 200 [submissions] | 400 | 401 | 404
// The fee's owner sees every submission; anyone else sees only the ones they sent
// (students must not see each other's reference numbers — RA 10173).
export const getSubmissions = async (req, res, next) => {
  try {
    const fee = await store.findFee(parseId(req.params.id, 'Fee id'));
    if (!fee) throw httpError(404, 'Fee not found.');

    const submissions = fee.ownerId === req.user.id
      ? await store.findSubmissionsForFee(fee.id)
      : await store.findSubmissionsForFeeBy(fee.id, req.user.id);
    res.status(200).json(submissions);
  } catch (error) {
    next(error);
  }
};

// POST /api/fees/:id/submissions → 201 (status "Pending") | 400 | 401 | 403 not a member | 404 | 409 reference used
export const createSubmission = async (req, res, next) => {
  try {
    if (req.user.role !== 'member') throw httpError(403, 'Only members can submit online payments.');

    const fee = await store.findFee(parseId(req.params.id, 'Fee id'));
    if (!fee) throw httpError(404, 'Fee not found.');

    // The fee is needed to check the amount: it must be exactly fee amount × quantity (else 400)
    const data = validateOr400((body) => validateSubmission(body, fee), req.body);
    if (!acceptedMethods(fee).includes(data.method)) {
      throw httpError(400, `This fee does not accept ${data.method}. Choose another method.`);
    }
    if (await store.findActiveSubmissionByReference(data.referenceNumber)) {
      throw httpError(409, `Reference number ${data.referenceNumber} was already submitted.`);
    }

    const submission = await store.createSubmission(fee.id, data, req.user.id);
    res.status(201).json(submission);
  } catch (error) {
    next(error);
  }
};

// POST /api/submissions/:id/confirm  { orNumber } → 200 { submission, payment }
//   | 400 | 401 | 403 not the fee's owner | 404 | 409 already reviewed or OR number used
export const confirmSubmission = async (req, res, next) => {
  try {
    const submission = await requirePendingOwnSubmission(parseId(req.params.id, 'Submission id'), req.user);
    const { orNumber } = validateOr400(validateConfirmation, req.body);

    if (await store.findPaymentByOrNumber(orNumber)) {
      throw httpError(409, `OR number ${orNumber} is already recorded.`);
    }

    res.status(200).json(await store.confirmSubmission(submission, orNumber, req.user.id));
  } catch (error) {
    next(error);
  }
};

// POST /api/submissions/:id/reject  { reason } → 200 submission
//   | 400 | 401 | 403 not the fee's owner | 404 | 409 already reviewed
export const rejectSubmission = async (req, res, next) => {
  try {
    const submission = await requirePendingOwnSubmission(parseId(req.params.id, 'Submission id'), req.user);
    const { reason } = validateOr400(validateRejection, req.body);
    res.status(200).json(await store.rejectSubmission(submission.id, reason, req.user.id));
  } catch (error) {
    next(error);
  }
};
