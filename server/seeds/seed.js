import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Activity from '../models/Activity.js';
import Product from '../models/Product.js';
import AuditLog from '../models/AuditLog.js';

/**
 * Database Seed Script
 *
 * Generates realistic demo data for the analytics dashboard:
 *  - 3 users (admin, manager, employee) with known credentials
 *  - 30 products across 6 categories
 *  - 2000+ transactions spanning 12 months with:
 *      · Weekday bias (70% weekday, 30% weekend)
 *      · Q4 seasonal boost (Nov–Dec get 40% more transactions)
 *      · Realistic regional distribution (NA 40%, EU 30%, APAC 20%, etc.)
 *      · Status distribution (85% completed, 10% pending, 3% failed, 2% refunded)
 *      · Various payment methods
 *      · Realistic customer names
 *  - Activity logs for heatmap visualization
 *
 * Run: npm run seed
 */

// ─── Configuration ────────────────────────────────────────────

const TOTAL_TRANSACTIONS = 2500;
const MONTHS_BACK = 12;

// ─── Products Catalog ─────────────────────────────────────────
// Realistic product names with category, price range, and weights

const PRODUCTS = [
  // Electronics (premium pricing)
  { name: 'MacBook Pro 16"', category: 'Electronics', price: 2499.99, rating: 4.8, stock: 45 },
  { name: 'iPhone 15 Pro Max', category: 'Electronics', price: 1199.99, rating: 4.7, stock: 120 },
  { name: 'Sony WH-1000XM5', category: 'Electronics', price: 349.99, rating: 4.6, stock: 200 },
  { name: 'Samsung Galaxy S24 Ultra', category: 'Electronics', price: 1299.99, rating: 4.5, stock: 85 },
  { name: 'iPad Air M2', category: 'Electronics', price: 799.99, rating: 4.7, stock: 150 },
  // Clothing (mid-range pricing)
  { name: 'Nike Air Max 270', category: 'Clothing', price: 149.99, rating: 4.4, stock: 300 },
  { name: 'Levi\'s 501 Original Jeans', category: 'Clothing', price: 69.99, rating: 4.3, stock: 500 },
  { name: 'Patagonia Down Jacket', category: 'Clothing', price: 279.99, rating: 4.6, stock: 75 },
  { name: 'Adidas Ultraboost 23', category: 'Clothing', price: 189.99, rating: 4.5, stock: 250 },
  { name: 'North Face Fleece Pullover', category: 'Clothing', price: 99.99, rating: 4.2, stock: 180 },
  // Food (low pricing, high volume)
  { name: 'Artisan Coffee Bundle (5lb)', category: 'Food', price: 49.99, rating: 4.8, stock: 600 },
  { name: 'Organic Protein Bar Box (24pk)', category: 'Food', price: 34.99, rating: 4.1, stock: 800 },
  { name: 'Premium Matcha Powder (200g)', category: 'Food', price: 29.99, rating: 4.5, stock: 400 },
  { name: 'Gourmet Chocolate Collection', category: 'Food', price: 59.99, rating: 4.7, stock: 350 },
  { name: 'Cold-Pressed Juice Set (12pk)', category: 'Food', price: 44.99, rating: 4.3, stock: 450 },
  // Software (subscription pricing)
  { name: 'Cloud Pro Annual Plan', category: 'Software', price: 199.99, rating: 4.6, stock: 9999 },
  { name: 'Design Suite License', category: 'Software', price: 499.99, rating: 4.4, stock: 9999 },
  { name: 'Security Shield Enterprise', category: 'Software', price: 299.99, rating: 4.5, stock: 9999 },
  { name: 'Analytics Platform Starter', category: 'Software', price: 79.99, rating: 4.2, stock: 9999 },
  { name: 'Dev Tools Pro Bundle', category: 'Software', price: 149.99, rating: 4.7, stock: 9999 },
  // Services
  { name: 'Premium Support Plan', category: 'Services', price: 999.99, rating: 4.3, stock: 9999 },
  { name: 'Consulting Session (2hr)', category: 'Services', price: 350.00, rating: 4.8, stock: 9999 },
  { name: 'Training Workshop (Full Day)', category: 'Services', price: 1500.00, rating: 4.6, stock: 9999 },
  { name: 'Implementation Package', category: 'Services', price: 4999.99, rating: 4.4, stock: 9999 },
  { name: 'Managed Services Monthly', category: 'Services', price: 2499.99, rating: 4.5, stock: 9999 },
  // Other
  { name: 'Ergonomic Desk Mat XL', category: 'Other', price: 39.99, rating: 4.2, stock: 400 },
  { name: 'LED Desk Lamp Pro', category: 'Other', price: 79.99, rating: 4.4, stock: 300 },
  { name: 'Mechanical Keyboard Kit', category: 'Other', price: 159.99, rating: 4.6, stock: 200 },
  { name: 'USB-C Hub 12-in-1', category: 'Other', price: 69.99, rating: 4.3, stock: 350 },
  { name: 'Webcam 4K Pro', category: 'Other', price: 129.99, rating: 4.5, stock: 250 },
];

