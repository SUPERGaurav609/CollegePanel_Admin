import { useState, useEffect, useCallback } from 'react';
import {
  CalendarCheck, BookOpen, CheckCircle2, XCircle, Clock,
  RotateCcw, FileSpreadsheet, AlertTriangle, Award, Calendar, Filter
} from 'lucide-react';
import axiosInstance from '../../utils/axiosInstance';
import toast from 'react-hot-toast';
import SkeletonLoader from '../../components/SkeletonLoader';

const StudentAttendance = () => {
  const [loading, setLoading] = useState(true);
  const [studentInfo, setStudentInfo] = useState({});
  const [summary, setSummary] = useState({
    totalLectures: 0,
    present: 0,
    absent: 0,
    late: 0,
    attended: 0,
    percentage: 0,
    subjectsCount: 0
  });
  const [filterOptions, setFilterOptions] = useState({
    subjects: [],
    semesters: []
  });
  const [subjectPerformance, setSubjectPerformance] = useState([]);
  const [monthlyPerformance, setMonthlyPerformance] = useState([]);
  const [records, setRecords] = useState([]);

  const [filters, setFilters] = useState({
    subject: 'All Subjects',
    semester: 'All Semesters',
    status: 'All Status',
    startDate: '',
    endDate: ''
  });

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.subject !== 'All Subjects') params.subject = filters.subject;
      if (filters.semester !== 'All Semesters') params.semester = filters.semester;
      if (filters.status !== 'All Status') params.status = filters.status;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const res = await axiosInstance.get('/student-portal/attendance', { params });
      const data = res.data || {};
      setStudentInfo(data.student || {});
      setSummary(data.summary || {
        totalLectures: 0,
        present: 0,
        absent: 0,
        late: 0,
        attended: 0,
        percentage: 0,
        subjectsCount: 0
      });
      setFilterOptions(data.filterOptions || { subjects: [], semesters: [] });
      setSubjectPerformance(data.subjectPerformance || []);
      setMonthlyPerformance(data.monthlyPerformance || []);
      setRecords(data.records || []);
    } catch (error) {
      toast.error('Failed to load attendance history & performance');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const handleResetFilters = () => {
    setFilters({
      subject: 'All Subjects',
      semester: 'All Semesters',
      status: 'All Status',
      startDate: '',
      endDate: ''
    });
  };

  const handleExportCSV = () => {
    if (!records.length) {
      toast.error('No attendance records to export');
      return;
    }
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = ['Date', 'Subject', 'Subject Code', 'Semester', 'Faculty', 'Status', 'Remarks'];
    const rows = records.map((r) => [
      new Date(r.date).toLocaleDateString('en-IN'),
      r.subjectName,
      r.subjectCode || '-',
      r.semester ? `Sem ${r.semester}` : '-',
      r.teacherName || '-',
      r.status,
      r.remarks || '-'
    ].map(escapeCell).join(','));

    const csv = '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `My_Attendance_Report_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Attendance report exported');
  };

  const pctStatusBadge =
    summary.totalLectures === 0
      ? { label: 'No Lectures Yet', cls: 'bg-gray-100 text-gray-600' }
      : summary.percentage >= 75
      ? { label: '75%+ Eligible', cls: 'bg-emerald-100 text-emerald-700' }
      : { label: 'Shortage Risk (<75%)', cls: 'bg-red-100 text-red-700' };

  return (
    <div className="font-['Inter'] space-y-6 pb-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800 tracking-tight font-['Outfit'] flex items-center gap-2.5">
            <CalendarCheck size={24} className="text-primary" />
            My Attendance &amp; Performance
          </h1>
          <p className="text-[13px] text-gray-500 font-medium mt-1">
            {[studentInfo.course, studentInfo.branch, studentInfo.year, studentInfo.semester, studentInfo.session]
              .filter(Boolean)
              .join(' • ') || 'Track your subject-wise attendance percentage and lecture history'}
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-3.5 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw size={14} /> Reset
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={records.length === 0}
            className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors disabled:opacity-50"
          >
            <FileSpreadsheet size={15} /> Export CSV
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between gap-2 mb-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Overall Attendance</p>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${pctStatusBadge.cls}`}>
              {pctStatusBadge.label}
            </span>
          </div>
          <h3 className="text-3xl font-black text-gray-800">{summary.percentage}%</h3>
          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mt-2.5">
            <div
              className={`h-full rounded-full transition-all ${
                summary.percentage >= 75 ? 'bg-emerald-500' : summary.percentage >= 50 ? 'bg-amber-500' : 'bg-red-500'
              }`}
              style={{ width: `${summary.percentage}%` }}
            />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Total Lectures</p>
            <h3 className="text-2xl font-black text-gray-800">{summary.totalLectures}</h3>
            <p className="text-[11px] text-gray-400 font-medium mt-0.5">{summary.subjectsCount} subjects</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <BookOpen size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 mb-1">Present</p>
            <h3 className="text-2xl font-black text-emerald-700">{summary.present}</h3>
            <p className="text-[11px] text-gray-400 font-medium mt-0.5">attended</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-red-500 mb-1">Absent</p>
            <h3 className="text-2xl font-black text-red-600">{summary.absent}</h3>
            <p className="text-[11px] text-gray-400 font-medium mt-0.5">missed</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-500 flex items-center justify-center">
            <XCircle size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600 mb-1">Late</p>
            <h3 className="text-2xl font-black text-amber-600">{summary.late}</h3>
            <p className="text-[11px] text-gray-400 font-medium mt-0.5">late entries</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock size={20} />
          </div>
        </div>
      </div>

      {/* Subject-wise Performance Report */}
      {subjectPerformance.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 md:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[16px] font-bold text-gray-800 flex items-center gap-2">
              <Award size={18} className="text-primary" />
              Subject-wise Attendance Performance
            </h2>
            <span className="text-[11px] text-gray-400 font-semibold">Click a subject card to filter history</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjectPerformance.map((sub) => {
              const isSelected = filters.subject === sub.subjectName;
              const isGood = sub.percentage >= 75;
              const isMid = sub.percentage >= 50 && sub.percentage < 75;
              return (
                <button
                  key={`${sub.subjectName}-${sub.semester}`}
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      subject: prev.subject === sub.subjectName ? 'All Subjects' : sub.subjectName
                    }))
                  }
                  className={`text-left p-4 rounded-xl border transition-all ${
                    isSelected
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-gray-100 bg-gray-50/40 hover:bg-white hover:border-gray-200 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-gray-800 truncate">{sub.subjectName}</h3>
                      <p className="text-[11px] text-gray-500 font-medium truncate">
                        {sub.subjectCode ? `${sub.subjectCode} • ` : ''}
                        {sub.semester ? `Sem ${sub.semester} • ` : ''}
                        {sub.teacherName}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-black shrink-0 ${
                        isGood
                          ? 'bg-emerald-100 text-emerald-700'
                          : isMid
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {sub.percentage}%
                    </span>
                  </div>

                  <div className="w-full h-2 bg-gray-200/70 rounded-full overflow-hidden my-2.5">
                    <div
                      className={`h-full rounded-full ${isGood ? 'bg-emerald-500' : isMid ? 'bg-amber-500' : 'bg-red-500'}`}
                      style={{ width: `${sub.percentage}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-semibold text-gray-600">
                    <div className="flex items-center gap-2">
                      <span className="text-emerald-700">{sub.present}P</span>
                      <span className="text-red-600">{sub.absent}A</span>
                      <span className="text-amber-600">{sub.late}L</span>
                    </div>
                    <span className="text-gray-400">Total: {sub.total}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Monthly Trend Pills (if multiple entries exist) */}
      {monthlyPerformance.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h2 className="text-[14px] font-bold text-gray-800 mb-3 flex items-center gap-2">
            <Calendar size={16} className="text-primary" /> Monthly Performance Overview
          </h2>
          <div className="flex flex-wrap gap-3">
            {monthlyPerformance.map((m) => (
              <div key={m.monthKey} className="px-4 py-2.5 rounded-xl border border-gray-100 bg-gray-50/70 flex items-center gap-3">
                <div>
                  <p className="text-xs font-bold text-gray-800">{m.monthLabel}</p>
                  <p className="text-[10px] text-gray-500 font-semibold">
                    {m.present}P • {m.absent}A • {m.late}L (Total {m.total})
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md text-xs font-black ${
                    m.percentage >= 75
                      ? 'bg-emerald-100 text-emerald-700'
                      : m.percentage >= 50
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {m.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Bar + Full Date-wise Attendance Log */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 bg-gray-50/50 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-gray-800 flex items-center gap-2">
              <Filter size={16} className="text-primary" /> Attendance History Log ({records.length})
            </h2>
            {summary.totalLectures > 0 && summary.percentage < 75 && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-red-600 bg-red-50 px-2.5 py-1 rounded-full border border-red-100">
                <AlertTriangle size={12} /> Maintain 75%+ attendance
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Subject</label>
              <select
                value={filters.subject}
                onChange={(e) => setFilters((prev) => ({ ...prev, subject: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="All Subjects">All Subjects</option>
                {filterOptions.subjects.map((sub) => (
                  <option key={sub.name} value={sub.name}>
                    {sub.name}{sub.code ? ` (${sub.code})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Semester</label>
              <select
                value={filters.semester}
                onChange={(e) => setFilters((prev) => ({ ...prev, semester: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="All Semesters">All Semesters</option>
                {filterOptions.semesters.map((s) => (
                  <option key={s} value={s}>Semester {s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="All Status">All Status</option>
                <option value="Present">Present</option>
                <option value="Absent">Absent</option>
                <option value="Late">Late</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">From Date</label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">To Date</label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-6"><SkeletonLoader type="table" rows={6} cols={5} /></div>
        ) : records.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <CalendarCheck size={44} className="mb-3 opacity-25" />
            <p className="text-sm font-semibold text-gray-500">No attendance history found.</p>
            <p className="text-xs text-gray-400 mt-1">Your class attendance logs will appear here once marked.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-100">
                  <th className="py-3.5 px-5 text-[11px] font-bold text-gray-500 uppercase">Date</th>
                  <th className="py-3.5 px-5 text-[11px] font-bold text-gray-500 uppercase">Subject</th>
                  <th className="py-3.5 px-5 text-[11px] font-bold text-gray-500 uppercase">Semester</th>
                  <th className="py-3.5 px-5 text-[11px] font-bold text-gray-500 uppercase">Faculty</th>
                  <th className="py-3.5 px-5 text-[11px] font-bold text-gray-500 uppercase">Remarks</th>
                  <th className="py-3.5 px-5 text-[11px] font-bold text-gray-500 uppercase text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec, idx) => (
                  <tr key={`${rec._id}-${idx}`} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="py-3.5 px-5 text-xs font-bold text-gray-800 whitespace-nowrap">
                      {new Date(rec.date).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td className="py-3.5 px-5">
                      <p className="text-xs font-bold text-gray-800">{rec.subjectName}</p>
                      {rec.subjectCode && <p className="text-[10px] text-gray-400 font-semibold">{rec.subjectCode}</p>}
                    </td>
                    <td className="py-3.5 px-5 text-xs font-semibold text-gray-600 whitespace-nowrap">
                      {rec.semester ? `Sem ${rec.semester}` : '-'}
                    </td>
                    <td className="py-3.5 px-5 text-xs font-medium text-gray-600">{rec.teacherName || '-'}</td>
                    <td className="py-3.5 px-5 text-xs text-gray-500">{rec.remarks || '-'}</td>
                    <td className="py-3.5 px-5 text-center whitespace-nowrap">
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider inline-block ${
                          rec.status === 'Present'
                            ? 'bg-emerald-100 text-emerald-700'
                            : rec.status === 'Absent'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-orange-100 text-orange-700'
                        }`}
                      >
                        {rec.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentAttendance;
