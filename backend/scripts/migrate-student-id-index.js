require("dotenv").config({
  path: require("path").join(__dirname, "..", ".env"),
});

const mongoose = require("mongoose");

// Let this script explicitly replace the old full unique index without racing
// Mongoose's automatic index creation during connection startup.
mongoose.set("autoIndex", false);

const User = require("../models/User");

async function migrateStudentIdIndex() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from backend/.env");
  }

  await mongoose.connect(process.env.MONGODB_URI);

  let indexes = [];
  try {
    indexes = await User.collection.listIndexes().toArray();
  } catch (error) {
    if (error.code !== 26) throw error; // The User collection does not exist yet.
  }

  for (const index of indexes) {
    const isStudentIdIndex = index.key?.id === 1 && Object.keys(index.key).length === 1;
    if (isStudentIdIndex && index.unique && !index.partialFilterExpression) {
      await User.collection.dropIndex(index.name);
      console.log(`Dropped legacy index: ${index.name}`);
    }
  }

  await User.createIndexes();
  console.log("Student ID/email indexes are synchronized.");
}

migrateStudentIdIndex()
  .catch((error) => {
    console.error("Could not migrate the student ID index:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });