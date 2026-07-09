const Advisor = require('../models/Advisor');
const Call = require('../models/Call');

// GET /api/advisors
const getAdvisors = async (req, res) => {
  const user = req.user;
  const filter = { orgId: user.orgId, role: 'advisor' };
  if (user.role === 'leader') filter.teamId = user.teamId;

  const advisors = await Advisor.find(filter)
    .select('name email stats teamId createdAt')
    .populate('teamId', 'name')
    .sort({ 'stats.avgScore': -1 });

  res.json({ success: true, data: advisors });
};

// GET /api/advisors/:id
const getAdvisorById = async (req, res) => {
  const advisor = await Advisor.findById(req.params.id)
    .select('-passwordHash')
    .populate('teamId', 'name');
  if (!advisor) return res.status(404).json({ success: false, message: 'Advisor not found' });

  const recentCalls = await Call.find({ advisorId: advisor._id, status: 'completed' })
    .sort({ createdAt: -1 })
    .limit(10)
    .select('scores issues createdAt originalFileName durationSeconds callType');

  res.json({ success: true, data: { advisor, recentCalls } });
};

module.exports = { getAdvisors, getAdvisorById };
