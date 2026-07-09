const DisputedFlag = require('../models/DisputedFlag');
const Call = require('../models/Call');

// POST /api/contest
const submitContest = async (req, res) => {
  const { callId, issueId, explanation } = req.body;
  if (!callId || !issueId || !explanation) {
    return res.status(400).json({ success: false, message: 'callId, issueId, and explanation are required' });
  }
  if (explanation.length < 20) {
    return res.status(400).json({ success: false, message: 'Explanation must be at least 20 characters' });
  }

  const call = await Call.findById(callId);
  if (!call) return res.status(404).json({ success: false, message: 'Call not found' });

  // Only the advisor who owns the call can contest
  if (call.advisorId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'You can only contest your own calls' });
  }

  const issue = call.issues.id(issueId);
  if (!issue) return res.status(404).json({ success: false, message: 'Issue not found' });

  const flag = await DisputedFlag.create({
    callId,
    issueId,
    advisorId: req.user._id,
    advisorExplanation: explanation,
  });

  // Mark issue as disputed
  issue.disputed = true;
  issue.disputeStatus = 'pending';
  await call.save();

  res.status(201).json({ success: true, data: flag });
};

// GET /api/contest
const getContests = async (req, res) => {
  const filter = {};
  if (req.user.role === 'advisor') filter.advisorId = req.user._id;
  if (req.query.status) filter.status = req.query.status;

  const contests = await DisputedFlag.find(filter)
    .populate('advisorId', 'name email')
    .populate('callId', 'originalFileName createdAt')
    .sort({ createdAt: -1 });

  res.json({ success: true, data: contests });
};

// PATCH /api/contest/:id
const reviewContest = async (req, res) => {
  const { action, note } = req.body;
  if (!['approve', 'reject'].includes(action)) {
    return res.status(400).json({ success: false, message: 'action must be "approve" or "reject"' });
  }

  const contest = await DisputedFlag.findById(req.params.id);
  if (!contest) return res.status(404).json({ success: false, message: 'Contest not found' });
  if (contest.status !== 'pending') {
    return res.status(409).json({ success: false, message: 'Contest already resolved' });
  }

  contest.status = action === 'approve' ? 'approved' : 'rejected';
  contest.reviewedBy = req.user._id;
  contest.reviewNote = note || '';
  contest.resolvedAt = new Date();
  await contest.save();

  // If approved, update the issue on the call
  if (action === 'approve') {
    const call = await Call.findById(contest.callId);
    if (call) {
      const issue = call.issues.id(contest.issueId);
      if (issue) {
        issue.disputeStatus = 'approved';
        await call.save();
      }
    }
  } else {
    const call = await Call.findById(contest.callId);
    if (call) {
      const issue = call.issues.id(contest.issueId);
      if (issue) { issue.disputeStatus = 'rejected'; await call.save(); }
    }
  }

  res.json({ success: true, data: contest });
};

module.exports = { submitContest, getContests, reviewContest };
