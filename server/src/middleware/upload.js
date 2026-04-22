/**
 * middleware/upload.js
 *
 * Multer configuration using memoryStorage.
 *
 * Files land in req.file.buffer / req.files[n].buffer.
 * Actual Cloudinary upload is handled by utils/cloudinaryUpload.js
 * inside each route handler, giving full control over the folder,
 * resource_type, and error handling per endpoint.
 *
 * Exported multer instances keep the same names as before so no
 * route import needs changing.
 */

const multer = require('multer');

const ALLOWED_MIME = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'application/zip',
];
const MAX_SIZE    = 10 * 1024 * 1024; // 10 MB
const AVATAR_SIZE =  2 * 1024 * 1024; //  2 MB

/** All files land in memory as Buffer — no disk or Cloudinary at parse time. */
const memoryStorage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type "${file.mimetype}" is not allowed.`), false);
  }
};

const uploadAvatar = multer({
  storage: memoryStorage,
  limits:  { fileSize: AVATAR_SIZE },
  fileFilter,
});


const uploadGigGallery = multer({
  storage: memoryStorage,
  limits:  { fileSize: MAX_SIZE },
  fileFilter,
});

const uploadDelivery = multer({
  storage: memoryStorage,
  limits:  { fileSize: MAX_SIZE },
  fileFilter,
});

const uploadPortfolio = multer({
  storage: memoryStorage,
  limits:  { fileSize: MAX_SIZE },
  fileFilter,
});

const uploadMessage = multer({
  storage: memoryStorage,
  limits:  { fileSize: MAX_SIZE },
  fileFilter,
});

module.exports = {
  uploadAvatar,
  uploadGigGallery,
  uploadDelivery,
  uploadPortfolio,
  uploadMessage,
};
