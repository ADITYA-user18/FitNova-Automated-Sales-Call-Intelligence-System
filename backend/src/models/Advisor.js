const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const advisorSchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['advisor', 'leader', 'director'], default: 'advisor' },
    avatar: { type: String, default: '' },
    stats: {
      totalCalls: { type: Number, default: 0 },
      avgScore: { type: Number, default: 0 },
      compliancePct: { type: Number, default: 100 },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

advisorSchema.index({ teamId: 1 });
advisorSchema.index({ orgId: 1, role: 1 });

advisorSchema.pre('save', async function () {
  if (!this.isModified('passwordHash')) return;
  this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
});

advisorSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

// Never return password in JSON
advisorSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

module.exports = mongoose.model('Advisor', advisorSchema);
