import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Download, CalendarCheck, Save, History, Clock, QrCode, X, MapPin, Shield,
  ShieldCheck, Navigation, Locate, Loader2, Users, BarChart3, Filter, RotateCcw,
  FileSpreadsheet, Search, Eye, CheckCircle2, AlertTriangle
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import axiosInstance from '../../utils/axiosInstance';
import toast from 'react-hot-toast';
import SkeletonLoader from '../../components/SkeletonLoader';
import ClassSelector from './components/ClassSelector';
import { useSocket } from '../../context/SocketContext';

const Attendance = () => {
  const adminInfo = JSON.parse(localStorage.getItem('admin_info') || '{}');
  const [selectedClass, setSelectedClass] = useState('');
  const [classesList, setClassesList] = useState([]);
  const [activeTab, setActiveTab] = useState('mark'); // 'mark' | 'history'
  
  // Mark Attendance State
  const [students, setStudents] = useState([]);
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceRecords, setAttendanceRecords] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // History & Student Performance Report State
  const [historySubView, setHistorySubView] = useState('students'); // 'students' | 'sessions'
  const [reportFilters, setReportFilters] = useState({
    department: 'All Departments',
    branch: 'All Branches',
    year: 'All Years',
    semester: 'All Semesters',
    subject: 'All Subjects',
    session: 'All Sessions',
    startDate: '',
    endDate: '',
    performance: 'All', // 'All' | 'Good' | 'Low' | 'NoData'
    search: ''
  });
  const [reportFilterOptions, setReportFilterOptions] = useState({
    departments: [],
    branches: [],
    years: [],
    semesters: [],
    subjects: [],
    sessions: []
  });
  const [reportSummary, setReportSummary] = useState({
    totalStudents: 0,
    totalSessionsConducted: 0,
    averageAttendance: 0,
    above75Count: 0,
    below75Count: 0,
    noDataCount: 0
  });
  const [studentPerformanceList, setStudentPerformanceList] = useState([]);
  const [historyRecords, setHistoryRecords] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [modalSubjectFilter, setModalSubjectFilter] = useState('All');

  // QR State & Socket
  const [showQRModal, setShowQRModal] = useState(false);

  // Geo-Fence State
  const [showGeoModal, setShowGeoModal] = useState(false);
  const [geoFence, setGeoFence] = useState({ isEnabled: false, lat: null, lng: null, radius: 50 });
  const [geoLoading, setGeoLoading] = useState(false);
  const [fetchingLocation, setFetchingLocation] = useState(false);
  
  // Single Student History State
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [selectedStudentInfo, setSelectedStudentInfo] = useState(null);
  const [studentHistoryData, setStudentHistoryData] = useState([]);
  const [studentHistoryLoading, setStudentHistoryLoading] = useState(false);
  
  // Date History State
  const [showDateModal, setShowDateModal] = useState(false);
  const [selectedDateRecord, setSelectedDateRecord] = useState(null);
  
  const socket = useSocket();

  useEffect(() => {
    if (socket) {
      const handleAttendanceMarked = (data) => {
        // data: { classId, studentId, date, status }
        if (data.classId === selectedClass && data.date === attendanceDate) {
          setAttendanceRecords(prev => ({
            ...prev,
            [data.studentId]: data.status
          }));
          toast.success('A student scanned and marked attendance live!', { icon: '📱' });
        }
      };
      socket.on('attendance_marked', handleAttendanceMarked);
      return () => {
        socket.off('attendance_marked', handleAttendanceMarked);
      };
    }
  }, [socket, selectedClass, attendanceDate]);

  // Load geo-fence settings when class changes
  useEffect(() => {
    if (selectedClass && classesList.length > 0) {
      const cls = classesList.find(c => c._id === selectedClass);
      if (cls?.geoFence) {
        setGeoFence({
          isEnabled: cls.geoFence.isEnabled || false,
          lat: cls.geoFence.lat || null,
          lng: cls.geoFence.lng || null,
          radius: cls.geoFence.radius || 50
        });
      } else {
        setGeoFence({ isEnabled: false, lat: null, lng: null, radius: 50 });
      }
    }
  }, [selectedClass, classesList]);

  const fetchHistoryReport = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const params = {};
      if (reportFilters.department !== 'All Departments') params.department = reportFilters.department;
      if (reportFilters.branch !== 'All Branches') params.branch = reportFilters.branch;
      if (reportFilters.year !== 'All Years') params.year = reportFilters.year;
      if (reportFilters.semester !== 'All Semesters') params.semester = reportFilters.semester;
      if (reportFilters.subject !== 'All Subjects') params.subject = reportFilters.subject;
      if (reportFilters.session !== 'All Sessions') params.session = reportFilters.session;
      if (reportFilters.startDate) params.startDate = reportFilters.startDate;
      if (reportFilters.endDate) params.endDate = reportFilters.endDate;
      if (reportFilters.search.trim()) params.search = reportFilters.search.trim();

      const res = await axiosInstance.get('/teacher-portal/attendance/report', { params });
      setReportFilterOptions(res.data?.filterOptions || {
        departments: [],
        branches: [],
        years: [],
        semesters: [],
        subjects: [],
        sessions: []
      });
      setReportSummary(res.data?.summary || {
        totalStudents: 0,
        totalSessionsConducted: 0,
        averageAttendance: 0,
        above75Count: 0,
        below75Count: 0,
        noDataCount: 0
      });
      setStudentPerformanceList(res.data?.studentPerformance || []);
      setHistoryRecords(res.data?.sessionLogs || []);
    } catch (error) {
      toast.error('Failed to load attendance performance report');
    } finally {
      setLoadingHistory(false);
    }
  }, [
    reportFilters.department,
    reportFilters.branch,
    reportFilters.year,
    reportFilters.semester,
    reportFilters.subject,
    reportFilters.session,
    reportFilters.startDate,
    reportFilters.endDate,
    reportFilters.search
  ]);

  useEffect(() => {
    if (activeTab === 'mark' && selectedClass) {
      fetchClassData();
    }
  }, [selectedClass, attendanceDate, activeTab]);

  useEffect(() => {
    if (activeTab === 'history') {
      const timer = setTimeout(() => {
        fetchHistoryReport();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [activeTab, fetchHistoryReport]);

  const fetchClassData = async () => {
    setLoading(true);
    try {
      const [studentsRes, attendanceRes] = await Promise.all([
        axiosInstance.get(`/teacher-portal/class/${selectedClass}/students`),
        axiosInstance.get(`/teacher-portal/class/${selectedClass}/attendance?date=${attendanceDate}`)
      ]);
      
      const studentsList = studentsRes.data || [];
      setStudents(studentsList);
      
      const recordsMap = {};
      const attData = attendanceRes.data;
      if (attData && attData.records && attData.records.length > 0) {
        attData.records.forEach(r => {
          recordsMap[r.studentId._id || r.studentId] = r.status;
        });
      }
      setAttendanceRecords(recordsMap);
    } catch (error) {
      toast.error('Failed to load attendance data');
    } finally {
      setLoading(false);
    }
  };

  const handleViewStudentHistory = async (student) => {
    setModalSubjectFilter('All');
    if (student?.subjectBreakdown || student?.dateLogs) {
      setSelectedStudentInfo(student);
      setStudentHistoryData(student.dateLogs || []);
      setShowStudentModal(true);
      setStudentHistoryLoading(false);
      return;
    }
    if (!selectedClass) return;
    setSelectedStudentInfo(student);
    setShowStudentModal(true);
    setStudentHistoryLoading(true);
    try {
      const res = await axiosInstance.get(`/teacher-portal/class/${selectedClass}/student/${student._id}/attendance/history`);
      setStudentHistoryData(res.data || []);
    } catch (error) {
      toast.error('Failed to fetch student history');
    } finally {
      setStudentHistoryLoading(false);
    }
  };

  const filteredStudentPerformance = useMemo(() => {
    return studentPerformanceList.filter((st) => {
      if (reportFilters.performance === 'Good') return st.total > 0 && st.percentage >= 75;
      if (reportFilters.performance === 'Low') return st.total > 0 && st.percentage < 75;
      if (reportFilters.performance === 'NoData') return st.total === 0;
      return true;
    });
  }, [studentPerformanceList, reportFilters.performance]);

  const handleResetReportFilters = () => {
    setReportFilters({
      department: 'All Departments',
      branch: 'All Branches',
      year: 'All Years',
      semester: 'All Semesters',
      subject: 'All Subjects',
      session: 'All Sessions',
      startDate: '',
      endDate: '',
      performance: 'All',
      search: ''
    });
  };

  const handleExportReportCSV = () => {
    if (!filteredStudentPerformance.length) {
      toast.error('No student attendance records to export');
      return;
    }
    const headers = [
      'Student ID', 'Roll No', 'Student Name', 'Course/Department', 'Branch', 'Year',
      'Semester', 'Session', 'Present', 'Absent', 'Late', 'Total Lectures', 'Attendance %', 'Subject Summary'
    ];
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filteredStudentPerformance.map((st) => {
      const subjectSummary = (st.subjectBreakdown || [])
        .map((sub) => `${sub.subjectName}: ${sub.present + sub.late}/${sub.total} (${sub.percentage}%)`)
        .join(' | ');
      return [
        st.studentId,
        st.rollNo || '-',
        st.studentName,
        st.course || '-',
        st.branch || '-',
        st.year || '-',
        st.semester || '-',
        st.session || '-',
        st.present,
        st.absent,
        st.late,
        st.total,
        `${st.percentage}%`,
        subjectSummary || '-'
      ].map(escapeCell).join(',');
    });
    const csv = '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Student_Attendance_Report_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Attendance report exported to CSV');
  };

  const handleSaveAttendance = async () => {
    if (!selectedClass) return;
    setSaving(true);
    try {
      const records = Object.keys(attendanceRecords).map(studentId => ({
        studentId,
        status: attendanceRecords[studentId],
        remarks: ''
      }));

      await axiosInstance.post(`/teacher-portal/class/${selectedClass}/attendance`, {
        date: attendanceDate,
        records
      });
      toast.success('Attendance saved successfully');
    } catch (error) {
      toast.error('Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadQR = async () => {
    try {
      const baseUrl = window.location.origin;
      const qrDataUrl = `${baseUrl}/student-portal/attendance/scan?classId=${selectedClass}`;
      const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=${encodeURIComponent(qrDataUrl)}&margin=0`;
      
      const response = await fetch(qrImageUrl);
      const blob = await response.blob();
      
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      // Premium Design Canvas Size
      canvas.width = 800;
      canvas.height = 1100;
      
      // Soft Gradient Background
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, '#f8fafc'); 
      gradient.addColorStop(1, '#e2e8f0'); 
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Central White Card
      ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 20;
      ctx.fillStyle = '#ffffff';
      
      const rectX = 50;
      const rectY = 50;
      const rectW = 700;
      const rectH = 1000;
      const radius = 30;
      
      ctx.beginPath();
      ctx.moveTo(rectX + radius, rectY);
      ctx.lineTo(rectX + rectW - radius, rectY);
      ctx.quadraticCurveTo(rectX + rectW, rectY, rectX + rectW, rectY + radius);
      ctx.lineTo(rectX + rectW, rectY + rectH - radius);
      ctx.quadraticCurveTo(rectX + rectW, rectY + rectH, rectX + rectW - radius, rectY + rectH);
      ctx.lineTo(rectX + radius, rectY + rectH);
      ctx.quadraticCurveTo(rectX, rectY + rectH, rectX, rectY + rectH - radius);
      ctx.lineTo(rectX, rectY + radius);
      ctx.quadraticCurveTo(rectX, rectY, rectX + radius, rectY);
      ctx.closePath();
      ctx.fill();
      
      // Reset shadow for text and images
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      
      // Header Text
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 42px "Inter", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CLASS ATTENDANCE', canvas.width / 2, 130);
      
      ctx.fillStyle = '#10b981';
      ctx.font = '700 20px "Inter", Arial, sans-serif';
      ctx.fillText('SCAN TO MARK YOUR PRESENCE', canvas.width / 2, 170);
      
      // Line separator
      ctx.beginPath();
      ctx.moveTo(150, 210);
      ctx.lineTo(650, 210);
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 3;
      ctx.stroke();

      const classObj = classesList.find(c => c._id === selectedClass);
      
      // Details Section
      if (classObj) {
        ctx.fillStyle = '#334155';
        ctx.font = '800 28px "Inter", Arial, sans-serif';
        
        let cName = adminInfo?.collegeName || 'Our College';
        if (ctx.measureText(cName).width > 600) {
           ctx.font = '800 22px "Inter", Arial, sans-serif';
        }
        ctx.fillText(cName.toUpperCase(), canvas.width / 2, 250);

        ctx.fillStyle = '#64748b';
        ctx.font = '700 20px "Inter", Arial, sans-serif';
        let subjName = classObj.subjectName;
        if (ctx.measureText(subjName).width > 600) {
           ctx.font = '700 16px "Inter", Arial, sans-serif';
        }
        ctx.fillText(`SUBJECT: ${subjName}`, canvas.width / 2, 290);
        
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 16px "Inter", Arial, sans-serif';
        ctx.fillText(`CODE : ${classObj.subjectCode}`, canvas.width / 2, 320);

        // Course & Sem Badges
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(150, 350, 500, 50); 
        
        ctx.fillStyle = '#0ea5e9'; 
        ctx.font = '700 18px "Inter", Arial, sans-serif';
        ctx.fillText(`${classObj.courseName || 'Course'}  •  Semester ${classObj.semester || 'N/A'}`, canvas.width / 2, 382);
      } else {
        ctx.fillStyle = '#334155';
        ctx.font = '800 28px "Inter", Arial, sans-serif';
        let cName = adminInfo?.collegeName || 'Our College';
        ctx.fillText(cName.toUpperCase(), canvas.width / 2, 280);
      }

      // Draw QR Code
      const img = new Image();
      const url = URL.createObjectURL(blob);
      img.onload = () => {
        // QR Border
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#10b981';
        const qrSize = 420;
        const qrX = (canvas.width - qrSize) / 2;
        const qrY = 460;
        
        // Rounded rect for QR border
        ctx.beginPath();
        ctx.roundRect(qrX - 20, qrY - 20, qrSize + 40, qrSize + 40, 20);
        ctx.stroke();
        
        // Draw QR
        ctx.drawImage(img, qrX, qrY, qrSize, qrSize);
        
        // Footer Note
        ctx.fillStyle = '#94a3b8';
        ctx.font = '500 16px "Inter", Arial, sans-serif';
        ctx.fillText('Powered by DigiCampusPro', canvas.width / 2, 980);
        
        // Download logic
        const finalUrl = canvas.toDataURL('image/png', 1.0);
        const link = document.createElement('a');
        link.href = finalUrl;
        link.download = `Class_Attendance_QR_${classObj?.subjectCode || selectedClass}.png`;
        link.click();
        URL.revokeObjectURL(url);
        toast.success('Premium QR Code downloaded successfully!');
      };
      img.src = url;
    } catch (error) {
      toast.error('Failed to download QR code');
      console.error(error);
    }
  };

  const handleCaptureLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by this browser.');
      return;
    }
    setFetchingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeoFence(prev => ({
          ...prev,
          lat: position.coords.latitude,
          lng: position.coords.longitude
        }));
        toast.success('Location captured successfully!');
        setFetchingLocation(false);
      },
      (err) => {
        toast.error('Failed to get location: ' + err.message);
        setFetchingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSaveGeoFence = async () => {
    if (!selectedClass) return;
    if (geoFence.isEnabled && (!geoFence.lat || !geoFence.lng)) {
      toast.error('Please capture location before enabling geo-fence.');
      return;
    }
    setGeoLoading(true);
    try {
      await axiosInstance.put(`/teacher-portal/class/${selectedClass}/geofence`, geoFence);
      setClassesList(prev => prev.map(c => c._id === selectedClass ? { ...c, geoFence: { ...geoFence } } : c));
      toast.success('Geo-fence settings saved!');
      setShowGeoModal(false);
    } catch (error) {
      toast.error('Failed to save geo-fence settings.');
    } finally {
      setGeoLoading(false);
    }
  };

  return (
    <div className="font-['Inter'] space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100">
        <div>
          <h1 className="text-2xl font-black text-gray-800 tracking-tight font-['Outfit'] flex items-center gap-2">
            <CalendarCheck size={24} className="text-primary" />
            Class Attendance
          </h1>
          <p className="text-[13px] text-gray-500 font-medium mt-1">
            {activeTab === 'mark'
              ? 'Mark daily student attendance, generate class QR, or configure classroom geo-fence.'
              : 'Analyze student attendance performance across subjects, years, departments, and sessions.'}
          </p>
        </div>
        {activeTab === 'mark' ? (
          <ClassSelector selectedClass={selectedClass} setSelectedClass={setSelectedClass} setClassesList={setClassesList} />
        ) : (
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handleResetReportFilters}
              className="px-3.5 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw size={14} /> Reset Filters
            </button>
            <button
              type="button"
              onClick={handleExportReportCSV}
              disabled={filteredStudentPerformance.length === 0}
              className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors disabled:opacity-50"
            >
              <FileSpreadsheet size={15} /> Export Report CSV
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button 
          onClick={() => setActiveTab('mark')} 
          className={`px-6 py-3 text-sm font-bold border-b-2 flex items-center gap-2 transition-colors ${activeTab === 'mark' ? 'border-primary text-primary bg-primary/5' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
        >
          <CalendarCheck size={18} /> Mark Attendance
        </button>
        <button 
          onClick={() => setActiveTab('history')} 
          className={`px-6 py-3 text-sm font-bold border-b-2 flex items-center gap-2 transition-colors ${activeTab === 'history' ? 'border-primary text-primary bg-primary/5' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
        >
          <History size={18} /> Attendance History &amp; Performance
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 overflow-hidden min-h-[400px]">
        {activeTab === 'mark' ? (
          <>
            {/* Controls */}
            <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-3">
                <label className="text-sm font-semibold text-gray-700">Select Date:</label>
                <input 
                  type="date" 
                  value={attendanceDate}
                  onChange={(e) => setAttendanceDate(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
                />
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setShowGeoModal(true)}
                  disabled={!selectedClass}
                  title={geoFence.isEnabled ? 'Geo-fence Active' : 'Set Geo-fence'}
                  className={`border-2 px-4 py-2.5 rounded-lg text-sm font-bold shadow-sm transition-colors flex items-center gap-2 disabled:opacity-50 ${geoFence.isEnabled ? 'bg-emerald-50 border-emerald-500 text-emerald-700 hover:bg-emerald-100' : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'}`}
                >
                  {geoFence.isEnabled ? <ShieldCheck size={16} /> : <Shield size={16} />}
                  {geoFence.isEnabled ? 'Geo-fence ON' : 'Geo-fence'}
                </button>
                <button 
                  onClick={() => setShowQRModal(true)}
                  disabled={!selectedClass || students.length === 0}
                  className="bg-white border-2 border-primary text-primary hover:bg-primary/5 px-4 py-2.5 rounded-lg text-sm font-bold shadow-sm transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  <QrCode size={16} />
                  Show QR Code
                </button>
                <button 
                  onClick={handleSaveAttendance}
                  disabled={saving || !selectedClass || students.length === 0}
                  className="bg-primary hover:bg-primary-hover text-white px-5 py-2.5 rounded-lg text-sm font-bold shadow-sm transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  <Save size={16} />
                  {saving ? 'Saving...' : 'Save Attendance'}
                </button>
              </div>
            </div>

            {/* Table */}
            {loading ? (
              <div className="p-6"><SkeletonLoader type="table" rows={6} cols={3} /></div>
            ) : !selectedClass ? (
              <div className="flex flex-col items-center justify-center h-[300px] text-gray-400">
                <CalendarCheck size={48} className="mb-4 opacity-20" />
                <p>Please select a class to mark attendance.</p>
              </div>
            ) : students.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[300px] text-gray-400">
                <p>No students found in this class.</p>
              </div>
            ) : (
              <div className="overflow-x-auto p-2">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white border-b border-gray-100">
                      <th className="py-3 px-4 text-xs font-bold text-gray-400 uppercase tracking-wider w-16">Roll No</th>
                      <th className="py-3 px-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Student Details</th>
                      <th className="py-3 px-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-center">Status (P/A/L)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map(s => (
                      <tr key={s._id} className="border-b border-gray-50 hover:bg-gray-50/30 transition-colors">
                        <td className="py-3 px-4 text-sm font-bold text-primary">{s.studentId}</td>
                        <td className="py-3 px-4">
                          <div 
                            className="text-sm font-bold text-gray-800 cursor-pointer hover:text-primary transition-colors inline-block"
                            onClick={() => handleViewStudentHistory(s)}
                            title="Click to view full attendance history"
                          >
                            {s.studentName}
                          </div>
                          <div className="text-[11px] font-semibold text-gray-500 mt-0.5">{s.course} • {s.branch} • {s.year}</div>
                          <div className="text-[10px] text-gray-400 mt-0.5">{s.email} | {s.phone}</div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-3">
                            {['Present', 'Absent', 'Late'].map(status => (
                              <button
                                key={status}
                                onClick={() => setAttendanceRecords(prev => ({ ...prev, [s._id]: status }))}
                                className={`w-9 h-9 rounded-xl text-xs font-black tracking-wide transition-all ${
                                  attendanceRecords[s._id] === status
                                    ? status === 'Present' ? 'bg-emerald-100 text-emerald-700 border-2 border-emerald-500 shadow-sm'
                                    : status === 'Absent' ? 'bg-red-100 text-red-700 border-2 border-red-500 shadow-sm'
                                    : 'bg-orange-100 text-orange-700 border-2 border-orange-500 shadow-sm'
                                    : 'bg-gray-50 text-gray-400 border border-gray-200 hover:bg-gray-100'
                                }`}
                              >
                                {status.charAt(0)}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <div className="p-5 md:p-6 space-y-6">
            {/* Multi-dimensional Dynamic Filter Bar */}
            <div className="bg-gray-50/70 border border-gray-200/80 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-gray-700 uppercase tracking-wider">
                  <Filter size={14} className="text-primary" />
                  <span>Filter Attendance Report</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-gray-200">
                  <button
                    type="button"
                    onClick={() => setHistorySubView('students')}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors ${
                      historySubView === 'students' ? 'bg-primary text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Users size={14} /> Student Performance ({filteredStudentPerformance.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistorySubView('sessions')}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors ${
                      historySubView === 'sessions' ? 'bg-primary text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Clock size={14} /> Date-wise Logs ({historyRecords.length})
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Course / Department</label>
                  <select
                    value={reportFilters.department}
                    onChange={(e) => setReportFilters((prev) => ({ ...prev, department: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="All Departments">All Departments</option>
                    {reportFilterOptions.departments.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Branch</label>
                  <select
                    value={reportFilters.branch}
                    onChange={(e) => setReportFilters((prev) => ({ ...prev, branch: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="All Branches">All Branches</option>
                    {reportFilterOptions.branches.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Year</label>
                  <select
                    value={reportFilters.year}
                    onChange={(e) => setReportFilters((prev) => ({ ...prev, year: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="All Years">All Years</option>
                    {reportFilterOptions.years.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Semester</label>
                  <select
                    value={reportFilters.semester}
                    onChange={(e) => setReportFilters((prev) => ({ ...prev, semester: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="All Semesters">All Semesters</option>
                    {reportFilterOptions.semesters.map((s) => (
                      <option key={s} value={s}>Semester {s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Subject</label>
                  <select
                    value={reportFilters.subject}
                    onChange={(e) => setReportFilters((prev) => ({ ...prev, subject: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="All Subjects">All Subjects</option>
                    {reportFilterOptions.subjects.map((sub) => (
                      <option key={`${sub.name}-${sub.code}`} value={sub.name}>
                        {sub.name}{sub.code ? ` (${sub.code})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Session</label>
                  <select
                    value={reportFilters.session}
                    onChange={(e) => setReportFilters((prev) => ({ ...prev, session: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="All Sessions">All Sessions</option>
                    {reportFilterOptions.sessions.map((ses) => (
                      <option key={ses} value={ses}>{ses}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">From Date</label>
                  <input
                    type="date"
                    value={reportFilters.startDate}
                    onChange={(e) => setReportFilters((prev) => ({ ...prev, startDate: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">To Date</label>
                  <input
                    type="date"
                    value={reportFilters.endDate}
                    onChange={(e) => setReportFilters((prev) => ({ ...prev, endDate: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Performance</label>
                  <select
                    value={reportFilters.performance}
                    onChange={(e) => setReportFilters((prev) => ({ ...prev, performance: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="All">All Students</option>
                    <option value="Good">75% &amp; Above (Good)</option>
                    <option value="Low">Below 75% (Shortage)</option>
                    <option value="NoData">No Records Yet</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Search Student</label>
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={reportFilters.search}
                      onChange={(e) => setReportFilters((prev) => ({ ...prev, search: e.target.value }))}
                      placeholder="Name, ID, Roll No..."
                      className="w-full border border-gray-200 rounded-lg pl-8 pr-3 py-2 text-xs font-medium text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <div className="p-4 rounded-xl border border-gray-100 bg-blue-50/40">
                <p className="text-[11px] font-bold text-blue-600 uppercase">Total Students</p>
                <p className="text-2xl font-black text-gray-800 mt-1">{reportSummary.totalStudents}</p>
              </div>
              <div className="p-4 rounded-xl border border-gray-100 bg-indigo-50/40">
                <p className="text-[11px] font-bold text-indigo-600 uppercase">Lectures Conducted</p>
                <p className="text-2xl font-black text-gray-800 mt-1">{reportSummary.totalSessionsConducted}</p>
              </div>
              <div className="p-4 rounded-xl border border-gray-100 bg-emerald-50/40">
                <p className="text-[11px] font-bold text-emerald-700 uppercase">Avg. Attendance</p>
                <p className="text-2xl font-black text-emerald-700 mt-1">{reportSummary.averageAttendance}%</p>
              </div>
              <div className="p-4 rounded-xl border border-gray-100 bg-green-50/50">
                <p className="text-[11px] font-bold text-green-700 uppercase flex items-center gap-1">
                  <CheckCircle2 size={12} /> 75%+ Eligible
                </p>
                <p className="text-2xl font-black text-green-700 mt-1">{reportSummary.above75Count}</p>
              </div>
              <div className="p-4 rounded-xl border border-gray-100 bg-red-50/50 col-span-2 sm:col-span-1">
                <p className="text-[11px] font-bold text-red-600 uppercase flex items-center gap-1">
                  <AlertTriangle size={12} /> &lt;75% Shortage
                </p>
                <p className="text-2xl font-black text-red-600 mt-1">{reportSummary.below75Count}</p>
              </div>
            </div>

            {/* Content Area */}
            {loadingHistory ? (
              <SkeletonLoader type="table" rows={6} cols={5} />
            ) : historySubView === 'students' ? (
              filteredStudentPerformance.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-[260px] text-gray-400 border border-dashed border-gray-200 rounded-xl">
                  <BarChart3 size={44} className="mb-3 opacity-25" />
                  <p className="text-sm font-semibold text-gray-500">No student attendance records match these filters.</p>
                  <p className="text-xs text-gray-400 mt-1">Try adjusting Department, Branch, Year, Subject, or Date filters.</p>
                </div>
              ) : (
                <div className="overflow-x-auto border border-gray-100 rounded-xl">
                  <table className="w-full text-left border-collapse min-w-[920px]">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="py-3.5 px-4 text-[11px] font-bold text-gray-500 uppercase">Roll / ID</th>
                        <th className="py-3.5 px-4 text-[11px] font-bold text-gray-500 uppercase">Student</th>
                        <th className="py-3.5 px-4 text-[11px] font-bold text-gray-500 uppercase">Course / Branch / Year</th>
                        <th className="py-3.5 px-4 text-[11px] font-bold text-gray-500 uppercase">Subject Breakdown</th>
                        <th className="py-3.5 px-4 text-[11px] font-bold text-gray-500 uppercase text-center">P / A / L</th>
                        <th className="py-3.5 px-4 text-[11px] font-bold text-gray-500 uppercase">Performance %</th>
                        <th className="py-3.5 px-4 text-[11px] font-bold text-gray-500 uppercase text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStudentPerformance.map((st) => {
                        const pctColor =
                          st.total === 0
                            ? 'bg-gray-100 text-gray-600'
                            : st.percentage >= 75
                            ? 'bg-emerald-100 text-emerald-700'
                            : st.percentage >= 50
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-red-100 text-red-700';
                        const barColor =
                          st.total === 0
                            ? 'bg-gray-300'
                            : st.percentage >= 75
                            ? 'bg-emerald-500'
                            : st.percentage >= 50
                            ? 'bg-amber-500'
                            : 'bg-red-500';
                        return (
                          <tr key={st._id} className="border-b border-gray-50 hover:bg-gray-50/60 transition-colors">
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-md font-mono">
                                {st.studentId || st.rollNo || 'N/A'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="text-sm font-bold text-gray-800">{st.studentName}</p>
                              <p className="text-[11px] text-gray-400 font-medium">{st.phone || st.email || '-'}</p>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="text-xs font-bold text-gray-700">
                                {st.course || '-'} {st.branch ? `• ${st.branch}` : ''}
                              </p>
                              <p className="text-[11px] text-gray-500 font-medium mt-0.5">
                                {st.year || '-'} {st.semester ? `• ${st.semester}` : ''} {st.session ? `• ${st.session}` : ''}
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              {st.subjectBreakdown && st.subjectBreakdown.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5 max-w-[260px]">
                                  {st.subjectBreakdown.map((sub) => (
                                    <span
                                      key={sub.classId}
                                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                        sub.percentage >= 75
                                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          : sub.percentage >= 50
                                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                                          : 'bg-red-50 text-red-700 border-red-200'
                                      }`}
                                    >
                                      {sub.subjectName}: {sub.present + sub.late}/{sub.total} ({sub.percentage}%)
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-[11px] text-gray-400 italic">No marked lectures</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-center whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold">
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">{st.present}P</span>
                                <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-700">{st.absent}A</span>
                                <span className="px-1.5 py-0.5 rounded bg-orange-50 text-orange-700">{st.late}L</span>
                              </div>
                              <p className="text-[10px] text-gray-400 mt-1 font-semibold">Total: {st.total}</p>
                            </td>
                            <td className="py-3.5 px-4 min-w-[140px]">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className={`px-2 py-0.5 rounded-full text-[11px] font-black ${pctColor}`}>
                                  {st.total > 0 ? `${st.percentage}%` : 'No Data'}
                                </span>
                              </div>
                              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                                <div className={`h-full rounded-full ${barColor}`} style={{ width: `${st.percentage}%` }} />
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-center whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleViewStudentHistory(st)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-colors"
                              >
                                <Eye size={14} /> Full History
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
            ) : historyRecords.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[260px] text-gray-400 border border-dashed border-gray-200 rounded-xl">
                <Clock size={44} className="mb-3 opacity-25" />
                <p className="text-sm font-semibold text-gray-500">No lecture attendance logs found for these filters.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {historyRecords.map((record) => (
                  <div key={record._id} className="border border-gray-100 rounded-xl p-5 hover:shadow-md transition-shadow relative bg-white">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="bg-primary/10 text-primary p-2.5 rounded-lg shrink-0">
                          <Clock size={18} />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-gray-800 text-[14px]">
                            {new Date(record.date).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                          </h4>
                          <p className="text-[11px] font-bold text-primary truncate">
                            {record.subjectName} {record.subjectCode ? `(${record.subjectCode})` : ''}
                          </p>
                          <p className="text-[11px] text-gray-500 font-medium">
                            {record.department || '-'} • {record.courseName || '-'} • Sem {record.semester}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                      <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-2">
                        <p className="text-emerald-700 font-black text-lg">{record.present}</p>
                        <p className="text-emerald-600 text-[10px] font-bold uppercase">Present</p>
                      </div>
                      <div className="bg-red-50 border border-red-100 rounded-lg p-2">
                        <p className="text-red-700 font-black text-lg">{record.absent}</p>
                        <p className="text-red-600 text-[10px] font-bold uppercase">Absent</p>
                      </div>
                      <div className="bg-orange-50 border border-orange-100 rounded-lg p-2">
                        <p className="text-orange-700 font-black text-lg">{record.late}</p>
                        <p className="text-orange-600 text-[10px] font-bold uppercase">Late</p>
                      </div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-gray-50 flex justify-between items-center">
                      <span className="text-[11px] font-semibold text-gray-400">Total: {record.total} students</span>
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDateRecord(record);
                            setShowDateModal(true);
                          }}
                          className="text-primary text-[12px] font-bold hover:underline"
                        >
                          View Students
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (record.classId) setSelectedClass(String(record.classId));
                            const d = new Date(record.date);
                            const localDateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                            setAttendanceDate(localDateStr);
                            setActiveTab('mark');
                          }}
                          className="text-gray-500 text-[12px] font-bold hover:text-gray-700 hover:underline"
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* QR Code Modal */}
      {showQRModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden text-center p-8 relative">
            <button 
              onClick={() => setShowQRModal(false)} 
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>
            <h2 className="text-2xl font-black text-gray-800 mb-2">Class Attendance QR</h2>
            <p className="text-sm font-semibold text-gray-500 mb-6">Print this static QR code. Students can scan this every day to mark their attendance.</p>
            
            <div className="flex justify-center bg-gray-50 p-6 rounded-xl border border-gray-100 mb-6">
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(`${window.location.origin}/student-portal/attendance/scan?classId=${selectedClass}`)}`} 
                alt="Attendance QR Code"
                className="w-48 h-48 object-contain"
              />
            </div>
            
            <button 
              onClick={handleDownloadQR}
              className="w-full bg-primary hover:bg-primary-hover text-white px-6 py-3 rounded-xl font-bold transition-colors flex items-center justify-center gap-2 mb-4"
            >
              <Download size={18} /> Download QR with Details
            </button>
            
            <div className="flex items-center justify-center gap-2 text-emerald-600 text-sm font-bold bg-emerald-50 py-2 rounded-lg border border-emerald-100">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Live Sync Active
            </div>
          </div>
        </div>
      )}

      {/* Geo-Fence Settings Modal */}
      {showGeoModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden relative">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-6 text-white">
              <button onClick={() => setShowGeoModal(false)} className="absolute top-4 right-4 text-white/70 hover:text-white">
                <X size={24} />
              </button>
              <div className="flex items-center gap-3 mb-1">
                <MapPin size={24} />
                <h2 className="text-xl font-black">Geo-fence Settings</h2>
              </div>
              <p className="text-emerald-100 text-sm">Students can only mark attendance from within the set radius.</p>
            </div>

            <div className="p-6 space-y-5">
              {/* Enable Toggle */}
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200">
                <div>
                  <p className="font-bold text-gray-800 text-sm">Enable Geo-fencing</p>
                  <p className="text-xs text-gray-500 mt-0.5">Restrict attendance to college location</p>
                </div>
                <button
                  onClick={() => setGeoFence(prev => ({ ...prev, isEnabled: !prev.isEnabled }))}
                  className={`relative w-12 h-6 rounded-full transition-colors ${geoFence.isEnabled ? 'bg-emerald-500' : 'bg-gray-300'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${geoFence.isEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                </button>
              </div>

              {/* Capture Location */}
              <div>
                <label className="text-sm font-bold text-gray-700 block mb-2 flex items-center gap-2">
                  <Locate size={14} /> Classroom Location
                </label>
                {geoFence.lat && geoFence.lng ? (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm">
                    <p className="font-bold text-emerald-800 flex items-center gap-2"><MapPin size={14} /> Location Captured</p>
                    <p className="text-emerald-600 text-xs mt-1">Lat: {geoFence.lat.toFixed(6)}, Lng: {geoFence.lng.toFixed(6)}</p>
                  </div>
                ) : (
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-xl text-sm text-yellow-700">
                    No location captured yet. Please stand inside the classroom and capture.
                  </div>
                )}
                <button
                  onClick={handleCaptureLocation}
                  disabled={fetchingLocation}
                  className="mt-3 w-full bg-gray-900 hover:bg-black text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  <Navigation size={16} className={fetchingLocation ? 'animate-spin' : ''} />
                  {fetchingLocation ? 'Detecting Location...' : geoFence.lat ? 'Recapture Current Location' : 'Capture Current Location'}
                </button>
              </div>

              {/* Radius Input */}
              <div>
                <label className="text-sm font-bold text-gray-700 block mb-2">
                  Allowed Radius: <span className="text-primary font-black">{geoFence.radius}m</span>
                </label>
                <input
                  type="range"
                  min="10"
                  max="500"
                  step="5"
                  value={geoFence.radius}
                  onChange={(e) => setGeoFence(prev => ({ ...prev, radius: Number(e.target.value) }))}
                  className="w-full accent-emerald-500"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>10m (Strict)</span>
                  <span>250m (Medium)</span>
                  <span>500m (Loose)</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowGeoModal(false)}
                  className="flex-1 border border-gray-200 text-gray-600 px-4 py-3 rounded-xl font-bold text-sm hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveGeoFence}
                  disabled={geoLoading}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  <ShieldCheck size={16} />
                  {geoLoading ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Single Student History & Performance Modal */}
      {showStudentModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden relative flex flex-col max-h-[85vh]">
            <div className="bg-primary p-6 text-white shrink-0">
              <button onClick={() => setShowStudentModal(false)} className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors">
                <X size={24} />
              </button>
              <div className="flex items-center gap-3 mb-1.5">
                <History size={24} />
                <h2 className="text-xl font-black truncate">{selectedStudentInfo?.studentName} — Attendance Performance</h2>
              </div>
              <p className="text-emerald-100 text-xs font-medium">
                {selectedStudentInfo?.studentId ? `${selectedStudentInfo.studentId} • ` : ''}
                {selectedStudentInfo?.course || ''}
                {selectedStudentInfo?.branch ? ` • ${selectedStudentInfo.branch}` : ''}
                {selectedStudentInfo?.year ? ` • ${selectedStudentInfo.year}` : ''}
                {selectedStudentInfo?.semester ? ` • ${selectedStudentInfo.semester}` : ''}
                {selectedStudentInfo?.session ? ` • ${selectedStudentInfo.session}` : ''}
              </p>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-5">
              {studentHistoryLoading ? (
                <div className="flex flex-col items-center justify-center py-10">
                  <Loader2 size={32} className="text-primary animate-spin mb-3" />
                  <p className="text-gray-500 text-sm font-medium">Fetching records...</p>
                </div>
              ) : (
                <>
                  {/* Overall Summary Stats */}
                  {(() => {
                    const visibleRecords = modalSubjectFilter === 'All'
                      ? studentHistoryData
                      : studentHistoryData.filter((d) => d.subjectName === modalSubjectFilter);
                    const pCount = visibleRecords.filter((d) => d.status === 'Present').length;
                    const aCount = visibleRecords.filter((d) => d.status === 'Absent').length;
                    const lCount = visibleRecords.filter((d) => d.status === 'Late').length;
                    const totalCount = visibleRecords.length;
                    const pct = totalCount > 0 ? Math.round(((pCount + lCount) / totalCount) * 100) : 0;

                    return (
                      <div className="space-y-5">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3">
                            <p className="text-emerald-700 font-black text-xl">{pCount}</p>
                            <p className="text-emerald-600 text-[10px] font-bold uppercase mt-1">Present</p>
                          </div>
                          <div className="bg-red-50 border border-red-100 rounded-xl p-3">
                            <p className="text-red-700 font-black text-xl">{aCount}</p>
                            <p className="text-red-600 text-[10px] font-bold uppercase mt-1">Absent</p>
                          </div>
                          <div className="bg-orange-50 border border-orange-100 rounded-xl p-3">
                            <p className="text-orange-700 font-black text-xl">{lCount}</p>
                            <p className="text-orange-600 text-[10px] font-bold uppercase mt-1">Late</p>
                          </div>
                          <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
                            <p className="text-blue-700 font-black text-xl">{pct}%</p>
                            <p className="text-blue-600 text-[10px] font-bold uppercase mt-1">Attendance ({totalCount})</p>
                          </div>
                        </div>

                        {/* Subject-wise Breakdown if available */}
                        {selectedStudentInfo?.subjectBreakdown && selectedStudentInfo.subjectBreakdown.length > 0 && (
                          <div className="bg-gray-50/70 border border-gray-100 rounded-xl p-4 space-y-2.5">
                            <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Subject-wise Performance</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {selectedStudentInfo.subjectBreakdown.map((sub) => (
                                <div key={sub.classId} className="bg-white border border-gray-100 rounded-lg p-3">
                                  <div className="flex justify-between items-center text-xs font-bold text-gray-800 mb-1.5">
                                    <span className="truncate">{sub.subjectName} {sub.subjectCode ? `(${sub.subjectCode})` : ''}</span>
                                    <span className={sub.percentage >= 75 ? 'text-emerald-600' : sub.percentage >= 50 ? 'text-amber-600' : 'text-red-600'}>
                                      {sub.percentage}%
                                    </span>
                                  </div>
                                  <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden mb-1.5">
                                    <div
                                      className={`h-full rounded-full ${sub.percentage >= 75 ? 'bg-emerald-500' : sub.percentage >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}
                                      style={{ width: `${sub.percentage}%` }}
                                    />
                                  </div>
                                  <p className="text-[10px] text-gray-500 font-semibold">
                                    {sub.present}P • {sub.absent}A • {sub.late}L (Total {sub.total})
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Filter logs by Subject if multiple subjects */}
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Date-wise Log</h4>
                          {selectedStudentInfo?.subjectBreakdown && selectedStudentInfo.subjectBreakdown.length > 1 && (
                            <select
                              value={modalSubjectFilter}
                              onChange={(e) => setModalSubjectFilter(e.target.value)}
                              className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-700 bg-white"
                            >
                              <option value="All">All Subjects</option>
                              {selectedStudentInfo.subjectBreakdown.map((sub) => (
                                <option key={sub.classId} value={sub.subjectName}>{sub.subjectName}</option>
                              ))}
                            </select>
                          )}
                        </div>

                        {visibleRecords.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                            <History size={36} className="mb-2 opacity-20" />
                            <p className="text-sm font-medium">No attendance records found.</p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {visibleRecords.map((record, idx) => (
                              <div key={idx} className="flex justify-between items-center p-3 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors">
                                <div className="flex items-center gap-3 min-w-0">
                                  <CalendarCheck size={16} className="text-gray-400 shrink-0" />
                                  <div className="min-w-0">
                                    <span className="text-sm font-bold text-gray-700 block">
                                      {new Date(record.date).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                                    </span>
                                    {record.subjectName && (
                                      <span className="text-[11px] font-semibold text-gray-500">
                                        {record.subjectName}{record.subjectCode ? ` (${record.subjectCode})` : ''}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <span className={`text-[11px] font-black px-2.5 py-1 rounded-md uppercase tracking-wider shrink-0 ${
                                  record.status === 'Present' ? 'bg-emerald-100 text-emerald-700' :
                                  record.status === 'Absent' ? 'bg-red-100 text-red-700' :
                                  'bg-orange-100 text-orange-700'
                                }`}>
                                  {record.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
            
            <div className="p-4 border-t border-gray-100 shrink-0 bg-gray-50">
              <button 
                onClick={() => setShowStudentModal(false)}
                className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-3 rounded-xl font-bold text-sm transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Date History Modal */}
      {showDateModal && selectedDateRecord && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden relative flex flex-col max-h-[85vh]">
            <div className="bg-primary p-6 text-white shrink-0">
              <button onClick={() => setShowDateModal(false)} className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors">
                <X size={24} />
              </button>
              <div className="flex items-center gap-3 mb-2">
                <CalendarCheck size={24} />
                <h2 className="text-xl font-black">Attendance Details</h2>
              </div>
              <p className="text-primary-50 text-sm">
                {new Date(selectedDateRecord.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              {/* Summary Stats */}
              <div className="grid grid-cols-4 gap-2 mb-6 text-center">
                <div className="bg-gray-50 border border-gray-100 rounded-xl p-3">
                  <p className="text-gray-700 font-black text-xl">{selectedDateRecord.total}</p>
                  <p className="text-gray-500 text-[10px] font-bold uppercase mt-1">Total</p>
                </div>
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3">
                  <p className="text-emerald-700 font-black text-xl">{selectedDateRecord.present}</p>
                  <p className="text-emerald-600 text-[10px] font-bold uppercase mt-1">Present</p>
                </div>
                <div className="bg-red-50 border border-red-100 rounded-xl p-3">
                  <p className="text-red-700 font-black text-xl">{selectedDateRecord.absent}</p>
                  <p className="text-red-600 text-[10px] font-bold uppercase mt-1">Absent</p>
                </div>
                <div className="bg-orange-50 border border-orange-100 rounded-xl p-3">
                  <p className="text-orange-700 font-black text-xl">{selectedDateRecord.late}</p>
                  <p className="text-orange-600 text-[10px] font-bold uppercase mt-1">Late</p>
                </div>
              </div>
              
              {/* List of students */}
              <div className="space-y-2">
                {selectedDateRecord.records && selectedDateRecord.records.length > 0 ? (
                  selectedDateRecord.records.map((r, idx) => {
                    const student = r.studentId || {};
                    return (
                      <div key={idx} className="flex justify-between items-center p-3 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-gray-800">{student.studentName || 'Unknown'}</span>
                          <span className="text-xs text-gray-500 font-medium">Roll No: {student.studentId || student.rollNo || 'N/A'}</span>
                        </div>
                        <span className={`text-[11px] font-black px-2.5 py-1 rounded-md uppercase tracking-wider ${
                          r.status === 'Present' ? 'bg-emerald-100 text-emerald-700' :
                          r.status === 'Absent' ? 'bg-red-100 text-red-700' :
                          'bg-orange-100 text-orange-700'
                        }`}>
                          {r.status}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-center text-gray-400 py-4 text-sm font-medium">No student records found for this date.</p>
                )}
              </div>
            </div>
            
            <div className="p-4 border-t border-gray-100 shrink-0 bg-gray-50 flex gap-3">
              <button 
                onClick={() => {
                  setShowDateModal(false);
                  if (selectedDateRecord?.classId) {
                    setSelectedClass(String(selectedDateRecord.classId));
                  }
                  const d = new Date(selectedDateRecord.date);
                  const localDateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                  setAttendanceDate(localDateStr);
                  setActiveTab('mark');
                }}
                className="flex-1 bg-primary hover:bg-primary-hover text-white px-4 py-3 rounded-xl font-bold text-sm transition-colors"
              >
                Edit Attendance
              </button>
              <button 
                onClick={() => setShowDateModal(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-3 rounded-xl font-bold text-sm transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;
