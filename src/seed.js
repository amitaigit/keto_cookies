require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Product = require('./models/Product');

const SAMPLE_PRODUCTS = [
  {
    name: 'Keto Chocolate Chip Cookies',
    description: 'Chewy almond-flour cookies sweetened with erythritol and sugar-free dark chocolate chips.',
    price: 14.99,
    category: 'cookies',
    tags: ['keto', 'no sugar', 'gluten-free', 'low carb'],
    inStock: true,
  },
  {
    name: 'Lemon Almond Loaf Cake',
    description: 'Moist citrus loaf baked with almond flour and fresh lemon zest. Zero added sugar.',
    price: 22.0,
    category: 'cakes',
    tags: ['keto', 'no sugar', 'gluten-free', 'low carb'],
    inStock: true,
  },
  {
    name: 'Fudgy Avocado Brownies',
    description: 'Rich cocoa brownies made without refined flour or dairy.',
    price: 16.5,
    category: 'pastries',
    tags: ['no sugar', 'gluten-free', 'dairy-free', 'low carb'],
    inStock: true,
  },
  {
    name: 'Cinnamon Snickerdoodles',
    description: 'Classic soft cinnamon cookies made with coconut flour—completely nut-free.',
    price: 13.5,
    category: 'cookies',
    tags: ['no sugar', 'gluten-free', 'nut-free'],
    inStock: true,
  },
  {
    name: 'Savory Rosemary Seed Bread',
    description: 'Hearty low-carb loaf packed with flax, chia, and sunflower seeds.',
    price: 18.0,
    category: 'breads',
    tags: ['keto', 'gluten-free', 'low carb', 'dairy-free'],
    inStock: false,
  },
];

async function seedDatabase() {
  await connectDB();

  try {
    const adminName = process.env.ADMIN_NAME || 'Bakery Owner';
    const adminEmail = (process.env.ADMIN_EMAIL || 'baker@example.com').trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe123!';

    let adminUser = await User.findOne({ email: adminEmail });

    if (!adminUser) {
      const passwordHash = await User.hashPassword(adminPassword);
      adminUser = await User.create({
        name: adminName,
        email: adminEmail,
        passwordHash,
        role: 'admin',
      });
      console.log(`Created baker admin account: ${adminEmail}`);
    } else {
      console.log(`Baker admin account already exists: ${adminEmail}`);
    }

    const existingProductCount = await Product.countDocuments();
    if (existingProductCount === 0) {
      const productsWithOwner = SAMPLE_PRODUCTS.map((item) => ({
        ...item,
        createdBy: adminUser._id,
      }));
      await Product.insertMany(productsWithOwner);
      console.log(`Inserted ${productsWithOwner.length} sample baked goods.`);
    } else {
      console.log(`Database already has ${existingProductCount} product(s); skipping sample products.`);
    }
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed.');
  }
}

seedDatabase().catch((error) => {
  console.error('Seed failed:', error.message);
  process.exit(1);
});
