const User = require("../models/User");
const Club = require("../models/Club");
const { loadOwnedEvent } = require("../utils/eventAccess");
const { deleteUploadedImage } = require("../utils/imageStorage");

const discardUpload = async (req) => {
  if (req.file) {
    await deleteUploadedImage(`/uploads/${req.file.filename}`);
  }
};

const saveImage = async (document, field, req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Select an image to upload" });
  }

  const oldImage = document[field];
  const imageUrl = `/uploads/${req.file.filename}`;
  document[field] = imageUrl;

  try {
    await document.save();
  } catch (error) {
    try {
      await deleteUploadedImage(imageUrl);
    } catch (cleanupError) {
      console.error("Could not remove failed image upload:", cleanupError);
    }
    throw error;
  }

  if (oldImage && oldImage !== imageUrl) {
    await deleteUploadedImage(oldImage);
  }

  res.json({ imageUrl, [field]: imageUrl });
};

const clearImage = async (document, field, res) => {
  const oldImage = document[field];
  document[field] = "";

  await document.save();
  await deleteUploadedImage(oldImage);

  res.json({ message: "Image deleted", [field]: "" });
};

const uploadMyAvatar = async (req, res) => {
  const user = await User.findById(req.user.id).select("+passwordHash +password");
  if (!user) {
    await discardUpload(req);
    return res.status(404).json({ message: "User not found" });
  }

  return saveImage(user, "avatar", req, res);
};

const deleteMyAvatar = async (req, res) => {
  const user = await User.findById(req.user.id).select("+passwordHash +password");
  if (!user) return res.status(404).json({ message: "User not found" });

  return clearImage(user, "avatar", res);
};

const findManageableClub = async (req, res) => {
  const club = await Club.findById(req.params.id);

  if (!club) {
    res.status(404).json({ message: "Club not found" });
    return null;
  }

  if (req.user.role !== "admin" && String(club.organizer) !== req.user.id) {
    res.status(403).json({ message: "You can only manage clubs you organize" });
    return null;
  }

  return club;
};

const uploadClubLogo = async (req, res) => {
  const club = await findManageableClub(req, res);
  if (!club) {
    await discardUpload(req);
    return;
  }

  return saveImage(club, "logo", req, res);
};

const deleteClubLogo = async (req, res) => {
  const club = await findManageableClub(req, res);
  if (!club) return;

  return clearImage(club, "logo", res);
};

const uploadEventPoster = async (req, res) => {
  const event = await loadOwnedEvent(req.params.eventId, req, res);
  if (!event) {
    await discardUpload(req);
    return;
  }

  return saveImage(event, "poster", req, res);
};

const deleteEventPoster = async (req, res) => {
  const event = await loadOwnedEvent(req.params.eventId, req, res);
  if (!event) return;

  return clearImage(event, "poster", res);
};

module.exports = {
  uploadMyAvatar,
  deleteMyAvatar,
  uploadClubLogo,
  deleteClubLogo,
  uploadEventPoster,
  deleteEventPoster,
};