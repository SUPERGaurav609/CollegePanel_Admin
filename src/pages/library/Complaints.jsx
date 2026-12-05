import React, { useState, useEffect } from 'react';
import { Search, Download, CheckCircle, MessageSquare, X } from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import axiosInstance from '../../utils/axiosInstance';
import SkeletonLoader from '../../components/SkeletonLoader';

const STATUS_COLORS = {
  Pending: 'bg-amber-50 text-amber-700 border border-amber-100',
  'In Progress': 'bg-blue-50 text-blue-700 border border-blue-100',
  Resolved: 'bg-green-50 text-green-700 border border-green-100',
  Rejected: 'bg-red-50 text-red-700 border border-red-100'
};

const LibraryComplaints = () => {
  const [search, setSearch] = useState('');
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [replyStatus, setReplyStatus] = useState('Resolved');
  const [replyText, setReplyText] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchComplaints = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get('/complaints?category=Library&limit=100');
      setComplaints(res.data?.data || []);
    } catch (error) {
      toast.error('Failed to load library complaints');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const filtered = complaints.filter((c) => {
    const q = search.toLowerCase();
    return (
      !q ||
      c.submittedBy?.toLowerCase().includes(q) ||
      c.subject?.toLowerCase().includes(q) ||
      c.description?.toLowerCase().includes(q) ||
      c.complaintId?.toLowerCase().includes(q)
    );
  });

  const handleExport = () => {
    if (filtered.length === 0) return toast.error('No complaints to export');
    const data = filtered.map((c) => ({
      'Ticket No': c.complaintId,
      'Student Name': c.submittedBy,
      'Course / Branch': [c.course, c.branch].filter(Boolean).join(' - ') || '-',
      'Subject': c.subject,
      'Description': c.description,
      'Priority': c.priority,
      'Status': c.status,
      'Reply': c.adminReply || '',
      'Date': new Date(c.createdAt).toLocaleDateString('en-IN')
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Library_Complaints');
    XLSX.writeFile(wb, `Library_Complaints_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selected || saving) return;
    try {
      setSaving(true);
      await axiosInstance.put(`/complaints/${selected._id}`, {
        status: replyStatus,
        adminReply: replyText || 'Library issue reviewed and resolved.'
      });
      toast.success(`Ticket marked as ${replyStatus}`);
      setSelected(null);
      setReplyText('');
      fetchComplaints();
    } catch (error) {
      toast.error('Failed to update library complaint');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-full font-['Inter']">
      <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-[16px] font-bold text-gray-800">Library Complaints & Book Requests</h2>
          <p className="text-[12px] text-gray-500 mt-0.5 font-medium">Track student book unavailability, reading room & library portal complaints</p>
        </div>
        <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-lg text-[13px] font-medium text-gray-700 hover:bg-gray-50 transition-colors">
          <Download size={15} /> Export Tickets
        </button>
      </div>

      <div className="p-6 border-b border-gray-100">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search by ticket, student name, or subject..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>

      <div className="overflow-x-auto flex-1">
        {loading ? (
          <SkeletonLoader type="table" rows={4} cols={7} />
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-gray-500 text-[13px]">No library complaints found.</div>
        ) : (
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Ticket No</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Student</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Subject</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Description</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Priority</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Status</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item._id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6 text-[13px] font-semibold text-primary">{item.complaintId}</td>
                  <td className="py-4 px-6 text-[13px]">
                    <div className="font-bold text-gray-800">{item.submittedBy}</div>
                    {(item.course || item.branch) && (
                      <div className="text-[11px] text-gray-500">{[item.course, item.branch].filter(Boolean).join(' • ')}</div>
                    )}
                  </td>
                  <td className="py-4 px-6 text-[13px] text-gray-700 font-semibold">{item.subject}</td>
                  <td className="py-4 px-6 text-[13px] text-gray-500 max-w-xs truncate">{item.description}</td>
                  <td className="py-4 px-6 text-[12px] font-bold text-gray-600">{item.priority || 'Medium'}</td>
                  <td className="py-4 px-6 text-[13px]">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${STATUS_COLORS[item.status] || 'bg-gray-100 text-gray-600'}`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <button
                      onClick={() => {
                        setSelected(item);
                        setReplyStatus(item.status === 'Pending' ? 'Resolved' : item.status);
                        setReplyText(item.adminReply || '');
                      }}
                      className="px-2.5 py-1.5 text-[11px] font-bold bg-primary text-white rounded-lg hover:bg-primary-hover flex items-center gap-1"
                    >
                      {item.status === 'Resolved' ? <CheckCircle size={12} /> : <MessageSquare size={12} />}
                      {item.status === 'Resolved' ? 'View' : 'Respond'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-gray-800 text-[15px]">Respond to {selected.complaintId}</h3>
              <button type="button" onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUpdate} className="p-5 space-y-4">
              <div className="bg-gray-50 p-3 rounded-lg text-[12px] space-y-1">
                <p className="font-bold text-gray-800">{selected.subject}</p>
                <p className="text-gray-600">{selected.description}</p>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-gray-600 mb-1">Status</label>
                <select
                  value={replyStatus}
                  onChange={(e) => setReplyStatus(e.target.value)}
                  className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px]"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-gray-600 mb-1">Library Reply</label>
                <textarea
                  rows={3}
                  required
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Enter response for student..."
                  className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px] resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setSelected(null)} className="px-4 py-2 border border-gray-200 rounded-lg text-[12px] font-semibold">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 bg-primary text-white rounded-lg text-[12px] font-semibold disabled:opacity-50">
                  {saving ? 'Saving...' : 'Save Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LibraryComplaints;
