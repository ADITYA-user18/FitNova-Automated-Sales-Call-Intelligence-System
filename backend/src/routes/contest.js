const router = require('express').Router();
const auth = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');
const { submitContest, getContests, reviewContest } = require('../controllers/contestController');

router.post('/', auth, roleGuard('advisor'), submitContest);
router.get('/', auth, getContests);
router.patch('/:id', auth, roleGuard('leader', 'director'), reviewContest);

module.exports = router;
