const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { AppError } = require('./errorHandler');

const MAX_CV_BYTES = 5 * 1024 * 1024; // 5 MB
const CV_UPLOAD_DIR = path.resolve(__dirname, '../../uploads/cv');

fs.mkdirSync(CV_UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, CV_UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/\.pdf$/i, '');
    cb(null, `CV_${Date.now()}_${safeName}.pdf`);
  },
});

const fileFilter = (req, file, cb) => {
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = /\.pdf$/i.test(file.originalname || '');
  if (!isPdfMime && !isPdfExt) {
    return cb(new AppError('Solo se permiten archivos CV en formato PDF.', 400, 'INVALID_CV_FORMAT'));
  }
  return cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_CV_BYTES },
});

/**
 * Middleware que procesa el campo `cv` (archivo PDF máx. 5 MB)
 * y convierte errores de Multer en AppError estandarizados.
 */
const uploadCvPdf = (req, res, next) => {
  upload.single('cv')(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return next(
        new AppError('El archivo PDF excede el límite máximo permitido de 5 MB.', 400, 'CV_TOO_LARGE')
      );
    }

    return next(err);
  });
};

module.exports = {
  uploadCvPdf,
  MAX_CV_BYTES,
  CV_UPLOAD_DIR,
};
