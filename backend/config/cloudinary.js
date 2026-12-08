const { v2: cloudinary } = require("cloudinary");

const config = {
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
};

if (!config.cloud_name || !config.api_key || !config.api_secret) {
  throw new Error("Cloudinary credentials are missing from backend/.env");
}

cloudinary.config(config);

module.exports = cloudinary;