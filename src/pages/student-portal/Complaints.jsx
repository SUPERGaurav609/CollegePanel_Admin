import React, { useState, useEffect, useMemo } from 'react';
import { Plus, AlertCircle, Building2, CheckCircle2, Clock, X } from 'lucide-react';
import axiosInstance from '../../utils/axiosInstance';
import toast from 'react-hot-toast';
import SkeletonLoader from '../../components/SkeletonLoader';

const FALLBACK_CATEGORIES = [
  { value: 'Academics', label: 'Academics (Syllabus / Classes / Faculty / HOD)', defaultDepartment: 'Academics' },
  { value: 'IT', label: 'IT Support (WiFi / Portal / Labs)', defaultDepartment: 'IT' },
  { value: 'Maintenance', label: 'Infrastructure & Maintenance (Light / Fan / Civil)', defaultDepartment: 'Maintenance' },
  { value: 'Hostel', label: 'Hostel Room / Facility', defaultDepartment: 'Hostel' },
  { value: 'Food', label: 'Mess / Food Quality', defaultDepartment: 'Mess' },
  { value: 'Library', label: 'Library (Books / Reading Room)', defaultDepartment: 'Library' },
  { value: 'Transport', label: 'Transport / Bus', defaultDepartment: 'Transport' },
  { value: 'Other', label: 'Other / General', defaultDepartment: 'General' }
];

