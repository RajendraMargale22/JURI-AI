import mongoose, { Schema } from 'mongoose';

const consultationSchema = new Schema({
  requesterId: { type: Schema.Types.ObjectId, required: true, index: true },
  lawyerId: { type: Schema.Types.ObjectId, required: true, index: true },
  requesterName: { type: String, required: true },
  lawyerName: { type: String, required: true },
  mode: { type: String, enum: ['video', 'phone', 'in-person'], required: true },
  preferredDate: { type: String, default: '' },
  note: { type: String, maxlength: 1000, default: '' },
  status: { type: String, enum: ['pending'], default: 'pending' },
  requestId: { type: String, required: true }
}, { timestamps: true });

consultationSchema.index({ requesterId: 1, requestId: 1 }, { unique: true });
export default mongoose.model('Consultation', consultationSchema);
