import React, { useState, useEffect } from 'react';
import { Calendar, CheckCircle2, XCircle, Clock, Save, Search, RefreshCw, Bed } from 'lucide-react';
import toast from 'react-hot-toast';
import axiosInstance from '../../utils/axiosInstance';
import { checkPermission } from '../../utils/checkPermission';
import AccessDenied from '../../components/AccessDenied';
import SkeletonLoader from '../../components/SkeletonLoader';

const HostelAttendance = () => {
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [search, setSearch] = useState('');
  const [allocations, setAllocations] = useState([]);
  const [statusMap, setStatusMap] = useState({});
  const [remarksMap, setRemarksMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const canView = checkPermission('View Hostels') || checkPermission('Manage Allocations');

  useEffect(() => {
    if (canView) fetchAttendanceForDate();
  }, [date, canView]);

  if (!canView) {
    return <AccessDenied />;
  }

  const fetchAttendanceForDate = async () => {
    try {
      setLoading(true);
      const [allocRes, attRes] = await Promise.all([
        axiosInstance.get('/hostel/allocations?status=Active'),
        axiosInstance.get(`/hostel/attendance?date=${date}`)
      ]);

      const activeAllocs = allocRes.data || [];
      const existingAtt = attRes.data || [];

      const nextStatus = {};
      const nextRemarks = {};

      activeAllocs.forEach((a) => {
        if (a.studentId?._id) {
          nextStatus[a.studentId._id] = 'Present';
          nextRemarks[a.studentId._id] = '';
        }
      });

      existingAtt.forEach((rec) => {
        const sId = rec.studentId?._id || rec.studentId;
        if (sId) {
          nextStatus[sId] = rec.status || 'Present';
          nextRemarks[sId] = rec.remarks || '';
        }
      });

      setAllocations(activeAllocs);
      setStatusMap(nextStatus);
      setRemarksMap(nextRemarks);
    } catch (error) {
      toast.error('Failed to load hostel attendance');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAll = (targetStatus) => {
    const updated = { ...statusMap };
    allocations.forEach((a) => {
      if (a.studentId?._id) updated[a.studentId._id] = targetStatus;
    });
    setStatusMap(updated);
  };

  const handleSave = async () => {
    if (allocations.length === 0) return toast.error('No active hostel students to mark');
    try {
      setSaving(true);
      const records = allocations
        .filter((a) => a.studentId?._id)
        .map((a) => ({
          studentId: a.studentId._id,
          roomId: a.roomId?._id || a.roomId,
          status: statusMap[a.studentId._id] || 'Present',
          remarks: remarksMap[a.studentId._id] || ''
        }));

      await axiosInstance.post('/hostel/attendance', { date, records });
      toast.success(`Hostel attendance saved for ${records.length} students!`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  const filtered = allocations.filter((a) => {
    const name = a.studentId?.studentName?.toLowerCase() || '';
    const sid = a.studentId?.studentId?.toLowerCase() || '';
    const room = `${a.roomId?.blockName || ''} ${a.roomId?.roomNumber || ''}`.toLowerCase();
    const q = search.toLowerCase();
    return name.includes(q) || sid.includes(q) || room.includes(q);
  });

  const presentCount = allocations.filter((a) => statusMap[a.studentId?._id] === 'Present').length;
  const absentCount = allocations.filter((a) => statusMap[a.studentId?._id] === 'Absent').length;
  const leaveCount = allocations.filter((a) => statusMap[a.studentId?._id] === 'On Leave').length;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-full font-['Inter']">
      <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-[17px] font-bold text-gray-800 font-['Outfit']">Hostel Night Roll Call & Attendance</h2>
          <p className="text-[12px] text-gray-500 mt-0.5 font-medium">Mark daily presence for active hostel residents</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5">
            <Calendar size={15} className="text-gray-500" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="text-[13px] font-medium text-gray-700 bg-transparent focus:outline-none"
            />
          </div>
          <button
            onClick={fetchAttendanceForDate}
            className="p-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
            title="Refresh"
          >
            <RefreshCw size={15} />
          </button>
          <button
            onClick={handleSave}
            disabled={saving || allocations.length === 0}
            className="bg-primary hover:bg-primary-hover disabled:opacity-50 text-white px-5 py-2 rounded-lg text-[13px] font-semibold flex items-center gap-2 transition-colors shadow-sm"
          >
            <Save size={15} /> {saving ? 'Saving...' : 'Save Attendance'}
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="px-6 py-4 border-b border-gray-100 grid grid-cols-2 md:grid-cols-4 gap-3 bg-gray-50/20">
        <div className="bg-white p-3 rounded-xl border border-gray-100 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-gray-400 font-semibold uppercase">Total Residents</p>
            <p className="text-[20px] font-bold text-gray-800">{allocations.length}</p>
          </div>
          <Bed size={18} className="text-indigo-500" />
        </div>
        <div className="bg-white p-3 rounded-xl border border-emerald-100 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-emerald-600 font-semibold uppercase">Present</p>
            <p className="text-[20px] font-bold text-emerald-700">{presentCount}</p>
          </div>
          <CheckCircle2 size={18} className="text-emerald-500" />
        </div>
        <div className="bg-white p-3 rounded-xl border border-red-100 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-red-500 font-semibold uppercase">Absent</p>
            <p className="text-[20px] font-bold text-red-600">{absentCount}</p>
          </div>
          <XCircle size={18} className="text-red-500" />
        </div>
        <div className="bg-white p-3 rounded-xl border border-amber-100 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-amber-600 font-semibold uppercase">On Leave</p>
            <p className="text-[20px] font-bold text-amber-700">{leaveCount}</p>
          </div>
          <Clock size={18} className="text-amber-500" />
        </div>
      </div>

      {/* Filter & Bulk Actions */}
      <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search student or room..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => handleMarkAll('Present')}
            className="px-3 py-1.5 text-[12px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors"
          >
            Mark All Present
          </button>
          <button
            onClick={() => handleMarkAll('Absent')}
            className="px-3 py-1.5 text-[12px] font-semibold bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
          >
            Mark All Absent
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto flex-1">
        {loading ? (
          <div className="p-6"><SkeletonLoader type="table" rows={6} cols={5} /></div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/70 text-[11px] font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                <th className="py-3 px-6">Student</th>
                <th className="py-3 px-6">Room</th>
                <th className="py-3 px-6 text-center">Attendance Status</th>
                <th className="py-3 px-6">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-[13px]">
              {filtered.map((a) => {
                const sId = a.studentId?._id;
                const current = statusMap[sId] || 'Present';
                return (
                  <tr key={a._id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="py-3 px-6">
                      <p className="font-bold text-gray-800">{a.studentId?.studentName || 'N/A'}</p>
                      <p className="text-[11px] text-gray-400">{a.studentId?.studentId || '-'}</p>
                    </td>
                    <td className="py-3 px-6 font-medium text-gray-700">
                      {a.roomId ? `${a.roomId.blockName ? `${a.roomId.blockName} - ` : 'Room '}${a.roomId.roomNumber}` : 'N/A'}
                    </td>
                    <td className="py-3 px-6">
                      <div className="flex justify-center gap-1.5">
                        {['Present', 'Absent', 'On Leave'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setStatusMap((prev) => ({ ...prev, [sId]: st }))}
                            className={`px-3 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                              current === st
                                ? st === 'Present'
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : st === 'Absent'
                                  ? 'bg-red-600 text-white border-red-600'
                                  : 'bg-amber-500 text-white border-amber-500'
                                : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-6">
                      <input
                        type="text"
                        placeholder="Optional note..."
                        value={remarksMap[sId] || ''}
                        onChange={(e) => setRemarksMap((prev) => ({ ...prev, [sId]: e.target.value }))}
                        className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-[12px] focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="4" className="py-10 text-center text-gray-400 text-[13px]">
                    No active hostel residents found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default HostelAttendance;
