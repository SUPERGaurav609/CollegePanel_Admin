import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle, Plus, X, ShieldAlert, Search, Building2,
  GraduationCap, CheckCircle, Clock, Send, MessageSquare
} from 'lucide-react';
import axiosInstance from '../../utils/axiosInstance';
import toast from 'react-hot-toast';
import SkeletonLoader from '../../components/SkeletonLoader';

const STATUS_BADGE = {
  Pending: 'bg-amber-50 text-amber-700 border border-amber-100',
  'In Progress': 'bg-blue-50 text-blue-700 border border-blue-100',
  Resolved: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
  Rejected: 'bg-red-50 text-red-700 border border-red-100'
};

const Complaints = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [myComplaints, setMyComplaints] = useState([]);
  const [deptState, setDeptState] = useState({
    isHod: false,
    managedDepartments: [],
    stats: { total: 0, pending: 0, inProgress: 0, resolved: 0, rejected: 0 },
    complaints: []
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') === 'my-complaints' ? 'my-complaints' : 'student-complaints'
  );

  // Filters for HOD Student Complaints
  const [filters, setFilters] = useState({
    search: '',
    status: 'All',
    category: 'All',
    priority: 'All'
  });

  // New Complaint Modal (Teacher -> Admin)
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    subject: '',
    category: 'IT',
    description: '',
    priority: 'Medium'
  });

  // Action / Reply Modal (HOD -> Student Complaint)
  const [actionItem, setActionItem] = useState(null);
  const [replyStatus, setReplyStatus] = useState('In Progress');
  const [replyText, setReplyText] = useState('');
  const [savingAction, setSavingAction] = useState(false);

  const fetchAllComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.status !== 'All') params.status = filters.status;
      if (filters.category !== 'All') params.category = filters.category;
      if (filters.priority !== 'All') params.priority = filters.priority;

      const [myRes, deptRes] = await Promise.all([
        axiosInstance.get('/teacher-portal/my-complaints'),
        axiosInstance.get('/teacher-portal/department-complaints', { params }).catch(() => ({
          data: { isHod: false, managedDepartments: [], stats: {}, complaints: [] }
        }))
      ]);

      setMyComplaints(Array.isArray(myRes.data) ? myRes.data : []);
      const dData = deptRes.data || {};
      setDeptState({
        isHod: Boolean(dData.isHod),
        managedDepartments: dData.managedDepartments || [],
        stats: dData.stats || { total: 0, pending: 0, inProgress: 0, resolved: 0, rejected: 0 },
        complaints: dData.complaints || []
      });

      if (!dData.isHod) {
        setActiveTab('my-complaints');
      } else if (searchParams.get('tab') === 'student-complaints') {
        setActiveTab('student-complaints');
      }
    } catch (error) {
      toast.error('Failed to load complaints');
    } finally {
      setLoading(false);
    }
  }, [filters, searchParams]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchAllComplaints();
    }, 200);
    return () => clearTimeout(t);
  }, [fetchAllComplaints]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.post('/teacher-portal/my-complaints', form);
      toast.success('Complaint submitted to Admin successfully');
      setShowModal(false);
      setForm({ subject: '', category: 'IT', description: '', priority: 'Medium' });
      fetchAllComplaints();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit complaint');
    }
  };

  const openActionModal = (item) => {
    setActionItem(item);
    setReplyStatus(item.status === 'Pending' ? 'In Progress' : item.status);
    setReplyText(item.adminReply || '');
  };

  const handleUpdateDeptComplaint = async (e) => {
    e.preventDefault();
    if (!actionItem || savingAction) return;
    try {
      setSavingAction(true);
      await axiosInstance.put(`/teacher-portal/department-complaints/${actionItem._id}`, {
        status: replyStatus,
        adminReply: replyText
      });
      toast.success(`Complaint updated to ${replyStatus}`);
      setActionItem(null);
      setReplyText('');
      fetchAllComplaints();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update complaint');
    } finally {
      setSavingAction(false);
    }
  };

  return (
    <div className="font-['Inter'] space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100">
        <div>
          <h1 className="text-2xl font-black text-gray-800 tracking-tight font-['Outfit'] flex items-center gap-2">
            <ShieldAlert size={24} className="text-primary" />
            {deptState.isHod ? 'Department & My Complaints' : 'My Complaints (To Admin)'}
          </h1>
          <p className="text-[13px] text-gray-500 font-medium mt-1">
            {deptState.isHod
              ? 'Review & resolve student complaints in your managed departments or submit your own ticket to Admin.'
              : 'Submit issues to the admin regarding IT, HR, Maintenance, etc.'}
          </p>
          {deptState.isHod && deptState.managedDepartments.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
              <span className="text-[11px] font-semibold text-gray-400">HOD Departments:</span>
              {deptState.managedDepartments.map((d) => (
                <span key={d} className="text-[11px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md border border-indigo-100">
                  {d}
                </span>
              ))}
            </div>
          )}
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-primary hover:bg-primary-hover text-white px-5 py-2.5 rounded-xl text-[13px] font-bold shadow-sm flex items-center justify-center gap-2 transition-all self-start md:self-auto"
        >
          <Plus size={18} /> New Complaint
        </button>
      </div>

      {/* Tabs when HOD */}
      {deptState.isHod && (
        <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-xl border border-gray-100 shadow-sm w-fit">
          <button
            type="button"
            onClick={() => switchTab('student-complaints')}
            className={`px-4 py-2 rounded-lg text-[13px] font-bold flex items-center gap-2 transition-colors ${
              activeTab === 'student-complaints'
                ? 'bg-primary text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <GraduationCap size={16} />
            Student Complaints
            {deptState.stats.pending > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                activeTab === 'student-complaints' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-700'
              }`}>
                {deptState.stats.pending} Pending
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => switchTab('my-complaints')}
            className={`px-4 py-2 rounded-lg text-[13px] font-bold flex items-center gap-2 transition-colors ${
              activeTab === 'my-complaints'
                ? 'bg-primary text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <ShieldAlert size={16} />
            My Complaints ({myComplaints.length})
          </button>
        </div>
      )}

      {/* Content Area */}
      {deptState.isHod && activeTab === 'student-complaints' ? (
        <div className="space-y-4">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { label: 'Total Tickets', val: deptState.stats.total || 0, cls: 'text-gray-800 bg-white' },
              { label: 'Pending', val: deptState.stats.pending || 0, cls: 'text-amber-700 bg-amber-50/50' },
              { label: 'In Progress', val: deptState.stats.inProgress || 0, cls: 'text-blue-700 bg-blue-50/50' },
              { label: 'Resolved', val: deptState.stats.resolved || 0, cls: 'text-emerald-700 bg-emerald-50/50' },
              { label: 'Rejected', val: deptState.stats.rejected || 0, cls: 'text-red-700 bg-red-50/50' }
            ].map((card) => (
              <div key={card.label} className={`p-4 rounded-xl border border-gray-100 shadow-sm ${card.cls}`}>
                <p className="text-[11px] font-semibold uppercase tracking-wider opacity-70">{card.label}</p>
                <p className="text-2xl font-black mt-1">{card.val}</p>
              </div>
            ))}
          </div>

          {/* Filter Bar */}
          <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                placeholder="Search by student name, ID, ticket, subject..."
                className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-[13px] outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <select
              value={filters.category}
              onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
              className="border border-gray-200 rounded-lg px-3 py-2 text-[13px] bg-gray-50 font-medium outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="All">All Categories</option>
              <option value="Academics">Academics</option>
              <option value="IT">IT</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Hostel">Hostel</option>
              <option value="Food">Food</option>
              <option value="Library">Library</option>
              <option value="Transport">Transport</option>
              <option value="Other">Other</option>
            </select>
            <select
              value={filters.status}
              onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
              className="border border-gray-200 rounded-lg px-3 py-2 text-[13px] bg-gray-50 font-medium outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="All">All Status</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Rejected">Rejected</option>
            </select>
            <select
              value={filters.priority}
              onChange={(e) => setFilters((prev) => ({ ...prev, priority: e.target.value }))}
              className="border border-gray-200 rounded-lg px-3 py-2 text-[13px] bg-gray-50 font-medium outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="All">All Priority</option>
              <option value="Urgent">Urgent</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          {/* Student Complaints List */}
          <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 p-6 min-h-[340px]">
            {loading ? (
              <SkeletonLoader type="card" count={3} />
            ) : deptState.complaints.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[220px] text-gray-400">
                <AlertCircle size={48} className="mb-3 opacity-20" />
                <p className="text-sm font-medium">No student complaints found for your department.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {deptState.complaints.map((c) => (
                  <div key={c._id} className="border border-gray-100 rounded-xl p-5 hover:shadow-md transition-shadow bg-gray-50/20">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 mb-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">{c.complaintId}</span>
                          <span className="text-[11px] font-bold bg-gray-100 text-gray-700 px-2 py-0.5 rounded">{c.category}</span>
                          {(c.targetDepartment || c.department) && (
                            <span className="text-[11px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded flex items-center gap-1">
                              <Building2 size={11} /> {c.targetDepartment || c.department}
                            </span>
                          )}
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                            c.priority === 'Urgent' || c.priority === 'High' ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-orange-600'
                          }`}>
                            {c.priority || 'Medium'} Priority
                          </span>
                        </div>
                        <h4 className="font-bold text-gray-800 text-base pt-1">{c.subject}</h4>
                        <p className="text-xs font-semibold text-gray-500">
                          Student: <span className="text-gray-800">{c.submittedBy}</span>
                          {c.studentCode ? ` (${c.studentCode})` : ''}
                          {[c.course, c.branch, c.semester].filter(Boolean).length > 0 && (
                            <span className="ml-2 text-indigo-600">
                              • {[c.course, c.branch, c.semester].filter(Boolean).join(' • ')}
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 self-start">
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${STATUS_BADGE[c.status] || 'bg-gray-100 text-gray-600'}`}>
                          {c.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => openActionModal(c)}
                          className="px-3 py-1.5 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
                        >
                          <MessageSquare size={13} /> Take Action
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-gray-600 leading-relaxed mt-2">{c.description}</p>

                    {c.adminReply && (
                      <div className="mt-3 p-3.5 bg-emerald-50/70 border border-emerald-100 rounded-xl">
                        <p className="text-xs font-bold text-emerald-700 mb-0.5">
                          Response by {c.updatedByName ? `${c.updatedByName}${c.updatedByRole ? ` (${c.updatedByRole})` : ''}` : (c.updatedByRole || 'Administration')}:
                        </p>
                        <p className="text-sm text-gray-700">{c.adminReply}</p>
                      </div>
                    )}

                    <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between items-center text-xs text-gray-400 font-medium">
                      <span>Filed on: {new Date(c.createdAt).toLocaleDateString('en-IN')}</span>
                      {c.updatedByName && <span>Last updated by: {c.updatedByName}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 p-6 min-h-[400px]">
          {loading ? (
            <SkeletonLoader type="card" count={3} />
          ) : myComplaints.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[200px] text-gray-400">
              <AlertCircle size={48} className="mb-4 opacity-20" />
              <p>You haven't submitted any complaints yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {myComplaints.map((c) => (
                <div key={c._id} className="border border-gray-100 rounded-xl p-5 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-bold text-gray-800 text-lg flex items-center gap-2">
                        {c.subject}
                        <span className="text-[11px] font-bold bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md">{c.category}</span>
                      </h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[11px] font-bold px-2 py-1 rounded-md ${
                        c.priority === 'Urgent' || c.priority === 'High' ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-orange-600'
                      }`}>
                        {c.priority} Priority
                      </span>
                      <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${STATUS_BADGE[c.status] || 'bg-gray-100 text-gray-600'}`}>
                        {c.status}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-4 leading-relaxed">{c.description}</p>

                  {c.adminReply && (
                    <div className="mt-4 p-4 bg-gray-50 border border-gray-100 rounded-xl">
                      <p className="text-xs font-bold text-primary mb-1">
                        Reply{c.updatedByName ? ` (${c.updatedByName})` : ''}:
                      </p>
                      <p className="text-sm text-gray-700">{c.adminReply}</p>
                    </div>
                  )}

                  <div className="mt-4 pt-4 border-t border-gray-50 flex justify-between items-center text-xs font-medium text-gray-400">
                    <span>Complaint ID: {c.complaintId}</span>
                    <span>Submitted on: {new Date(c.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* HOD Action / Reply Modal */}
      {actionItem && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div>
                <h2 className="font-bold text-lg text-gray-800">Update Student Complaint</h2>
                <p className="text-xs text-gray-500 mt-0.5">{actionItem.complaintId} • {actionItem.submittedBy}</p>
              </div>
              <button type="button" onClick={() => setActionItem(null)} className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpdateDeptComplaint} className="p-6 space-y-4">
              <div className="bg-gray-50 rounded-xl p-3.5 text-xs space-y-1 border border-gray-100">
                <p className="font-bold text-gray-800 text-sm">{actionItem.subject}</p>
                <p className="text-gray-600">{actionItem.description}</p>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5 text-gray-700">Status</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {['Pending', 'In Progress', 'Resolved', 'Rejected'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setReplyStatus(st)}
                      className={`py-2 px-2 rounded-lg text-xs font-bold border transition-colors ${
                        replyStatus === st
                          ? 'bg-primary text-white border-primary shadow-sm'
                          : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5 text-gray-700">HOD Reply / Resolution Notes</label>
                <textarea
                  rows={4}
                  required
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write update or resolution message for the student & admin..."
                  className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none"
                />
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-gray-100">
                <button type="button" onClick={() => setActionItem(null)} className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-bold text-gray-600">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAction}
                  className="px-5 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl text-sm font-bold flex items-center gap-2 disabled:opacity-50"
                >
                  <Send size={14} /> {savingAction ? 'Saving...' : 'Save & Notify'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Complaint Modal (Teacher -> Admin) */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="font-bold text-lg text-gray-800">Submit New Complaint</h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-gray-700">Subject</label>
                <input
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm"
                  placeholder="E.g., Projector not working in Room 104"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1.5 text-gray-700">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm"
                  >
                    <option value="IT">IT & Infrastructure</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Academics">Academics</option>
                    <option value="Library">Library</option>
                    <option value="Transport">Transport</option>
                    <option value="Food">Food / Canteen</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5 text-gray-700">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5 text-gray-700">Description</label>
                <textarea
                  required
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm resize-none"
                  placeholder="Explain the issue in detail..."
                />
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors">Cancel</button>
                <button type="submit" className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl text-sm font-bold shadow-sm flex items-center gap-2 transition-all">
                  Submit to Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Complaints;
