const path = require('path');
const axios = require('axios');
const { hashFile } = require('../utils/hashFile');
const Call = require('../models/Call');
const Advisor = require('../models/Advisor');
const Team = require('../models/Team');
const logger = require('../utils/logger');
const { LANGGRAPH_URL } = require('../config/env');

// POST /api/upload
const uploadCall = async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No audio file uploaded' });

  const filePath = req.file.path;
  const originalFileName = req.file.originalname;
  const advisorId = req.user._id;
  const teamId = req.user.teamId;
  const orgId = req.user.orgId;

  // 1. Hash for deduplication
  const fileHash = await hashFile(filePath);

  // 2. Check for duplicate
  const existing = await Call.findOne({ fileHash });
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'This call recording has already been uploaded',
      data: { callId: existing._id, status: existing.status },
    });
  }

  // 3. Create pending call document
  const call = await Call.create({
    fileHash,
    orgId,
    teamId,
    advisorId,
    source: 'upload',
    originalFileName,
    status: 'pending',
    audioFilePath: filePath,
  });

  // 4. Fire-and-forget to LangGraph service
  processAsync(call._id.toString(), filePath, advisorId.toString(), teamId.toString(), orgId.toString());

  res.status(202).json({
    success: true,
    message: 'Call uploaded successfully. Processing started.',
    data: { callId: call._id, status: 'pending' },
  });
};

const processAsync = async (callId, filePath, advisorId, teamId, orgId) => {
  try {
    await Call.findByIdAndUpdate(callId, { status: 'processing' });
    await axios.post(`${LANGGRAPH_URL}/analyze`, {
      call_id: callId,
      file_path: filePath,
      advisor_id: advisorId,
      team_id: teamId,
      org_id: orgId,
    });
  } catch (err) {
    logger.error(`LangGraph trigger failed for call ${callId}: ${err.message}`);
    await Call.findByIdAndUpdate(callId, {
      status: 'failed',
      $push: { 'processingMetadata.errorLog': err.message },
    });
  }
};

module.exports = { uploadCall };
