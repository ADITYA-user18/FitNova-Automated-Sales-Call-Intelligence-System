const router = require('express').Router();
const auth = require('../middleware/auth');
const { getCalls, getCallById, getCallStatus, saveAnalyzedCall } = require('../controllers/callController');

router.get('/', auth, getCalls);
router.get('/:id', auth, getCallById);
router.get('/:id/status', auth, getCallStatus);

// Internal endpoint called by LangGraph Python service (no JWT — internal network only)
router.post('/internal/save', saveAnalyzedCall);

module.exports = router;
