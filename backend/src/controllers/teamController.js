const Team = require('../models/Team');
const Advisor = require('../models/Advisor');

// GET /api/teams
const getTeams = async (req, res) => {
  const teams = await Team.find({ orgId: req.user.orgId })
    .populate('leaderId', 'name email')
    .sort({ 'stats.avgScore': -1 });
  res.json({ success: true, data: teams });
};

// GET /api/teams/:id
const getTeamById = async (req, res) => {
  const team = await Team.findById(req.params.id).populate('leaderId', 'name email');
  if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
  const members = await Advisor.find({ teamId: team._id }).select('name email stats role');
  res.json({ success: true, data: { team, members } });
};

module.exports = { getTeams, getTeamById };
