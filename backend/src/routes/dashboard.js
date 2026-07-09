const router = require('express').Router();
const auth = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');
const { directorDashboard, leaderDashboard, advisorDashboard } = require('../controllers/dashboardController');

router.get('/director', auth, roleGuard('director'), directorDashboard);
router.get('/leader', auth, roleGuard('leader', 'director'), leaderDashboard);
router.get('/advisor', auth, advisorDashboard);

module.exports = router;