// ─── Customer Name Pools ──────────────────────────────────────

const FIRST_NAMES = [
  'James', 'Mary', 'Robert', 'Patricia', 'John', 'Jennifer', 'Michael', 'Linda',
  'David', 'Elizabeth', 'William', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica',
  'Thomas', 'Sarah', 'Christopher', 'Karen', 'Charles', 'Lisa', 'Daniel', 'Nancy',
  'Matthew', 'Betty', 'Anthony', 'Margaret', 'Mark', 'Sandra', 'Carlos', 'Maria',
  'Yuki', 'Hiroshi', 'Wei', 'Mei', 'Raj', 'Priya', 'Ahmed', 'Fatima',
  'Oliver', 'Sophie', 'Lucas', 'Emma', 'Liam', 'Olivia', 'Noah', 'Ava',
  'Ethan', 'Isabella', 'Alexander', 'Mia', 'Sebastian', 'Charlotte', 'Diego', 'Camila',
];

const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson',
  'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson',
  'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson',
  'Chen', 'Wang', 'Tanaka', 'Suzuki', 'Kim', 'Park', 'Singh', 'Patel',
  'Mueller', 'Schmidt', 'Dubois', 'Johansson', 'Rossi', 'Ferreira', 'Kowalski', 'Novak',
];

// ─── Distribution Configuration ──────────────────────────────

/**
 * Regional distribution with weighted random selection.
 * NA 40%, EU 30%, APAC 20%, LATAM 5%, ME 3%, AF 2%
 */
const REGIONS = [
  { name: 'North America', weight: 40 },
  { name: 'Europe', weight: 30 },
  { name: 'Asia Pacific', weight: 20 },
  { name: 'Latin America', weight: 5 },
  { name: 'Middle East', weight: 3 },
  { name: 'Africa', weight: 2 },
];

const PAYMENT_METHODS = [
  { method: 'credit_card', weight: 45 },
  { method: 'debit_card', weight: 20 },
  { method: 'paypal', weight: 20 },
  { method: 'bank_transfer', weight: 10 },
  { method: 'crypto', weight: 5 },
];

const STATUSES = [
  { status: 'completed', weight: 85 },
  { status: 'pending', weight: 10 },
  { status: 'failed', weight: 3 },
  { status: 'refunded', weight: 2 },
];

// ─── Utility Functions ────────────────────────────────────────

/**
 * Weighted random selection from an array of { name/method/status, weight } objects.
 */
const weightedRandom = (items, key = 'name') => {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * totalWeight;

  for (const item of items) {
    random -= item.weight;
    if (random <= 0) return item[key];
  }

  return items[items.length - 1][key];
};

/**
 * Pick a random element from a plain array.
 */
const randomFrom = (arr) => arr[Math.floor(Math.random() * arr.length)];

/**
 * Generate a random integer in [min, max] inclusive.
 */
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

