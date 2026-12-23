import { Response } from 'express';
import User from '../models/User';
import Chat from '../models/Chat';
import Document from '../models/Document';
import Template from '../models/Template';
import SystemSettings from '../models/SystemSettings';
import { AuthRequest } from '../types/interfaces';
import {
  defaultSystemSettings,
  normalizeSettingsPayload,
  getMergedSystemSettings,
} from '../utils/systemSettings';

const asString = (value: unknown, maxLength = 200): string =>
  typeof value === 'string' ? value.trim().slice(0, maxLength) : '';

const asPositiveInt = (value: unknown, fallback: number, max = 100): number => {
  const parsed = typeof value === 'string' ? Number.parseInt(value, 10) : Number.NaN;
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.min(parsed, max);
};

const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');


// Get dashboard statistics
export const getDashboardStats = async (req: AuthRequest, res: Response) => {
  try {
    const [
      totalUsers,
      totalLawyers,
      pendingVerifications,
      totalChats,
      totalTemplates,
      totalDocuments, recentUsers, recentDocuments, recentTemplates
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'lawyer' }),
      User.countDocuments({ lawyerVerificationStatus: 'pending' }),
      Chat.countDocuments(),
      Template.countDocuments(),
      Document.countDocuments(),
      User.find({}, 'createdAt').sort({ createdAt: -1 }).limit(3).lean(),
      Document.find({}, 'createdAt').sort({ createdAt: -1 }).limit(3).lean(),
      Template.find({}, 'createdAt').sort({ createdAt: -1 }).limit(3).lean()
    ]);

    const recentActivity = [
      ...recentUsers.map(row => ({ type: 'User Registration', description: 'New user registered', timestamp: row.createdAt })),
      ...recentDocuments.map(row => ({ type: 'Document Upload', description: 'Document uploaded', timestamp: row.createdAt })),
      ...recentTemplates.map(row => ({ type: 'Template Created', description: 'New legal template added', timestamp: row.createdAt }))
    ].filter(item => item.timestamp instanceof Date && Number.isFinite(item.timestamp.getTime()))
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, 3);

    res.json({
      totalUsers,
      totalLawyers,
      pendingVerifications,
      totalChats,
      totalPosts: 0, // Community posts removed
      totalTemplates,
      totalDocuments,
      recentActivity
    });
  } catch (error) {
    console.error('Dashboard stats error:');
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics'
    });
  }
};

