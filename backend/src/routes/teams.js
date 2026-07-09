const router = require('express').Router();
const auth = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');
const { getTeams, getTeamById } = require('../controllers/teamController');

router.get('/', auth, roleGuard('director'), getTeams);
router.get('/:id', auth, roleGuard('leader', 'director'), getTeamById);

module.exports = router;