const Complaints = () => {
  const [complaints, setComplaints] = useState([]);
  const [options, setOptions] = useState({
    student: {},
    categories: FALLBACK_CATEGORIES,
    academicDepartments: [],
    serviceDepartments: ['Hostel', 'Mess', 'Library', 'IT', 'Maintenance', 'Transport']
  });
  const [statusFilter, setStatusFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const defaultDept = options.student?.course || options.student?.branch || 'Academics';

  const [newComplaint, setNewComplaint] = useState({
    category: 'Academics',
    department: '',
    subject: '',
    priority: 'Medium',
    description: ''
  });

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [compRes, optRes] = await Promise.all([
        axiosInstance.get('/student-portal/complaints'),
        axiosInstance.get('/student-portal/complaints/options').catch(() => ({ data: null }))
      ]);
      setComplaints(Array.isArray(compRes.data) ? compRes.data : []);
      if (optRes?.data) {
        setOptions(optRes.data);
        const initDept = optRes.data.student?.course || optRes.data.student?.branch || 'Academics';
        setNewComplaint((prev) => ({
          ...prev,
          department: prev.department || initDept
        }));
      }
    } catch (error) {
      toast.error('Failed to fetch complaints');
    } finally {
      setLoading(false);
    }
  };

  const departmentChoices = useMemo(() => {
    return Array.from(
      new Set([
        options.student?.course,
        options.student?.branch,
        ...(options.academicDepartments || []),
        ...(options.serviceDepartments || []),
        'Academics',
        'General'
      ].filter(Boolean))
    );
  }, [options]);

  const handleCategoryChange = (catValue) => {
    const matched = (options.categories || FALLBACK_CATEGORIES).find((c) => c.value === catValue);
    const autoDept =
      catValue === 'Academics'
        ? (options.student?.course || options.student?.branch || 'Academics')
        : (matched?.defaultDepartment || catValue);
    setNewComplaint((prev) => ({
      ...prev,
      category: catValue,
      department: autoDept
    }));
  };

  const handleApply = async (e) => {
    e.preventDefault();
    if (submitting) return;
    try {
      setSubmitting(true);
      await axiosInstance.post('/student-portal/complaints', {
        subject: newComplaint.subject.trim() || `${newComplaint.category} Issue`,
        category: newComplaint.category,
        department: newComplaint.department || defaultDept,
        targetDepartment: newComplaint.department || defaultDept,
        priority: newComplaint.priority,
        description: newComplaint.description.trim()
      });
      setShowModal(false);
      setNewComplaint({
        category: 'Academics',
        department: options.student?.course || options.student?.branch || 'Academics',
        subject: '',
        priority: 'Medium',
        description: ''
      });
      toast.success('Complaint submitted to Admin, HOD & concerned Department!');
      fetchAll();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to file complaint');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredComplaints = useMemo(() => {
    if (statusFilter === 'All') return complaints;
    return complaints.filter((c) => c.status === statusFilter);
  }, [complaints, statusFilter]);

  const counts = useMemo(() => {
    return complaints.reduce(
      (acc, c) => {
        acc.total += 1;
        if (c.status === 'Pending') acc.pending += 1;
        else if (c.status === 'In Progress') acc.inProgress += 1;
        else if (c.status === 'Resolved') acc.resolved += 1;
        return acc;
      },
      { total: 0, pending: 0, inProgress: 0, resolved: 0 }
    );
  }, [complaints]);

  if (loading) {
    return (
      <div className="p-6">
        <SkeletonLoader type="table" rows={6} cols={5} />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-full font-['Inter']">
      <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-[16px] font-bold text-gray-800">My Complaints & Grievance Portal</h2>
          <p className="text-[12px] text-gray-500 mt-0.5 font-medium">
            Complaints are automatically routed to Admin, your Department HOD, and the concerned department team.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-primary hover:bg-primary-hover text-white px-5 py-2.5 rounded-lg text-[13px] font-semibold flex items-center gap-2 transition-colors shadow-sm"
        >
          <Plus size={16} /> File Complaint Ticket
        </button>
      </div>

      {/* Summary + Filter Pills */}
      <div className="px-6 py-4 bg-gray-50/60 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['All', 'Pending', 'In Progress', 'Resolved', 'Rejected'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 text-[12px] font-semibold text-gray-500">
          <span className="flex items-center gap-1"><AlertCircle size={14} className="text-amber-500" /> Pending: {counts.pending}</span>
          <span className="flex items-center gap-1"><Clock size={14} className="text-blue-500" /> In Progress: {counts.inProgress}</span>
          <span className="flex items-center gap-1"><CheckCircle2 size={14} className="text-emerald-600" /> Resolved: {counts.resolved}</span>
        </div>
      </div>

      <div className="p-6 space-y-4 flex-1 overflow-y-auto">
        {filteredComplaints.length > 0 ? filteredComplaints.map((item) => (
          <div key={item._id} className="p-4 border border-gray-100 rounded-xl space-y-3 bg-gray-50/30 hover:bg-white hover:shadow-sm transition-all text-[13px]">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">{item.complaintId}</span>
                  <span className="text-[11px] font-semibold text-gray-600 bg-gray-100 px-2 py-0.5 rounded">{item.category}</span>
                  {(item.targetDepartment || item.department) && (
                    <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded flex items-center gap-1">
                      <Building2 size={11} /> {item.targetDepartment || item.department}
                    </span>
                  )}
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                    item.priority === 'Urgent' || item.priority === 'High'
                      ? 'bg-red-50 text-red-600'
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {item.priority || 'Medium'}
                  </span>
                  <span className="text-[11px] text-gray-400">{new Date(item.createdAt).toLocaleDateString('en-IN')}</span>
                </div>
                <h4 className="font-bold text-gray-800 text-[14px] pt-1">{item.subject}</h4>
                <p className="text-gray-600 leading-relaxed">{item.description}</p>
              </div>
              <span className={`self-start px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                item.status === 'Resolved' ? 'bg-green-50 text-green-700 border border-green-100' :
                item.status === 'In Progress' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                item.status === 'Rejected' ? 'bg-red-50 text-red-700 border border-red-100' :
                'bg-yellow-50 text-yellow-700 border border-yellow-100'
              }`}>
                {item.status}
              </span>
            </div>

            {item.adminReply && (
              <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-lg">
                <p className="text-[11px] font-bold text-emerald-700 mb-0.5">
                  Reply by {item.updatedByName ? `${item.updatedByName}${item.updatedByRole ? ` (${item.updatedByRole})` : ''}` : (item.updatedByRole || 'Administration')}:
                </p>
                <p className="text-[12px] text-gray-700">{item.adminReply}</p>
              </div>
            )}
          </div>
        )) : (
          <div className="text-gray-500 text-[13px] p-8 text-center bg-gray-50 rounded-xl border border-gray-100">
            No complaints found.
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-gray-800 text-[15px]">File Complaint Ticket</h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 p-1">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleApply} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-gray-600 mb-1">Issue Category *</label>
                  <select
                    value={newComplaint.category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px] outline-none focus:ring-1 focus:ring-primary"
                  >
                    {(options.categories || FALLBACK_CATEGORIES).map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-gray-600 mb-1">Related Department *</label>
                  <select
                    value={newComplaint.department || defaultDept}
                    onChange={(e) => setNewComplaint({ ...newComplaint, department: e.target.value })}
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px] outline-none focus:ring-1 focus:ring-primary"
                  >
                    {departmentChoices.map((dept) => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[12px] font-semibold text-gray-600 mb-1">Subject / Title *</label>
                  <input
                    type="text"
                    required
                    value={newComplaint.subject}
                    onChange={(e) => setNewComplaint({ ...newComplaint, subject: e.target.value })}
                    placeholder="E.g., Lab PC WiFi not connecting"
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px] outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-gray-600 mb-1">Priority</label>
                  <select
                    value={newComplaint.priority}
                    onChange={(e) => setNewComplaint({ ...newComplaint, priority: e.target.value })}
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px] outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-gray-600 mb-1">Description of Issue *</label>
                <textarea
                  required
                  value={newComplaint.description}
                  onChange={(e) => setNewComplaint({ ...newComplaint, description: e.target.value })}
                  placeholder="Describe the issue in detail..."
                  className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px] h-24 resize-none outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="bg-blue-50/70 border border-blue-100 rounded-lg px-3 py-2 text-[11px] text-blue-700 font-medium">
                Visible to: <strong>College Admin</strong>, your <strong>HOD ({options.student?.course || 'Department'})</strong>, and <strong>{newComplaint.department || defaultDept}</strong> team.
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 border border-gray-200 rounded-lg text-[13px] font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-lg text-[13px] font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'File Complaint'}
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
