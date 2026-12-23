import { Router, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { auth } from '../middleware/auth';
import { AuthRequest } from '../types/interfaces';
import { chatbotRequest } from '../utils/aiService';

const router = Router();
router.use(auth);

const authorization = (req: AuthRequest) =>
  req.header('Authorization') || ('Bearer ' + req.cookies.token);

router.get('/history', async (req: AuthRequest, res: Response) => {
  try {
    const result = await chatbotRequest('/history/' + encodeURIComponent(req.user._id.toString()), authorization(req));
    return res.status(result.status).json(result.body);
  } catch {
    return res.status(502).json({ message: 'Chat history is temporarily unavailable' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  const question = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (question.length < 3 || question.length > 2000) return res.status(400).json({ message: 'Invalid question length' });
  try {
    const result = await chatbotRequest('/ask/', authorization(req), question);
    if (result.status !== 200) return res.status(result.status).json(result.body);
    return res.json({
      aiMessage: { _id: randomUUID(), sender: 'ai', message: result.body.answer, timestamp: new Date() },
      sources: result.body.sources
    });
  } catch {
    return res.status(502).json({ message: 'Chat is temporarily unavailable' });
  }
});

export default router;
