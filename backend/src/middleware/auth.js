const { verifyAccess } = require('../utils/jwt');
const Advisor = require('../models/Advisor');

const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No token provided' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = verifyAccess(token);
    const advisor = await Advisor.findById(decoded.id).select('-passwordHash');
    if (!advisor || !advisor.isActive) {
      return res.status(401).json({ success: false, message: 'User not found or inactive' });
    }
    req.user = advisor;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

module.exports = auth;
