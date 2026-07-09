require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const Organization = require('../models/Organization');
const Team = require('../models/Team');
const Advisor = require('../models/Advisor');
const Call = require('../models/Call');

const MONGODB_URI = process.env.MONGODB_URI;

const mockTranscript = [
  { speaker: 'advisor', text: 'Hello, am I speaking with Priya?', startMs: 0, endMs: 3000 },
  { speaker: 'customer', text: 'Yes, this is Priya.', startMs: 3200, endMs: 5000 },
  { speaker: 'advisor', text: 'Hi Priya, I am Riya calling from FitNova. We saw you showed interest in our wellness coaching programs. Do you have a few minutes?', startMs: 5200, endMs: 12000 },
  { speaker: 'customer', text: 'Yes sure, go ahead.', startMs: 12200, endMs: 14000 },
  { speaker: 'advisor', text: 'Great! Can you tell me a little about your current fitness goals? Are you looking to lose weight, build muscle, or improve overall health?', startMs: 14200, endMs: 21000 },
  { speaker: 'customer', text: 'Mainly I want to lose about 10 kilos and feel more energetic. I have tried dieting before but always fall off track.', startMs: 21200, endMs: 30000 },
  { speaker: 'advisor', text: 'That makes perfect sense. So consistency is the key issue. Our personalized coaching program is specifically designed for people like you who need structured guidance and accountability. We have helped over 5000 people achieve similar goals.', startMs: 30200, endMs: 42000 },
  { speaker: 'customer', text: 'That sounds good. How much does it cost?', startMs: 42200, endMs: 45000 },
  { speaker: 'advisor', text: 'Before we talk pricing, let me understand what would work best for you. Do you prefer online coaching or in-person sessions? And what is your daily schedule like?', startMs: 45200, endMs: 53000 },
  { speaker: 'customer', text: 'I work from home, so flexible. Online would be fine.', startMs: 53200, endMs: 57000 },
  { speaker: 'advisor', text: 'Perfect. Given your goal of 10 kg weight loss and you working from home, I would recommend our 3-month Elite Online Coaching program. It includes a dedicated coach, weekly check-ins, a personalized meal plan, and a fitness tracker. The investment is 12,000 rupees for the full program.', startMs: 57200, endMs: 73000 },
  { speaker: 'customer', text: 'That seems a bit expensive. Can I try it first?', startMs: 73200, endMs: 76000 },
  { speaker: 'advisor', text: 'Absolutely! We offer a free 30-minute trial session with one of our senior coaches. No commitment at all. Would you like to book that for this week?', startMs: 76200, endMs: 84000 },
  { speaker: 'customer', text: 'Yes, that sounds great. Let us do that.', startMs: 84200, endMs: 87000 },
  { speaker: 'advisor', text: 'Wonderful! I will send you a calendar invite right away. Is Thursday at 5 PM okay for you?', startMs: 87200, endMs: 92000 },
  { speaker: 'customer', text: 'Yes, Thursday works.', startMs: 92200, endMs: 94000 },
  { speaker: 'advisor', text: 'Perfect Priya. I have booked your trial for Thursday at 5 PM. You will receive a confirmation on your email. Is there anything else I can help you with today?', startMs: 94200, endMs: 103000 },
  { speaker: 'customer', text: 'No, that is all. Thank you.', startMs: 103200, endMs: 106000 },
  { speaker: 'advisor', text: 'Thank you Priya! Looking forward to your trial session. Have a great day!', startMs: 106200, endMs: 110000 },
];

const mockAnalysis = {
  summary: 'Advisor Riya conducted a strong discovery-led sales call with Priya. She identified the core pain point (consistency), presented the right product, handled the price objection well, and successfully booked a trial session.',
  strengths: [
    'Excellent needs discovery — asked about goals and schedule before pitching',
    'Good objection handling when customer asked about price — redirected to value',
    'Successfully booked a free trial session with a specific date and time',
    'Warm, professional tone throughout the call',
  ],
  weaknesses: [
    'Did not ask about budget range early enough',
    'Could have probed deeper about previous failed attempts at dieting',
  ],
  coachingSuggestions: [
    'Ask about budget range in the discovery phase to avoid price shock later',
    'Explore emotional context of failed previous attempts to build stronger rapport',
    'Mention specific success stories relevant to the customer profile',
  ],
  confidence: 0.91,
};

