import React, { useState, useEffect } from 'react';
import { Bell, Plus, X, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2';
import axiosInstance from '../../utils/axiosInstance';
import toast from 'react-hot-toast';
import SkeletonLoader from '../../components/SkeletonLoader';
import ClassSelector from './components/ClassSelector';

const SEMESTERS = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6', 'Sem 7', 'Sem 8'];

const Notices = () => {
  const [selectedClass, setSelectedClass] = useState('');
  const [classesList, setClassesList] = useState([]);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [filterOpts, setFilterOpts] = useState({ courses: [], branches: [] });
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    details: '',
    targetAudience: 'Specific Course',
    department: '',
    targetCourse: '',
    targetBranch: '',
    targetSemester: '',
    dateOfPublishing: '',
    link: '',
    pdfs: [],
    images: []
  });

  const selectedClassObj = classesList.find(c => c._id === selectedClass) || null;

  useEffect(() => {
    axiosInstance.get('/students/filters')
      .then(res => setFilterOpts({ courses: res.data?.courses || [], branches: res.data?.branches || [] }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedClass) {
      fetchNotices(selectedClass);
    }
  }, [selectedClass]);

  const openPublishModal = () => {
    setNoticeForm({
      title: '',
      details: '',
      targetAudience: 'Specific Course',
      department: selectedClassObj?.department || '',
      targetCourse: selectedClassObj?.department || '',
      targetBranch: selectedClassObj?.courseName || '',
      targetSemester: selectedClassObj?.semester ? (String(selectedClassObj.semester).toLowerCase().includes('sem') ? selectedClassObj.semester : `Sem ${selectedClassObj.semester}`) : '',
      dateOfPublishing: new Date().toISOString().split('T')[0],
      link: '',
      pdfs: [],
      images: []
    });
    setShowModal(true);
  };

  const fetchNotices = async (classId) => {
    setLoading(true);
    try {
      const res = await axiosInstance.get(`/teacher-portal/class/${classId}/notices`);
      setNotices(res.data || []);
    } catch {
      toast.error('Failed to load notices');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNotice = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('title', noticeForm.title);
      formData.append('details', noticeForm.details);
      formData.append('targetAudience', noticeForm.targetAudience);
      if (noticeForm.department) formData.append('department', noticeForm.department);
      if (noticeForm.targetCourse) formData.append('targetCourse', noticeForm.targetCourse);
      if (noticeForm.targetBranch) formData.append('targetBranch', noticeForm.targetBranch);
      if (noticeForm.targetSemester) formData.append('targetSemester', noticeForm.targetSemester);
      if (noticeForm.link) formData.append('link', noticeForm.link);
      if (noticeForm.dateOfPublishing) formData.append('dateOfPublishing', noticeForm.dateOfPublishing);

      if (noticeForm.pdfs && noticeForm.pdfs.length > 0) {
        noticeForm.pdfs.forEach(file => formData.append('pdfs', file));
      }
      if (noticeForm.images && noticeForm.images.length > 0) {
        noticeForm.images.forEach(file => formData.append('images', file));
      }

      await axiosInstance.post(`/teacher-portal/class/${selectedClass}/notices`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      toast.success('Notice published & push notification sent!');
      setShowModal(false);
      fetchNotices(selectedClass);
    } catch {
      toast.error('Failed to publish notice');
    }
  };

  const handleDelete = async (noticeId) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6B7280',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      try {
        await axiosInstance.delete(`/teacher-portal/class/${selectedClass}/notices/${noticeId}`);
        toast.success('Notice deleted successfully');
        fetchNotices(selectedClass);
      } catch {
        toast.error('Failed to delete notice');
      }
    }
  };

  return (
    <div className="font-['Inter'] space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100">
        <div>
          <h1 className="text-2xl font-black text-gray-800 tracking-tight font-['Outfit'] flex items-center gap-2">
            <Bell size={24} className="text-primary" />
            Class Notices
          </h1>
          <p className="text-[13px] text-gray-500 font-medium mt-1">Publish targeted announcements by class, branch, semester, or to all students.</p>
        </div>
        <ClassSelector selectedClass={selectedClass} setSelectedClass={setSelectedClass} setClassesList={setClassesList} />
      </div>

      <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 p-6 min-h-[400px]">
        <div className="flex justify-end mb-6">
          <button 
            onClick={openPublishModal}
            disabled={!selectedClass}
            className="bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-lg text-sm font-bold shadow-sm flex items-center gap-2 disabled:opacity-50"
          >
            <Plus size={16} /> Publish Notice
          </button>
        </div>

        {loading ? (
          <SkeletonLoader type="card" count={3} />
        ) : !selectedClass ? (
          <div className="flex flex-col items-center justify-center h-[200px] text-gray-400">
            <Bell size={48} className="mb-4 opacity-20" />
            <p>Please select a class to view notices.</p>
          </div>
        ) : notices.length === 0 ? (
          <div className="text-center py-10 text-gray-500">No notices published yet.</div>
        ) : (
          <div className="space-y-4">
            {notices.map(n => (
              <div key={n._id} className="border border-gray-100 rounded-xl p-5 hover:shadow-md transition-shadow relative">
                <button 
                  onClick={() => handleDelete(n._id)}
                  className="absolute top-4 right-4 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  title="Delete Notice"
                >
                  <Trash2 size={18} />
                </button>
                <div className="flex justify-between items-start mb-2 pr-10">
                  <h4 className="font-bold text-gray-800 text-lg">{n.title}</h4>
                  <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2 py-1 rounded">{new Date(n.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="mb-3 text-xs font-semibold text-gray-500 flex flex-wrap items-center gap-2">
                  <span className="bg-primary/10 text-primary px-2 py-1 rounded-md">By: {n.postedBy} ({n.postedByRole})</span>
                  <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-md">{n.targetAudience}</span>
                  {n.targetCourse && <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-md">{n.targetCourse}</span>}
                  {n.targetBranch && <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-md">{n.targetBranch}</span>}
                  {n.targetSemester && <span className="bg-purple-50 text-purple-700 px-2 py-1 rounded-md">{n.targetSemester}</span>}
                </div>
                <p className="text-sm text-gray-600 whitespace-pre-wrap mt-2 leading-relaxed">{n.details}</p>
                
                {/* Attachments */}
                {(n.link || (n.pdfs && n.pdfs.length > 0) || (n.images && n.images.length > 0)) && (
                  <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-3">
                    {n.link && (
                      <a href={n.link} target="_blank" rel="noopener noreferrer" className="text-[13px] font-semibold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors">
                        View Link
                      </a>
                    )}
                    {n.pdfs?.map((pdf, idx) => (
                      <a key={idx} href={`${import.meta.env.VITE_API_URL.replace('/api', '')}${pdf}`} target="_blank" rel="noopener noreferrer" className="text-[13px] font-semibold text-red-600 bg-red-50 px-3 py-1.5 rounded-lg hover:bg-red-100 transition-colors">
                        PDF Document {idx + 1}
                      </a>
                    ))}
                    {n.images?.map((img, idx) => (
                      <a key={idx} href={`${import.meta.env.VITE_API_URL.replace('/api', '')}${img}`} target="_blank" rel="noopener noreferrer" className="text-[13px] font-semibold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg hover:bg-emerald-100 transition-colors">
                        Attached Image {idx + 1}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden my-8">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="font-bold text-lg">Publish Notice</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleCreateNotice} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div>
                <label className="block text-sm font-semibold mb-1 text-gray-700">Notice Title</label>
                <input type="text" required value={noticeForm.title} onChange={e => setNoticeForm({...noticeForm, title: e.target.value})} className="w-full border border-gray-200 rounded-lg p-2.5 focus:ring-1 focus:ring-primary outline-none" placeholder="E.g., Tomorrow's Test" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1 text-gray-700">Target Audience</label>
                <select
                  value={noticeForm.targetAudience}
                  onChange={e => {
                    const aud = e.target.value;
                    if (aud === 'All Students' || aud === 'All') {
                      setNoticeForm({ ...noticeForm, targetAudience: aud, targetCourse: '', targetBranch: '', targetSemester: '' });
                    } else if (aud === 'Specific Course') {
                      setNoticeForm({
                        ...noticeForm,
                        targetAudience: aud,
                        targetCourse: selectedClassObj?.department || '',
                        targetBranch: selectedClassObj?.courseName || '',
                        targetSemester: selectedClassObj?.semester ? (String(selectedClassObj.semester).toLowerCase().includes('sem') ? selectedClassObj.semester : `Sem ${selectedClassObj.semester}`) : ''
                      });
                    } else {
                      setNoticeForm({ ...noticeForm, targetAudience: aud });
                    }
                  }}
                  className="w-full border border-gray-200 rounded-lg p-2.5 focus:ring-1 focus:ring-primary outline-none"
                >
                  <option value="Specific Course">
                    Selected Class ({selectedClassObj ? `${selectedClassObj.courseName} • Sem ${selectedClassObj.semester}` : 'Current Class'})
                  </option>
                  <option value="Targeted Students">Custom Course / Branch / Semester</option>
                  <option value="All Students">All Students (College-wide)</option>
                  <option value="Specific Department">Specific Department</option>
                  <option value="All">All (Students & Staff)</option>
                </select>
              </div>

              {(noticeForm.targetAudience === 'Targeted Students' || noticeForm.targetAudience === 'Specific Course') && (
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/70 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Course / Class</label>
                    <select
                      value={noticeForm.targetCourse}
                      onChange={e => setNoticeForm({ ...noticeForm, targetCourse: e.target.value })}
                      className="w-full border border-gray-200 bg-white rounded-lg p-2 text-xs outline-none"
                    >
                      <option value="">All Courses</option>
                      {Array.from(new Set([...filterOpts.courses, selectedClassObj?.department].filter(Boolean))).map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Branch</label>
                    <select
                      value={noticeForm.targetBranch}
                      onChange={e => setNoticeForm({ ...noticeForm, targetBranch: e.target.value })}
                      className="w-full border border-gray-200 bg-white rounded-lg p-2 text-xs outline-none"
                    >
                      <option value="">All Branches</option>
                      {Array.from(new Set([...filterOpts.branches, selectedClassObj?.courseName].filter(Boolean))).map(b => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Semester</label>
                    <select
                      value={noticeForm.targetSemester}
                      onChange={e => setNoticeForm({ ...noticeForm, targetSemester: e.target.value })}
                      className="w-full border border-gray-200 bg-white rounded-lg p-2 text-xs outline-none"
                    >
                      <option value="">All Semesters</option>
                      {SEMESTERS.map(sem => <option key={sem} value={sem}>{sem}</option>)}
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1 text-gray-700">Date of Publishing</label>
                  <input type="date" required value={noticeForm.dateOfPublishing} onChange={e => setNoticeForm({...noticeForm, dateOfPublishing: e.target.value})} className="w-full border border-gray-200 rounded-lg p-2.5 focus:ring-1 focus:ring-primary outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1 text-gray-700">External Link (Optional)</label>
                  <input type="url" value={noticeForm.link} onChange={e => setNoticeForm({...noticeForm, link: e.target.value})} className="w-full border border-gray-200 rounded-lg p-2.5 focus:ring-1 focus:ring-primary outline-none" placeholder="https://..." />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1 text-gray-700">Details</label>
                <textarea required rows={4} value={noticeForm.details} onChange={e => setNoticeForm({...noticeForm, details: e.target.value})} className="w-full border border-gray-200 rounded-lg p-2.5 focus:ring-1 focus:ring-primary outline-none" placeholder="Write notice content..."></textarea>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1 text-gray-700">Attach PDFs (Optional)</label>
                <input type="file" multiple accept=".pdf" onChange={e => setNoticeForm({...noticeForm, pdfs: Array.from(e.target.files)})} className="w-full border border-gray-200 rounded-lg p-2.5 focus:ring-1 focus:ring-primary outline-none text-sm" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1 text-gray-700">Attach Images (Optional)</label>
                <input type="file" multiple accept="image/*" onChange={e => setNoticeForm({...noticeForm, images: Array.from(e.target.files)})} className="w-full border border-gray-200 rounded-lg p-2.5 focus:ring-1 focus:ring-primary outline-none text-sm" />
              </div>
              <div className="pt-4 border-t border-gray-100 flex justify-end gap-3 sticky bottom-0 bg-white">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg text-sm font-semibold text-gray-600">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-sm font-semibold shadow-sm flex items-center gap-2">
                  <Bell size={16} /> Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notices;
