const Call = require('../models/Call');
const Advisor = require('../models/Advisor');
const Team = require('../models/Team');

// GET /api/dashboard/director
const directorDashboard = async (req, res) => {
  const orgId = req.user.orgId;
  const now = new Date();
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

  const [
    totalCalls, weekCalls, completedCalls,
    teams, topAdvisors, issueTrend, scoreTrend,
  ] = await Promise.all([
    Call.countDocuments({ orgId }),
    Call.countDocuments({ orgId, createdAt: { $gte: weekAgo } }),
    Call.find({ orgId, status: 'completed' }).select('scores issues createdAt teamId'),
    Team.find({ orgId }).sort({ 'stats.avgScore': -1 }),
    Advisor.find({ orgId, role: 'advisor' }).sort({ 'stats.avgScore': -1 }).limit(5).select('name stats teamId'),
    // Issue frequency aggregation
    Call.aggregate([
      { $match: { orgId: orgId, status: 'completed' } },
      { $unwind: '$issues' },
      { $group: { _id: '$issues.type', count: { $sum: 1 }, avgSeverity: { $first: '$issues.severity' } } },
      { $sort: { count: -1 } },
    ]),
    // Score trend by day (last 14 days)
    Call.aggregate([
      { $match: { orgId: orgId, status: 'completed', createdAt: { $gte: new Date(now - 14 * 24 * 60 * 60 * 1000) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, avgScore: { $avg: '$scores.overall' }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const compliantCalls = completedCalls.filter((c) => !c.issues.some((i) => i.severity === 'high')).length;
  const compliancePct = completedCalls.length > 0 ? +(compliantCalls / completedCalls.length * 100).toFixed(1) : 100;
  const avgScore = completedCalls.length > 0 ? +(completedCalls.reduce((s, c) => s + (c.scores?.overall || 0), 0) / completedCalls.length).toFixed(1) : 0;

  res.json({
    success: true,
    data: {
      totalCalls,
      weekCalls,
      avgScore,
      compliancePct,
      teams: { best: teams.slice(0, 3), worst: teams.slice(-3).reverse() },
      topAdvisors,
      issueTrend,
      scoreTrend,
    },
  });
};

// GET /api/dashboard/leader
const leaderDashboard = async (req, res) => {
  const teamId = req.user.teamId;

  const [advisors, recentCalls, issueTrend] = await Promise.all([
    Advisor.find({ teamId, role: 'advisor' }).sort({ 'stats.avgScore': -1 }).select('name stats email'),
    Call.find({ teamId, status: 'completed' }).sort({ createdAt: -1 }).limit(20)
      .populate('advisorId', 'name')
      .select('advisorId scores issues createdAt originalFileName durationSeconds'),
    Call.aggregate([
      { $match: { teamId: teamId, status: 'completed' } },
      { $unwind: '$issues' },
      { $group: { _id: '$issues.type', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
  ]);

  const DisputedFlag = require('../models/DisputedFlag');
  const pendingContests = await DisputedFlag.find({ status: 'pending' })
    .populate('advisorId', 'name')
    .populate('callId', 'originalFileName')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: { advisors, recentCalls, issueTrend, pendingContests },
  });
};

// GET /api/dashboard/advisor
const advisorDashboard = async (req, res) => {
  const advisorId = req.user._id;

  const [recentCalls, scoreTrend] = await Promise.all([
    Call.find({ advisorId }).sort({ createdAt: -1 }).limit(10).select('scores issues status callType createdAt originalFileName durationSeconds'),
    Call.aggregate([
      { $match: { advisorId: advisorId, status: 'completed' } },
      { $sort: { createdAt: -1 } },
      { $limit: 20 },
      { $project: { date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, score: '$scores.overall' } },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      stats: req.user.stats,
      recentCalls,
      scoreTrend,
    },
  });
};

module.exports = { directorDashboard, leaderDashboard, advisorDashboard };
