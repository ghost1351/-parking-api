import * as bookingsService from '../services/bookings.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseId } from '../utils/httpError.js';
import { bookingListQuerySchema } from '../validators/index.js';

export const list = asyncHandler(async (req, res) => {
  const query = bookingListQuerySchema.parse(req.query);
  res.json(await bookingsService.list(req.user, query));
});

export const getById = asyncHandler(async (req, res) => {
  res.json(await bookingsService.getById(req.user, parseId(req.params.id)));
});

export const create = asyncHandler(async (req, res) => {
  res.status(201).json(await bookingsService.create(req.user, req.body));
});

export const update = asyncHandler(async (req, res) => {
  res.json(await bookingsService.update(req.user, parseId(req.params.id), req.body));
});

export const remove = asyncHandler(async (req, res) => {
  await bookingsService.remove(parseId(req.params.id));
  res.status(200).json({ message: 'Booking deleted' });
});

export const history = asyncHandler(async (req, res) => {
  res.json(await bookingsService.history(req.user, parseId(req.params.id)));
});
