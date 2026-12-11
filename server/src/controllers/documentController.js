const fs = require('fs');
const path = require('path');
const Document = require('../models/Document');
const AppError = require('../utils/AppError');
const { UPLOAD_DIR } = require('../middleware/upload');

const DAY = 24 * 60 * 60 * 1000;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const filePath = (storedName) => path.join(UPLOAD_DIR, storedName);
const removeFile = (storedName) => fs.promises.unlink(filePath(storedName)).catch(() => {});

// "Aadhaar, ID , id" -> ["aadhaar", "id"]
function parseTags(input) {
  const list = Array.isArray(input) ? input : String(input).split(',');
  return [...new Set(list.map((t) => t.trim().toLowerCase()).filter(Boolean))];
}

// Only these fields can be set by the client (owner/file can't be faked)
function buildFields(body = {}) {
  const out = {};
  ['title', 'category', 'description'].forEach((k) => {
    if (body[k] !== undefined) out[k] = body[k];
  });
  if (body.tags !== undefined) out.tags = parseTags(body.tags);
  if (body.expiryDate !== undefined) {
    out.expiryDate = body.expiryDate === '' || body.expiryDate === 'null' ? null : body.expiryDate;
  }
  return out;
}

const fileInfo = (f) => ({
  originalName: f.originalname, storedName: f.filename, mimeType: f.mimetype, size: f.size,
});

// 404 if the doc doesn't exist OR belongs to someone else
async function findOwned(id, userId) {
  const doc = await Document.findOne({ _id: id, owner: userId });
  if (!doc) throw new AppError('Document not found', 404);
  return doc;
}

const SORTS = {
  newest: { createdAt: -1 }, oldest: { createdAt: 1 },
  title: { title: 1 }, expiry: { expiryDate: 1 },
};

// GET /api/documents?category=&search=&expiring=true&sort=
exports.getDocuments = async (req, res, next) => {
  try {
    const { category, search, expiring, sort = 'newest' } = req.query;
    const filter = { owner: req.user._id };

    if (category) {
      if (!Document.CATEGORIES.includes(category)) throw new AppError(`Unknown category: ${category}`, 400);
      filter.category = category;
    }
    if (search && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: rx }, { description: rx }, { tags: rx }];
    }
    if (expiring === 'true') {
      filter.expiryDate = { $gte: new Date(), $lte: new Date(Date.now() + 30 * DAY) };
    }

    const docs = await Document.find(filter).sort(SORTS[sort] || SORTS.newest);
    res.json({ success: true, count: docs.length, data: docs });
  } catch (err) { next(err); }
};

// GET /api/documents/stats
exports.getStats = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const now = new Date();
    const [grouped, expiringSoon, expired] = await Promise.all([
      Document.aggregate([
        { $match: { owner } },
        { $group: { _id: '$category', count: { $sum: 1 }, size: { $sum: '$file.size' } } },
      ]),
      Document.countDocuments({ owner, expiryDate: { $gte: now, $lte: new Date(Date.now() + 30 * DAY) } }),
      Document.countDocuments({ owner, expiryDate: { $ne: null, $lt: now } }),
    ]);

    const byCategory = Object.fromEntries(Document.CATEGORIES.map((c) => [c, 0]));
    let total = 0, totalSize = 0;
    grouped.forEach((g) => { byCategory[g._id] = g.count; total += g.count; totalSize += g.size; });

    res.json({ success: true, data: { total, totalSize, byCategory, expiringSoon, expired } });
  } catch (err) { next(err); }
};

// GET /api/documents/:id
exports.getDocument = async (req, res, next) => {
  try {
    res.json({ success: true, data: await findOwned(req.params.id, req.user._id) });
  } catch (err) { next(err); }
};

// GET /api/documents/:id/file   (?download=true forces download)
exports.getFile = async (req, res, next) => {
  try {
    const doc = await findOwned(req.params.id, req.user._id);
    const fullPath = filePath(doc.file.storedName);
    if (!fs.existsSync(fullPath)) throw new AppError('File is missing on the server', 404);

    const disposition = req.query.download === 'true' ? 'attachment' : 'inline';
    res.setHeader('Content-Type', doc.file.mimeType);
    res.setHeader('Content-Disposition',
      `${disposition}; filename*=UTF-8''${encodeURIComponent(doc.file.originalName)}`);
    res.sendFile(fullPath);
  } catch (err) { next(err); }
};

// POST /api/documents   (multipart/form-data, file field name: "file")
exports.createDocument = async (req, res, next) => {
  try {
    if (!req.file) throw new AppError('Please attach a file', 400);
    const doc = await Document.create({
      ...buildFields(req.body), owner: req.user._id, file: fileInfo(req.file),
    });
    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    if (req.file) await removeFile(req.file.filename); // no orphan files
    next(err);
  }
};

// PUT /api/documents/:id   (multipart; new file optional)
exports.updateDocument = async (req, res, next) => {
  try {
    const doc = await findOwned(req.params.id, req.user._id);
    const oldStoredName = doc.file.storedName;

    doc.set(buildFields(req.body));
    if (req.file) doc.file = fileInfo(req.file);
    await doc.save();                               // runs validators

    if (req.file) await removeFile(oldStoredName);  // delete old file only after success
    res.json({ success: true, data: doc });
  } catch (err) {
    if (req.file) await removeFile(req.file.filename);
    next(err);
  }
};

// DELETE /api/documents/:id
exports.deleteDocument = async (req, res, next) => {
  try {
    const doc = await Document.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!doc) throw new AppError('Document not found', 404);
    await removeFile(doc.file.storedName);
    res.json({ success: true, data: { id: doc._id } });
  } catch (err) { next(err); }
};