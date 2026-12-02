import React, { useState, useEffect } from 'react';
import { Bell, CheckCheck, Plus, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../utils/axiosInstance';
import toast from 'react-hot-toast';
import SkeletonLoader from '../components/SkeletonLoader';

const Notifications = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('All Alerts');
  const [liveAlerts, setLiveAlerts] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  const adminInfo = JSON.parse(localStorage.getItem('admin_info') || '{}');
  const userRole = (adminInfo.role || 'college_admin').toLowerCase();
  const isStudent = userRole === 'student';
  const isTeacher = userRole.includes('teacher');

  const fetchAll = async () => {
    setLoading(true);
    try {
      const liveUrl = isStudent
        ? '/student-portal/live-notifications'
        : isTeacher
        ? '/teacher-portal/live-notifications'
        : '/notifications/live';

      const [liveRes, annRes] = await Promise.all([
        axiosInstance.get(liveUrl),
        (!isStudent && !isTeacher)
          ? axiosInstance.get('/notifications', { params: { limit: 50 } }).catch(() => ({ data: { data: [] } }))
          : Promise.resolve({ data: { data: [] } })
      ]);

      setLiveAlerts(Array.isArray(liveRes.data) ? liveRes.data : []);
      setAnnouncements(annRes.data?.data || []);
    } catch (error) {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    const onRefresh = () => fetchAll();
    window.addEventListener('live-notification', onRefresh);
    return () => window.removeEventListener('live-notification', onRefresh);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      const markUrl = isStudent
        ? '/student-portal/live-notifications'
        : isTeacher
        ? '/teacher-portal/live-notifications'
        : '/notifications/live/mark-read';
      await axiosInstance.put(markUrl);
      setLiveAlerts(prev => prev.map(n => ({ ...n, isRead: true })));
      window.dispatchEvent(new CustomEvent('live-notification'));
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to mark notifications as read');
    }
  };

  const filteredLive = activeTab === 'Unread' ? liveAlerts.filter(n => !n.isRead) : liveAlerts;

  return (
    <div className="font-['Inter'] flex flex-col gap-6">
      {/* Tabs */}
      <div className="flex items-center justify-between border-b border-gray-200 flex-wrap gap-3">
        <div className="flex items-center gap-8">
          {['All Alerts', 'Unread', ...(!isStudent && !isTeacher ? ['Announcements'] : [])].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-4 text-[14px] font-medium transition-colors relative ${
                activeTab === tab
                  ? 'text-primary'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab}
              {tab === 'Unread' && liveAlerts.filter(n => !n.isRead).length > 0 && (
                <span className="ml-2 px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-red-500 text-white">
                  {liveAlerts.filter(n => !n.isRead).length}
                </span>
              )}
              {activeTab === tab && (
                <div className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-t-full"></div>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 pb-3">
          <button
            onClick={handleMarkAllRead}
            disabled={liveAlerts.every(n => n.isRead)}
            className="px-3.5 py-2 border border-gray-200 rounded-lg text-[13px] font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-1.5 disabled:opacity-50"
          >
            <CheckCheck size={15} /> Mark All Read
          </button>
          <button
            onClick={fetchAll}
            className="p-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50"
            title="Refresh"
          >
            <RefreshCw size={15} />
          </button>
          {!isStudent && !isTeacher && (
            <button
              onClick={() => navigate('/notice')}
              className="bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-lg text-[13px] font-semibold flex items-center gap-2 transition-colors shadow-sm"
            >
              <Plus size={16} />
              New Notice
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 flex flex-col">
        {loading ? (
          <div className="p-6"><SkeletonLoader type="table" rows={5} cols={4} /></div>
        ) : activeTab === 'Announcements' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[700px]">
              <thead>
                <tr className="bg-gray-50/50">
                  <th className="px-6 py-4 text-[12px] font-semibold text-gray-600">#</th>
                  <th className="px-6 py-4 text-[12px] font-semibold text-gray-600">Title</th>
                  <th className="px-6 py-4 text-[12px] font-semibold text-gray-600">Audience</th>
                  <th className="px-6 py-4 text-[12px] font-semibold text-gray-600">Published On</th>
                  <th className="px-6 py-4 text-[12px] font-semibold text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {announcements.length === 0 ? (
                  <tr><td colSpan="5" className="py-12 text-center text-gray-400 text-[13px]">No announcements found.</td></tr>
                ) : announcements.map((item, idx) => (
                  <tr key={item._id || idx} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 text-[13px] text-gray-800 font-medium">{idx + 1}</td>
                    <td className="px-6 py-4 text-[13px] text-gray-800 font-medium">{item.title}</td>
                    <td className="px-6 py-4 text-[13px] text-gray-600">{item.audience}</td>
                    <td className="px-6 py-4 text-[13px] text-gray-600">{item.dateOfPublishing ? new Date(item.dateOfPublishing).toLocaleDateString('en-IN') : '-'}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                        item.status === 'Published' ? 'bg-green-50 text-green-600 border border-green-100' : 'bg-orange-50 text-orange-600 border border-orange-100'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredLive.length === 0 ? (
              <div className="py-14 text-center text-gray-400">
                <Bell size={32} className="mx-auto mb-2 opacity-40" />
                <p className="text-[13px] font-medium">No notifications found.</p>
              </div>
            ) : filteredLive.map((n) => (
              <div
                key={n._id}
                onClick={() => { if (n.link) navigate(n.link); }}
                className={`p-5 flex items-start justify-between gap-4 hover:bg-gray-50/70 transition-colors ${n.link ? 'cursor-pointer' : ''} ${!n.isRead ? 'bg-primary/5' : ''}`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className={`text-[14px] text-gray-900 ${!n.isRead ? 'font-bold' : 'font-semibold'}`}>{n.title}</h4>
                    {!n.isRead && <span className="px-2 py-0.5 rounded-full bg-primary text-white text-[10px] font-bold">New</span>}
                  </div>
                  <p className="text-[13px] text-gray-600">{n.message}</p>
                  <p className="text-[11px] text-gray-400">{n.type || 'Notification'} • {new Date(n.createdAt).toLocaleString('en-IN')}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
