const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');
const multer = require('multer');
const { AppError } = require('./errorHandler');

const MAX_CV_BYTES = 5 * 1024 * 1024; // 5 MB
const PDF_MAGIC_SIGNATURE = Buffer.from('%PDF-', 'ascii');
const CV_UPLOAD_DIR = path.resolve(__dirname, '../../uploads/cv');

fs.mkdirSync(CV_UPLOAD_DIR, { recursive: true });

/**
 * Valida estrictamente metadatos de archivo CV:
 * exige MIME `application/pdf` Y extensión `.pdf`.
 */
const isValidPdfMetadata = (file) => {
  if (!file) return false;
  const hasPdfMime = String(file.mimetype || '').toLowerCase() === 'application/pdf';
  const hasPdfExt = /\.pdf$/i.test(String(file.originalname || '').trim());
  return hasPdfMime && hasPdfExt;
};

/**
 * Valida la firma mágica "%PDF-" en los primeros 5 bytes de un Buffer.
 */
const hasPdfMagicSignature = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < PDF_MAGIC_SIGNATURE.length) {
    return false;
  }
  return buffer.subarray(0, PDF_MAGIC_SIGNATURE.length).equals(PDF_MAGIC_SIGNATURE);
};

/**
 * Lee los primeros 5 bytes de un archivo ya escrito en disco y verifica "%PDF-".
 */
const fileHasPdfMagicSignature = (filePath) => {
  let fd;
  try {
    fd = fs.openSync(filePath, 'r');
    const header = Buffer.alloc(PDF_MAGIC_SIGNATURE.length);
    const bytesRead = fs.readSync(fd, header, 0, PDF_MAGIC_SIGNATURE.length, 0);
    return bytesRead === PDF_MAGIC_SIGNATURE.length && hasPdfMagicSignature(header);
  } catch (_) {
    return false;
  } finally {
    if (fd !== undefined) {
      try {
        fs.closeSync(fd);
      } catch (_) {
        // ignorar cierre
      }
    }
  }
};

/**
 * Validador unificado (MIME + extensión + firma "%PDF-") para cargas en disco y en memoria.
 * Si el archivo en disco no tiene firma válida, lo elimina inmediatamente.
 */
const validateUploadedPdfFile = (file) => {
  if (!file) return { valid: true };

  if (!isValidPdfMetadata(file)) {
    if (file.path) {
      try {
        fs.unlinkSync(file.path);
      } catch (_) {
        // ignorar
      }
    }
    return {
      valid: false,
      error: new AppError(
        'Solo se permiten archivos CV en formato PDF válido (MIME application/pdf y extensión .pdf).',
        400,
        'INVALID_CV_FORMAT'
      ),
    };
  }

  const signatureOk = file.buffer
    ? hasPdfMagicSignature(file.buffer)
    : file.path
      ? fileHasPdfMagicSignature(file.path)
      : false;

  if (!signatureOk) {
    if (file.path) {
      try {
        fs.unlinkSync(file.path);
      } catch (_) {
        // ignorar
      }
    }
    return {
      valid: false,
      error: new AppError(
        'El archivo adjunto no es un PDF válido (firma de archivo incompatible).',
        400,
        'INVALID_CV_FORMAT'
      ),
    };
  }

  return { valid: true };
};

const pdfFileFilter = (_req, file, cb) => {
  if (!isValidPdfMetadata(file)) {
    return cb(
      new AppError(
        'Solo se permiten archivos CV en formato PDF válido (MIME application/pdf y extensión .pdf).',
        400,
        'INVALID_CV_FORMAT'
      )
    );
  }
  return cb(null, true);
};

// Almacenamiento en disco: nunca utiliza el nombre original del archivo en la ruta
const diskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, CV_UPLOAD_DIR);
  },
  filename: (_req, _file, cb) => {
    cb(null, `CV_${Date.now()}_${randomUUID()}.pdf`);
  },
});

const diskUpload = multer({
  storage: diskStorage,
  fileFilter: pdfFileFilter,
  limits: { fileSize: MAX_CV_BYTES },
});

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter: pdfFileFilter,
  limits: { fileSize: MAX_CV_BYTES },
});

const wrapMulterWithPdfValidation = (multerSingle) => (req, res, next) => {
  multerSingle(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return next(
          new AppError(
            'El archivo PDF excede el límite máximo permitido de 5 MB.',
            400,
            'CV_TOO_LARGE'
          )
        );
      }
      return next(err);
    }

    if (req.file) {
      const check = validateUploadedPdfFile(req.file);
      if (!check.valid) {
        req.file = undefined;
        return next(check.error);
      }
    }

    return next();
  });
};

/**
 * Middleware de disco para el campo `cv` (PDF máx. 5 MB, MIME + extensión + firma %PDF-).
 */
const uploadCvPdf = wrapMulterWithPdfValidation(diskUpload.single('cv'));

/**
 * Middleware en memoria para el campo `cv` (PDF máx. 5 MB, MIME + extensión + firma %PDF-).
 * El archivo nunca se escribe en disco.
 */
const uploadCvMemory = wrapMulterWithPdfValidation(memoryUpload.single('cv'));

/**
 * Ejecuta `uploadCvMemory` solo si la solicitud viene en `multipart/form-data`.
 */
const optionalCvMemoryUpload = (req, res, next) => {
  if (req.is && req.is('multipart/form-data')) {
    return uploadCvMemory(req, res, next);
  }
  return next();
};

module.exports = {
  uploadCvPdf,
  uploadCvMemory,
  optionalCvMemoryUpload,
  isValidPdfMetadata,
  hasPdfMagicSignature,
  fileHasPdfMagicSignature,
  validateUploadedPdfFile,
  MAX_CV_BYTES,
  CV_UPLOAD_DIR,
};
