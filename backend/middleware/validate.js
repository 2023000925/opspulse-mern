const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

/**
 * Ensures the specified route parameter is a valid MongoDB ObjectId.
 */
const validateObjectId = (paramName = 'id') => (req, _res, next) => {
  const value = req.params[paramName];
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return next(new AppError(`Invalid ${paramName} identifier.`, 400));
  }
  return next();
};

module.exports = { validateObjectId };
