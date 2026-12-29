const sendSuccess = (res, statusCode, message, data = undefined) => {
  const payload = {
    success: true,
    message,
  };
  if (data !== undefined) {
    payload.data = data;
  }
  return res.status(statusCode).json(payload);
};

const sendError = (res, statusCode, message, errors = undefined) => {
  const payload = {
    success: false,
    message,
  };
  if (errors !== undefined) {
    payload.errors = errors;
  }
  return res.status(statusCode).json(payload);
};

module.exports = { sendSuccess, sendError };
