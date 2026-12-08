const { Readable } = require("stream");
const cloudinary = require("../config/cloudinary");

const uploadImage = (file, folder) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, result) => {
        if (error) return reject(error);
        if (!result) return reject(new Error("Cloudinary returned no upload result"));
        resolve(result);
      }
    );

    Readable.from(file.buffer).pipe(stream);
  });

const deleteImage = async (publicId) => {
  if (!publicId) return;

  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
  });

  if (!result || !["ok", "not found"].includes(result.result)) {
    throw new Error(`Cloudinary image deletion failed: ${result?.result || "unknown result"}`);
  }
};

module.exports = { uploadImage, deleteImage };