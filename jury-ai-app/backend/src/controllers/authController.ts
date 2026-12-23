import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User';
import { getMergedSystemSettings } from '../utils/systemSettings';
import { AuthRequest, IUser } from '../types/interfaces';
import { sendEmail, verifyEmailConfig } from '../utils/emailService';
import { verifyFirebaseIdToken } from '../utils/firebaseAdmin';
import { canPublishLegalContent, readSessionToken, sessionKey } from '../middleware/auth';
import RevokedSession from '../models/RevokedSession';
import TwoFactorChallenge from '../models/TwoFactorChallenge';

const TWO_FACTOR_TTL_MS = 10 * 60 * 1000;
const digest = (value: string) => crypto.createHash('sha256').update(value).digest('hex');
const frontendUrl = () => (process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:3000').replace(/\/$/, '');
const activeAccount = (user: IUser) =>
  user.isActive && user.accountStatus !== 'suspended' && user.accountStatus !== 'inactive';

const parseBoolean = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback;

const parseNumber = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const getAuthSettings = async () => {
  const settings = await getMergedSystemSettings();
  return {
    registrationEnabled: parseBoolean(settings.registrationEnabled, true),
    socialLoginEnabled: parseBoolean(settings.socialLoginEnabled, false),
    twoFactorEnabled: parseBoolean(settings.twoFactorEnabled, false),
    emailVerificationRequired: parseBoolean(settings.emailVerificationRequired, true),
    sessionTimeout: parseNumber(settings.sessionTimeout, 24),
    maxLoginAttempts: parseNumber(settings.maxLoginAttempts, 5),
    lockoutDuration: parseNumber(settings.lockoutDuration, 15),
    chatEnabled: parseBoolean(settings.chatEnabled, true),
    templatesEnabled: parseBoolean(settings.templatesEnabled, true),
    documentAnalysisEnabled: parseBoolean(settings.documentAnalysisEnabled, true),
    passwordMinLength: parseNumber(settings.passwordMinLength, 8),
    passwordRequireUppercase: parseBoolean(settings.passwordRequireUppercase, true),
    passwordRequireNumbers: parseBoolean(settings.passwordRequireNumbers, true),
    passwordRequireSpecialChars: parseBoolean(settings.passwordRequireSpecialChars, false),
  };
};

const validatePasswordWithSettings = (password: string, settings: Awaited<ReturnType<typeof getAuthSettings>>): string | null => {
  if (Buffer.byteLength(password, 'utf8') > 72) return 'Password must not exceed 72 UTF-8 bytes';
  if (password.length < settings.passwordMinLength) {
    return `Password must be at least ${settings.passwordMinLength} characters long`;
  }
  if (settings.passwordRequireUppercase && !/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter';
  }
  if (settings.passwordRequireNumbers && !/\d/.test(password)) {
    return 'Password must contain at least one number';
  }
  if (settings.passwordRequireSpecialChars && !/[^A-Za-z0-9]/.test(password)) {
    return 'Password must contain at least one special character';
  }
  return null;
};

const createTwoFactorChallenge = async (user: IUser) => {
  const token = crypto.randomBytes(24).toString('hex');
  const code = crypto.randomInt(100000, 1000000).toString();
  const challenge = await TwoFactorChallenge.create({
    userId: user._id,
    sessionVersion: user.sessionVersion ?? 0,
    tokenHash: digest(token),
    codeHash: digest(token + code),
    expiresAt: new Date(Date.now() + TWO_FACTOR_TTL_MS)
  });
  try {
    await sendEmail({ to: user.email, subject: 'Jury AI login code', template: 'login-code', data: { code } });
  } catch (error) {
    await challenge.deleteOne();
    throw error;
  }
  return token;
};

const buildAuthenticatedPayload = (user: any, token: string) => ({
  success: true,
  message: 'Authentication successful',
  token,
  user: {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    lawyerVerificationStatus: user.lawyerVerificationStatus,
    canPublishLegalContent: canPublishLegalContent(user),
    isEmailVerified: user.isEmailVerified,
    avatar: user.avatar
  }
});

const issueAuthResponse = (res: Response, user: IUser, sessionTimeout: number, status = 200, mfa = false) => {
  const durationSeconds = Math.max(1, Math.min(168, sessionTimeout)) * 3600;
  const token = jwt.sign(
    { userId: user._id.toString(), version: user.sessionVersion ?? 0, mfa },
    getJwtSecret(),
    { expiresIn: durationSeconds, algorithm: 'HS256', jwtid: crypto.randomUUID() }
  );

  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: durationSeconds * 1000
  });

  res.status(status).json(buildAuthenticatedPayload(user, token));
};

