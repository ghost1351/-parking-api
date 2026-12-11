import * as usersService from '../services/users.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseId } from '../utils/httpError.js';

export const list = asyncHandler(async (req, res) => {
  res.json(await usersService.list());
});

export const setRole = asyncHandler(async (req, res) => {
  res.json(await usersService.setRole(parseId(req.params.id), req.body.role));
});
