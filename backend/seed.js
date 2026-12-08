require("dotenv").config();

const mongoose = require("mongoose");
const User = require("./models/User");
const Club = require("./models/Club");
const Event = require("./models/Event");
const { deleteUploadedImage } = require("./utils/imageStorage");

const organizerData = {
  name: "Temporary Image Organizer",
  email: "temp-image-organizer@example.com",
  password: "TempPass123!",
  role: "organizer",
};

const studentData = {
  id: "TEMP-IMAGE-STUDENT-20261208",
  name: "Temporary Image Student",
  email: "temp-image-student@example.com",
  password: "TempPass123!",
  role: "student",
};

const clubData = {
  name: "Temporary Image Test Club",
  description: "Temporary test data for image uploads",
  category: "IT",
};

const eventTitle = "Temporary Image Test Event";

async function getOrCreateUser(data) {
  const existing = await User.findOne({ email: data.email });

  if (existing) {
    if (existing.role !== data.role) {
      throw new Error(
        `${data.email} already exists with role "${existing.role}", expected "${data.role}"`
      );
    }
    return existing;
  }

  if (data.id && (await User.exists({ id: data.id }))) {
    throw new Error(`Student ID ${data.id} is already in use`);
  }

  return User.create(data);
}

async function seedTestData() {
  const organizer = await getOrCreateUser(organizerData);
  const student = await getOrCreateUser(studentData);

  let club = await Club.findOne({
    name: clubData.name,
    organizer: organizer._id,
  });

  if (!club) {
    club = await Club.create({
      ...clubData,
      organizer: organizer._id,
      isActive: true,
    });
  }

  let event = await Event.findOne({
    title: eventTitle,
    organizer: organizer._id,
  });

  if (!event) {
    const date = new Date();
    date.setDate(date.getDate() + 30);
    date.setHours(12, 0, 0, 0);

    event = await Event.create({
      title: eventTitle,
      description: "Temporary test data for image uploads",
      category: "Workshop",
      instructorName: organizer.name,
      date,
      startTime: "10:00",
      endTime: "12:00",
      location: "Test Room",
      capacity: 10,
      status: "draft",
      organizer: organizer._id,
      club: club._id,
    });
  }

  console.log("Temporary test data is ready.");
  console.log(`Organizer: ${organizerData.email} / ${organizerData.password}`);
  console.log(`Student:   ${studentData.email} / ${studentData.password}`);
  console.log(`Club ID:   ${club._id}`);
  console.log(`Event ID:  ${event._id}`);
}

async function cleanTestData() {
  const organizer = await User.findOne({ email: organizerData.email });
  const student = await User.findOne({ email: studentData.email });

  let deletedEvents = 0;
  let deletedClubs = 0;

  if (organizer) {
    const event = await Event.findOne({
      title: eventTitle,
      organizer: organizer._id,
    });

    if (event) {
      await deleteUploadedImage(event.poster);
      const result = await Event.deleteOne({
        _id: event._id,
        organizer: organizer._id,
      });
      deletedEvents = result.deletedCount;
    }

    const club = await Club.findOne({
      name: clubData.name,
      organizer: organizer._id,
    });

    if (club) {
      await deleteUploadedImage(club.logo);
      const result = await Club.deleteOne({
        _id: club._id,
        organizer: organizer._id,
      });
      deletedClubs = result.deletedCount;
    }

    await deleteUploadedImage(organizer.avatar);
    await User.deleteOne({ _id: organizer._id });
  }

  if (student) {
    await deleteUploadedImage(student.avatar);
    await User.deleteOne({ _id: student._id });
  }

  console.log(
    `Cleanup complete. Deleted ${deletedEvents} test event(s), ${deletedClubs} test club(s), and the matching temporary users if they existed.`
  );
}

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from backend/.env");
  }

  await mongoose.connect(process.env.MONGODB_URI);

  try {
    if (process.argv.includes("--clean")) {
      await cleanTestData();
    } else {
      await seedTestData();
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Seed operation failed:", error.message);
  process.exitCode = 1;
});