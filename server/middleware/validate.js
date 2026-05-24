/**
 * Joi Validation Middleware Factory
 *
 * Returns a middleware that validates request data against a Joi schema.
 *
 * For GET requests, validates req.query (URL query parameters).
 * For POST/PUT/PATCH, validates req.body (request payload).
 *
 * On validation failure, returns 400 with an array of human-readable
 * error messages extracted from Joi's validation details.
 *
 * Options:
 *  - abortEarly: false → collect ALL errors, not just the first one
 *  - stripUnknown: true → silently remove fields not in the schema
 *
 * @param {Joi.Schema} schema - Joi validation schema
 * @returns {Function} Express middleware
 */
const validate = (schema) => {
  return (req, res, next) => {
    // Determine the data source based on HTTP method
    const isGetRequest = req.method === 'GET';
    const dataToValidate = isGetRequest ? req.query : req.body;

    const { error, value } = schema.validate(dataToValidate, {
      abortEarly: false,   // Report all errors, not just the first
      stripUnknown: true,  // Remove unrecognized fields
      convert: true,       // Coerce types (e.g. string "5" → number 5)
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message.replace(/['"]/g, ''),
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
    }

    // Replace raw data with the validated (and stripped) value
    if (isGetRequest) {
      req.query = value;
    } else {
      req.body = value;
    }

    next();
  };
};

export default validate;
