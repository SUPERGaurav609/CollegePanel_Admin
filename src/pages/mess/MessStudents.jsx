import React, { useState, useEffect } from 'react';
import { Search, Download, Eye, Ban, CheckCircle, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import axiosInstance from '../../utils/axiosInstance';
import SkeletonLoader from '../../components/SkeletonLoader';

const MessStudents = () => {
  const [search, setSearch] = useState('');
  const [members, setMembers] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [viewMember, setViewMember] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [enrollData, setEnrollData] = useState({
    studentId: '',
    plan: 'Semester Plan',
    preference: 'Veg',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(new Date().setMonth(new Date().getMonth() + 6)).toISOString().split('T')[0]
  });

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const [memRes, stuRes] = await Promise.all([
        axiosInstance.get('/mess/members'),
        axiosInstance.get('/students?limit=1000')
      ]);
      setMembers(memRes.data || []);
      setStudents(stuRes.data?.data || stuRes.data || []);
    } catch (error) {
      toast.error('Failed to load mess members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const filtered = members.filter(m => {
    const sName = m.studentId?.studentName || m.studentId?.name || '';
    const sRoll = m.studentId?.rollNo || m.studentId?.studentId || '';
    const q = search.toLowerCase();
    return sName.toLowerCase().includes(q) || sRoll.toLowerCase().includes(q);
  });

  const activeStudentIds = new Set(members.filter(m => m.status === 'Active').map(m => m.studentId?._id?.toString()));
  const eligibleStudents = students.filter(s => !activeStudentIds.has(s._id?.toString()));

  const toggleSuspension = async (id, currentStatus, name) => {
    try {
      await axiosInstance.put(`/mess/members/${id}/toggle-status`);
      const newStatus = currentStatus === 'Active' ? 'Suspended' : 'Active';
      toast.success(`Membership for ${name || 'Student'} is now ${newStatus}`);
      fetchMembers();
    } catch (error) {
      toast.error('Error updating member status');
    }
  };

  const handleEnroll = async (e) => {
    e.preventDefault();
    if (!enrollData.studentId) return toast.error('Please select a student');
    try {
      setSubmitting(true);
      await axiosInstance.post('/mess/members', enrollData);
      toast.success('Student enrolled into Mess plan!');
      setShowEnrollModal(false);
      setEnrollData(prev => ({ ...prev, studentId: '' }));
      fetchMembers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to enroll student');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExport = () => {
    if (filtered.length === 0) return toast.error('No mess members to export');
    const data = filtered.map(item => ({
      'Student ID': item.studentId?.rollNo || item.studentId?.studentId || '-',
      'Student Name': item.studentId?.studentName || '-',
      'Course': item.studentId?.course || '-',
      'Mess Plan': item.plan,
      'Preference': item.preference,
      'Start Date': new Date(item.startDate).toLocaleDateString('en-IN'),
      'End Date': new Date(item.endDate).toLocaleDateString('en-IN'),
      'Status': item.status
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Mess_Students');
    XLSX.writeFile(wb, `Mess_Roster_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-full font-['Inter']">
      {/* Header */}
      <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-[16px] font-bold text-gray-800">Student Mess Memberships</h2>
          <p className="text-[12px] text-gray-500 mt-0.5 font-medium">Enroll students, verify card status, dietary preferences, and manage active meal plans</p>
        </div>
        <div className="flex gap-3">
          <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-lg text-[13px] font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            <Download size={15} /> Export Roster
          </button>
          <button onClick={() => setShowEnrollModal(true)} className="bg-primary hover:bg-primary-hover text-white px-5 py-2.5 rounded-lg text-[13px] font-semibold flex items-center gap-2 transition-colors">
            <Plus size={15} /> Enroll Student
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="p-6 border-b border-gray-100">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input 
            type="text" 
            placeholder="Search by student name or roll/enrollment number..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto flex-1">
        {loading ? (
          <SkeletonLoader type="table" rows={6} cols={7} />
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-gray-500 text-[13px]">No mess members found.</div>
        ) : (
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Enrollment No</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Student Name</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Mess Plan</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Dietary Pref</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Plan Period</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Status</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => {
                const stuName = item.studentId?.studentName || item.studentId?.name || '-';
                const stuCode = item.studentId?.rollNo || item.studentId?.studentId || '-';
                return (
                  <tr key={item._id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="py-4 px-6 text-[13px] font-semibold text-primary">{stuCode}</td>
                    <td className="py-4 px-6 text-[13px] text-gray-800 font-bold">{stuName}</td>
                    <td className="py-4 px-6 text-[13px] text-gray-600 font-medium">{item.plan}</td>
                    <td className="py-4 px-6 text-[13px] text-gray-600">{item.preference}</td>
                    <td className="py-4 px-6 text-[13px] text-gray-500 font-semibold">
                      {new Date(item.startDate).toLocaleDateString('en-IN')} to {new Date(item.endDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-4 px-6 text-[13px]">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        item.status === 'Active' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 flex gap-2">
                      <button onClick={() => setViewMember(item)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-600 transition-colors" title="View Account">
                        <Eye size={15} />
                      </button>
                      <button
                        onClick={() => toggleSuspension(item._id, item.status, stuName)}
                        className={`p-1.5 rounded-lg transition-colors ${item.status === 'Active' ? 'hover:bg-red-50 text-red-600' : 'hover:bg-green-50 text-green-600'}`}
                        title={item.status === 'Active' ? 'Suspend Plan' : 'Reactivate Plan'}
                      >
                        {item.status === 'Active' ? <Ban size={15} /> : <CheckCircle size={15} />}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Enroll Modal */}
      {showEnrollModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-gray-800 text-[15px]">Enroll Student in Mess</h3>
              <button onClick={() => setShowEnrollModal(false)} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <form onSubmit={handleEnroll} className="p-6 space-y-4">
              <div>
                <label className="block text-[12px] font-semibold text-gray-600 mb-1">Student *</label>
                <select
                  required
                  value={enrollData.studentId}
                  onChange={(e) => setEnrollData({ ...enrollData, studentId: e.target.value })}
                  className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px]"
                >
                  <option value="">-- Select Student --</option>
                  {eligibleStudents.map(s => (
                    <option key={s._id} value={s._id}>{s.studentName} ({s.studentId || s.rollNo})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-gray-600 mb-1">Mess Plan</label>
                  <select
                    value={enrollData.plan}
                    onChange={(e) => setEnrollData({ ...enrollData, plan: e.target.value })}
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px]"
                  >
                    <option value="Monthly Plan">Monthly Plan</option>
                    <option value="Semester Plan">Semester Plan</option>
                    <option value="Yearly Plan">Yearly Plan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-gray-600 mb-1">Dietary Preference</label>
                  <select
                    value={enrollData.preference}
                    onChange={(e) => setEnrollData({ ...enrollData, preference: e.target.value })}
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px]"
                  >
                    <option value="Veg">Veg</option>
                    <option value="Non-Veg">Non-Veg</option>
                    <option value="Jain">Jain</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-gray-600 mb-1">Start Date *</label>
                  <input type="date" required value={enrollData.startDate} onChange={(e) => setEnrollData({ ...enrollData, startDate: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px]" />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-gray-600 mb-1">End Date *</label>
                  <input type="date" required min={enrollData.startDate} value={enrollData.endDate} onChange={(e) => setEnrollData({ ...enrollData, endDate: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px]" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowEnrollModal(false)} className="flex-1 py-2.5 border border-gray-200 rounded-lg text-[13px] font-semibold text-gray-700 hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={submitting} className="flex-1 py-2.5 bg-primary hover:bg-primary-hover disabled:opacity-50 text-white rounded-lg text-[13px] font-semibold">
                  {submitting ? 'Enrolling...' : 'Enroll Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Account Modal */}
      {viewMember && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="font-bold text-gray-800 text-[15px]">Mess Account Details</h3>
              <button onClick={() => setViewMember(null)} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <div className="space-y-2 text-[13px]">
              <p><span className="text-gray-500">Student:</span> <strong>{viewMember.studentId?.studentName || '-'}</strong></p>
              <p><span className="text-gray-500">Enrollment:</span> <strong>{viewMember.studentId?.studentId || viewMember.studentId?.rollNo || '-'}</strong></p>
              <p><span className="text-gray-500">Course:</span> <strong>{viewMember.studentId?.course || '-'} {viewMember.studentId?.branch ? `(${viewMember.studentId.branch})` : ''}</strong></p>
              <p><span className="text-gray-500">Email:</span> <strong>{viewMember.studentId?.email || '-'}</strong></p>
              <p><span className="text-gray-500">Plan:</span> <strong>{viewMember.plan} • {viewMember.preference}</strong></p>
              <p><span className="text-gray-500">Validity:</span> <strong>{new Date(viewMember.startDate).toLocaleDateString('en-IN')} - {new Date(viewMember.endDate).toLocaleDateString('en-IN')}</strong></p>
              <p><span className="text-gray-500">Status:</span> <strong>{viewMember.status}</strong></p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MessStudents;
