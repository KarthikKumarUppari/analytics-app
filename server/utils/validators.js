import Joi from 'joi';

/**
 * Joi Validation Schemas
 *
 * Centralized input validation schemas. Each schema is paired
 * with the validate() middleware in middleware/validate.js.
 *
 * Why Joi over express-validator?
 *  - Declarative, composable schemas
 *  - Rich error messages out of the box
 *  - Easy to test schemas in isolation
 */

// ─── Auth Schemas ─────────────────────────────────────────────

export const registerSchema = Joi.object({
  name: Joi.string().trim().min(3).max(50).required().messages({
    'string.min': 'Name must be at least 3 characters',
    'string.max': 'Name cannot exceed 50 characters',
    'any.required': 'Name is required',
  }),
  email: Joi.string().email().lowercase().trim().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required',
  }),
  password: Joi.string().min(6).required().messages({
    'string.min': 'Password must be at least 6 characters',
    'any.required': 'Password is required',
  }),
  role: Joi.string()
    .valid('admin', 'manager', 'employee')
    .default('employee'),
  department: Joi.string()
    .valid('Engineering', 'Marketing', 'Sales', 'Support', 'HR', 'Finance')
    .optional(),
});

export const loginSchema = Joi.object({
  email: Joi.string().email().lowercase().trim().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required',
  }),
  password: Joi.string().required().messages({
    'any.required': 'Password is required',
  }),
});

// ─── Analytics Schemas ────────────────────────────────────────

export const analyticsQuerySchema = Joi.object({
  period: Joi.string()
    .valid('7d', '30d', '90d', '1y', 'all')
    .default('30d'),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().min(Joi.ref('startDate')).optional(),
  region: Joi.string()
    .valid('North America', 'Europe', 'Asia Pacific', 'Latin America', 'Middle East', 'Africa')
    .optional(),
  category: Joi.string()
    .valid('Electronics', 'Clothing', 'Food', 'Software', 'Services', 'Other')
    .optional(),
});

// ─── User Schemas ─────────────────────────────────────────────

export const updateUserSchema = Joi.object({
  name: Joi.string().trim().min(3).max(50).optional(),
  email: Joi.string().email().lowercase().trim().optional(),
  role: Joi.string().valid('admin', 'manager', 'employee').optional(),
  department: Joi.string()
    .valid('Engineering', 'Marketing', 'Sales', 'Support', 'HR', 'Finance')
    .optional(),
  isActive: Joi.boolean().optional(),
}).min(1); // At least one field must be provided

// ─── Report Schemas ───────────────────────────────────────────

export const generateReportSchema = Joi.object({
  type: Joi.string().valid('pdf', 'csv').required().messages({
    'any.required': 'Report type (pdf or csv) is required',
  }),
  title: Joi.string().trim().max(100).default('Analytics Report'),
  period: Joi.string().valid('7d', '30d', '90d', '1y', 'all').default('30d'),
  sections: Joi.array()
    .items(Joi.string().valid('revenue', 'categories', 'products', 'regions', 'kpis'))
    .default(['revenue', 'categories', 'products']),
});