const asString = (value: unknown, maxLength = 250): string =>
  typeof value === 'string' ? value.trim().slice(0, maxLength) : '';

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return secret;
};

const sendVerification = async (user: IUser) => {
  const token = crypto.randomBytes(32).toString('hex');
  const result = await User.updateOne({ _id: user._id, email: user.email, isEmailVerified: false }, {
    $set: { verificationToken: digest(token), verificationExpires: new Date(Date.now() + 60 * 60 * 1000) }
  });
  if (!result.matchedCount) throw new Error('Account changed during verification');
  await sendEmail({
    to: user.email,
    subject: 'Verify your Jury AI email',
    template: 'verification',
    data: { name: 'Jury AI user', verificationUrl: frontendUrl() + '/verify-email#' + token }
  });
};

const completeLogin = async (res: Response, user: IUser, settings: Awaited<ReturnType<typeof getAuthSettings>>, status = 200) => {
  if (settings.emailVerificationRequired && !user.isEmailVerified) {
    await sendVerification(user);
    return res.status(status).json({ success: true, verificationRequired: true, message: 'Check your email for a verification link' });
  }
  if (settings.twoFactorEnabled) {
    if (!user.isEmailVerified) {
      await sendVerification(user);
      return res.status(status).json({ success: true, verificationRequired: true, message: 'Verify your email to receive login codes' });
    }
    const twoFactorToken = await createTwoFactorChallenge(user);
    return res.status(status).json({ success: true, requiresTwoFactor: true, twoFactorToken });
  }
  await User.updateOne({ _id: user._id }, { $set: { lastLogin: new Date() } });
  issueAuthResponse(res, user, settings.sessionTimeout, status);
};

// Register new user
export const register = async (req: Request, res: Response) => {
  try {
    const authSettings = await getAuthSettings();
    const name = asString(req.body?.name, 100);
    const email = asString(req.body?.email, 200).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!authSettings.registrationEnabled) {
      return res.status(403).json({
        success: false,
        message: 'New registrations are currently disabled by the administrator'
      });
    }

    // Validation
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    const passwordError = validatePasswordWithSettings(password, authSettings);
    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Create new user
    const user = await User.create({
      name,
      email,
      password,
      role: 'user',
      isVerified: false
    });

    await completeLogin(res, user, authSettings, 201);
  } catch (error: any) {
    if (error?.code === 11000) return res.status(409).json({ message: 'Email is already registered' });
    console.error('Registration failed');
    res.status(500).json({
      success: false,
      message: 'Registration could not be completed. If your account was created, sign in to retry verification.'
    });
  }
};

// Login user
export const login = async (req: Request, res: Response) => {
  try {
    const email = asString(req.body?.email, 200).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    // Validation
    if (!email || !password || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    const authSettings = await getAuthSettings();
    // Find user by email
    const user = await User.findOne({ email }).select('+sessionVersion +loginFailures +lastLoginFailure');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check if account is active
    if (!activeAccount(user)) {
      return res.status(401).json({
        success: false,
        message: 'Account has been deactivated. Please contact support.'
      });
    }

    const failureWindow = new Date(Date.now() - authSettings.lockoutDuration * 60 * 1000);
    if ((user.loginFailures ?? 0) >= authSettings.maxLoginAttempts &&
        user.lastLoginFailure && user.lastLoginFailure > failureWindow) {
      return res.status(429).json({ message: 'Too many login attempts. Try again later.' });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      await User.collection.updateOne({ _id: user._id }, [{
        $set: {
          loginFailures: { $cond: [
            { $gt: ['$lastLoginFailure', failureWindow] },
            { $add: [{ $ifNull: ['$loginFailures', 0] }, 1] },
            1
          ] },
          lastLoginFailure: new Date()
        }
      }]);
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    await User.updateOne({ _id: user._id }, { $unset: { loginFailures: 1, lastLoginFailure: 1 } });
    await completeLogin(res, user, authSettings);
  } catch (error: any) {
    console.error('Sign-in unavailable');
    res.status(503).json({
      success: false,
      message: 'Sign-in is temporarily unavailable. Please try again shortly.'
    });
  }
};

// Logout user
export const logout = async (req: Request, res: Response) => {
  res.clearCookie('token', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
  const token = readSessionToken(req);
  if (token) {
    try {
      const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] }) as jwt.JwtPayload;
      if (typeof decoded.exp === 'number') {
        await RevokedSession.updateOne({ _id: sessionKey(token) }, {
          $set: { expiresAt: new Date(decoded.exp * 1000) }
        }, { upsert: true });
      }
    } catch (error) {
      if (!(error instanceof jwt.JsonWebTokenError)) {
        return res.status(503).json({ message: 'Could not revoke this session. Please retry.' });
      }
    }
  }
  return res.json({ success: true, message: 'Logged out successfully' });
};

