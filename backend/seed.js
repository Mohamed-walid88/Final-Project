const mongoose = require("mongoose");
require("dotenv").config();
const User = require("./models/User");
const Club = require("./models/Club");
const Membership = require("./models/Membership");

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected to DB");

    // 1. مسح الداتا القديمة
    await User.deleteMany({});
    await Club.deleteMany({});
    await Membership.deleteMany({});

    // 2. عمل الأورجانيزر
    const organizer = await User.create({
      name: "Organizer Test",
      email: "org@test.com",
      password: "123456",
      role: "organizer",
    });

    // 3. عمل الطالب
    const student = await User.create({
      id: "2024001",
      name: "Student Test",
      email: "student@test.com",
      password: "123456",
      role: "student",
    });

    // 4. عمل كلوبات
    const clubs = await Club.create([
      { name: "Tech Club", description: "Tech stuff", category: "IT", organizer: organizer._id, isActive: true },
      { name: "Art Club", description: "Art stuff", category: "Arts", organizer: organizer._id, isActive: true },
      { name: "Inactive Club", description: "Hidden", category: "IT", organizer: organizer._id, isActive: false },
    ]);

    console.log("✅ Master Data Seeded Successfully!");
    console.log(`Club 1 ID (Tech): ${clubs[0]._id}`);
    console.log(`Club 2 ID (Art): ${clubs[1]._id}`);
    
    process.exit();
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
};

seed();