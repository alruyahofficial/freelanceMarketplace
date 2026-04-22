/**
 * utils/cloudinaryUpload.js
 *
 * Reusable Cloudinary upload utility using the v2 API + memory buffers.
 * Uses `streamifier` to convert a Buffer into a readable stream so
 * cloudinary.uploader.upload_stream can consume it.
 *
 * Usage:
 *   const { uploadToCloudinary } = require('../utils/cloudinaryUpload');
 *
 *   const result = await uploadToCloudinary(req.file.buffer, {
 *     folder: 'freelance_marketplace/avatars',
 *     resource_type: 'auto',
 *   });
 *   const url = result.secure_url;
 *
 * To swap back to a different storage strategy (e.g., disk → Cloudinary direct),
 * replace the implementation of uploadToCloudinary without changing call sites.
 */

const cloudinary = require('../config/cloudinary'); // already configured v2 instance
const streamifier = require('streamifier');

/**
 * Upload a Buffer to Cloudinary.
 *
 * @param {Buffer}  buffer   - File buffer coming from multer memoryStorage
 * @param {object}  options  - cloudinary.uploader.upload_stream options
 *                            (folder, resource_type, allowed_formats, …)
 * @returns {Promise<object>} Cloudinary upload result (contains secure_url, public_id, …)
 */
const uploadToCloudinary = (buffer, options = {}) =>
  new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { resource_type: 'auto', ...options },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });

/**
 * Upload multiple Buffers to Cloudinary in parallel.
 *
 * @param {Buffer[]} buffers  - Array of file buffers
 * @param {object}   options  - Shared cloudinary options for all files
 * @returns {Promise<object[]>} Array of Cloudinary upload results
 */
const uploadManyToCloudinary = (buffers, options = {}) =>
  Promise.all(buffers.map((buf) => uploadToCloudinary(buf, options)));

module.exports = { uploadToCloudinary, uploadManyToCloudinary };