// Get users with pagination and filtering
export const getUsers = async (req: AuthRequest, res: Response) => {
  try {
    const page = asPositiveInt(req.query.page, 1, 10000);
    const limit = asPositiveInt(req.query.limit, 10, 100);
    const search = asString(req.query.search, 120);
    const role = asString(req.query.role, 40);
    const status = asString(req.query.status, 40);

    const skip = (page - 1) * limit;

    // Build query
    const query: any = {};
    const andConditions: any[] = [];
    if (search) {
      const safeSearch = escapeRegex(search);
      andConditions.push({
        $or: [
        { name: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } }
        ]
      });
    }
    if (role && role !== 'all') {
      query.role = role;
    }
    if (status && status !== 'all') {
      if (status === 'active') {
        andConditions.push({
          $or: [
          { accountStatus: 'active' },
          { accountStatus: { $exists: false }, isActive: true }
          ]
        });
      } else if (status === 'inactive') {
        andConditions.push({
          $or: [
            { accountStatus: 'inactive' },
            { accountStatus: { $exists: false }, isActive: false }
          ]
        });
      } else if (status === 'suspended') {
        query.accountStatus = 'suspended';
      }
    }

    if (andConditions.length > 0) {
      query.$and = andConditions;
    }

    const [users, total] = await Promise.all([
      User.find(query)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(query)
    ]);

    // Map users to match frontend expectations
    const mappedUsers = users.map(user => ({
      _id: user._id,
      username: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isEmailVerified || false,
      status: user.accountStatus || (user.isActive ? 'active' : 'inactive'),
      createdAt: user.createdAt,
      lastLogin: user.lastLogin
    }));

    res.json({
      users: mappedUsers,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get users error:');
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
};

// Update user
export const updateUser = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, email, role, isActive } = req.body;
    const existingUser = await User.findById(id).select('email role isActive accountStatus isEmailVerified');
    if (!existingUser) return res.status(404).json({ message: 'User not found' });
    const updatedEmail = typeof email === 'string' ? email.trim().toLowerCase() : undefined;
    const emailChanged = updatedEmail !== undefined && updatedEmail !== existingUser.email;
    const roleChanged = role !== undefined && role !== existingUser.role;
    const statusChanged = typeof isActive === 'boolean' &&
      (existingUser.isActive !== isActive || existingUser.accountStatus !== (isActive ? 'active' : 'inactive'));
    if (req.user?._id.equals(existingUser._id) && (roleChanged || emailChanged || statusChanged)) {
      return res.status(400).json({ message: 'You cannot change your own admin access' });
    }
    if (roleChanged && role === 'admin' && (emailChanged || !existingUser.isEmailVerified || !existingUser.isActive ||
        existingUser.accountStatus !== 'active' || isActive === false)) {
      return res.status(400).json({ message: 'Only active, email-verified users can become administrators' });
    }
    const updates = {
      ...(name !== undefined ? { name } : {}),
      ...(emailChanged ? { email: updatedEmail, isEmailVerified: false } : {}),
      ...(roleChanged ? { role } : {}),
      ...(statusChanged ? { isActive, accountStatus: isActive ? 'active' : 'inactive' } : {})
    };

    const user = await User.findOneAndUpdate(
      { _id: id, email: existingUser.email, role: existingUser.role, isActive: existingUser.isActive },
      {
        $set: updates,
        ...(roleChanged || statusChanged || emailChanged ? { $inc: { sessionVersion: 1 } } : {}),
        ...(emailChanged ? { $unset: {
          firebaseUid: 1, verificationToken: 1, verificationExpires: 1, resetPasswordToken: 1, resetPasswordExpire: 1
        } } : {})
      },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User updated successfully',
      data: user
    });
  } catch (error) {
    console.error('Update user error:');
    res.status(500).json({
      success: false,
      message: 'Failed to update user'
    });
  }
};

// Delete user
export const deleteUser = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (req.user?._id.equals(String(id))) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own admin account'
      });
    }

    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // TODO: Clean up user-related data (chats, documents, etc.)

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:');
    res.status(500).json({
      success: false,
      message: 'Failed to delete user'
    });
  }
};

// Update user account status (active/inactive/suspended)
export const updateUserStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const status = asString(req.body?.status, 20) as 'active' | 'inactive' | 'suspended';

    if (!['active', 'inactive', 'suspended'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be active, inactive, or suspended'
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (req.user?._id.equals(user._id) && status !== 'active') {
      return res.status(400).json({ message: 'You cannot suspend or deactivate your own admin account' });
    }
    if (user.accountStatus !== status || user.isActive !== (status === 'active')) {
      user.accountStatus = status;
      user.isActive = status === 'active';
      user.$inc('sessionVersion', 1);
      await user.save();
    }

    res.json({
      success: true,
      message: `User status updated to ${status}`,
      data: {
        id: user._id,
        status: user.accountStatus,
        isActive: user.isActive
      }
    });
  } catch (error) {
    console.error('Update user status error:');
    res.status(500).json({
      success: false,
      message: 'Failed to update user status'
    });
  }
};