// Get user profile
export const getProfile = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authenticated'
      });
    }

    const settings = await getMergedSystemSettings();
    res.json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        lawyerVerificationStatus: req.user.lawyerVerificationStatus,
        canPublishLegalContent: canPublishLegalContent(req.user),
        chatEnabled: settings.chatEnabled,
        chatRateLimit: settings.chatRateLimit,
        isEmailVerified: req.user.isEmailVerified,
        avatar: req.user.avatar,
        phone: req.user.profile?.phone,
        bio: req.user.profile?.bio
      }
    });
  } catch (error: any) {
    console.error('Get profile error:');
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Update user profile
export const updateProfile = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authenticated'
      });
    }

    const name = asString(req.body?.name, 100);
    const phone = req.body?.phone === undefined ? undefined : asString(req.body?.phone, 30);
    const bio = req.body?.bio === undefined ? undefined : asString(req.body?.bio, 500);
    const address = req.body?.address === undefined ? undefined : asString(req.body?.address, 300);

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update fields
    if (name) user.name = name;
    if (phone !== undefined) {
      if (!user.profile) user.profile = {};
      user.profile.phone = phone;
    }
    if (bio !== undefined) {
      if (!user.profile) user.profile = {};
      user.profile.bio = bio;
    }
    if (address !== undefined) {
      if (!user.profile) user.profile = {};
      user.profile.address = address;
    }

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        avatar: user.avatar,
        phone: user.profile?.phone,
        bio: user.profile?.bio,
        address: user.profile?.address
      }
    });
  } catch (error: any) {
    console.error('Update profile error:');
    res.status(500).json({
      success: false,
      message: 'Server error during profile update'
    });
  }
};

// Google login/signup via Firebase ID token
export const googleAuth = async (req: Request, res: Response) => {
  try {
    const authSettings = await getAuthSettings();
    const idToken = asString(req.body?.idToken, 5000);

    if (!authSettings.socialLoginEnabled) {
      return res.status(403).json({
        success: false,
        message: 'Social login is currently disabled by the administrator'
      });
    }

    if (!idToken) {
      return res.status(400).json({
        success: false,
        message: 'Firebase ID token is required'
      });
    }

    const decoded = await verifyFirebaseIdToken(idToken);
    const email = (decoded.email || '').toLowerCase();

    if (!email || !decoded.email_verified || decoded.firebase.sign_in_provider !== 'google.com') {
      return res.status(400).json({
        success: false,
        message: 'A verified Google account is required'
      });
    }

    let user = await User.findOne({ email }).select('+firebaseUid +sessionVersion');

    if (!user) {
      if (!authSettings.registrationEnabled) {
        return res.status(403).json({ message: 'New registrations are disabled' });
      }
      user = await User.create({
        name: decoded.name || email.split('@')[0],
        email,
        password: crypto.randomBytes(32).toString('hex'),
        role: 'user',
        firebaseUid: decoded.uid,
        isEmailVerified: true,
        avatar: decoded.picture || ''
      });
    }

    if (!activeAccount(user)) {
      return res.status(401).json({
        success: false,
        message: 'Account has been deactivated. Please contact support.'
      });
    }

    if (user.firebaseUid !== decoded.uid) {
      if (user.firebaseUid || !user.isEmailVerified || user.role === 'admin') {
        return res.status(403).json({ message: 'Use your account email and password to sign in. Google is not linked to this account.' });
      }
      const linked = await User.updateOne({ _id: user._id, email, role: { $ne: 'admin' }, isEmailVerified: true, firebaseUid: { $exists: false } }, {
        $set: { firebaseUid: decoded.uid }
      });
      if (linked.modifiedCount !== 1) return res.status(409).json({ message: 'Retry signing in with Google' });
    }

    await completeLogin(res, user, authSettings);
  } catch (error: any) {
    console.error('Google authentication failed');
    res.status(401).json({
      success: false,
      message: 'Google authentication failed'
    });
  }
};

