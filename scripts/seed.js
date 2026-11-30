import nextEnv from "@next/env";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDB from "../lib/db.js";
import User from "../models/User.js";
import Category from "../models/Category.js";
import Transaction from "../models/Transaction.js";
import Budget from "../models/Budget.js";

nextEnv.loadEnvConfig(process.cwd());

const adminEmail = (process.env.ADMIN_EMAIL || "admin@example.com").trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD || "ChangeMe123!";
const demoEmail = "demo@example.com";
const demoPassword = "Demo1234!";

const categoryData = [
  { name: "Housing", type: "expense", color: "#6366f1", icon: "house" },
  { name: "Food", type: "expense", color: "#f97316", icon: "utensils" },
  { name: "Transportation", type: "expense", color: "#0ea5e9", icon: "car" },
  { name: "Utilities", type: "expense", color: "#eab308", icon: "zap" },
  { name: "Healthcare", type: "expense", color: "#ef4444", icon: "heart" },
  { name: "Entertainment", type: "expense", color: "#a855f7", icon: "sparkles" },
  { name: "Salary", type: "income", color: "#22c55e", icon: "briefcase" },
  { name: "Freelance", type: "income", color: "#14b8a6", icon: "laptop" },
];

async function seed() {
  if (adminEmail === demoEmail) {
    throw new Error("ADMIN_EMAIL must not be the demo user's email");
  }
  if (adminPassword.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters");
  }

  await connectDB();

  const [adminHash, demoHash] = await Promise.all([
    bcrypt.hash(adminPassword, 12),
    bcrypt.hash(demoPassword, 12),
  ]);

  await Promise.all([
    User.findOneAndUpdate(
      { email: adminEmail },
      { $set: { name: "Finance Admin", email: adminEmail, passwordHash: adminHash, role: "admin", active: true } },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    ),
    User.findOneAndUpdate(
      { email: demoEmail },
      { $set: { name: "Demo User", email: demoEmail, passwordHash: demoHash, role: "user", active: true } },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    ),
  ]);

  await Promise.all(categoryData.map((category) => Category.findOneAndUpdate(
    { userId: null, name: category.name },
    { $set: { ...category, userId: null, isDefault: true } },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
  )));

  const demoUser = await User.findOne({ email: demoEmail }).select("_id");
  const categories = await Category.find({ userId: null, name: { $in: categoryData.map(({ name }) => name) } }).lean();
  const categoriesByName = new Map(categories.map((category) => [category.name, category]));
  const transactionOperations = [];
  const now = new Date();

  for (let offset = 11; offset >= 0; offset -= 1) {
    const month = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const period = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
    const entries = [
      ["Salary", 5400, 1, "bank", "salary"],
      ["Freelance", offset % 3 === 0 ? 650 : 0, 25, "bank", "freelance"],
      ["Housing", 1600, 3, "bank", "housing"],
      ["Food", 620 + (offset % 4) * 25, 8, "card", "food"],
      ["Transportation", 240, 12, "card", "transport"],
      ["Utilities", 180, 17, "bank", "utilities"],
      ["Healthcare", 110, 21, "card", "healthcare"],
      ["Entertainment", 150, 26, "card", "entertainment"],
    ];

    for (const [categoryName, amount, day, paymentMode, key] of entries) {
      if (!amount) continue;
      const category = categoriesByName.get(categoryName);
      if (!category) throw new Error(`Seed category "${categoryName}" is missing`);
      const type = category.type;
      const date = new Date(month.getFullYear(), month.getMonth(), day, 12);
      const note = `Demo seed ${key} ${period}`;
      transactionOperations.push({
        updateOne: {
          filter: { userId: demoUser._id, note },
          update: { $set: { userId: demoUser._id, categoryId: category._id, amount, type, date, paymentMode, note, recurring: false, unusual: false } },
          upsert: true,
        },
      });
    }
  }
  await Transaction.bulkWrite(transactionOperations, { ordered: false });

  const thisMonth = now.getMonth() + 1;
  const thisYear = now.getFullYear();
  const demoBudgets = [
    ["Housing", 1600],
    ["Food", 800],
    ["Transportation", 400],
  ];
  await Budget.bulkWrite(demoBudgets.map(([name, amount]) => ({
    updateOne: {
      filter: { userId: demoUser._id, categoryId: categoriesByName.get(name)._id, month: thisMonth, year: thisYear },
      update: { $set: { amount } },
      upsert: true,
    },
  })), { ordered: false });

  console.log(`Seeded admin account ${adminEmail}, demo account ${demoEmail}, default categories, transactions, and budgets.`);
}

seed()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