// Suspend/activate user
export const suspendUser = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (req.user?._id.equals(user._id)) {
      return res.status(400).json({ message: 'You cannot suspend your own admin account' });
    }
    user.$inc('sessionVersion', 1);
    user.isActive = !user.isActive;
    user.accountStatus = user.isActive ? 'active' : 'suspended';
    await user.save();

    res.json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'suspended'} successfully`,
      data: { isActive: user.isActive, status: user.accountStatus }
    });
  } catch (error) {
    console.error('Suspend user error:');
    res.status(500).json({
      success: false,
      message: 'Failed to update user status'
    });
  }
};

// Get lawyers with verification status
export const getLawyers = async (req: AuthRequest, res: Response) => {
  try {
    const page = asPositiveInt(req.query.page, 1, 10000);
    const limit = asPositiveInt(req.query.limit, 10, 100);
    const status = asString(req.query.status, 40);
    const search = asString(req.query.search, 120);

    const skip = (page - 1) * limit;

    const query: any = { $or: [{ role: 'lawyer' }, { lawyerVerificationStatus: { $exists: true } }] };
    
    if (status && status !== 'all') {
      if (status === 'pending') {
        query.lawyerVerificationStatus = 'pending';
      } else if (status === 'verified') {
        query.lawyerVerificationStatus = 'verified';
      } else if (status === 'rejected') {
        query.lawyerVerificationStatus = 'rejected';
      }
    }

    if (search) {
      const safeSearch = escapeRegex(search);
      query.$and = [{ $or: [
        { name: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } }
      ] }];
    }

    const [lawyers, total] = await Promise.all([
      User.find(query)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(query)
    ]);

    // Map lawyers to match frontend expectations
    const mappedLawyers = lawyers.map(lawyer => ({
      _id: lawyer._id,
      username: lawyer.name,
      email: lawyer.email,
      phone: lawyer.profile?.phone || '',
      specializations: lawyer.specialization || [],
      experience: lawyer.experience || 0,
      licenseNumber: lawyer.barNumber || '',
      barAssociation: lawyer.city || '',
      verificationStatus: lawyer.lawyerVerificationStatus || 'pending',
      isVerified: (lawyer.lawyerVerificationStatus || 'pending') === 'verified',
      isActive: lawyer.isActive,
      createdAt: lawyer.createdAt,
      verifiedAt: lawyer.verifiedAt,
      verifiedBy: lawyer.verifiedBy,
      documents: []
    }));

    res.json({
      lawyers: mappedLawyers,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get lawyers error:');
    res.status(500).json({
      success: false,
      message: 'Failed to fetch lawyers'
    });
  }
};

// Verify lawyer
export const verifyLawyer = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status, action, notes, reason } = req.body;

    const requestedStatus = status || (action === 'approve' ? 'verified' : action === 'reject' ? 'rejected' : undefined);

    if (!requestedStatus || !['verified', 'rejected', 'suspended'].includes(requestedStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be verified, rejected, or suspended'
      });
    }

    const lawyer = await User.findById(id);
    if (!lawyer || lawyer.role === 'admin' || (!lawyer.lawyerVerificationStatus && lawyer.role !== 'lawyer')) {
      return res.status(404).json({
        success: false,
        message: 'Lawyer not found'
      });
    }

    lawyer.role = requestedStatus === 'verified' ? 'lawyer' : 'user';
    lawyer.isVerified = requestedStatus === 'verified';
    lawyer.lawyerVerificationStatus = requestedStatus;

    // Add verification notes
    lawyer.verificationNotes = notes || reason;
    lawyer.verifiedAt = new Date();
    lawyer.verifiedBy = req.user?.id;

    if (lawyer.isModified('role') || lawyer.isModified('lawyerVerificationStatus')) lawyer.$inc('sessionVersion', 1);
    await lawyer.save();

    res.json({
      success: true,
      message: `Lawyer ${requestedStatus} successfully`,
      data: lawyer
    });
  } catch (error) {
    console.error('Verify lawyer error:');
    res.status(500).json({
      success: false,
      message: 'Failed to verify lawyer'
    });
  }
};

// Get chat sessions
export const getChatSessions = async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const status = req.query.status as string;

    const skip = (page - 1) * limit;

    const query: any = {};
    if (status) {
      query.status = status;
    }

    const [chats, total] = await Promise.all([
      Chat.find(query)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      Chat.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        chats,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get chat sessions error:');
    res.status(500).json({
      success: false,
      message: 'Failed to fetch chat sessions'
    });
  }
};

// Get documents
export const getDocuments = async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const type = req.query.type as string;

    const skip = (page - 1) * limit;

    const query: any = {};
    if (type) {
      query.type = type;
    }

    const [documents, total] = await Promise.all([
      Document.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Document.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        documents,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get documents error:');
    res.status(500).json({
      success: false,
      message: 'Failed to fetch documents'
    });
  }
};

// Get templates
export const getTemplates = async (req: AuthRequest, res: Response) => {
  try {
    const templates = await Template.find()
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    res.json(templates);
  } catch (error) {
    console.error('Get templates error:');
    res.status(500).json({
      success: false,
      message: 'Failed to fetch templates'
    });
  }
};

// Create template
export const createTemplate = async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, category, content, fields = [] } = req.body;

    const template = new Template({
      title,
      description,
      category,
      content,
      fields,
      createdBy: req.user?.id
    });

    await template.save();
    await template.populate('createdBy', 'name');

    res.status(201).json({
      success: true,
      message: 'Template created successfully',
      data: template
    });
  } catch (error) {
    console.error('Create template error:');
    res.status(500).json({
      success: false,
      message: 'Failed to create template'
    });
  }
};

// Update template
export const updateTemplate = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title, description, category, content, fields } = req.body;
    const template = await Template.findByIdAndUpdate(
      id,
      { $set: { title, description, category, content, fields } },
      { new: true, runValidators: true }
    ).populate('createdBy', 'name');

    if (!template) {
      return res.status(404).json({
        success: false,
        message: 'Template not found'
      });
    }

    res.json({
      success: true,
      message: 'Template updated successfully',
      data: template
    });
  } catch (error) {
    console.error('Update template error:');
    res.status(500).json({
      success: false,
      message: 'Failed to update template'
    });
  }
};

// Update template status (activate/deactivate)
export const updateTemplateStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const template = await Template.findByIdAndUpdate(
      id,
      { isActive, updatedAt: new Date() },
      { new: true, runValidators: true }
    ).populate('createdBy', 'name');

    if (!template) {
      return res.status(404).json({
        success: false,
        message: 'Template not found'
      });
    }

    res.json({
      success: true,
      message: 'Template status updated successfully',
      data: template
    });
  } catch (error) {
    console.error('Update template status error:');
    res.status(500).json({
      success: false,
      message: 'Failed to update template status'
    });
  }
};

// Delete template
export const deleteTemplate = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const template = await Template.findByIdAndDelete(id);
    if (!template) {
      return res.status(404).json({
        success: false,
        message: 'Template not found'
      });
    }

    res.json({
      success: true,
      message: 'Template deleted successfully'
    });
  } catch (error) {
    console.error('Delete template error:');
    res.status(500).json({
      success: false,
      message: 'Failed to delete template'
    });
  }
};

// Get analytics
export const getAnalytics = async (req: AuthRequest, res: Response) => {
  try {
    const period = asString(req.query.period, 8) || '30d';
    const type = asString(req.query.type, 30);
    void type;

    // Calculate date range
    let days = 30;
    if (period === '7d') days = 7;
    else if (period === '90d') days = 90;
    else if (period === '1y') days = 365;

    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Mock analytics data for now
    const analytics = {
      userGrowth: {
        labels: Array.from({ length: days }, (_, i) => {
          const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
          return date.toLocaleDateString();
        }),
        data: Array.from({ length: days }, () => Math.floor(Math.random() * 50) + 10)
      },
      chatSessions: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        data: [120, 150, 180, 200, 160, 90, 100]
      },
      documentTypes: {
        labels: ['Contracts', 'Legal Notices', 'Agreements', 'Patents', 'Others'],
        data: [35, 25, 20, 15, 5]
      },
      performance: {
        avgResponseTime: '2.3s',
        uptime: '99.9%',
        satisfactionRate: '94%',
        activeUsers: 1250
      }
    };

    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    console.error('Get analytics error:');
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics'
    });
  }
};

// Get system settings
export const getSystemSettings = async (req: AuthRequest, res: Response) => {
  try {
    const settings = await getMergedSystemSettings();

    res.json(settings);
  } catch (error) {
    console.error('Get system settings error:');
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system settings'
    });
  }
};

// Update system settings
export const updateSystemSettings = async (req: AuthRequest, res: Response) => {
  try {
    const incoming = (req.body || {}) as Record<string, unknown>;
    const updates = normalizeSettingsPayload(incoming);

    const existingDoc = await SystemSettings.findOne({ key: 'global' }).lean();
    const existingSettings = (existingDoc?.settings || {}) as Record<string, unknown>;

    const mergedSettings = {
      ...defaultSystemSettings,
      ...normalizeSettingsPayload(existingSettings),
      ...updates
    };

    await SystemSettings.findOneAndUpdate(
      { key: 'global' },
      {
        key: 'global',
        settings: mergedSettings,
        updatedBy: req.user?.id
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true
      }
    );
    
    res.json({
      success: true,
      message: 'System settings updated successfully',
      data: mergedSettings
    });
  } catch (error) {
    console.error('Update system settings error:');
    res.status(500).json({
      success: false,
      message: 'Failed to update system settings'
    });
  }
};
