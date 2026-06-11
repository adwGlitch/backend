const { body, param, validationResult } = require('express-validator');

/**
 * Helper middleware to check for validation errors and return 400 Bad Request if found
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }
  next();
};

const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').trim().isEmail().withMessage('Provide a valid email address'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  validate
];

const loginValidation = [
  body('email').trim().isEmail().withMessage('Provide a valid email address'),
  body('password').notEmpty().withMessage('Password is required'),
  validate
];

const eventValidation = [
  body('title').trim().notEmpty().withMessage('Event title is required'),
  body('description').trim().notEmpty().withMessage('Event description is required'),
  body('date')
    .trim()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Date must be in YYYY-MM-DD format'),
  body('time').trim().notEmpty().withMessage('Event time is required'),
  body('venue').trim().notEmpty().withMessage('Venue is required'),
  body('capacity')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 0 })
    .withMessage('Capacity must be a non-negative integer'),
  validate
];

const registrationValidation = [
  body('eventId').trim().notEmpty().withMessage('Event ID is required'),
  validate
];

const statusValidation = [
  param('id').trim().notEmpty().withMessage('Registration ID parameter is required'),
  body('status')
    .trim()
    .isIn(['approved', 'rejected', 'pending'])
    .withMessage('Status must be approved, rejected, or pending'),
  validate
];

module.exports = {
  registerValidation,
  loginValidation,
  eventValidation,
  registrationValidation,
  statusValidation
};
