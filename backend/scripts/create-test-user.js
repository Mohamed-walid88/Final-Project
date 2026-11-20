require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const User = require("../models/User");

async function createTestUser() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from backend/.env");
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const testUser = {
    id: "2024001",
    password: "temporary-password",
    name: "Test User",
    email: "test@example.com",
    role: "student",
  };

  const user = await User.findOneAndUpdate(
    { email: testUser.email },
    testUser,
    { upsert: true, new: true, runValidators: true }
  );

  console.log("Test user created or updated:");
  console.log({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  });
}

createTestUser()
  .catch((error) => {
    console.error("Could not create test user:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
