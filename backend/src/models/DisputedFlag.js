const mongoose = require('mongoose');

const disputedFlagSchema = new mongoose.Schema(
  {
    callId: { type: mongoose.Schema.Types.ObjectId, ref: 'Call', required: true },
    issueId: { type: mongoose.Schema.Types.ObjectId, required: true },
    advisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Advisor', required: true },
    advisorExplanation: { type: String, required: true, minlength: 20 },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Advisor', default: null },
    reviewNote: { type: String, default: '' },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

disputedFlagSchema.index({ callId: 1, issueId: 1, advisorId: 1 }, { unique: true });
disputedFlagSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('DisputedFlag', disputedFlagSchema);
