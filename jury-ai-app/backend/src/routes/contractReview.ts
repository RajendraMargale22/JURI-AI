import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { auth } from '../middleware/auth';
import { AuthRequest } from '../types/interfaces';
import { getMergedSystemSettings } from '../utils/systemSettings';

const router = Router();
const limits = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, fieldSize: 250_000, files: 1, fields: 1, parts: 3 }
});
const reviewQuota = rateLimit({
  windowMs: 60_000,
  limit: 10,
  keyGenerator: (req: AuthRequest) => String(req.user._id),
  standardHeaders: 'draft-8',
  legacyHeaders: false
});

router.post('/analyze', auth, reviewQuota, limits.single('file'), async (req, res) => {
  const settings = await getMergedSystemSettings();
  if (settings.documentAnalysisEnabled === false) {
    return res.status(403).json({ message: 'Contract review is currently disabled' });
  }
  const apiKey = process.env.CONTRACT_REVIEW_API_KEY?.trim();
  if (!apiKey) {
    console.error('Contract review requires CONTRACT_REVIEW_API_KEY on the API server.');
    return res.status(503).json({ message: 'Contract review is not configured. Contact the administrator.' });
  }
  const form = new FormData();
  if (typeof req.body?.contract_text === 'string') form.set('contract_text', req.body.contract_text);
  if (req.file) {
    const file = new Blob([new Uint8Array(req.file.buffer)], { type: req.file.mimetype });
    form.set('file', file, req.file.originalname);
  }
  try {
    const baseUrl = process.env.CONTRACT_REVIEW_URL || 'http://127.0.0.1:8001';
    const response = await fetch(new URL('/contract-review/analyze', baseUrl), {
      method: 'POST',
      headers: { 'X-API-Key': apiKey },
      body: form,
      redirect: 'error',
      signal: AbortSignal.timeout(120_000)
    });
    if (response.status === 401) {
      console.error('Review service rejected its API key. Check the configuration of both backends.');
      return res.status(503).json({ message: 'Contract review is not configured. Contact the administrator.' });
    }
    if (response.status === 503) {
      return res.status(503).json({ message: 'Contract review is busy. Please try again shortly.' });
    }
    return res.status(response.status).json(await response.json());
  } catch {
    return res.status(502).json({ message: 'Contract review service is unavailable' });
  }
});

export default router;