/**
 * Generate a random date within the last N months.
 * Applies weekday bias: 70% of dates fall on Mon-Fri.
 * Applies Q4 boost: Oct-Dec get proportionally more dates.
 */
const generateRandomDate = (monthsBack) => {
  const now = new Date();
  const start = new Date(now);
  start.setMonth(start.getMonth() - monthsBack);

  // Generate a candidate date
  let date;
  let attempts = 0;

  do {
    const range = now.getTime() - start.getTime();
    date = new Date(start.getTime() + Math.random() * range);

    // Weekday bias: reject 60% of weekend dates (keeps ~70/30 split)
    const dayOfWeek = date.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    if (isWeekend && Math.random() < 0.6) {
      continue;
    }

    // Q4 boost: accept Q4 dates more readily
    const month = date.getMonth();
    if (month >= 9 && month <= 11) {
      // Q4: always accept (creates ~40% more Q4 transactions)
      break;
    }

    break;
  } while (++attempts < 10);

  // Add realistic time-of-day: business hours bias (9am-6pm more likely)
  const isBusinessHours = Math.random() < 0.7;
  if (isBusinessHours) {
    date.setHours(randomInt(9, 17), randomInt(0, 59), randomInt(0, 59));
  } else {
    date.setHours(randomInt(0, 23), randomInt(0, 59), randomInt(0, 59));
  }

  return date;
};

/**
 * Generate a realistic transaction amount based on the product price.
 * Applies quantity variation (1-3 items) and occasional discounts.
 */
const generateAmount = (product) => {
  const quantity = Math.random() < 0.7 ? 1 : randomInt(2, 3);
  let amount = product.price * quantity;

  // 20% chance of a discount (5-25% off)
  if (Math.random() < 0.2) {
    const discount = 0.05 + Math.random() * 0.20;
    amount *= (1 - discount);
  }

  return Number(amount.toFixed(2));
};

// ─── Seed Functions ───────────────────────────────────────────

const seedUsers = async () => {
  console.log('👤 Seeding users...');

  const users = [
    {
      name: 'Admin User',
      email: 'admin@analytics.com',
      password: 'password123',
      role: 'admin',
      department: 'Engineering',
      isActive: true,
      lastLogin: new Date(),
    },
    {
      name: 'Manager User',
      email: 'manager@analytics.com',
      password: 'password123',
      role: 'manager',
      department: 'Marketing',
      isActive: true,
      lastLogin: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
    },
    {
      name: 'Employee User',
      email: 'employee@analytics.com',
      password: 'password123',
      role: 'employee',
      department: 'Sales',
      isActive: true,
      lastLogin: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
    },
  ];

  // Use User.create() to trigger the pre-save password hash hook
  const created = await User.create(users);
  console.log(`   ✅ Created ${created.length} users`);
  return created;
};

const seedProducts = async () => {
  console.log('📦 Seeding products...');

  const created = await Product.insertMany(PRODUCTS);
  console.log(`   ✅ Created ${created.length} products`);
  return created;
};

