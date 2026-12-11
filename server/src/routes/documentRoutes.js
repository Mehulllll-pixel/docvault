const router = require('express').Router();
const c = require('../controllers/documentController');
const protect = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');
const { upload } = require('../middleware/upload');

router.use(protect);                    // all document routes need login

router.get('/stats', c.getStats);       // must be BEFORE '/:id'
router.route('/')
  .get(c.getDocuments)
  .post(upload.single('file'), c.createDocument);
router.route('/:id')
  .all(validateObjectId)
  .get(c.getDocument)
  .put(upload.single('file'), c.updateDocument)
  .delete(c.deleteDocument);
router.get('/:id/file', validateObjectId, c.getFile);

module.exports = router;