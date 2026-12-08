const multer = require("multer");

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.includes(file.mimetype)) {
      const error = new Error("Only JPEG, PNG, and WebP images are allowed");
      error.status = 400;
      return callback(error);
    }

    callback(null, true);
  },
}).single("image");

module.exports = (req, res, next) => {
  upload(req, res, (error) => {
    if (!error) return next();

    if (error instanceof multer.MulterError) {
      error.status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    }

    next(error);
  });
};