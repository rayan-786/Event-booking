const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const authService = require('../services/authService');

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const data = await authService.registerUser({ name, email, password });
  return sendSuccess(res, 201, 'User registered successfully', data);
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const data = await authService.loginUser({ email, password });
  return sendSuccess(res, 200, 'Login successful', data);
});

const me = asyncHandler(async (req, res) => {
  const user = authService.getCurrentUser(req.user);
  return sendSuccess(res, 200, 'User profile retrieved successfully', { user });
});

module.exports = { register, login, me };
