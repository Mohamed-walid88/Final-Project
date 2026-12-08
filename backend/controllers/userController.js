const User = require("../models/User");
const cloudinary = require("../config/cloudinary");
const { Readable } = require("stream");
// GET /api/users/me
const getMe = async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  res.json({ user });
};

// PUT /api/users/me
const updateMe = async (req, res) => {
  const user = await User.findById(req.user.id).select("+password +passwordHash");

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const { name, email, password, currentPassword } = req.body;

  if (password !== undefined) {
    if (!currentPassword) {
      return res.status(400).json({ message: "Current password is required" });
    }

    const passwordMatches = await user.comparePassword(currentPassword);
    if (!passwordMatches) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    }

    user.password = password;
  }

  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email;

  await user.save();

  res.json({ user });
};

// DELETE /api/users/me
const deleteMe = async (req, res) => {
  const user = await User.findByIdAndDelete(req.user.id);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  res.json({ message: "Account deleted successfully" });
};
 const uploadMyAvatar = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Select an image to upload" });
  }

const user = await User.findById(req.user.id).select(
  "+avatarPublicId +password +passwordHash"); 
   if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  let uploaded;
  try {
    uploaded = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: "campus-events/avatars", resource_type: "image" },
        (error, result) => {
          if (error) return reject(error);
          if (!result) return reject(new Error("Cloudinary returned no upload result"));
          resolve(result);
        }
      );

      Readable.from(req.file.buffer).pipe(stream);
    });
  } catch (error) {
    console.error("Cloudinary avatar upload failed:", error);
    return res.status(502).json({ message: "Image upload failed. Please try again." });
  }

  const previousPublicId = user.avatarPublicId;
  user.avatar = uploaded.secure_url;
  user.avatarPublicId = uploaded.public_id;

  try {
    await user.save();
  } catch (error) {
    try {
      await cloudinary.uploader.destroy(uploaded.public_id, { resource_type: "image" });
    } catch (cleanupError) {
      console.error("Could not remove failed avatar upload from Cloudinary:", cleanupError);
    }
    throw error;
  }

  let warning;
  if (previousPublicId) {
    try {
      await cloudinary.uploader.destroy(previousPublicId, { resource_type: "image" });
    } catch (error) {
      console.error("Could not remove previous avatar from Cloudinary:", error);
      warning = "The new photo was saved, but the previous photo could not be removed.";
    }
  }

  res.json({
    user: { avatar: user.avatar },
    ...(warning ? { warning } : {}),
  });
};

const deleteMyAvatar = async (req, res) => {
const user = await User.findById(req.user.id).select(
  "+avatarPublicId +password +passwordHash"); 
   if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  if (user.avatarPublicId) {
    try {
      await cloudinary.uploader.destroy(user.avatarPublicId, { resource_type: "image" });
    } catch (error) {
      console.error("Cloudinary avatar deletion failed:", error);
      return res.status(502).json({ message: "Could not delete the profile image. Please try again." });
    }
  }

  user.avatar = "";
  user.avatarPublicId = "";
  await user.save();

  res.json({ user: { avatar: "" }, message: "Profile image deleted" });
};

module.exports = { getMe, updateMe, deleteMe, uploadMyAvatar, deleteMyAvatar };
