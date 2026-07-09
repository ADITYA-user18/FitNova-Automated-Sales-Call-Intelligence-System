const mongoose = require('mongoose');

const transcriptSegmentSchema = new mongoose.Schema(
  {
    speaker: { type: String, enum: ['advisor', 'customer', 'unknown'], required: true },
    text: { type: String, required: true },
    startMs: { type: Number, default: 0 },
    endMs: { type: Number, default: 0 },
  },
  { _id: false }
);

const issueSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        'NoNeedsDiscovery', 'PressureSelling', 'PriceBeforeValue',
        'FalsePromise', 'TalkingOverCustomer', 'MissingTrialBooking',
        'UndisclosedCost', 'ComplianceRisk', 'PoorObjectionHandling', 'WeakClosing',
      ],
      required: true,
    },
    severity: { type: String, enum: ['high', 'medium', 'low'], required: true },
    timestampMs: { type: Number, default: 0 },
    quotedText: { type: String, default: '' },
    reason: { type: String, default: '' },
    disputed: { type: Boolean, default: false },
    disputeStatus: {
      type: String,
      enum: ['none', 'pending', 'approved', 'rejected'],
      default: 'none',
    },
  },
  { _id: true }
);

const scoresSchema = new mongoose.Schema(
  {
    needsDiscovery: { score: Number, explanation: String },
    rapport: { score: Number, explanation: String },
    productKnowledge: { score: Number, explanation: String },
    objectionHandling: { score: Number, explanation: String },
    compliance: { score: Number, explanation: String },
    trialBooking: { score: Number, explanation: String },
    closing: { score: Number, explanation: String },
    overall: { type: Number, default: 0 },
  },
  { _id: false }
);

const callSchema = new mongoose.Schema(
  {
    fileHash: { type: String, required: true, unique: true },
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    advisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Advisor', required: true },
    source: {
      type: String,
      enum: ['upload', 'twilio', 'exotel', 'crm', 'gdrive'],
      default: 'upload',
    },
    originalFileName: { type: String, default: '' },
    durationSeconds: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'ignored'],
      default: 'pending',
    },
    callType: {
      type: String,
      enum: ['sales', 'wrong_number', 'internal', 'spam', 'support', 'very_short', 'unknown'],
      default: 'unknown',
    },
    language: { type: String, enum: ['en', 'hi', 'mixed', 'unknown'], default: 'unknown' },
    transcript: [transcriptSegmentSchema],
    rawTranscript: { type: String, default: '' },
    piiRedacted: { type: Boolean, default: false },
    analysis: {
      summary: { type: String, default: '' },
      strengths: [String],
      weaknesses: [String],
      coachingSuggestions: [String],
      confidence: { type: Number, default: 0 },
      error: { type: String, default: null },
    },
    scores: scoresSchema,
    issues: [issueSchema],
    processingMetadata: {
      whisperModel: { type: String, default: 'base' },
      llmModel: { type: String, default: '' },
      processingTimeMs: { type: Number, default: 0 },
      retryCount: { type: Number, default: 0 },
      errorLog: [String],
    },
    audioFilePath: { type: String, default: '' },
  },
  { timestamps: true }
);

callSchema.index({ advisorId: 1, createdAt: -1 });
callSchema.index({ teamId: 1, status: 1 });
callSchema.index({ orgId: 1, createdAt: -1 });
callSchema.index({ 'scores.overall': -1 });

module.exports = mongoose.model('Call', callSchema);
