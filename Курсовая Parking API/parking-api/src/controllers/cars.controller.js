import * as carsService from '../services/cars.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseId } from '../utils/httpError.js';

export const list = asyncHandler(async (req, res) => {
  res.json(await carsService.list(req.user));
});

export const create = asyncHandler(async (req, res) => {
  res.status(201).json(await carsService.create(req.user, req.body));
});

export const update = asyncHandler(async (req, res) => {
  res.json(await carsService.update(req.user, parseId(req.params.id), req.body));
});

export const remove = asyncHandler(async (req, res) => {
  await carsService.remove(req.user, parseId(req.params.id));
  res.status(200).json({ message: 'Car deleted' });
});
