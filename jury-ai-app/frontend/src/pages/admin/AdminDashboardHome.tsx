import { apiBaseUrl } from '../../services/api';
import React, { useState, useEffect } from 'react';

interface DashboardStats {
  totalUsers: number;
  totalLawyers: number;
  pendingVerifications: number;
  totalChats: number;
  totalTemplates: number;
  totalDocuments: number;
  recentActivity: {
    type: string;
    description: string;
    timestamp: string;
  }[];
}

const AdminDashboardHome: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalLawyers: 0,
    pendingVerifications: 0,
    totalChats: 0,
    totalTemplates: 0,
    totalDocuments: 0,
    recentActivity: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${apiBaseUrl}/admin/dashboard`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
      });

      if (response.ok) {
        const responseData = await response.json();
        // Handle responseEnvelope: data may be at top level (spread) or under .data
        const stats = responseData.totalUsers !== undefined ? responseData : (responseData.data || responseData);
        setStats({
          totalUsers: stats.totalUsers || 0,
          totalLawyers: stats.totalLawyers || 0,
          pendingVerifications: stats.pendingVerifications || 0,
          totalChats: stats.totalChats || 0,
          totalTemplates: stats.totalTemplates || 0,
          totalDocuments: stats.totalDocuments || 0,
          recentActivity: stats.recentActivity || []
        });
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 style={{ 
          color: 'var(--ink)',
          background: 'linear-gradient(135deg, #086b5e, #135655)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>Dashboard Overview</h2>
        <button 
          className="btn" 
          onClick={fetchDashboardStats}
          style={{
            background: '#edf6f3',
            border: '1px solid #daeae5',
            color: '#086b5e',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = '#daeae5'}
          onMouseLeave={(e) => e.currentTarget.style.background = '#edf6f3'}
        >
          <i className="fas fa-sync-alt me-2"></i>
          Refresh
        </button>
      </div>

      {/* Stats Cards */}
      <div className="row mb-4">
        <div className="col-md-3 mb-3">
          <div className="card admin-stat" style={{
            background: 'linear-gradient(135deg, #daeae5, rgba(59, 130, 246, 0.2))',
            border: '1px solid #daeae5',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2)',
            transition: 'all 0.3s ease'
          }}>
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <div>
                  <h6 className="card-title" style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Total Users</h6>
                  <h2 className="mb-0" style={{ fontSize: '2rem', fontWeight: 700 }}>{stats.totalUsers}</h2>
                </div>
                <div className="align-self-center">
                  <i className="fas fa-users fa-2x" style={{ opacity: 0.5 }}></i>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-3 mb-3">
          <div className="card admin-stat" style={{
            background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.2), rgba(16, 185, 129, 0.2))',
            border: '1px solid rgba(34, 197, 94, 0.3)',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2)',
            transition: 'all 0.3s ease'
          }}>
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <div>
                  <h6 className="card-title" style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Total Lawyers</h6>
                  <h2 className="mb-0" style={{ fontSize: '2rem', fontWeight: 700 }}>{stats.totalLawyers}</h2>
                </div>
                <div className="align-self-center">
                  <i className="fas fa-balance-scale fa-2x" style={{ opacity: 0.5 }}></i>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-3 mb-3">
          <div className="card admin-stat" style={{
            background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.2), rgba(245, 158, 11, 0.2))',
            border: '1px solid rgba(251, 191, 36, 0.3)',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2)',
            transition: 'all 0.3s ease'
          }}>
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <div>
                  <h6 className="card-title" style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Pending Verifications</h6>
                  <h2 className="mb-0" style={{ fontSize: '2rem', fontWeight: 700 }}>{stats.pendingVerifications}</h2>
                </div>
                <div className="align-self-center">
                  <i className="fas fa-clock fa-2x" style={{ opacity: 0.5 }}></i>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-3 mb-3">
          <div className="card admin-stat" style={{
            background: 'linear-gradient(135deg, #daeae5, rgba(139, 92, 246, 0.2))',
            border: '1px solid #daeae5',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2)',
            transition: 'all 0.3s ease'
          }}>
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <div>
                  <h6 className="card-title" style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Total Chats</h6>
                  <h2 className="mb-0" style={{ fontSize: '2rem', fontWeight: 700 }}>{stats.totalChats}</h2>
                </div>
                <div className="align-self-center">
                  <i className="fas fa-comments fa-2x" style={{ opacity: 0.5 }}></i>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Stats Row */}
      <div className="row mb-4">
        <div className="col-md-6 mb-3">
          <div className="card" style={{
            background: '#fff',
            border: '1px solid var(--line)',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
          }}>
            <div className="card-body text-center">
              <i className="fas fa-file-alt fa-3x mb-3" style={{ color: '#086b5e' }}></i>
              <h4 style={{ color: 'var(--ink)', fontSize: '2rem', fontWeight: 700 }}>{stats.totalTemplates}</h4>
              <p className="mb-0" style={{ color: 'var(--muted)' }}>Legal Templates</p>
            </div>
          </div>
        </div>

        <div className="col-md-6 mb-3">
          <div className="card" style={{
            background: '#fff',
            border: '1px solid var(--line)',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
          }}>
            <div className="card-body text-center">
              <i className="fas fa-folder fa-3x mb-3" style={{ color: '#135655' }}></i>
              <h4 style={{ color: 'var(--ink)', fontSize: '2rem', fontWeight: 700 }}>{stats.totalDocuments}</h4>
              <p className="mb-0" style={{ color: 'var(--muted)' }}>Documents</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card" style={{
        background: '#fff',
        border: '1px solid var(--line)',
        backdropFilter: 'blur(10px)',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
      }}>
        <div className="card-header" style={{ 
          background: '#fff',
          borderBottom: '1px solid var(--line)'
        }}>
          <h5 className="mb-0" style={{ color: 'var(--ink)' }}>Recent Activity</h5>
        </div>
        <div className="card-body">
          {stats.recentActivity && stats.recentActivity.length > 0 ? (
            <div className="list-group list-group-flush">
              {stats.recentActivity.map((activity, index) => (
                <div key={index} className="list-group-item d-flex justify-content-between align-items-start" style={{
                  background: 'transparent',
                  border: 'none',
                  borderBottom: index < stats.recentActivity.length - 1 ? '1px solid var(--line)' : 'none',
                  padding: '1rem 0'
                }}>
                  <div className="ms-2 me-auto">
                    <div className="fw-bold" style={{ color: 'var(--ink)' }}>{activity.type}</div>
                    <p className="mb-1" style={{ color: 'var(--muted)' }}>{activity.description}</p>
                  </div>
                  <small style={{ color: 'var(--muted)' }}>
                    {new Date(activity.timestamp).toLocaleDateString()}
                  </small>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center mb-0" style={{ color: 'var(--muted)' }}>No recent activity</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardHome;
