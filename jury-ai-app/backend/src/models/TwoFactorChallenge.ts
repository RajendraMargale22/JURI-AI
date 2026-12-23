import mongoose, { Schema } from 'mongoose';

const twoFactorChallengeSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true },
  sessionVersion: { type: Number, required: true },
  tokenHash: { type: String, required: true, unique: true },
  codeHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, expires: 0 }
});

export default mongoose.model('TwoFactorChallenge', twoFactorChallengeSchema);
