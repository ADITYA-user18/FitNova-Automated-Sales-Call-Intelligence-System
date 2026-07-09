const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    name: { type: String, required: true, trim: true },
    leaderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Advisor' },
    stats: {
      totalCalls: { type: Number, default: 0 },
      avgScore: { type: Number, default: 0 },
      compliancePct: { type: Number, default: 100 },
    },
  },
  { timestamps: true }
);

teamSchema.index({ orgId: 1 });

module.exports = mongoose.model('Team', teamSchema);
