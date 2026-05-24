import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

/**
 * User Model
 * 
 * Represents an application user with role-based access control.
 * Passwords are automatically hashed on save using bcryptjs.
 * 
 * Roles:
 *  - admin: Full access to all resources and user management
 *  - manager: Access to analytics, reports, and team data
 *  - employee: Basic analytics access, own profile only
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Exclude password from queries by default
    },
    role: {
      type: String,
      enum: {
        values: ['admin', 'manager', 'employee'],
        message: '{VALUE} is not a valid role',
      },
      default: 'employee',
    },
    department: {
      type: String,
      enum: {
        values: ['Engineering', 'Marketing', 'Sales', 'Support', 'HR', 'Finance'],
        message: '{VALUE} is not a valid department',
      },
    },
    avatar: {
      type: String,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);

/**
 * Pre-save Hook: Hash Password
 * 
 * Only hashes the password if it has been modified (or is new).
 * Uses 12 salt rounds — a reasonable balance between security and performance.
 * At 12 rounds, hashing takes ~250ms, which is imperceptible for auth
 * but makes brute-force attacks computationally expensive.
 */
userSchema.pre('save', async function (next) {
  // Skip hashing if the password field hasn't changed
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

/**
 * Instance Method: Compare Password
 * 
 * Securely compares a plaintext candidate password against the stored hash.
 * Uses bcrypt's constant-time comparison to prevent timing attacks.
 * 
 * @param {string} candidatePassword - The plaintext password to verify
 * @returns {Promise<boolean>} True if the password matches
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Transform: Remove password from JSON output
 * Even though password has select: false, this is a safety net
 * for cases where the password is explicitly selected.
 */
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);

export default User;
