const Call = require('../models/Call');
const Advisor = require('../models/Advisor');
const Team = require('../models/Team');

// GET /api/calls
const getCalls = async (req, res) => {
  const { page = 1, limit = 20, status, advisorId, teamId } = req.query;
  const user = req.user;

  const filter = { orgId: user.orgId };
  if (status) filter.status = status;

  // Scope by role
  if (user.role === 'advisor') filter.advisorId = user._id;
  else if (user.role === 'leader') filter.teamId = user.teamId;
  // director sees all

  if (advisorId && user.role !== 'advisor') filter.advisorId = advisorId;
  if (teamId && user.role === 'director') filter.teamId = teamId;

  const skip = (Number(page) - 1) * Number(limit);
  const [calls, total] = await Promise.all([
    Call.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .populate('advisorId', 'name email')
      .populate('teamId', 'name')
      .select('-rawTranscript -transcript'),
    Call.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: calls,
    meta: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / limit) },
  });
};

// GET /api/calls/:id
const getCallById = async (req, res) => {
  const user = req.user;
  const call = await Call.findById(req.params.id)
    .populate('advisorId', 'name email role')
    .populate('teamId', 'name');

  if (!call) return res.status(404).json({ success: false, message: 'Call not found' });

  // Access control: advisor can only see own calls
  if (user.role === 'advisor' && call.advisorId._id.toString() !== user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }
  if (user.role === 'leader' && call.teamId._id.toString() !== user.teamId.toString()) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }

  res.json({ success: true, data: call });
};

// GET /api/calls/:id/status
const getCallStatus = async (req, res) => {
  const call = await Call.findById(req.params.id).select('status callType processingMetadata createdAt');
  if (!call) return res.status(404).json({ success: false, message: 'Call not found' });
  res.json({ success: true, data: call });
};

// POST /internal/calls/save  (called by LangGraph Python service)
const saveAnalyzedCall = async (req, res) => {
  const {
    call_id, status, call_type, language, duration_seconds,
    transcript, raw_transcript, pii_redacted, analysis,
    scores, issues, processing_metadata,
  } = req.body;

  const update = {
    status,
    callType: call_type,
    language,
    durationSeconds: duration_seconds,
    transcript,
    rawTranscript: raw_transcript,
    piiRedacted: pii_redacted,
    analysis,
    scores,
    issues,
    processingMetadata: processing_metadata,
  };

  const call = await Call.findByIdAndUpdate(call_id, update, { new: true });
  if (!call) return res.status(404).json({ success: false, message: 'Call not found' });

  // Update advisor + team stats
  if (status === 'completed' && scores?.overall) {
    await updateStats(call.advisorId, call.teamId, scores.overall, issues || []);
  }

  res.json({ success: true, data: { callId: call_id } });
};

const updateStats = async (advisorId, teamId, newScore, issues) => {
  try {
    const hasHighIssue = issues.some((i) => i.severity === 'high');

    // Update advisor
    const advisor = await Advisor.findById(advisorId);
    if (advisor) {
      const totalCalls = advisor.stats.totalCalls + 1;
      const avgScore = ((advisor.stats.avgScore * advisor.stats.totalCalls) + newScore) / totalCalls;
      const oldCompliant = advisor.stats.compliancePct / 100 * advisor.stats.totalCalls;
      const compliancePct = ((oldCompliant + (hasHighIssue ? 0 : 1)) / totalCalls) * 100;
      await Advisor.findByIdAndUpdate(advisorId, { stats: { totalCalls, avgScore: +avgScore.toFixed(1), compliancePct: +compliancePct.toFixed(1) } });
    }

    // Update team
    const team = await Team.findById(teamId);
    if (team) {
      const totalCalls = team.stats.totalCalls + 1;
      const avgScore = ((team.stats.avgScore * team.stats.totalCalls) + newScore) / totalCalls;
      await Team.findByIdAndUpdate(teamId, { stats: { totalCalls, avgScore: +avgScore.toFixed(1) } });
    }
  } catch (err) {
    console.error('Stats update failed:', err.message);
  }
};

module.exports = { getCalls, getCallById, getCallStatus, saveAnalyzedCall };