export const verifyTwoFactor = async (req: Request, res: Response) => {
  try {
    const twoFactorToken = asString(req.body?.twoFactorToken, 100);
    const code = asString(req.body?.code, 10);

    if (!twoFactorToken || !code) {
      return res.status(400).json({
        success: false,
        message: 'Two-factor token and code are required'
      });
    }

    const challengeFilter = {
      tokenHash: digest(twoFactorToken),
      expiresAt: { $gt: new Date() },
      attempts: { $lt: 5 }
    };
    const challenge = await TwoFactorChallenge.findOneAndDelete({
      ...challengeFilter, codeHash: digest(twoFactorToken + code)
    });
    if (!challenge) {
      await TwoFactorChallenge.updateOne(challengeFilter, { $inc: { attempts: 1 } });
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired two-factor code'
      });
    }

    const user = await User.findById(challenge.userId).select('+sessionVersion');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (!activeAccount(user) || !user.isEmailVerified || challenge.sessionVersion !== (user.sessionVersion ?? 0)) {
      return res.status(401).json({
        success: false,
        message: 'Account has been deactivated. Please contact support.'
      });
    }

    const settings = await getAuthSettings();
    await User.updateOne({ _id: user._id }, { $set: { lastLogin: new Date() } });
    issueAuthResponse(res, user, settings.sessionTimeout, 200, true);
  } catch (error: any) {
    console.error('Two-factor verification error:');
    res.status(500).json({
      success: false,
      message: 'Two-factor verification is temporarily unavailable'
    });
  }
};

export const getPublicAuthSettings = async (req: Request, res: Response) => {
  try {
    const settings = await getAuthSettings();
    res.json(settings);
  } catch (error: any) {
    console.error('Auth settings fetch error:');
    res.status(500).json({
      success: false,
      message: 'Failed to fetch authentication settings'
    });
  }
};

export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const email = asString(req.body?.email, 200).toLowerCase();

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your email address'
      });
    }

    const unavailable = () => res.status(503).json({
      success: false, message: 'Password reset email is temporarily unavailable. Please try again later.'
    });
    // Report a sender outage identically for all addresses, before issuing a token.
    if (!await verifyEmailConfig()) return unavailable();
    const user = await User.findOne({ email }).select('+resetPasswordToken +resetPasswordExpire');
    const response = { success: true, message: 'If an account matches, check your inbox and spam folder for a reset link.' };

    // Avoid account enumeration
    if (!user) {
      return res.json(response);
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = digest(resetToken);
    const resetUrl = new URL('/reset-password', frontendUrl());
    resetUrl.hash = resetToken;

    const result = await User.updateOne({ _id: user._id, email }, {
      $set: { resetPasswordToken: hashedToken, resetPasswordExpire: new Date(Date.now() + 60 * 60 * 1000) }
    });
    if (!result.matchedCount) return res.json(response);

    try {
      await sendEmail({
        to: user.email,
        subject: 'Jury AI Password Reset',
        template: 'password-reset',
        data: {
          name: 'Jury AI user',
          resetUrl: resetUrl.href,
        }
      });
    } catch {
      // Never undo a newer reset or a password change while the mail was in flight.
      const restore = user.resetPasswordToken && user.resetPasswordExpire && user.resetPasswordExpire > new Date()
        ? { $set: { resetPasswordToken: user.resetPasswordToken, resetPasswordExpire: user.resetPasswordExpire } }
        : { $unset: { resetPasswordToken: 1, resetPasswordExpire: 1 } };
      await User.updateOne({ _id: user._id, email, resetPasswordToken: hashedToken }, restore);
      // A rejection specific to one recipient must not disclose account membership.
      if (!await verifyEmailConfig()) return unavailable();
    }

    return res.json(response);
  } catch (error: any) {
    console.error('Forgot password error:');
    return res.status(500).json({
      success: false,
      message: 'Server error during password reset request'
    });
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const token = asString(req.body?.token, 500);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        message: 'Reset token and new password are required'
      });
    }

    const authSettings = await getAuthSettings();
    const passwordError = validatePasswordWithSettings(password, authSettings);
    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const updated = await User.updateOne({
      resetPasswordToken: digest(token),
      resetPasswordExpire: { $gt: new Date() }
    }, {
      $set: { password: passwordHash },
      $unset: { resetPasswordToken: 1, resetPasswordExpire: 1, loginFailures: 1, lastLoginFailure: 1 },
      $inc: { sessionVersion: 1 }
    });
    if (updated.modifiedCount !== 1) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    return res.json({
      success: true,
      message: 'Password reset successful. Please sign in with your new password.'
    });
  } catch (error: any) {
    console.error('Reset password error:');
    return res.status(500).json({
      success: false,
      message: 'Password reset is temporarily unavailable'
    });
  }
};

export const verifyEmail = async (req: Request, res: Response) => {
  const token = asString(req.body?.token, 64);
  if (!/^[a-f0-9]{64}$/.test(token)) return res.status(400).json({ message: 'Invalid verification link' });
  const result = await User.updateOne({
    verificationToken: digest(token), verificationExpires: { $gt: new Date() }, isEmailVerified: false
  }, {
    $set: { isEmailVerified: true },
    $unset: { verificationToken: 1, verificationExpires: 1 }
  });
  if (result.modifiedCount !== 1) return res.status(400).json({ message: 'Verification link has expired or was already used' });
  return res.json({ message: 'Email verified. You can now sign in.' });
};
