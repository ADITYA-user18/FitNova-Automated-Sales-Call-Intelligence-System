const router = require('express').Router();
const auth = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');
const { getAdvisors, getAdvisorById } = require('../controllers/advisorController');

router.get('/', auth, roleGuard('leader', 'director'), getAdvisors);
router.get('/:id', auth, getAdvisorById);

module.exports = router;
