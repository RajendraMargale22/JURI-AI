import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import mongoose from 'mongoose';
import { createHash } from 'node:crypto';
import RevokedSession from '../models/RevokedSession';
import { getMergedSystemSettings } from '../utils/systemSettings';

interface AuthRequest extends Request {
  user?: any;
}

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return secret;
};

export const readSessionToken = (req: Request): string | undefined =>
  req.header('Authorization')?.match(/^Bearer (\S+)$/i)?.[1] || req.cookies?.token;

export const sessionKey = (token: string) => createHash('sha256').update(token).digest('hex');

const isDev = process.env.NODE_ENV !== 'production';

export const auth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const token = readSessionToken(req);

    if (!token) {
      if (isDev) console.log('Auth middleware - No token found');
      return res.status(401).json({ message: 'No token, authorization denied' });
    }
    
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Authentication is temporarily unavailable' });
    }

    const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] }) as jwt.JwtPayload;
    if (!mongoose.isValidObjectId(decoded.userId) || typeof decoded.iat !== 'number' || typeof decoded.exp !== 'number') {
      return res.status(401).json({ message: 'Token is not valid' });
    }
    const [user, revoked, settings] = await Promise.all([
      User.findById(decoded.userId).select('-password +sessionVersion'),
      RevokedSession.exists({ _id: sessionKey(token) }),
      getMergedSystemSettings()
    ]);
    if (revoked || (settings.twoFactorEnabled === true && decoded.mfa !== true)) {
      return res.status(401).json({ message: 'Session expired. Please sign in again.' });
    }

    if (!user) {
      if (isDev) console.log('Auth middleware - User not found for token');
      return res.status(401).json({ message: 'Token is not valid' });
    }

    if (!user.isActive || user.accountStatus === 'suspended' || user.accountStatus === 'inactive') {
      if (isDev) console.log('Auth middleware - User account is deactivated');
      return res.status(401).json({ message: 'Account is deactivated' });
    }

    if ((decoded.version ?? 0) !== (user.sessionVersion ?? 0)) {
      return res.status(401).json({ message: 'Session expired' });
    }
    if (Date.now() >= (decoded.iat + Number(settings.sessionTimeout) * 3600) * 1000) {
      return res.status(401).json({ message: 'Session expired' });
    }
    if (settings.emailVerificationRequired === true && !user.isEmailVerified) {
      return res.status(403).json({ message: 'Verify your email before continuing' });
    }
    req.user = user;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ message: 'Token is not valid' });
    }
    return res.status(503).json({ message: 'Authentication is temporarily unavailable' });
  }
};

export const adminAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await auth(req, res, () => {
      if (req.user && req.user.role === 'admin') {
        next();
      } else {
        res.status(403).json({ message: 'Admin access required' });
      }
    });
  } catch (error) {
    res.status(401).json({ message: 'Authentication failed' });
  }
};

export const lawyerAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await auth(req, res, () => {
      if (req.user && canPublishLegalContent(req.user)) {
        next();
      } else {
        res.status(403).json({ message: 'Lawyer access required' });
      }
    });
  } catch (error) {
    res.status(401).json({ message: 'Authentication failed' });
  }
};

export const canPublishLegalContent = (user: { role: string; lawyerVerificationStatus?: string }) =>
  user.role === 'admin' || (user.role === 'lawyer' && user.lawyerVerificationStatus === 'verified');
