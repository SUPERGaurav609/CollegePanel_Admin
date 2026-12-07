import React, { useState, useEffect, useMemo } from 'react';
import { Bell, BellRing, CheckCheck, Plus, RefreshCw, Send, Users, Smartphone, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../utils/axiosInstance';
import toast from 'react-hot-toast';
import SkeletonLoader from '../components/SkeletonLoader';
import { requestNotificationPermission } from '../config/firebase';

const SEMESTERS = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6', 'Sem 7', 'Sem 8'];

const Notifications = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('All Alerts');
  const [liveAlerts, setLiveAlerts] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  // Push status
  const [notifPerm, setNotifPerm] = useState(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const [hasFcmToken, setHasFcmToken] = useState(() => !!localStorage.getItem('fcm_token'));
  const [pushActionLoading, setPushActionLoading] = useState(false);

  // Send Notification modal state
  const [showSendModal, setShowSendModal] = useState(false);
  const [sending, setSending] = useState(false);
  const [coursesList, setCoursesList] = useState([]);
  const [branchesList, setBranchesList] = useState([]);
  const [academicCourseRows, setAcademicCourseRows] = useState([]);
  const [previewCounts, setPreviewCounts] = useState({ studentCount: 0, staffCount: 0, totalRecipients: 0, deviceTokensCount: 0 });
  const [previewLoading, setPreviewLoading] = useState(false);

  const [sendForm, setSendForm] = useState({
    title: '',
    message: '',
    type: 'Announcement',
    audience: 'All',
    targetCourse: '',
    targetBranch: '',
    targetSemester: '',
    targetDepartment: '',
    link: ''
  });

  const adminInfo = JSON.parse(localStorage.getItem('admin_info') || '{}');
  const userRole = (adminInfo.role || 'college_admin').toLowerCase();
  const isStudent = userRole === 'student';
  const isTeacher = userRole.includes('teacher') && adminInfo.designation !== 'HOD';
  const canBroadcast = !isStudent && !isTeacher;

  const syncPushStatus = () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPerm(Notification.permission);
    }
    setHasFcmToken(!!localStorage.getItem('fcm_token'));
  };

  const fetchAll = async () => {
    setLoading(true);
    try {
      const liveUrl = isStudent
        ? '/student-portal/live-notifications'
        : (userRole.includes('teacher') ? '/teacher-portal/live-notifications' : '/notifications/live');

      const [liveRes, annRes] = await Promise.all([
        axiosInstance.get(liveUrl),
        canBroadcast
          ? axiosInstance.get('/notifications', { params: { limit: 50 } }).catch(() => ({ data: { data: [] } }))
          : Promise.resolve({ data: { data: [] } })
      ]);

      setLiveAlerts(Array.isArray(liveRes.data) ? liveRes.data : []);
      setAnnouncements(annRes.data?.data || []);
    } catch {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const fetchFilterOptions = async () => {
    if (!canBroadcast) return;
    try {
      const [filtersRes, acadCoursesRes] = await Promise.all([
        axiosInstance.get('/students/filters').catch(() => ({ data: {} })),
        axiosInstance.get('/academics/courses').catch(() => ({ data: [] }))
      ]);
      const f = filtersRes.data || {};
      const acRows = Array.isArray(acadCoursesRes.data) ? acadCoursesRes.data : (acadCoursesRes.data?.data || []);
      setCoursesList(Array.isArray(f.courses) ? f.courses : []);
      setBranchesList(Array.isArray(f.branches) ? f.branches : []);
      setAcademicCourseRows(acRows);
    } catch {
      // Non-fatal
    }
  };

  useEffect(() => {
    fetchAll();
    fetchFilterOptions();
    syncPushStatus();

    const onRefresh = () => fetchAll();
    const onFcmUpdated = () => syncPushStatus();
    window.addEventListener('live-notification', onRefresh);
    window.addEventListener('fcm_status_updated', onFcmUpdated);
    return () => {
      window.removeEventListener('live-notification', onRefresh);
      window.removeEventListener('fcm_status_updated', onFcmUpdated);
    };
  }, []);

  // Dynamically filter branch options if a specific Course is picked and academic rows map them
  const availableBranches = useMemo(() => {
    if (!sendForm.targetCourse) return branchesList;
    const matchedFromAcademics = academicCourseRows
      .filter(c => (c.department || '').trim().toLowerCase() === sendForm.targetCourse.trim().toLowerCase())
      .map(c => (c.name || '').trim())
      .filter(Boolean);
    if (matchedFromAcademics.length > 0) {
      return Array.from(new Set(matchedFromAcademics)).sort();
    }
    return branchesList;
  }, [sendForm.targetCourse, branchesList, academicCourseRows]);

  // Live recipient count preview when modal is open
  useEffect(() => {
    if (!showSendModal || !canBroadcast) return;
    const timer = setTimeout(async () => {
      try {
        setPreviewLoading(true);
        const res = await axiosInstance.post('/notifications/preview-count', {
          audience: sendForm.audience,
          targetCourse: sendForm.targetCourse,
          targetBranch: sendForm.targetBranch,
          targetSemester: sendForm.targetSemester,
          targetDepartment: sendForm.targetDepartment
        });
        setPreviewCounts(res.data || { studentCount: 0, staffCount: 0, totalRecipients: 0, deviceTokensCount: 0 });
      } catch {
        // Ignore transient preview errors
      } finally {
        setPreviewLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [
    showSendModal,
    canBroadcast,
    sendForm.audience,
    sendForm.targetCourse,
    sendForm.targetBranch,
    sendForm.targetSemester,
    sendForm.targetDepartment
  ]);

  const handleEnablePush = async () => {
    if (!('Notification' in window)) {
      toast.error('This browser does not support Web Push Notifications.');
      return;
    }
    setPushActionLoading(true);
    try {
      const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
      const token = await requestNotificationPermission(vapidKey);
      syncPushStatus();
      if (token) {
        await axiosInstance.post('/notifications/fcm-token', { token });
        setHasFcmToken(true);
        toast.success('FCM Push Notifications enabled for this browser!');
      } else if (Notification.permission === 'denied') {
        toast.error('Browser blocked notifications. Please allow notifications in browser site settings.');
      } else {
        toast.error('Could not obtain FCM token. Check browser notification settings.');
      }
    } catch {
      toast.error('Failed to register push notifications');
    } finally {
      setPushActionLoading(false);
    }
  };

  const handleTestPush = async () => {
    setPushActionLoading(true);
    try {
      let token = localStorage.getItem('fcm_token');
      if (!token && Notification.permission === 'granted') {
        const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
        token = await requestNotificationPermission(vapidKey);
        if (token) {
          await axiosInstance.post('/notifications/fcm-token', { token }).catch(() => {});
          setHasFcmToken(true);
        }
      }
      const res = await axiosInstance.post('/notifications/test-push', token ? { token } : {});
      toast.success(res.data?.message || 'Test push notification sent!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send test push');
    } finally {
      setPushActionLoading(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const markUrl = isStudent
        ? '/student-portal/live-notifications'
        : (userRole.includes('teacher') ? '/teacher-portal/live-notifications' : '/notifications/live/mark-read');
      await axiosInstance.put(markUrl);
      setLiveAlerts(prev => prev.map(n => ({ ...n, isRead: true })));
      window.dispatchEvent(new CustomEvent('live-notification'));
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to mark notifications as read');
    }
  };

  const handleSendNotification = async (e) => {
    e.preventDefault();
    if (!sendForm.title.trim() || !sendForm.message.trim()) {
      toast.error('Please enter both Title and Message');
      return;
    }
    setSending(true);
    try {
      const res = await axiosInstance.post('/notifications/send', {
        title: sendForm.title.trim(),
        message: sendForm.message.trim(),
        type: sendForm.type,
        audience: sendForm.audience,
        targetCourse: sendForm.targetCourse,
        targetBranch: sendForm.targetBranch,
        targetSemester: sendForm.targetSemester,
        targetDepartment: sendForm.targetDepartment,
        link: sendForm.link.trim(),
        status: 'Published'
      });

      const deliv = res.data?.delivery;
      toast.success(
        deliv
          ? `Sent to ${deliv.count || 0} recipients (${deliv.pushSentCount || 0} FCM pushes delivered)!`
          : 'Notification sent successfully!'
      );
      setShowSendModal(false);
      setSendForm({
        title: '',
        message: '',
        type: 'Announcement',
        audience: 'All',
        targetCourse: '',
        targetBranch: '',
        targetSemester: '',
        targetDepartment: '',
        link: ''
      });
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send notification');
    } finally {
      setSending(false);
    }
  };

  const filteredLive = activeTab === 'Unread' ? liveAlerts.filter(n => !n.isRead) : liveAlerts;
  const showGranularFilters = ['Targeted Students', 'All Students', 'Specific Course', 'Specific Class', 'Specific Branch', 'Specific Semester'].includes(sendForm.audience);

  return (
    <div className="font-['Inter'] flex flex-col gap-5">
      {/* FCM Web Push Status Bar */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
            notifPerm === 'granted' && hasFcmToken
              ? 'bg-emerald-50 text-emerald-600'
              : 'bg-amber-50 text-amber-600'
          }`}>
            <BellRing size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-[14px] font-bold text-gray-800">Real-Time & Background Push (FCM)</h3>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                notifPerm === 'granted' && hasFcmToken
                  ? 'bg-emerald-100 text-emerald-700'
                  : notifPerm === 'denied'
                  ? 'bg-red-100 text-red-700'
                  : 'bg-amber-100 text-amber-700'
              }`}>
                {notifPerm === 'granted' && hasFcmToken
                  ? 'Active (Open & Closed Tabs)'
                  : notifPerm === 'denied'
                  ? 'Blocked in Browser'
                  : 'Enable for Closed-Tab Alerts'}
              </span>
            </div>
            <p className="text-[12px] text-gray-500 mt-0.5">
              {notifPerm === 'granted' && hasFcmToken
                ? 'This device is registered to receive instant notifications even when the CRM tab is closed.'
                : 'Allow browser notifications so urgent notices, class updates & alerts reach you immediately.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {!(notifPerm === 'granted' && hasFcmToken) && notifPerm !== 'unsupported' && (
            <button
              onClick={handleEnablePush}
              disabled={pushActionLoading}
              className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-[12px] font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Smartphone size={14} /> Enable Push
            </button>
          )}
          <button
            onClick={handleTestPush}
            disabled={pushActionLoading}
            className="px-3.5 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 text-[12px] font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Send size={13} /> Test Push
          </button>
        </div>
      </div>

      {/* Tabs & Actions */}
      <div className="flex items-center justify-between border-b border-gray-200 flex-wrap gap-3">
        <div className="flex items-center gap-8">
          {['All Alerts', 'Unread', ...(canBroadcast ? ['Announcements'] : [])].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-4 text-[14px] font-medium transition-colors relative ${
                activeTab === tab ? 'text-primary' : 'text-gray-500 hover:text-gray-700'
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

        <div className="flex items-center gap-2 pb-3 flex-wrap">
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
          {canBroadcast && (
            <>
              <button
                onClick={() => setShowSendModal(true)}
                className="bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-lg text-[13px] font-semibold flex items-center gap-2 transition-colors shadow-sm"
              >
                <Send size={15} />
                Send Notification
              </button>
              <button
                onClick={() => navigate('/notice')}
                className="border border-primary/30 text-primary hover:bg-primary/5 px-3.5 py-2 rounded-lg text-[13px] font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Plus size={15} />
                Notice Board
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Content Card */}
      <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 flex flex-col">
        {loading ? (
          <div className="p-6"><SkeletonLoader type="table" rows={5} cols={4} /></div>
        ) : activeTab === 'Announcements' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[780px]">
              <thead>
                <tr className="bg-gray-50/50">
                  <th className="px-6 py-4 text-[12px] font-semibold text-gray-600">#</th>
                  <th className="px-6 py-4 text-[12px] font-semibold text-gray-600">Title & Message</th>
                  <th className="px-6 py-4 text-[12px] font-semibold text-gray-600">Target Filters</th>
                  <th className="px-6 py-4 text-[12px] font-semibold text-gray-600">Delivery</th>
                  <th className="px-6 py-4 text-[12px] font-semibold text-gray-600">Published On</th>
                  <th className="px-6 py-4 text-[12px] font-semibold text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {announcements.length === 0 ? (
                  <tr><td colSpan="6" className="py-12 text-center text-gray-400 text-[13px]">No announcements sent yet.</td></tr>
                ) : announcements.map((item, idx) => (
                  <tr key={item._id || idx} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 text-[13px] text-gray-800 font-medium">{idx + 1}</td>
                    <td className="px-6 py-4">
                      <div className="text-[13px] text-gray-900 font-semibold">{item.title}</div>
                      {item.message && <div className="text-[12px] text-gray-500 line-clamp-1 mt-0.5">{item.message}</div>}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1.5 items-center">
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-semibold">{item.audience}</span>
                        {item.targetCourse && <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-[11px] font-medium">{item.targetCourse}</span>}
                        {item.targetBranch && <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-[11px] font-medium">{item.targetBranch}</span>}
                        {item.targetSemester && <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 text-[11px] font-medium">{item.targetSemester}</span>}
                        {item.targetDepartment && <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-[11px] font-medium">{item.targetDepartment}</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-[12px] text-gray-600">
                      <span className="font-semibold text-gray-800">{item.recipientCount ?? 0}</span> users •{' '}
                      <span className="font-semibold text-emerald-700">{item.pushSentCount ?? 0}</span> push
                    </td>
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

      {/* SEND TARGETED NOTIFICATION MODAL */}
      {showSendModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 mb-4">
              <div>
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <Send size={18} className="text-primary" />
                  Send Targeted Notification
                </h3>
                <p className="text-[12px] text-gray-500 mt-0.5">Delivers live in-app + FCM Web Push (even when tab is closed)</p>
              </div>
              <button onClick={() => setShowSendModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSendNotification} className="space-y-4">
              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">Title *</label>
                <input
                  type="text"
                  required
                  value={sendForm.title}
                  onChange={(e) => setSendForm({ ...sendForm, title: e.target.value })}
                  placeholder="E.g., Tomorrow Class Rescheduled / Fee Reminder"
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">Target Audience *</label>
                  <select
                    value={sendForm.audience}
                    onChange={(e) => setSendForm({
                      ...sendForm,
                      audience: e.target.value,
                      targetCourse: '',
                      targetBranch: '',
                      targetSemester: '',
                      targetDepartment: ''
                    })}
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="All">All (Students & Staff Everyone)</option>
                    <option value="All Students">All Students</option>
                    <option value="Targeted Students">Targeted (Class / Branch / Semester)</option>
                    <option value="All Staff">All Teachers & Staff</option>
                    <option value="Specific Department">Specific Department</option>
                    <option value="Hostel Residents">Hostel Residents Only</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">Notification Type</label>
                  <select
                    value={sendForm.type}
                    onChange={(e) => setSendForm({ ...sendForm, type: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="Announcement">Announcement</option>
                    <option value="Urgent Alert">Urgent Alert</option>
                    <option value="Academic Update">Academic Update</option>
                    <option value="Reminder">Reminder</option>
                    <option value="Event Notice">Event Notice</option>
                    <option value="Notice">Notice</option>
                  </select>
                </div>
              </div>

              {showGranularFilters && (
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/80 space-y-3">
                  <p className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">
                    Flexible Student Filters (Leave "All" to broadcast broadly)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold text-gray-600 mb-1">Course / Class</label>
                      <select
                        value={sendForm.targetCourse}
                        onChange={(e) => setSendForm({ ...sendForm, targetCourse: e.target.value, targetBranch: '' })}
                        className="w-full border border-gray-300 bg-white rounded-lg px-2.5 py-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="">All Courses</option>
                        {coursesList.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-gray-600 mb-1">Branch</label>
                      <select
                        value={sendForm.targetBranch}
                        onChange={(e) => setSendForm({ ...sendForm, targetBranch: e.target.value })}
                        className="w-full border border-gray-300 bg-white rounded-lg px-2.5 py-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="">All Branches</option>
                        {availableBranches.map(b => <option key={b} value={b}>{b}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-gray-600 mb-1">Semester</label>
                      <select
                        value={sendForm.targetSemester}
                        onChange={(e) => setSendForm({ ...sendForm, targetSemester: e.target.value })}
                        className="w-full border border-gray-300 bg-white rounded-lg px-2.5 py-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="">All Semesters</option>
                        {SEMESTERS.map(sem => <option key={sem} value={sem}>{sem}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {sendForm.audience === 'Specific Department' && (
                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">Select Department / Course *</label>
                  <select
                    required
                    value={sendForm.targetDepartment}
                    onChange={(e) => setSendForm({ ...sendForm, targetDepartment: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="">-- Select Department --</option>
                    {Array.from(new Set([...coursesList, ...branchesList])).sort().map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Live Audience Preview */}
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Users size={18} className="text-emerald-700 flex-shrink-0" />
                  <div className="text-[12px] text-emerald-900">
                    {previewLoading ? (
                      <span className="font-medium">Calculating target recipients...</span>
                    ) : (
                      <>
                        <span className="font-bold">{previewCounts.totalRecipients} Recipients</span>
                        <span className="text-emerald-700 ml-1.5">
                          ({previewCounts.studentCount} Students, {previewCounts.staffCount} Staff)
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white text-emerald-700 border border-emerald-200 whitespace-nowrap">
                  📱 {previewCounts.deviceTokensCount} FCM Device{previewCounts.deviceTokensCount === 1 ? '' : 's'}
                </span>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">Message *</label>
                <textarea
                  required
                  rows={4}
                  value={sendForm.message}
                  onChange={(e) => setSendForm({ ...sendForm, message: e.target.value })}
                  placeholder="Write your notification message clearly..."
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">Target Page Link on Click (Optional)</label>
                <input
                  type="text"
                  value={sendForm.link}
                  onChange={(e) => setSendForm({ ...sendForm, link: e.target.value })}
                  placeholder="/student/notices or /student/attendance"
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={sending}
                  className="flex-1 bg-primary hover:bg-primary-hover text-white py-2.5 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Send size={15} />
                  {sending ? 'Sending...' : 'Send Live & FCM Push'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSendModal(false)}
                  className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg font-medium text-sm hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notifications;