const mockScores = {
  needsDiscovery: { score: 8, explanation: 'Asked about goals, schedule, and previous experience. Could have probed budget earlier.' },
  rapport: { score: 9, explanation: 'Warm, empathetic tone. Used customer name multiple times.' },
  productKnowledge: { score: 8, explanation: 'Clearly described program features and linked them to customer needs.' },
  objectionHandling: { score: 8, explanation: 'Handled price objection well by offering trial before pushing enrollment.' },
  compliance: { score: 10, explanation: 'No pressure tactics, no false promises, all claims were factual.' },
  trialBooking: { score: 10, explanation: 'Trial booked with specific date, time, and confirmation promise.' },
  closing: { score: 7, explanation: 'Soft close with trial booking. Did not attempt enrollment close, which is appropriate at this stage.' },
  overall: 8.6,
};

const run = async () => {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  // Clear existing seed data
  await Organization.deleteMany({ name: 'FitNova Demo' });
  await Team.deleteMany({});
  await Advisor.deleteMany({});
  await Call.deleteMany({});

  // Create org
  const org = await Organization.create({ name: 'FitNova Demo', plan: 'enterprise' });

  // Create teams
  const teamAlpha = await Team.create({ orgId: org._id, name: 'Pod Alpha', stats: { totalCalls: 45, avgScore: 7.8, compliancePct: 92 } });
  const teamBeta = await Team.create({ orgId: org._id, name: 'Pod Beta', stats: { totalCalls: 38, avgScore: 6.9, compliancePct: 84 } });
  const teamGamma = await Team.create({ orgId: org._id, name: 'Pod Gamma', stats: { totalCalls: 52, avgScore: 8.1, compliancePct: 96 } });

  // Create director
  const director = await Advisor.create({
    orgId: org._id, teamId: teamAlpha._id,
    name: 'Arjun Mehta', email: 'director@fitnova.demo',
    passwordHash: 'Demo@1234', role: 'director',
    stats: { totalCalls: 0, avgScore: 0, compliancePct: 100 },
  });

  // Create leaders
  const leaderAlpha = await Advisor.create({
    orgId: org._id, teamId: teamAlpha._id,
    name: 'Kavya Nair', email: 'leader.alpha@fitnova.demo',
    passwordHash: 'Demo@1234', role: 'leader',
    stats: { totalCalls: 0, avgScore: 0, compliancePct: 100 },
  });
  const leaderBeta = await Advisor.create({
    orgId: org._id, teamId: teamBeta._id,
    name: 'Rohan Das', email: 'leader.beta@fitnova.demo',
    passwordHash: 'Demo@1234', role: 'leader',
    stats: { totalCalls: 0, avgScore: 0, compliancePct: 100 },
  });

  // Update team leaders
  await Team.findByIdAndUpdate(teamAlpha._id, { leaderId: leaderAlpha._id });
  await Team.findByIdAndUpdate(teamBeta._id, { leaderId: leaderBeta._id });

  // Create advisors (using create instead of insertMany so pre-save hooks run for passwords)
  const advisors = await Promise.all([
    Advisor.create({ orgId: org._id, teamId: teamAlpha._id, name: 'Riya Sharma', email: 'riya@fitnova.demo', passwordHash: 'Demo@1234', role: 'advisor', stats: { totalCalls: 18, avgScore: 8.6, compliancePct: 94 } }),
    Advisor.create({ orgId: org._id, teamId: teamAlpha._id, name: 'Amit Joshi', email: 'amit@fitnova.demo', passwordHash: 'Demo@1234', role: 'advisor', stats: { totalCalls: 15, avgScore: 7.2, compliancePct: 87 } }),
    Advisor.create({ orgId: org._id, teamId: teamBeta._id, name: 'Sneha Pillai', email: 'sneha@fitnova.demo', passwordHash: 'Demo@1234', role: 'advisor', stats: { totalCalls: 22, avgScore: 6.5, compliancePct: 80 } }),
    Advisor.create({ orgId: org._id, teamId: teamGamma._id, name: 'Dev Kumar', email: 'dev@fitnova.demo', passwordHash: 'Demo@1234', role: 'advisor', stats: { totalCalls: 20, avgScore: 8.9, compliancePct: 98 } }),
  ]);

  // Create demo calls
  const callData = [
    {
      fileHash: 'demo_hash_001_riya_excellent',
      orgId: org._id, teamId: teamAlpha._id, advisorId: advisors[0]._id,
      source: 'upload', originalFileName: 'riya_priya_call.mp3',
      durationSeconds: 110, status: 'completed', callType: 'sales',
      language: 'en', transcript: mockTranscript,
      rawTranscript: mockTranscript.map((s) => `${s.speaker}: ${s.text}`).join('\n'),
      piiRedacted: true, analysis: mockAnalysis, scores: mockScores,
      issues: [],
    },
    {
      fileHash: 'demo_hash_002_amit_pressure',
      orgId: org._id, teamId: teamAlpha._id, advisorId: advisors[1]._id,
      source: 'upload', originalFileName: 'amit_rahul_call.mp3',
      durationSeconds: 245, status: 'completed', callType: 'sales', language: 'mixed',
      transcript: [
        { speaker: 'advisor', text: 'Rahul bhai, yeh offer kal expire ho raha hai, aaj hi enroll karo.', startMs: 5000, endMs: 9000 },
        { speaker: 'customer', text: 'Bhai mujhe thoda time chahiye sochne ke liye.', startMs: 9200, endMs: 12000 },
        { speaker: 'advisor', text: 'Agar aaj nahi kiya toh price badh jayega, guaranteed results milenge.', startMs: 12200, endMs: 17000 },
      ],
      rawTranscript: 'advisor: Rahul bhai, yeh offer kal expire ho raha hai...',
      piiRedacted: true,
      analysis: {
        summary: 'Advisor used pressure tactics and made false promises of guaranteed results. No needs discovery performed.',
        strengths: ['Enthusiastic pitch'],
        weaknesses: ['Used artificial urgency', 'Made false guarantee claims', 'No needs discovery'],
        coachingSuggestions: ['Never use artificial deadlines', 'Replace guaranteed results with evidence-based outcomes', 'Always start with needs discovery'],
        confidence: 0.88,
      },
      scores: {
        needsDiscovery: { score: 1, explanation: 'No discovery questions asked at all.' },
        rapport: { score: 4, explanation: 'Friendly but immediately went into pressure mode.' },
        productKnowledge: { score: 5, explanation: 'Mentioned results but with false guarantees.' },
        objectionHandling: { score: 2, explanation: 'Responded to hesitation with more pressure.' },
        compliance: { score: 1, explanation: 'Used pressure selling and false promises — high compliance risk.' },
        trialBooking: { score: 0, explanation: 'No trial session offered.' },
        closing: { score: 3, explanation: 'Tried to close without building value.' },
        overall: 2.3,
      },
      issues: [
        { type: 'PressureSelling', severity: 'high', timestampMs: 5000, quotedText: 'yeh offer kal expire ho raha hai, aaj hi enroll karo', reason: 'Artificial urgency tactic to force same-day enrollment.', disputed: false, disputeStatus: 'none' },
        { type: 'FalsePromise', severity: 'high', timestampMs: 12200, quotedText: 'guaranteed results milenge', reason: 'No fitness program can guarantee specific results.', disputed: false, disputeStatus: 'none' },
        { type: 'NoNeedsDiscovery', severity: 'medium', timestampMs: 0, quotedText: 'Rahul bhai, yeh offer kal expire ho raha hai', reason: 'Call started directly with pitch and pressure, no questions asked.', disputed: false, disputeStatus: 'none' },
        { type: 'MissingTrialBooking', severity: 'medium', timestampMs: 0, quotedText: '', reason: 'No trial session was offered at any point.', disputed: false, disputeStatus: 'none' },
      ],
    },
    {
      fileHash: 'demo_hash_003_sneha_wrong_number',
      orgId: org._id, teamId: teamBeta._id, advisorId: advisors[2]._id,
      source: 'upload', originalFileName: 'sneha_call_03.mp3',
      durationSeconds: 18, status: 'ignored', callType: 'wrong_number', language: 'en',
      transcript: [
        { speaker: 'advisor', text: 'Hello, is this Mr. Kapoor?', startMs: 0, endMs: 2000 },
        { speaker: 'customer', text: 'Wrong number', startMs: 2200, endMs: 3500 },
      ],
      rawTranscript: 'advisor: Hello, is this Mr. Kapoor?\ncustomer: Wrong number',
      piiRedacted: false,
      analysis: { summary: 'Wrong number call — ignored by system.', strengths: [], weaknesses: [], coachingSuggestions: [], confidence: 0.99 },
      scores: null, issues: [],
    },
  ];

  await Call.insertMany(callData);

  console.log('\n✅ Seed complete! Demo credentials:');
  console.log('  Director : director@fitnova.demo / Demo@1234');
  console.log('  Leader   : leader.alpha@fitnova.demo / Demo@1234');
  console.log('  Advisor  : riya@fitnova.demo / Demo@1234');
  console.log('  Advisor  : amit@fitnova.demo / Demo@1234 (has flagged issues)');

  await mongoose.disconnect();
};

run().catch((err) => { console.error(err); process.exit(1); });
