const router = require('express').Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadCall } = require('../controllers/uploadController');

router.post('/', auth, upload.single('audio'), uploadCall);

module.exports = router;
