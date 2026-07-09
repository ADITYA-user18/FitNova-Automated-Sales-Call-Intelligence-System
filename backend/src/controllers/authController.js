const Advisor = require('../models/Advisor');
const Organization = require('../models/Organization');
const Team = require('../models/Team');
const { generateTokens, verifyRefresh } = require('../utils/jwt');

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ success: false, message: 'Email and password required' });

  const advisor = await Advisor.findOne({ email });
  if (!advisor || !(await advisor.comparePassword(password))) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  const payload = { id: advisor._id, role: advisor.role, orgId: advisor.orgId, teamId: advisor.teamId };
  const { accessToken, refreshToken } = generateTokens(payload);

  res.json({
    success: true,
    data: {
      user: advisor.toJSON(),
      accessToken,
      refreshToken,
    },
  });
};

// POST /api/auth/refresh
const refresh = async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ success: false, message: 'Refresh token required' });
  try {
    const decoded = verifyRefresh(refreshToken);
    const advisor = await Advisor.findById(decoded.id);
    if (!advisor) return res.status(401).json({ success: false, message: 'User not found' });
    const payload = { id: advisor._id, role: advisor.role, orgId: advisor.orgId, teamId: advisor.teamId };
    const tokens = generateTokens(payload);
    res.json({ success: true, data: tokens });
  } catch {
    res.status(401).json({ success: false, message: 'Invalid refresh token' });
  }
};

// GET /api/auth/me
const me = async (req, res) => {
  res.json({ success: true, data: req.user });
};

module.exports = { login, refresh, me };
