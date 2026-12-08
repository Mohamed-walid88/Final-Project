const fs = require("fs");
const path = require("path");

const UPLOAD_DIR = path.resolve(__dirname, "..", "uploads");

async function deleteUploadedImage(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith("/uploads/")) return;

  const fileName = imageUrl.slice("/uploads/".length);
  if (!fileName || path.basename(fileName) !== fileName) {
    throw new Error("Invalid stored image path");
  }

  try {
    await fs.promises.unlink(path.join(UPLOAD_DIR, fileName));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

module.exports = { UPLOAD_DIR, deleteUploadedImage };