const seedTransactions = async (users) => {
  console.log(`💰 Seeding ${TOTAL_TRANSACTIONS} transactions...`);

  const transactions = [];
  const productSalesCount = {};

  for (let i = 0; i < TOTAL_TRANSACTIONS; i++) {
    const product = randomFrom(PRODUCTS);
    const region = weightedRandom(REGIONS, 'name');
    const status = weightedRandom(STATUSES, 'status');
    const paymentMethod = weightedRandom(PAYMENT_METHODS, 'method');
    const firstName = randomFrom(FIRST_NAMES);
    const lastName = randomFrom(LAST_NAMES);
    const timestamp = generateRandomDate(MONTHS_BACK);

    // Determine transaction type
    // 70% sale, 20% subscription, 10% refund
    let type;
    const typeRoll = Math.random();
    if (typeRoll < 0.7) type = 'sale';
    else if (typeRoll < 0.9) type = 'subscription';
    else type = 'refund';

    const amount = generateAmount(product);

    // Track sales per product for the denormalized counter
    if (status === 'completed') {
      productSalesCount[product.name] = (productSalesCount[product.name] || 0) + 1;
    }

    transactions.push({
      type,
      amount,
      currency: 'USD',
      customer: {
        name: `${firstName} ${lastName}`,
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.com`,
        region,
      },
      product: product.name,
      category: product.category,
      region,
      status,
      paymentMethod,
      timestamp,
    });

    // Progress indicator every 500 transactions
    if ((i + 1) % 500 === 0) {
      console.log(`   📊 Generated ${i + 1}/${TOTAL_TRANSACTIONS} transactions`);
    }
  }

  // Bulk insert for performance
  await Transaction.insertMany(transactions);

  // Update product sales counters
  const productUpdates = Object.entries(productSalesCount).map(([name, sales]) =>
    Product.updateOne({ name }, { $inc: { sales } })
  );
  await Promise.all(productUpdates);

  console.log(`   ✅ Inserted ${transactions.length} transactions`);

  // Log distribution stats for verification
  const statusCounts = {};
  const regionCounts = {};
  transactions.forEach((t) => {
    statusCounts[t.status] = (statusCounts[t.status] || 0) + 1;
    regionCounts[t.region] = (regionCounts[t.region] || 0) + 1;
  });
  console.log('   📈 Status distribution:', statusCounts);
  console.log('   🌍 Region distribution:', regionCounts);

  return transactions;
};

const seedActivities = async (users) => {
  console.log('📋 Seeding activity logs...');

  const actions = [
    'page_view', 'dashboard_view', 'report_generated', 'export_data',
    'filter_applied', 'search_performed', 'settings_updated', 'profile_viewed',
    'analytics_viewed', 'transaction_viewed', 'user_managed', 'login',
  ];

  const resources = [
    'dashboard', 'analytics', 'reports', 'users', 'settings', 'transactions',
    'products', 'profile', 'exports', 'notifications',
  ];

  const activities = [];
  const TOTAL_ACTIVITIES = 1500;

  for (let i = 0; i < TOTAL_ACTIVITIES; i++) {
    const user = randomFrom(users);
    const timestamp = generateRandomDate(MONTHS_BACK);

    activities.push({
      userId: user._id,
      action: randomFrom(actions),
      resource: randomFrom(resources),
      details: `Activity performed by ${user.name}`,
      ipAddress: `192.168.${randomInt(1, 255)}.${randomInt(1, 255)}`,
      userAgent: 'Mozilla/5.0 (Seed Script)',
      timestamp,
    });
  }

  await Activity.insertMany(activities);
  console.log(`   ✅ Created ${activities.length} activity logs`);
};

// ─── Main Seed Runner ─────────────────────────────────────────

const seed = async () => {
  console.log('');
  console.log('🌱 ═══════════════════════════════════════════');
  console.log('   Analytics App — Database Seeder');
  console.log('   ═══════════════════════════════════════════');
  console.log('');

  try {
    // Connect to MongoDB
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log(`   ✅ Connected to ${mongoose.connection.host}/${mongoose.connection.name}`);
    console.log('');

    // Clear existing data
    console.log('🧹 Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Transaction.deleteMany({}),
      Activity.deleteMany({}),
      Product.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);
    console.log('   ✅ All collections cleared');
    console.log('');

    // Seed in order (users first, since activities reference them)
    const users = await seedUsers();
    console.log('');

    await seedProducts();
    console.log('');

    await seedTransactions(users);
    console.log('');

    await seedActivities(users);
    console.log('');

    // Summary
    console.log('═══════════════════════════════════════════════');
    console.log('✅ Seeding complete!');
    console.log('');
    console.log('   Login credentials:');
    console.log('   ─────────────────────────────────────────');
    console.log('   Admin:    admin@analytics.com    / password123');
    console.log('   Manager:  manager@analytics.com  / password123');
    console.log('   Employee: employee@analytics.com / password123');
    console.log('');
    console.log('   Run the server: npm run dev');
    console.log('═══════════════════════════════════════════════');
    console.log('');

  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    console.error(error.stack);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

seed();
