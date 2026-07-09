const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    plan: { type: String, enum: ['starter', 'growth', 'enterprise'], default: 'growth' },
    settings: {
      retentionDays: { type: Number, default: 90 },
      allowContest: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Organization', organizationSchema);
