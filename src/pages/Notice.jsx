import { useState, useEffect, useRef } from 'react';
import Swal from 'sweetalert2';
import { 
  Plus, Search, ChevronDown, X as XIcon,
  ChevronLeft, ChevronRight, BookOpen, Paperclip, Send
} from 'lucide-react';
import axiosInstance from '../utils/axiosInstance';
import toast from 'react-hot-toast';
import SkeletonLoader from '../components/SkeletonLoader';
import { checkPermission } from '../utils/checkPermission';
import AccessDenied from '../components/AccessDenied';

const resolveFileUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const baseUrl = (import.meta.env.VITE_API_URL || '').replace('/api', '');
  return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
};

const SEMESTERS = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6', 'Sem 7', 'Sem 8'];

const Notice = () => {
  const canViewNoticesPage = checkPermission('View Notices') || checkPermission('Manage Notices');
  const canManageNotices = checkPermission('Manage Notices');

  const adminInfo = JSON.parse(localStorage.getItem('admin_info') || '{}');
  const loggedInUserName = adminInfo.name || adminInfo.username || 'College Admin';
  const loggedInUserRole = adminInfo.designation === 'HOD'
    ? 'HOD'
    : (adminInfo.role === 'college_admin' ? 'College Admin' : (adminInfo.role === 'Teacher Role' ? 'Teacher' : (adminInfo.role || 'College Admin')));

  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    noticeId: '',
    title: '',
    targetAudience: 'All Students',
    postedBy: loggedInUserName,
    postedByRole: loggedInUserRole,
    department: '',
    targetCourse: '',
    targetBranch: '',
    targetSemester: '',
    dateOfPublishing: new Date().toISOString().split('T')[0],
    details: '',
    status: 'Published',
    pdfs: [],
    images: [],
    link: ''
  });
  const [formLoading, setFormLoading] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [studentFilters, setStudentFilters] = useState({ courses: [], branches: [] });
  const [roles, setRoles] = useState([]);
  const [filterAudience, setFilterAudience] = useState('All Audiences');
  const [filterStatus, setFilterStatus] = useState('All Status');
  const [searchQuery, setSearchQuery] = useState('');
  const searchTimeout = useRef(null);
  const didMountSearchRef = useRef(false);

  const uniqueCourses = Array.from(new Set([
    ...(studentFilters.branches || []),
    ...(courses || []).map(c => c.name?.trim())
  ].filter(Boolean))).sort();

  const courseClassOptions = Array.from(new Set([
    ...(studentFilters.courses || []),
    ...(departments || []).map(d => d.name?.trim())
  ].filter(Boolean))).sort();

  const branchOptions = (() => {
    if (!formData.targetCourse) return uniqueCourses;
    const matched = (courses || [])
      .filter(c => (c.department || '').trim().toLowerCase() === formData.targetCourse.trim().toLowerCase())
      .map(c => c.name?.trim())
      .filter(Boolean);
    return matched.length > 0 ? Array.from(new Set(matched)).sort() : uniqueCourses;
  })();

  useEffect(() => {
    if (!canViewNoticesPage) return;
    fetchNotices();
  }, [pagination.page, filterAudience, filterStatus]);

  useEffect(() => {
    if (!canViewNoticesPage) return;
    const fetchOptions = async () => {
      try {
        const [depRes, courRes, roleRes, filtersRes] = await Promise.all([
          axiosInstance.get('/academics/departments'),
          axiosInstance.get('/academics/courses'),
          axiosInstance.get('/roles/list/all'),
          axiosInstance.get('/students/filters').catch(() => ({ data: {} }))
        ]);
        setDepartments(depRes.data.data || depRes.data || []);
        setCourses(courRes.data.data || courRes.data || []);
        setRoles(roleRes.data.data || ['Admin', 'Principal', 'HOD', 'Teacher', 'Staff']);
        setStudentFilters({
          courses: filtersRes.data?.courses || [],
          branches: filtersRes.data?.branches || []
        });
      } catch (err) {
        console.error('Failed to fetch options', err);
      }
    };
    fetchOptions();
  }, []);

  useEffect(() => {
    if (!canViewNoticesPage) return;
    if (!didMountSearchRef.current) {
      didMountSearchRef.current = true;
      return;
    }
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      setPagination(prev => ({ ...prev, page: 1 }));
      fetchNotices();
    }, 400);
    return () => { if (searchTimeout.current) clearTimeout(searchTimeout.current); };
  }, [searchQuery]);

  const fetchNotices = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        status: filterStatus === 'All Status' ? '' : filterStatus,
        targetAudience: filterAudience === 'All Audiences' ? '' : filterAudience,
        search: searchQuery
      };
      const res = await axiosInstance.get('/notices', { params });
      setNotices(res.data.data || []);
      setPagination(prev => ({
        ...prev,
        total: res.data.total || 0,
        pages: res.data.pages || 1
      }));
    } catch (error) {
      toast.error('Failed to load notices');
      console.error('Failed to fetch notices', error);
      setNotices([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value) => {
    setSearchQuery(value);
  };

  const resetForm = () => {
    setFormData({
      noticeId: '',
      title: '',
      targetAudience: 'All Students',
      postedBy: loggedInUserName,
      postedByRole: loggedInUserRole,
      department: '',
      targetCourse: '',
      targetBranch: '',
      targetSemester: '',
      dateOfPublishing: new Date().toISOString().split('T')[0],
      details: '',
      status: 'Published',
      pdfs: [],
      images: [],
      link: ''
    });
    setIsEditing(false);
    setSelectedNotice(null);
  };

  const handleCreate = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const handleEdit = (notice) => {
    setFormData({
      noticeId: notice.noticeId || '',
      title: notice.title || '',
      targetAudience: notice.targetAudience || 'All Students',
      postedBy: notice.postedBy || loggedInUserName,
      postedByRole: notice.postedByRole || loggedInUserRole,
      department: notice.department || '',
      targetCourse: notice.targetCourse || '',
      targetBranch: notice.targetBranch || '',
      targetSemester: notice.targetSemester || '',
      dateOfPublishing: notice.dateOfPublishing ? notice.dateOfPublishing.split('T')[0] : new Date().toISOString().split('T')[0],
      details: notice.details || '',
      status: notice.status || 'Published',
      pdfs: notice.pdfs || [],
      images: notice.images || [],
      link: notice.link || ''
    });
    setIsEditing(true);
    setSelectedNotice(notice);
    setShowEditModal(true);
  };

  const handleView = (notice) => {
    setSelectedNotice(notice);
    setShowViewModal(true);
  };

  const handleDelete = async (notice) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: `Delete notice "${notice.title}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6B7280',
      confirmButtonText: 'Yes, proceed!'
    });
    if (!result.isConfirmed) return;
    try {
      await axiosInstance.delete(`/notices/${notice._id}`);
      toast.success('Notice deleted successfully');
      fetchNotices();
    } catch (error) {
      toast.error('Failed to delete notice');
    }
  };

  const handleSave = async () => {
    if (!formData.title?.trim() || !formData.details?.trim()) {
      toast.error('Please enter notice title and details');
      return;
    }
    setFormLoading(true);
    try {
      const payload = new FormData();
      payload.append('noticeId', formData.noticeId || `NOT-${Date.now().toString().slice(-6)}`);
      payload.append('title', formData.title.trim());
      payload.append('targetAudience', formData.targetAudience);
      payload.append('postedBy', formData.postedBy || loggedInUserName);
      payload.append('postedByRole', formData.postedByRole || loggedInUserRole);
      if (formData.department) payload.append('department', formData.department);
      payload.append('targetCourse', formData.targetCourse || '');
      payload.append('targetBranch', formData.targetBranch || '');
      payload.append('targetSemester', formData.targetSemester || '');
      payload.append('dateOfPublishing', formData.dateOfPublishing ? new Date(formData.dateOfPublishing).toISOString() : new Date().toISOString());
      payload.append('details', formData.details.trim());
      payload.append('status', formData.status || 'Published');

      if (formData.link) payload.append('link', formData.link);
      
      if (formData.pdfs && formData.pdfs.length > 0) {
        formData.pdfs.forEach(file => {
          if (file instanceof File) {
            payload.append('pdfs', file);
          }
        });
      }
      
      if (formData.images && formData.images.length > 0) {
        formData.images.forEach(file => {
          if (file instanceof File) {
            payload.append('images', file);
          }
        });
      }

      if (isEditing) {
        await axiosInstance.put(`/notices/${selectedNotice._id}`, payload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.success('Notice updated successfully');
        setShowEditModal(false);
      } else {
        await axiosInstance.post('/notices', payload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.success('Notice created successfully');
        setShowCreateModal(false);
      }
      resetForm();
      fetchNotices();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save notice');
    } finally {
      setFormLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const totalPages = pagination.pages;
  const startIndex = (pagination.page - 1) * pagination.limit;

  const getPageNumbers = () => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (pagination.page <= 3) {
      return [1, 2, 3, 4, '...', totalPages];
    }
    if (pagination.page >= totalPages - 2) {
      return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, '...', pagination.page - 1, pagination.page, pagination.page + 1, '...', totalPages];
  };

  if (!canViewNoticesPage) {
    return <AccessDenied />;
  }

  return (
    <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 flex flex-col h-full font-['Inter']">

      {/* Header */}
      <div className="flex justify-between items-center px-6 pt-4 pb-2">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Notice Board</h2>
          <p className="text-[13px] text-gray-500 mt-1">Manage and track notices</p>
        </div>
        {canManageNotices && (
          <button
            onClick={handleCreate}
            className="bg-primary text-white px-4 py-2 rounded-xl hover:bg-primary-hover transition-colors font-semibold text-[13px] shadow-sm flex items-center gap-2"
          >
            <Plus size={16} />
            New Notice
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="p-5 flex flex-wrap gap-3 bg-white border-b border-gray-100">
        <div className="relative">
          <select
            value={filterAudience}
            onChange={(e) => { setFilterAudience(e.target.value); setPagination(prev => ({ ...prev, page: 1 })); }}
            className="appearance-none bg-[#F9FAFB] border border-gray-200 text-gray-700 py-2.5 pl-4 pr-10 rounded-lg text-[13px] font-medium focus:outline-none cursor-pointer"
          >
            <option value="All Audiences">All Audiences</option>
            <option value="All">All (Students & Staff)</option>
            <option value="All Students">All Students</option>
            <option value="Targeted Students">Targeted (Class/Branch/Sem)</option>
            <option value="All Staff">All Staff</option>
            <option value="All Parents">All Parents</option>
            <option value="Hostel Residents">Hostel Residents</option>
            <option value="Specific Department">Specific Department</option>
            <option value="Specific Course">Specific Course</option>
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
        </div>

        <div className="relative">
          <select
            value={filterStatus}
            onChange={(e) => { setFilterStatus(e.target.value); setPagination(prev => ({ ...prev, page: 1 })); }}
            className="appearance-none bg-[#F9FAFB] border border-gray-200 text-gray-700 py-2.5 pl-4 pr-10 rounded-lg text-[13px] font-medium focus:outline-none cursor-pointer"
          >
            <option value="All Status">All Status</option>
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search by title or posted by"
            className="w-[260px] bg-[#F9FAFB] border border-gray-200 text-gray-700 py-2.5 pl-10 pr-4 rounded-lg text-[13px] font-medium focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[800px]">
          <thead>
            <tr className="bg-[#F9FAFB] border-y border-gray-100">
              <th className="py-4 px-6 text-[13px] font-bold text-gray-800 w-[35%] rounded-tl-xl">Title</th>
              <th className="py-4 px-6 text-[13px] font-bold text-gray-800 w-[15%]">Target Audience</th>
              <th className="py-4 px-6 text-[13px] font-bold text-gray-800 w-[20%]">Posted By</th>
              <th className="py-4 px-6 text-[13px] font-bold text-gray-800 w-[15%]">Posted On</th>
              <th className="py-4 px-6 text-[13px] font-bold text-gray-800 w-[15%]">Status</th>
              <th className="py-4 px-6 text-[13px] font-bold text-gray-800 w-[15%] rounded-tr-xl">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="6" className="py-8"><SkeletonLoader type="table" rows={3} cols={6} /></td></tr>
            ) : notices.length > 0 ? notices.map((notice) => (
              <tr key={notice._id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                <td className="py-4 px-6 text-[13px] font-medium text-sidebar">{notice.title}</td>
                <td className="py-4 px-6 text-[13px] font-medium text-gray-600">
                  <div>{notice.targetAudience}</div>
                  {(notice.targetCourse || notice.targetBranch || notice.targetSemester || notice.department) && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {notice.targetCourse && <span className="px-1.5 py-0.5 bg-gray-100 text-gray-700 rounded text-[10px] font-semibold">{notice.targetCourse}</span>}
                      {notice.targetBranch && <span className="px-1.5 py-0.5 bg-gray-100 text-gray-700 rounded text-[10px] font-semibold">{notice.targetBranch}</span>}
                      {notice.targetSemester && <span className="px-1.5 py-0.5 bg-purple-50 text-purple-700 rounded text-[10px] font-semibold">{notice.targetSemester}</span>}
                      {!notice.targetCourse && !notice.targetBranch && notice.department && (
                        <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded text-[10px] font-semibold">{notice.department}</span>
                      )}
                    </div>
                  )}
                </td>
                <td className="py-4 px-6 text-[13px] font-medium text-gray-600">{notice.postedBy}</td>
                <td className="py-4 px-6 text-[13px] font-medium text-gray-600">{formatDate(notice.dateOfPublishing)}</td>
                <td className="py-4 px-6">
                  <span className={`px-3 py-1.5 rounded-full text-[12px] font-bold ${
                    notice.status === 'Published'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {notice.status}
                  </span>
                </td>
                <td className="py-4 px-6">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => { e.stopPropagation(); setShowViewModal(true); setSelectedNotice(notice); }}
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-100 text-gray-500 transition-colors"
                      title="View"
                    >
                      <Search size={14} />
                    </button>
                    {canManageNotices && (
                      <>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleEdit(notice); }}
                          className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-blue-50 text-blue-500 transition-colors"
                          title="Edit"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDelete(notice); }}
                          className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50 text-red-500 transition-colors"
                          title="Delete"
                        >
                          <XIcon size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan="6" className="py-8 text-center text-gray-500">
                  {loading ? <SkeletonLoader type="table" rows={3} cols={6} /> : 'No notices found'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row justify-between items-center p-6 border-t border-gray-100 gap-4">
        <div className="text-[13px] text-gray-500 font-medium">
          Showing {notices.length} of {pagination.total} entries | Page {pagination.page} of {pagination.pages}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
            disabled={pagination.page === 1}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:text-gray-700 hover:border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={16} />
          </button>
          <button className="w-8 h-8 flex items-center justify-center rounded-lg bg-primary text-white text-[13px] font-medium">
            {pagination.page}
          </button>
          <button
            onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.pages, prev.page + 1) }))}
            disabled={pagination.page === pagination.pages}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:text-gray-700 hover:border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* CREATE MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-800">Create New Notice</h3>
              <button onClick={() => { setShowCreateModal(false); resetForm(); }} className="text-gray-400 hover:text-gray-600">
                <XIcon size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-2">Notice Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Enter notice title"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-2">Target Audience *</label>
                  <select
                    value={formData.targetAudience}
                    onChange={(e) => setFormData({
                      ...formData,
                      targetAudience: e.target.value,
                      department: '',
                      targetCourse: '',
                      targetBranch: '',
                      targetSemester: ''
                    })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="All">All (Students & Staff Everyone)</option>
                    <option value="All Students">All Students</option>
                    <option value="Targeted Students">Targeted (Class / Branch / Semester)</option>
                    <option value="All Staff">All Staff</option>
                    <option value="All Parents">All Parents</option>
                    <option value="Hostel Residents">Hostel Residents</option>
                    <option value="Specific Department">Specific Department</option>
                    <option value="Specific Course">Specific Course / Branch</option>
                  </select>
                </div>

                {formData.targetAudience === 'Specific Department' && (
                  <div>
                    <label className="block text-[13px] font-semibold text-gray-700 mb-2">Select Department *</label>
                    <select
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="">-- Select Department --</option>
                      {Array.from(new Set([...departments.map(d => d.name), ...uniqueCourses].filter(Boolean))).sort().map(name => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {(formData.targetAudience === 'Targeted Students' || formData.targetAudience === 'Specific Course' || formData.targetAudience === 'All Students') && (
                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/80 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold text-gray-600 mb-1">Course / Class</label>
                      <select
                        value={formData.targetCourse}
                        onChange={(e) => setFormData({ ...formData, targetCourse: e.target.value, targetBranch: '' })}
                        className="w-full border border-gray-300 bg-white rounded-lg px-3 py-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="">All Courses</option>
                        {courseClassOptions.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-gray-600 mb-1">Branch</label>
                      <select
                        value={formData.targetBranch}
                        onChange={(e) => setFormData({ ...formData, targetBranch: e.target.value, department: e.target.value })}
                        className="w-full border border-gray-300 bg-white rounded-lg px-3 py-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="">All Branches</option>
                        {branchOptions.map(b => <option key={b} value={b}>{b}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-gray-600 mb-1">Semester</label>
                      <select
                        value={formData.targetSemester}
                        onChange={(e) => setFormData({ ...formData, targetSemester: e.target.value })}
                        className="w-full border border-gray-300 bg-white rounded-lg px-3 py-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="">All Semesters</option>
                        {SEMESTERS.map(sem => <option key={sem} value={sem}>{sem}</option>)}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* Dynamic Auto-populated Creator & Date Info */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 bg-gradient-to-r from-blue-50/70 to-indigo-50/50 border border-blue-100 rounded-xl text-xs gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-700">Posted By:</span>
                  <span className="font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full text-[11px]">
                    {loggedInUserName} ({loggedInUserRole})
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-gray-600 font-medium">
                  <span className="font-semibold text-gray-700">Publish Date:</span>
                  <span>Today ({new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })})</span>
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-2">Notice Details *</label>
                <textarea
                  value={formData.details}
                  onChange={(e) => setFormData({ ...formData, details: e.target.value })}
                  placeholder="Enter notice details and message..."
                  rows={4}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                />
              </div>

              {/* Link */}
              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-2">External Link (Optional)</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.link}
                  onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              {/* Attachments */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-2">PDF Documents (Unlimited)</label>
                  <label className="flex items-center justify-center gap-2 px-4 py-2.5 border border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors text-[13px] font-medium text-gray-600">
                    <Paperclip size={16} />
                    {formData.pdfs.length > 0 ? `${formData.pdfs.length} PDFs Selected` : 'Upload PDFs'}
                    <input
                      type="file"
                      accept=".pdf"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const files = Array.from(e.target.files);
                        setFormData(prev => ({ ...prev, pdfs: files }));
                      }}
                    />
                  </label>
                </div>
                
                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-2">Images (Unlimited)</label>
                  <label className="flex items-center justify-center gap-2 px-4 py-2.5 border border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors text-[13px] font-medium text-gray-600">
                    <Paperclip size={16} />
                    {formData.images.length > 0 ? `${formData.images.length} Images Selected` : 'Upload Images'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const files = Array.from(e.target.files);
                        setFormData(prev => ({ ...prev, images: files }));
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>


            <div className="flex gap-3 mt-6">
              <button
                onClick={handleSave}
                disabled={formLoading}
                className="flex-1 bg-primary text-white py-2.5 rounded-lg hover:bg-primary-hover transition-colors font-medium text-sm disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Send size={14} />
                {formLoading ? 'Saving...' : 'Publish Notice'}
              </button>
              <button
                onClick={() => { setShowCreateModal(false); resetForm(); }}
                className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {showEditModal && selectedNotice && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-800">Edit Notice</h3>
              <button onClick={() => { setShowEditModal(false); resetForm(); }} className="text-gray-400 hover:text-gray-600">
                <XIcon size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-2">Notice Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-2">Target Audience *</label>
                  <select
                    value={formData.targetAudience}
                    onChange={(e) => setFormData({
                      ...formData,
                      targetAudience: e.target.value,
                      department: '',
                      targetCourse: '',
                      targetBranch: '',
                      targetSemester: ''
                    })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="All">All (Students & Staff Everyone)</option>
                    <option value="All Students">All Students</option>
                    <option value="Targeted Students">Targeted (Class / Branch / Semester)</option>
                    <option value="All Staff">All Staff</option>
                    <option value="All Parents">All Parents</option>
                    <option value="Hostel Residents">Hostel Residents</option>
                    <option value="Specific Department">Specific Department</option>
                    <option value="Specific Course">Specific Course / Branch</option>
                  </select>
                </div>

                {formData.targetAudience === 'Specific Department' && (
                  <div>
                    <label className="block text-[13px] font-semibold text-gray-700 mb-2">Select Department *</label>
                    <select
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="">-- Select Department --</option>
                      {Array.from(new Set([...departments.map(d => d.name), ...uniqueCourses].filter(Boolean))).sort().map(name => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {(formData.targetAudience === 'Targeted Students' || formData.targetAudience === 'Specific Course' || formData.targetAudience === 'All Students') && (
                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/80 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold text-gray-600 mb-1">Course / Class</label>
                      <select
                        value={formData.targetCourse}
                        onChange={(e) => setFormData({ ...formData, targetCourse: e.target.value, targetBranch: '' })}
                        className="w-full border border-gray-300 bg-white rounded-lg px-3 py-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="">All Courses</option>
                        {courseClassOptions.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-gray-600 mb-1">Branch</label>
                      <select
                        value={formData.targetBranch}
                        onChange={(e) => setFormData({ ...formData, targetBranch: e.target.value, department: e.target.value })}
                        className="w-full border border-gray-300 bg-white rounded-lg px-3 py-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="">All Branches</option>
                        {branchOptions.map(b => <option key={b} value={b}>{b}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-gray-600 mb-1">Semester</label>
                      <select
                        value={formData.targetSemester}
                        onChange={(e) => setFormData({ ...formData, targetSemester: e.target.value })}
                        className="w-full border border-gray-300 bg-white rounded-lg px-3 py-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="">All Semesters</option>
                        {SEMESTERS.map(sem => <option key={sem} value={sem}>{sem}</option>)}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-2">Notice Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="Published">Published</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>
                <div className="flex flex-col justify-center bg-gray-50 border border-gray-100 rounded-lg px-4 py-2">
                  <span className="text-[11px] font-semibold text-gray-500">Posted By</span>
                  <span className="text-[13px] font-bold text-gray-800 truncate">
                    {formData.postedBy || 'Admin'} ({formData.postedByRole || 'Admin'})
                  </span>
                  <span className="text-[11px] text-gray-400">
                    On {formatDate(formData.dateOfPublishing)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-2">Notice Details *</label>
                <textarea
                  value={formData.details}
                  onChange={(e) => setFormData({ ...formData, details: e.target.value })}
                  rows={4}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                />
              </div>
              {/* Link */}
              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-2">External Link (Optional)</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.link}
                  onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              {/* Attachments */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-2">PDF Documents (Unlimited)</label>
                  <label className="flex items-center justify-center gap-2 px-4 py-2.5 border border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors text-[13px] font-medium text-gray-600">
                    <Paperclip size={16} />
                    {formData.pdfs.length > 0 ? `${formData.pdfs.length} PDFs Selected` : 'Upload PDFs'}
                    <input
                      type="file"
                      accept=".pdf"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const files = Array.from(e.target.files);
                        setFormData(prev => ({ ...prev, pdfs: files }));
                      }}
                    />
                  </label>
                </div>
                
                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-2">Images (Unlimited)</label>
                  <label className="flex items-center justify-center gap-2 px-4 py-2.5 border border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors text-[13px] font-medium text-gray-600">
                    <Paperclip size={16} />
                    {formData.images.length > 0 ? `${formData.images.length} Images Selected` : 'Upload Images'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const files = Array.from(e.target.files);
                        setFormData(prev => ({ ...prev, images: files }));
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleSave}
                disabled={formLoading}
                className="flex-1 bg-primary text-white py-2.5 rounded-lg hover:bg-primary-hover transition-colors font-medium text-sm disabled:opacity-50"
              >
                {formLoading ? 'Updating...' : 'Update Notice'}
              </button>
              <button
                onClick={() => { setShowEditModal(false); resetForm(); }}
                className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW MODAL */}
      {showViewModal && selectedNotice && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-800">Notice Details</h3>
              <button onClick={() => setShowViewModal(false)} className="text-gray-400 hover:text-gray-600">
                <XIcon size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <DetailRow label="Title" value={selectedNotice.title} />
                <DetailRow label="Status" value={<span className={`px-3 py-1.5 rounded-full text-xs font-bold ${selectedNotice.status === 'Published' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{selectedNotice.status}</span>} />
              </div>

              <div className="border-t border-gray-100 pt-4">
                <h4 className="text-sm font-bold text-gray-700 mb-3">Notice Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <DetailRow label="Target Audience" value={selectedNotice.targetAudience} />
                  <DetailRow label="Posted By" value={selectedNotice.postedBy} />
                  <DetailRow label="Role" value={selectedNotice.postedByRole} />
                  <DetailRow label="Department / Scope" value={selectedNotice.department || 'N/A'} />
                  {selectedNotice.targetCourse && <DetailRow label="Target Course" value={selectedNotice.targetCourse} />}
                  {selectedNotice.targetBranch && <DetailRow label="Target Branch" value={selectedNotice.targetBranch} />}
                  {selectedNotice.targetSemester && <DetailRow label="Target Semester" value={selectedNotice.targetSemester} />}
                  <DetailRow label="Posted On" value={formatDate(selectedNotice.dateOfPublishing)} />
                </div>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <h4 className="text-sm font-bold text-gray-700 mb-2">Details</h4>
                <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg whitespace-pre-wrap">{selectedNotice.details}</p>
              </div>

              {selectedNotice.link && (
                <div className="border-t border-gray-100 pt-4">
                  <h4 className="text-sm font-bold text-gray-700 mb-2">External Link</h4>
                  <a 
                    href={selectedNotice.link.startsWith('http') ? selectedNotice.link : `https://${selectedNotice.link}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="text-sm text-blue-600 hover:underline break-all"
                  >
                    {selectedNotice.link}
                  </a>
                </div>
              )}

              {selectedNotice.pdfs && selectedNotice.pdfs.length > 0 && (
                <div className="border-t border-gray-100 pt-4">
                  <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2"><Paperclip size={16} /> Attached PDFs</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedNotice.pdfs.map((pdf, i) => (
                      <a 
                        key={i}
                        href={resolveFileUrl(pdf)} 
                        target="_blank" 
                        rel="noreferrer"
                        className="text-[13px] text-red-600 hover:bg-red-50 flex items-center gap-2 bg-red-50/50 p-2.5 rounded-lg border border-red-100 w-fit transition-colors font-medium"
                      >
                        <BookOpen size={16} /> Document {i + 1}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {selectedNotice.images && selectedNotice.images.length > 0 && (
                <div className="border-t border-gray-100 pt-4">
                  <h4 className="text-sm font-bold text-gray-700 mb-3">Attached Images</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {selectedNotice.images.map((img, i) => (
                      <a 
                        key={i} 
                        href={resolveFileUrl(img)} 
                        target="_blank" 
                        rel="noreferrer"
                        className="block rounded-lg overflow-hidden border border-gray-200 hover:shadow-md transition-shadow"
                      >
                        <img 
                          src={resolveFileUrl(img)} 
                          alt={`Notice Attachment ${i+1}`}
                          className="w-full h-24 object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
        {checkPermission('Edit Notice') && selectedNotice.status === 'Draft' && (
          <button
            onClick={() => {
              setShowViewModal(false);
              handleEdit(selectedNotice);
            }}
            className="flex-1 bg-primary text-white py-2 rounded-lg hover:bg-primary-hover transition-colors font-medium text-sm"
          >
            Edit Notice
          </button>
        )}
        {checkPermission('Delete Notice') && (
          <button
            onClick={async () => {
              const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Are you sure you want to delete this notice?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6B7280',
      confirmButtonText: 'Yes, proceed!'
    });
    if (result.isConfirmed) {
                axiosInstance.delete(`/notices/${selectedNotice._id}`)
                  .then(() => { toast.success('Notice deleted'); setShowViewModal(false); fetchNotices(); })
                  .catch(() => toast.error('Failed to delete'));
              }
            }}
            className="flex-1 border border-red-200 text-red-600 py-2 rounded-lg hover:bg-red-50 transition-colors font-medium text-sm"
          >
            Delete Notice
          </button>
        )}
        <button
          onClick={() => setShowViewModal(false)}
          className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm"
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

const DetailRow = ({ label, value }) => (
  <div className="flex flex-col">
    <span className="text-xs font-semibold text-gray-500 mb-1">{label}</span>
    <span className="text-sm text-gray-800 font-medium">{value}</span>
  </div>
);

export default Notice;