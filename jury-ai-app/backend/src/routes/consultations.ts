import { Response, Router } from 'express';
import mongoose from 'mongoose';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import Consultation from '../models/Consultation';
import User from '../models/User';
import { auth } from '../middleware/auth';
import { validateRequest } from '../middleware/errorHandler';
import { AuthRequest } from '../types/interfaces';

const router = Router();
router.use(auth);

router.get('/', async (req: AuthRequest, res: Response) => {
  const userId = req.user._id;
  const rows = await Consultation.find({ $or: [{ requesterId: userId }, { lawyerId: userId }] })
    .select('-requestId').sort({ createdAt: -1 }).limit(50).lean();
  return res.json({ requests: rows.map(row => ({
    ...row, id: row._id.toString(), received: row.lawyerId.equals(userId)
  })) });
});

const limitRequests = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  keyGenerator: (req: AuthRequest) => String(req.user._id)
});

router.post('/', limitRequests, [
  body('lawyerId').isMongoId(),
  body('requestId').isUUID(4),
  body('mode').isIn(['video', 'phone', 'in-person']),
  body('preferredDate').optional({ values: 'falsy' }).isISO8601({ strict: true }).isLength({ max: 10 }),
  body('note').optional().isString().trim().isLength({ max: 1000 })
], validateRequest, async (req: AuthRequest, res: Response) => {
  const { lawyerId, mode, requestId, preferredDate, note } = req.body;
  const requesterId = req.user._id as mongoose.Types.ObjectId;
  if (requesterId.equals(lawyerId)) {
    return res.status(400).json({ message: 'Choose another lawyer for the consultation' });
  }
  const lawyer = await User.findOne({
    _id: lawyerId, role: 'lawyer', isActive: true, lawyerVerificationStatus: 'verified'
  }).select('name');
  if (!lawyer) return res.status(404).json({ message: 'Verified lawyer not found' });

  const key = { requesterId, requestId };
  const request = await Consultation.findOneAndUpdate(key, {
    $setOnInsert: {
      lawyerId: lawyer._id, requesterName: req.user.name, lawyerName: lawyer.name, mode, preferredDate, note
    }
  }, { upsert: true, new: true, runValidators: true });
  return res.status(201).json({
    message: 'Consultation request delivered to the lawyer’s inbox',
    request: { ...request.toObject(), id: request.id, received: false }
  });
});

export default router;
