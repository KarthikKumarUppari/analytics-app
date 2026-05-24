import mongoose from 'mongoose';

/**
 * Product Model
 * 
 * Represents products in the catalog. Used for top-products analytics
 * and category-based performance breakdowns.
 * 
 * The `sales` field is a denormalized counter that gets updated when
 * transactions are created — avoids expensive COUNT queries on the
 * transactions collection for product leaderboards.
 */
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    category: {
      type: String,
      trim: true,
    },
    price: {
      type: Number,
      min: [0, 'Price cannot be negative'],
    },
    sales: {
      type: Number,
      default: 0,
      min: [0, 'Sales count cannot be negative'],
    },
    rating: {
      type: Number,
      min: [0, 'Rating cannot be less than 0'],
      max: [5, 'Rating cannot exceed 5'],
    },
    stock: {
      type: Number,
      min: [0, 'Stock cannot be negative'],
    },
    region: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

const Product = mongoose.model('Product', productSchema);

export default Product;
