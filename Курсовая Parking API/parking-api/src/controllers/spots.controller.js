import * as spotsService from '../services/spots.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseId } from '../utils/httpError.js';
import { spotListQuerySchema } from '../validators/index.js';

export const list = asyncHandler(async (req, res) => {
  const query = spotListQuerySchema.parse(req.query);
  res.json(await spotsService.list(query));
});

export const getById = asyncHandler(async (req, res) => {
  res.json(await spotsService.getById(parseId(req.params.id)));
});

export const create = asyncHandler(async (req, res) => {
  res.status(201).json(await spotsService.create(req.body));
});

export const update = asyncHandler(async (req, res) => {
  res.json(await spotsService.update(parseId(req.params.id), req.body));
});

export const remove = asyncHandler(async (req, res) => {
  await spotsService.remove(parseId(req.params.id));
  res.status(200).json({ message: 'Spot deleted' });
});
