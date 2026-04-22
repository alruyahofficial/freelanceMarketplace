const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const { CloudinaryStorage } = require('multer-storage-cloudinary');

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf', 'application/zip'];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

const createStorage = (folder) => new CloudinaryStorage({
  cloudinary,
  params: {
    folder: `freelance_marketplace/${folder}`,
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'pdf', 'zip'],
    resource_type: 'auto',
  },
});

const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} not allowed`), false);
  }
};

const uploadAvatar = multer({
  storage: createStorage('avatars'),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB for avatars
  fileFilter,
});

const uploadGigGallery = multer({
  storage: createStorage('gig_gallery'),
  limits: { fileSize: MAX_SIZE },
  fileFilter,
});

const uploadDelivery = multer({
  storage: createStorage('deliveries'),
  limits: { fileSize: MAX_SIZE },
  fileFilter,
});

const uploadPortfolio = multer({
  storage: createStorage('portfolio'),
  limits: { fileSize: MAX_SIZE },
  fileFilter,
});

const uploadMessage = multer({
  storage: createStorage('messages'),
  limits: { fileSize: MAX_SIZE },
  fileFilter,
});

module.exports = { uploadAvatar, uploadGigGallery, uploadDelivery, uploadPortfolio, uploadMessage };
