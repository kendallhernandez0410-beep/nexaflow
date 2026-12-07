const multer = require('multer');
const { AppError } = require('./errorHandler');

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(String(file.mimetype || '').toLowerCase())) {
      return cb(
        new AppError(
          'Formato de imagen no soportado. Sube un archivo JPG, PNG o WebP (máx. 5 MB).',
          400,
          'INVALID_IMAGE_FORMAT'
        )
      );
    }
    return cb(null, true);
  },
});

const uploadDocumentImage = (req, res, next) => {
  upload.single('documento')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return next(
        new AppError('La imagen excede el límite máximo permitido de 5 MB.', 400, 'IMAGE_TOO_LARGE')
      );
    }
    return next(err);
  });
};

module.exports = { uploadDocumentImage, MAX_IMAGE_BYTES };
