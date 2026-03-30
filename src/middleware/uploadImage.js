const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
    cb(ok ? null : new Error('Invalid file type'), ok);
};

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 },
});

async function resizeAndSave(buffer, outPath) {
    await fs.promises.mkdir(path.dirname(outPath), { recursive: true });
    await sharp(buffer)
        .resize(200, 200, { fit: 'cover' })
        .toFormat('png')
        .toFile(outPath);
}

module.exports = { upload, resizeAndSave };