import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Copy, Plus, Search, ChevronDown, ChevronLeft, ChevronRight, MoreHorizontal,
  Eye, Edit, Trash2, X, AlertTriangle, Lock, Info, BookOpen,
  Check, Link as LinkIcon, ExternalLink, QrCode, CheckCircle, XCircle
} from 'lucide-react';
import axiosInstance, { getAssetUrl } from '../utils/axiosInstance';
import toast from 'react-hot-toast';
import SkeletonLoader from '../components/SkeletonLoader';
import MultiSelect from '../components/MultiSelect';
import { checkPermission } from '../utils/checkPermission';
import Swal from 'sweetalert2';

const Teachers = () => {
  const location = useLocation();
  const initialTab = new URLSearchParams(location.search).get('tab') === 'requests' ? 'requests' : 'directory';
  const [activeTab, setActiveTab] = useState(initialTab);

  const [isCreating, setIsCreating] = useState(false);
  const [tableData, setTableData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [formData, setFormData] = useState({});
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  
  // Subject Assignment State
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignFormData, setAssignFormData] = useState({});
  const [courses, setCourses] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teacherAllocations, setTeacherAllocations] = useState([]);
  const [allocatingTeacher, setAllocatingTeacher] = useState(null);
  const [assignLoading, setAssignLoading] = useState(false);

  // Teacher Onboarding Applications & Public Link State
  const [linkCopied, setLinkCopied] = useState(false);
  const [applications, setApplications] = useState([]);
  const [appStats, setAppStats] = useState({ pending: 0, approved: 0, rejected: 0, total: 0 });
  const [appStatusFilter, setAppStatusFilter] = useState('Pending');
  const [appSearch, setAppSearch] = useState('');
  const [appsLoading, setAppsLoading] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    department: '',
    designation: '',
    payScale: '',
    dateOfJoining: '',
    remarks: ''
  });
  const [reviewLoading, setReviewLoading] = useState(false);

  const adminInfo = JSON.parse(localStorage.getItem('admin_info') || '{}');
  const collegeId = adminInfo?.collegeId || adminInfo?._id;
  const publicOnboardingUrl = collegeId ? `${window.location.origin}/public/teacher/${collegeId}` : '';
  
  // Filters
  const [filters, setFilters] = useState({
    department: 'All Departments',
    designation: 'All Designations',
    status: 'All Status',
    search: ''
  });
  
  // Pagination
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });

  // Fetch static dropdown filter options once on mount
  useEffect(() => {
    fetchFilterOptions();
  }, []);

  // Fetch teachers when filters or page change
  useEffect(() => {
    fetchTeachers();
  }, [filters, pagination.page]);

  useEffect(() => {
    if (new URLSearchParams(location.search).get('tab') === 'requests') {
      setActiveTab('requests');
    }
  }, [location.search]);

  const fetchTeacherApplications = useCallback(async () => {
    try {
      setAppsLoading(true);
      const res = await axiosInstance.get('/teachers/applications', {
        params: { status: appStatusFilter, search: appSearch }
      });
      setApplications(res.data?.data || []);
      if (res.data?.stats) {
        setAppStats(res.data.stats);
      }
    } catch (error) {
      console.error('Failed to fetch teacher applications', error);
    } finally {
      setAppsLoading(false);
    }
  }, [appStatusFilter, appSearch]);

  useEffect(() => {
    fetchTeacherApplications();
  }, [fetchTeacherApplications]);

  useEffect(() => {
    const handleLiveTeacherRefresh = () => {
      fetchTeacherApplications();
      fetchTeachers();
    };
    window.addEventListener('teachers_updated', handleLiveTeacherRefresh);
    window.addEventListener('live-notification', handleLiveTeacherRefresh);
    return () => {
      window.removeEventListener('teachers_updated', handleLiveTeacherRefresh);
      window.removeEventListener('live-notification', handleLiveTeacherRefresh);
    };
  }, [fetchTeacherApplications]);

  const fetchTeachers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit,
        department: filters.department === 'All Departments' ? '' : filters.department,
        designation: filters.designation === 'All Designations' ? '' : filters.designation,
        status: filters.status === 'All Status' ? '' : filters.status,
        search: filters.search
      });

      const res = await axiosInstance.get(`/teachers?${params}`);
      setTableData(res.data.data || []);
      setPagination(prev => ({
        ...prev,
        total: res.data.total,
        pages: res.data.pages
      }));
    } catch (error) {
      toast.error('Failed to fetch teachers');
      setTableData([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchFilterOptions = async () => {
    try {
      const [deptRes, desigRes] = await Promise.all([
        axiosInstance.get('/academics/departments'),
        axiosInstance.get('/designations/list/all')
      ]);
      
      // Academics endpoints return plain array of objects
      const depts = Array.isArray(deptRes.data) ? deptRes.data : (deptRes.data?.data || []);
      
      // Designations /list/all returns {data: ["string1", "string2"]} - array of strings
      const desigs = desigRes.data?.data || [];
      
      const uniqueDepts = Array.from(new Map(depts.map(d => [d.name?.trim(), d])).values()).filter(d => d.name);
      setDepartments(uniqueDepts);
      setDesignations(desigs);
    } catch (error) {
      console.error('Failed to fetch filter options', error);
    }
  };

  const copyToClipboard = (text) => {
    if (!text) {
      toast.error('No text to copy');
      return;
    }
    
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text)
        .then(() => {
          toast.success('Copied to clipboard!');
        })
        .catch(() => {
          toast.error('Failed to copy');
        });
    } else {
      // Fallback for non-secure contexts (e.g., local network IP)
      let textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.left = "-999999px";
      textArea.style.top = "-999999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        toast.success('Copied to clipboard!');
      } catch (err) {
        toast.error('Failed to copy');
      }
      textArea.remove();
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleCopyOnboardingLink = () => {
    if (!publicOnboardingUrl) return;
    copyToClipboard(publicOnboardingUrl);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleOpenReviewModal = (app) => {
    setSelectedApplication(app);
    setReviewForm({
      department: app.department || '',
      designation: app.designation || '',
      payScale: '',
      dateOfJoining: new Date().toISOString().split('T')[0],
      remarks: app.remarks || ''
    });
    setShowReviewModal(true);
  };

  const handleApproveApplication = async () => {
    if (!selectedApplication) return;
    try {
      setReviewLoading(true);
      const res = await axiosInstance.put(
        `/teachers/applications/${selectedApplication._id}/approve`,
        reviewForm
      );
      toast.success(
        `Approved! ${res.data?.teacher?.name || selectedApplication.name} added to Teachers Directory.`
      );
      setShowReviewModal(false);
      fetchTeacherApplications();
      fetchTeachers();
      window.dispatchEvent(new CustomEvent('teachers_updated'));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to approve application');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleRejectApplication = async () => {
    if (!selectedApplication) return;
    try {
      setReviewLoading(true);
      await axiosInstance.put(`/teachers/applications/${selectedApplication._id}/reject`, {
        remarks: reviewForm.remarks || 'Rejected by administration'
      });
      toast.success('Teacher application rejected');
      setShowReviewModal(false);
      fetchTeacherApplications();
      window.dispatchEvent(new CustomEvent('teachers_updated'));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to reject application');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleAddClick = () => {
    setIsEditing(false);
    setSelectedTeacher(null);
    setFormData({});
    setSelectedImage(null);
    setImagePreview(null);
    setIsCreating(true);
  };

  const handleViewClick = (teacher) => {
    setSelectedTeacher(teacher);
    setShowViewModal(true);
  };

  const handleEditClick = (teacher) => {
    setIsEditing(true);
    setSelectedTeacher(teacher);
    setFormData({
      name: teacher.name || '',
      email: teacher.email || '',
      mobile: teacher.mobile || '',
      department: teacher.department || '',
      designation: teacher.designation || '',
      dateOfBirth: teacher.dateOfBirth ? teacher.dateOfBirth.split('T')[0] : '',
      gender: teacher.gender || '',
      dateOfJoining: teacher.dateOfJoining ? teacher.dateOfJoining.split('T')[0] : '',
      qualification: teacher.qualification || '',
      experience: teacher.experience || '',
      payScale: teacher.payScale || '',
      status: teacher.status || 'Active'
    });
    setSelectedImage(null);
    setImagePreview(teacher.profileImage ? getAssetUrl(teacher.profileImage) : null);
    setIsCreating(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size should be less than 5MB');
        return;
      }
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
  };

  const handleDeleteClick = (teacher) => {
    setSelectedTeacher(teacher);
    setShowDeleteModal(true);
  };

  const handleAssignClick = async (teacher) => {
    setAllocatingTeacher(teacher);
    setShowAssignModal(true);
    setAssignLoading(false);
    
    // Always fetch fresh academic options and teacher's current allocations
    try {
      const [deptRes, cRes, sRes, subRes, allocRes] = await Promise.all([
        axiosInstance.get('/academics/departments'),
        axiosInstance.get('/academics/courses'),
        axiosInstance.get('/academics/semesters'),
        axiosInstance.get('/academics/subjects'),
        axiosInstance.get('/academics/allocations')
      ]);

      const depts = Array.isArray(deptRes.data) ? deptRes.data : (deptRes.data?.data || []);
      const crs = Array.isArray(cRes.data) ? cRes.data : (cRes.data?.data || []);
      const sems = Array.isArray(sRes.data) ? sRes.data : (sRes.data?.data || []);
      const subs = Array.isArray(subRes.data) ? subRes.data : (subRes.data?.data || []);
      const allAllocs = Array.isArray(allocRes.data) ? allocRes.data : (allocRes.data?.data || []);

      const uniqueDepts = Array.from(new Map(depts.map(d => [d.name?.trim(), d])).values()).filter(d => d.name);
      setDepartments(uniqueDepts);
      setCourses(crs);
      setSemesters(sems);
      setSubjects(subs);
      setTeacherAllocations(allAllocs.filter(a => String(a.teacher) === String(teacher._id)));

      // Smart match teacher's department(s) with available departments or courses
      const teacherDepts = (teacher.department || '')
        .split(',')
        .map((d) => d.trim().toLowerCase())
        .filter(Boolean);
      const matchedDept = depts.find((d) => teacherDepts.includes(d.name?.toLowerCase()));
      const matchedCourse = crs.find(
        (c) =>
          teacherDepts.includes(c.name?.toLowerCase()) ||
          teacherDepts.includes(c.department?.toLowerCase())
      );

      const defaultDept = matchedDept ? matchedDept.name : (matchedCourse ? matchedCourse.department : '');
      const defaultCourse = matchedCourse ? matchedCourse._id : (crs.length === 1 ? crs[0]._id : '');

      setAssignFormData({
        teacher: teacher._id,
        department: defaultDept,
        course: defaultCourse,
        semester: '',
        subject: ''
      });
    } catch (error) {
      console.error('Error fetching academic data:', error);
      toast.error('Failed to load academic data');
    }
  };

  const handleRemoveTeacherAllocation = async (allocationId) => {
    try {
      await axiosInstance.delete(`/academics/allocations/${allocationId}`);
      setTeacherAllocations(prev => prev.filter(a => a._id !== allocationId));
      toast.success('Class allocation removed');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to remove allocation');
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignFormData.course || !assignFormData.semester || !assignFormData.subject) {
      toast.error('Please select branch, semester and subject');
      return;
    }
    setAssignLoading(true);
    try {
      const res = await axiosInstance.post('/academics/allocations', {
        teacher: allocatingTeacher._id,
        course: assignFormData.course,
        semester: parseInt(assignFormData.semester, 10),
        subject: assignFormData.subject,
        status: 'Active'
      });
      if (res.data?.createdCount === 0) {
        toast.error(res.data?.message || 'Selected subject is already assigned to this teacher');
        return;
      }
      toast.success(res.data?.message || `Subject successfully assigned to ${allocatingTeacher.name}`);
      setShowAssignModal(false);
      setAssignFormData({});
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to assign subject');
    } finally {
      setAssignLoading(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.department || !String(formData.department).trim()) {
      toast.error('Please select at least one department');
      return;
    }
    if (designations.length > 0 && (!formData.designation || !String(formData.designation).trim())) {
      toast.error('Please select at least one designation');
      return;
    }

    try {
      const formDataToSend = new FormData();
      const payload = {
        ...formData,
        designation: formData.designation || 'Faculty'
      };

      // Append all clean form fields
      const excludedKeys = new Set(['profileImage', '_id', '__v', 'createdAt', 'updatedAt', 'fcmTokens', 'collegeId', 'password', 'username', 'empId']);
      Object.keys(payload).forEach(key => {
        if (payload[key] !== null && payload[key] !== undefined && !excludedKeys.has(key)) {
          formDataToSend.append(key, payload[key]);
        }
      });

      // Append image if selected, or mark removal if cleared during edit
      if (selectedImage) {
        formDataToSend.append('profileImage', selectedImage);
      } else if (isEditing && selectedTeacher?.profileImage && !imagePreview) {
        formDataToSend.append('removeProfileImage', 'true');
      }

      if (isEditing) {
        await axiosInstance.put(`/teachers/${selectedTeacher._id}`, formDataToSend, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        toast.success('Teacher updated successfully');
      } else {
        const res = await axiosInstance.post('/teachers', formDataToSend, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        const newTeacher = res.data.data;
        
        // Show credentials popup for new teacher
        Swal.fire({
          title: 'Teacher Created!',
          html: `
            <div style="text-align: left; margin-top: 15px;">
              <p style="margin-bottom: 8px;"><strong>Name:</strong> ${newTeacher.name}</p>
              <p style="margin-bottom: 8px;"><strong>Department:</strong> ${newTeacher.department}</p>
              <div style="background: #f8fafc; padding: 12px; border-radius: 8px; border: 1px solid #e2e8f0; margin-top: 15px;">
                <p style="margin-bottom: 8px;"><strong>Username:</strong> <span style="color: #0A6C54; font-weight: 600;">${newTeacher.username}</span></p>
                <p style="margin-bottom: 0;"><strong>Password:</strong> <span style="color: #0A6C54; font-weight: 600;">${newTeacher.password}</span></p>
              </div>
              <p style="font-size: 12px; color: #64748b; margin-top: 10px;">Please copy and share these credentials securely.</p>
            </div>
          `,
          icon: 'success',
          showCancelButton: true,
          confirmButtonText: 'Copy Credentials',
          cancelButtonText: 'Close',
          confirmButtonColor: 'var(--color-primary)'
        }).then((result) => {
          if (result.isConfirmed) {
            const portalUrl = `${window.location.origin}/`;
            const creds = `Login Details for ${newTeacher.name}\nUsername: ${newTeacher.username}\nPassword: ${newTeacher.password}\nPortal URL: ${portalUrl}`;
            copyToClipboard(creds);
          }
        });
      }
      setIsCreating(false);
      setSelectedImage(null);
      setImagePreview(null);
      fetchTeachers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save teacher');
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      await axiosInstance.delete(`/teachers/${selectedTeacher._id}`);
      toast.success('Teacher deleted successfully');
      setShowDeleteModal(false);
      fetchTeachers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete teacher');
    }
  };

  const handleInputChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'Active': return 'text-green-700 bg-green-50';
      case 'On Leave': return 'text-orange-700 bg-orange-50';
      case 'Inactive': return 'text-red-700 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN');
  };

  if (isCreating) {
    return (
      <div className="flex flex-col h-full font-['Inter']">
        
        {/* Header for Form */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-[20px] font-bold text-gray-800 font-['Outfit']">{isEditing ? 'Edit Teacher' : 'Create New Teacher'}</h2>
        </div>

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
          <form onSubmit={handleFormSubmit} className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            
            {/* Left Column: Personal Information */}
            <div className="lg:col-span-3 bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 p-6 sm:p-8 h-fit">
              <h3 className="text-[15px] font-bold text-primary mb-6">Personal Information</h3>
              
              <div className="space-y-5">
                {/* Profile Image Upload */}
                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-2">
                    Profile Image
                  </label>
                  <div className="flex items-center gap-4">
                    {imagePreview ? (
                      <div className="relative">
                        <img 
                          src={imagePreview} 
                          alt="Preview" 
                          className="w-24 h-24 rounded-full object-cover border-2 border-primary"
                        />
                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center border-2 border-dashed border-gray-300">
                        <span className="text-gray-400 text-xs">No Image</span>
                      </div>
                    )}
                    <label className="cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                      />
                      <div className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors text-xs font-semibold">
                        {imagePreview ? 'Change Image' : 'Upload Image'}
                      </div>
                    </label>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Max size: 5MB. Formats: JPG, PNG, GIF</p>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">
                    Full Name<span className="text-red-500">*</span>
                  </label>
                  <input 
                    type="text" 
                    placeholder="Enter full name"
                    value={formData.name || ''}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    required
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-[13px] text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">
                    Email<span className="text-red-500">*</span>
                  </label>
                  <input 
                    type="email" 
                    placeholder="Enter email address"
                    value={formData.email || ''}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    required
                    disabled={isEditing}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-[13px] text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">
                    Mobile<span className="text-red-500">*</span>
                  </label>
                  <input 
                    type="text" 
                    placeholder="Enter mobile number"
                    value={formData.mobile || ''}
                    onChange={(e) => handleInputChange('mobile', e.target.value)}
                    required
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-[13px] text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">
                    Department<span className="text-red-500">*</span>
                  </label>
                  <MultiSelect
                    options={departments.map((dept) => dept.name)}
                    value={formData.department || ''}
                    onChange={(val) => handleInputChange('department', val)}
                    placeholder="Select Department(s)"
                    emptyText="No departments added in Academics yet"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">
                      Date of Birth<span className="text-red-500">*</span>
                    </label>
                    <input 
                      type="date" 
                      value={formData.dateOfBirth ? formData.dateOfBirth.split('T')[0] : ''}
                      onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
                      required
                      className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-[13px] text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">
                      Gender<span className="text-red-500">*</span>
                    </label>
                    <select 
                      value={formData.gender || ''}
                      onChange={(e) => handleInputChange('gender', e.target.value)}
                      required
                      className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-[13px] text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary appearance-none bg-white"
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">
                    Qualification
                  </label>
                  <input 
                    type="text" 
                    placeholder="e.g., Ph.D., M.Tech"
                    value={formData.qualification || ''}
                    onChange={(e) => handleInputChange('qualification', e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-[13px] text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">
                    Experience
                  </label>
                  <input 
                    type="text" 
                    placeholder="e.g., 5 Years"
                    value={formData.experience || ''}
                    onChange={(e) => handleInputChange('experience', e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-[13px] text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                  />
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Employment Information */}
              <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 p-6 sm:p-8 h-fit">
                <h3 className="text-[15px] font-bold text-gray-800 mb-6">Employment Information</h3>
                
                <div className="space-y-5">
                  <div>
                    <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">
                      Designation{designations.length > 0 && <span className="text-red-500">*</span>}
                    </label>
                    <MultiSelect
                      options={designations}
                      value={formData.designation || ''}
                      onChange={(val) => handleInputChange('designation', val)}
                      placeholder={designations.length > 0 ? 'Select Designation(s)' : 'No designations added in Academics'}
                      emptyText="No designations added in Academics yet"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">
                      Status
                    </label>
                    <select 
                      value={formData.status || 'Active'}
                      onChange={(e) => handleInputChange('status', e.target.value)}
                      className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-[13px] text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary appearance-none bg-white"
                    >
                      <option value="Active">Active</option>
                      <option value="On Leave">On Leave</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Login Credentials */}
              <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 p-6 sm:p-8 h-fit">
                <div className="flex items-center gap-2 mb-6">
                  <Lock size={16} className="text-primary" />
                  <h3 className="text-[15px] font-bold text-primary">Login Credentials</h3>
                </div>
                
                <div className="space-y-5">
                  {/* Username field with copy button */}
                  <div>
                    <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">
                      Username
                    </label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={formData.username || 'Auto-generated on save'}
                        disabled
                        className="flex-1 border border-gray-200 rounded-lg px-4 py-2.5 text-[13px] text-gray-800 bg-gray-50 cursor-not-allowed"
                      />
                      <button
                        type="button"
                        onClick={() => copyToClipboard(formData.username)}
                        className="px-3 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors"
                        title="Copy username"
                      >
                        <Copy size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Password field with copy button */}
                  <div>
                    <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">
                      Password
                    </label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={formData.password || 'Teacher@123 (default)'}
                        disabled
                        className="flex-1 border border-gray-200 rounded-lg px-4 py-2.5 text-[13px] text-gray-800 bg-gray-50 cursor-not-allowed"
                      />
                      <button
                        type="button"
                        onClick={() => copyToClipboard(formData.password || 'Teacher@123')}
                        className="px-3 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors"
                        title="Copy password"
                      >
                        <Copy size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Send to email checkbox (future feature) */}
                  {/* <div className="flex items-center gap-2 pt-2">
                    <input 
                      type="checkbox" 
                      id="sendCredentials"
                      disabled
                      className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary disabled:cursor-not-allowed"
                    /> */}
                    {/* <label htmlFor="sendCredentials" className="text-[13px] text-gray-500">
                      Send credentials to email (Coming soon)
                    </label> */}
                  {/* </div>
                   */}

                  {/* Info message */}
                  <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-100 rounded-lg">
                    <Info size={16} className="text-blue-600 mt-0.5 flex-shrink-0" />
                    <p className="text-[12px] text-blue-700">
                      Username is generated from teacher name (firstname.lastname). Default password is "Teacher@123".
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Bottom Action Bar */}
        <div className="mt-4 flex items-center justify-end gap-3 pt-4">
          <button 
            onClick={() => setIsCreating(false)}
            className="px-5 py-2.5 text-[13px] font-semibold text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={handleFormSubmit}
            className="px-6 py-2.5 text-[13px] font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors shadow-sm"
          >
            {isEditing ? 'Update Teacher' : 'Create Teacher'}
          </button>
        </div>

      </div>
    );
  }

  // --- Table View ---
  return (
    <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 flex flex-col min-h-[680px] font-['Inter']">

      {/* Public Teacher Onboarding Link & QR Bar */}
      {publicOnboardingUrl && (
        <div className="px-5 py-3.5 bg-emerald-50/60 border-b border-emerald-100 rounded-t-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <LinkIcon size={16} />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-bold text-sidebar leading-tight">
                Public Teacher Onboarding Form Link &amp; QR
              </p>
              <p className="text-[11px] text-gray-500">
                Share this link or QR code with teachers; submitted forms appear in Onboarding Requests for approval
              </p>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full lg:w-auto lg:max-w-2xl">
            <input
              type="text"
              readOnly
              value={publicOnboardingUrl}
              onClick={(e) => e.target.select()}
              className="flex-1 min-w-0 bg-white border border-emerald-200 text-gray-700 text-[12px] font-medium px-3 py-2 rounded-lg focus:outline-none select-all"
            />
            <button
              type="button"
              onClick={handleCopyOnboardingLink}
              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-[12px] font-semibold transition-colors shadow-sm cursor-pointer"
            >
              {linkCopied ? <Check size={14} /> : <Copy size={14} />}
              {linkCopied ? 'Copied!' : 'Copy Link'}
            </button>
            <Link
              to="/teachers/onboarding"
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-emerald-200 hover:bg-emerald-50 text-primary text-[12px] font-semibold transition-colors"
              title="Open QR Code Poster & WhatsApp Share"
            >
              <QrCode size={14} /> QR &amp; Share
            </Link>
            <a
              href={publicOnboardingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white border border-emerald-200 hover:bg-emerald-50 text-primary text-[12px] font-semibold transition-colors"
              title="Open Public Teacher Registration Form"
            >
              <ExternalLink size={14} /> Open
            </a>
          </div>
        </div>
      )}

      {/* Tabs: Directory vs Onboarding Requests */}
      <div className="px-5 pt-3.5 pb-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3 bg-white">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('directory')}
            className={`px-4 py-2 rounded-xl text-[13px] font-semibold transition-colors ${
              activeTab === 'directory'
                ? 'bg-primary text-white shadow-sm'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
            }`}
          >
            Teachers Directory ({pagination.total})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`px-4 py-2 rounded-xl text-[13px] font-semibold transition-colors inline-flex items-center gap-2 ${
              activeTab === 'requests'
                ? 'bg-primary text-white shadow-sm'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
            }`}
          >
            Onboarding Requests
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                activeTab === 'requests'
                  ? 'bg-white text-primary'
                  : appStats.pending > 0
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              {appStats.pending} Pending
            </span>
          </button>
        </div>

        {checkPermission('Add Teacher') && (
          <button
            onClick={handleAddClick}
            className="bg-primary hover:bg-primary-hover text-white px-5 py-2 rounded-lg text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
          >
            <Plus size={16} strokeWidth={2.5} />
            Add Teacher
          </button>
        )}
      </div>

      {activeTab === 'requests' ? (
        <div className="flex-1 flex flex-col">
          {/* Request Filters */}
          <div className="p-5 flex flex-col sm:flex-row gap-4 justify-between items-center border-b border-gray-50">
            <div className="flex flex-wrap gap-2">
              {['Pending', 'Approved', 'Rejected', 'All'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setAppStatusFilter(st)}
                  className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold border transition-colors ${
                    appStatusFilter === st
                      ? 'bg-primary/10 border-primary text-primary'
                      : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {st}
                  {st === 'Pending' ? ` (${appStats.pending})` : ''}
                  {st === 'Approved' ? ` (${appStats.approved})` : ''}
                  {st === 'Rejected' ? ` (${appStats.rejected})` : ''}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search name, email, ref no..."
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                className="w-full bg-white border border-gray-200 text-gray-700 py-2 pl-10 pr-4 rounded-lg text-[13px] font-medium focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          {/* Requests Table */}
          <div className="flex-1 min-h-[480px] overflow-x-auto">
            {appsLoading ? (
              <SkeletonLoader type="table" rows={5} cols={7} />
            ) : applications.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-center px-4">
                <p className="text-gray-500 text-sm font-medium">
                  No {appStatusFilter === 'All' ? '' : appStatusFilter.toLowerCase()} teacher onboarding requests found.
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Share the public teacher onboarding link or QR code above to collect faculty registrations.
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F9FAFB] border-b border-gray-100">
                    <th className="py-3.5 px-5 text-[12px] font-bold text-gray-800 whitespace-nowrap">#</th>
                    <th className="py-3.5 px-5 text-[12px] font-bold text-gray-800 whitespace-nowrap">Ref No.</th>
                    <th className="py-3.5 px-5 text-[12px] font-bold text-gray-800 whitespace-nowrap">Applicant</th>
                    <th className="py-3.5 px-5 text-[12px] font-bold text-gray-800 whitespace-nowrap">Department</th>
                    <th className="py-3.5 px-5 text-[12px] font-bold text-gray-800 whitespace-nowrap">Designation</th>
                    <th className="py-3.5 px-5 text-[12px] font-bold text-gray-800 whitespace-nowrap">Contact</th>
                    <th className="py-3.5 px-5 text-[12px] font-bold text-gray-800 whitespace-nowrap">Status</th>
                    <th className="py-3.5 px-5 text-[12px] font-bold text-gray-800 whitespace-nowrap text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((app, index) => {
                    const deptList = (app.department || '')
                      .split(',')
                      .map((d) => d.trim())
                      .filter(Boolean);
                    const desigList = (app.designation || '')
                      .split(',')
                      .map((d) => d.trim())
                      .filter(Boolean);
                    const cleanQualification = app.qualification
                      ? app.qualification.replace(/\s*,\s*/g, ', ').trim()
                      : 'Qualification N/A';

                    return (
                      <tr key={app._id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                        <td className="py-3.5 px-5 text-[13px] text-gray-600 whitespace-nowrap">{index + 1}</td>
                        <td className="py-3.5 px-5 text-[13px] font-semibold text-primary whitespace-nowrap">{app.appNo}</td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3 min-w-[190px]">
                            {app.profileImage ? (
                              <img
                                src={getAssetUrl(app.profileImage)}
                                alt={app.name}
                                className="w-9 h-9 rounded-full object-cover border border-gray-200 shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                                {app.name?.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="text-[13px] font-semibold text-gray-800 whitespace-nowrap">{app.name}</div>
                              <div className="text-[11px] text-gray-400 truncate max-w-[180px]" title={cleanQualification}>
                                {cleanQualification}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex flex-wrap gap-1 min-w-[130px] max-w-[220px]">
                            {deptList.length > 0 ? deptList.map((dept) => (
                              <span
                                key={dept}
                                className="px-2 py-0.5 rounded-md bg-emerald-50 text-primary border border-emerald-200 text-[11px] font-semibold whitespace-nowrap"
                              >
                                {dept}
                              </span>
                            )) : <span className="text-[12px] text-gray-400">N/A</span>}
                          </div>
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex flex-wrap gap-1 min-w-[110px] max-w-[200px]">
                            {desigList.length > 0 ? desigList.map((desig) => (
                              <span
                                key={desig}
                                className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-semibold whitespace-nowrap"
                              >
                                {desig}
                              </span>
                            )) : <span className="text-[12px] text-gray-400">Not assigned</span>}
                          </div>
                        </td>
                        <td className="py-3.5 px-5 text-[12px] text-gray-600">
                          <div className="font-medium text-gray-800 whitespace-nowrap">{app.mobile}</div>
                          <div className="text-[11px] text-gray-400 whitespace-nowrap">{app.email}</div>
                        </td>
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-bold inline-block ${
                              app.status === 'Approved'
                                ? 'bg-emerald-50 text-emerald-700'
                                : app.status === 'Rejected'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {app.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleOpenReviewModal(app)}
                            className="px-3.5 py-1.5 rounded-lg bg-primary/10 hover:bg-primary hover:text-white text-primary text-[12px] font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <Eye size={14} className="shrink-0" />
                            <span>{app.status === 'Pending' ? 'Review & Approve' : 'View Details'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Filters & Search Row */}
          <div className="p-4 flex flex-wrap gap-3 justify-between items-center border-b border-gray-50">
            <div className="flex flex-wrap gap-3 flex-1">
              <div className="relative w-full sm:w-44">
                <select 
                  value={filters.department}
                  onChange={(e) => handleFilterChange('department', e.target.value)}
                  className="appearance-none w-full bg-[#F9FAFB] border border-gray-200 text-gray-700 py-2 pl-3.5 pr-9 rounded-lg text-[13px] font-medium focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                >
                  <option>All Departments</option>
                  {departments.map(dept => (
                    <option key={dept._id || dept.name} value={dept.name}>
                      {dept.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
              </div>

              <div className="relative w-full sm:w-44">
                <select 
                  value={filters.designation}
                  onChange={(e) => handleFilterChange('designation', e.target.value)}
                  className="appearance-none w-full bg-[#F9FAFB] border border-gray-200 text-gray-700 py-2 pl-3.5 pr-9 rounded-lg text-[13px] font-medium focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                >
                  <option>All Designations</option>
                  {designations.map(desig => (
                    <option key={desig} value={desig}>{desig}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
              </div>

              <div className="relative w-full sm:w-36">
                <select 
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  className="appearance-none w-full bg-[#F9FAFB] border border-gray-200 text-gray-700 py-2 pl-3.5 pr-9 rounded-lg text-[13px] font-medium focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                >
                  <option>All Status</option>
                  <option>Active</option>
                  <option>On Leave</option>
                  <option>Inactive</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
              </div>
            </div>

            <div className="relative w-full sm:w-[260px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input 
                type="text" 
                placeholder="Search by name or employee ID" 
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="w-full bg-white border border-gray-200 text-gray-700 py-2 pl-10 pr-4 rounded-lg text-[13px] font-medium focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-gray-400 shadow-sm"
              />
            </div>
          </div>

      {/* Table */}
      <div className="flex-1 min-h-[500px] overflow-x-auto">
        {loading ? (
          <SkeletonLoader type="table" rows={5} cols={8} />
        ) : tableData.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <p className="text-gray-500 text-sm">No teachers found</p>
          </div>
        ) : (
          <div className="inline-block w-full">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F9FAFB] border-b border-gray-100">
                  <th className="py-3.5 px-4 text-[12px] font-bold text-gray-800 whitespace-nowrap">#</th>
                  <th className="py-3.5 px-4 text-[12px] font-bold text-gray-800 whitespace-nowrap">Employee ID</th>
                  <th className="py-3.5 px-4 text-[12px] font-bold text-gray-800 whitespace-nowrap">Name</th>
                  <th className="py-3.5 px-4 text-[12px] font-bold text-gray-800 whitespace-nowrap">Designation</th>
                  <th className="py-3.5 px-4 text-[12px] font-bold text-gray-800 whitespace-nowrap">Department</th>
                  <th className="py-3.5 px-4 text-[12px] font-bold text-gray-800 whitespace-nowrap">Mobile</th>
                  <th className="py-3.5 px-4 text-[12px] font-bold text-gray-800 whitespace-nowrap">Status</th>
                  <th className="py-3.5 px-4 text-[12px] font-bold text-gray-800 whitespace-nowrap text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {tableData.map((row, index) => (
                  <tr key={row._id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="py-3.5 px-4 text-[13px] text-gray-600 whitespace-nowrap">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                    <td className="py-3.5 px-4 text-[13px] font-semibold text-primary whitespace-nowrap cursor-pointer hover:underline">{row.empId}</td>
                    <td className="py-3.5 px-4 text-[13px] text-gray-800 font-medium whitespace-nowrap">{row.name}</td>
                    <td className="py-3.5 px-4 text-[13px] text-gray-600 whitespace-nowrap">{row.designation}</td>
                    <td className="py-3.5 px-4 text-[13px] text-gray-600 max-w-[200px] truncate" title={row.department}>{row.department}</td>
                    <td className="py-3.5 px-4 text-[13px] text-gray-600 whitespace-nowrap">{row.mobile}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`px-3 py-1 rounded-full text-[11px] font-bold tracking-wide inline-block ${getStatusColor(row.status)}`}>
                        {row.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                        <button 
                          onClick={() => handleViewClick(row)}
                          className="w-7 h-7 rounded border border-green-100 flex items-center justify-center text-primary hover:bg-green-50 transition-colors flex-shrink-0"
                          title="View Details"
                        >
                          <Eye size={14} strokeWidth={2} />
                        </button>
                        <button
                          onClick={() => {
                            const portalUrl = `${window.location.origin}/`;
                            const creds = `Login Details for ${row.name}\nUsername: ${row.username}\nPassword: ${row.password || 'Teacher@123'}\nPortal URL: ${portalUrl}`;
                            copyToClipboard(creds);
                          }}
                          className="w-7 h-7 rounded border border-blue-100 flex items-center justify-center text-blue-500 hover:bg-blue-50 transition-colors flex-shrink-0"
                          title="Copy Credentials"
                        >
                          <Copy size={14} strokeWidth={2} />
                        </button>
                        <button
                          onClick={() => handleAssignClick(row)}
                          className="w-7 h-7 rounded border border-purple-100 flex items-center justify-center text-purple-500 hover:bg-purple-50 transition-colors flex-shrink-0"
                          title="Assign Class"
                        >
                          <BookOpen size={14} strokeWidth={2} />
                        </button>
                        {checkPermission('Edit Teacher') && (
                          <button 
                            onClick={() => handleEditClick(row)}
                            className="w-7 h-7 rounded border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors flex-shrink-0"
                            title="Edit"
                          >
                            <Edit size={14} strokeWidth={2} />
                          </button>
                        )}
                        {checkPermission('Delete Teacher') && (
                          <button 
                            onClick={() => handleDeleteClick(row)}
                            className="w-7 h-7 rounded border border-red-100 flex items-center justify-center text-red-500 hover:bg-red-50 hover:text-red-600 transition-colors bg-red-50/50 flex-shrink-0"
                            title="Delete"
                          >
                            <Trash2 size={14} strokeWidth={2} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row justify-between items-center p-5 border-t border-gray-100 gap-4">
        <div className="text-[13px] text-gray-500 font-medium">
          Showing {tableData.length === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} entries
        </div>
        <div className="flex items-center gap-1">
          <button 
            onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
            disabled={pagination.page === 1}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:text-gray-700 hover:border-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={16} />
          </button>
          {(() => {
            const totalPages = pagination.pages || 1;
            const current = pagination.page || 1;
            const windowSize = Math.min(3, totalPages);
            let startPage = Math.max(1, current - 1);
            if (startPage + windowSize - 1 > totalPages) {
              startPage = Math.max(1, totalPages - windowSize + 1);
            }
            const pageNumbers = Array.from({ length: windowSize }, (_, i) => startPage + i);
            return (
              <>
                {startPage > 1 && <span className="text-gray-400 px-1 text-xs">...</span>}
                {pageNumbers.map((pageNum) => (
                  <button
                    key={pageNum}
                    onClick={() => setPagination(prev => ({ ...prev, page: pageNum }))}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg font-semibold text-[13px] transition-colors ${
                      pagination.page === pageNum
                        ? 'bg-primary text-white'
                        : 'border border-transparent text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
                {startPage + windowSize - 1 < totalPages && (
                  <>
                    <div className="w-8 h-8 flex items-center justify-center text-gray-400">
                      <MoreHorizontal size={16} />
                    </div>
                    <button
                      onClick={() => setPagination(prev => ({ ...prev, page: totalPages }))}
                      className={`w-8 h-8 flex items-center justify-center rounded-lg border border-transparent font-medium text-[13px] transition-colors ${
                        pagination.page === totalPages ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {totalPages}
                    </button>
                  </>
                )}
              </>
            );
          })()}
          <button 
            onClick={() => setPagination(prev => ({ ...prev, page: Math.min(pagination.pages, prev.page + 1) }))}
            disabled={pagination.page === pagination.pages}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:text-gray-700 hover:border-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
        </>
      )}

      {/* Review & Approve Teacher Application Modal */}
      {showReviewModal && selectedApplication && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-8 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-primary to-primary-hover text-white">
              <div>
                <h3 className="text-lg font-bold">Teacher Onboarding Review</h3>
                <p className="text-xs text-white/80">Ref: {selectedApplication.appNo}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="text-white/80 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 max-h-[75vh] overflow-y-auto space-y-5">
              {/* Applicant Header */}
              <div className="flex items-center gap-4 p-4 rounded-xl bg-gray-50 border border-gray-100">
                {selectedApplication.profileImage ? (
                  <img
                    src={getAssetUrl(selectedApplication.profileImage)}
                    alt={selectedApplication.name}
                    className="w-16 h-16 rounded-full object-cover border-2 border-primary shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-primary text-white flex items-center justify-center text-xl font-bold shrink-0">
                    {selectedApplication.name?.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h4 className="text-base font-bold text-gray-800">{selectedApplication.name}</h4>
                  <p className="text-xs text-gray-500">{selectedApplication.email} • {selectedApplication.mobile}</p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    selectedApplication.status === 'Approved'
                      ? 'bg-emerald-50 text-emerald-700'
                      : selectedApplication.status === 'Rejected'
                      ? 'bg-red-50 text-red-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {selectedApplication.status}
                </span>
              </div>

              {/* Submitted Information */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs bg-white border border-gray-100 rounded-xl p-4">
                <div>
                  <span className="text-gray-400 block">Date of Birth</span>
                  <span className="font-semibold text-gray-800">
                    {selectedApplication.dateOfBirth ? formatDate(selectedApplication.dateOfBirth) : 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Gender</span>
                  <span className="font-semibold text-gray-800">{selectedApplication.gender || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-gray-400 block">Qualification</span>
                  <span className="font-semibold text-gray-800">{selectedApplication.qualification || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-gray-400 block">Experience</span>
                  <span className="font-semibold text-gray-800">{selectedApplication.experience || 'N/A'}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-gray-400 block">Address</span>
                  <span className="font-semibold text-gray-800">{selectedApplication.address || 'N/A'}</span>
                </div>
              </div>

              {selectedApplication.status === 'Pending' ? (
                <div className="space-y-4 border-t border-gray-100 pt-4">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Confirm Employment Assignment Before Approval
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Department</label>
                      <MultiSelect
                        options={departments.map((d) => d.name)}
                        value={reviewForm.department}
                        onChange={(val) => setReviewForm((prev) => ({ ...prev, department: val }))}
                        placeholder="Select Department(s)"
                        emptyText="No departments added in Academics yet"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Designation</label>
                      <MultiSelect
                        options={designations}
                        value={reviewForm.designation}
                        onChange={(val) => setReviewForm((prev) => ({ ...prev, designation: val }))}
                        placeholder={designations.length > 0 ? 'Select Designation(s)' : 'No designations added in Academics'}
                        emptyText="No designations added in Academics yet"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Date of Joining</label>
                      <input
                        type="date"
                        value={reviewForm.dateOfJoining}
                        onChange={(e) => setReviewForm((prev) => ({ ...prev, dateOfJoining: e.target.value }))}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-800"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Pay Scale / Grade (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. Level-10"
                        value={reviewForm.payScale}
                        onChange={(e) => setReviewForm((prev) => ({ ...prev, payScale: e.target.value }))}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-800"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Remarks (Optional)</label>
                      <input
                        type="text"
                        placeholder="Verification note or rejection reason"
                        value={reviewForm.remarks}
                        onChange={(e) => setReviewForm((prev) => ({ ...prev, remarks: e.target.value }))}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-800"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 text-xs space-y-2">
                  {selectedApplication.empId && (
                    <p>
                      <span className="text-gray-500">Assigned Employee ID:</span>{' '}
                      <span className="font-bold text-primary">{selectedApplication.empId}</span>
                    </p>
                  )}
                  {(selectedApplication.username || selectedApplication.defaultPassword) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="space-y-0.5">
                        <p>
                          <span className="text-gray-500">Login ID (Username):</span>{' '}
                          <span className="font-bold text-gray-800 font-mono">
                            {selectedApplication.username || selectedApplication.email}
                          </span>
                        </p>
                        <p>
                          <span className="text-gray-500">Default Password:</span>{' '}
                          <span className="font-bold text-primary font-mono">
                            {selectedApplication.defaultPassword || 'Teacher@123'}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const portalUrl = `${window.location.origin}/login`;
                          const creds = `Login Details for ${selectedApplication.name}\nUsername: ${selectedApplication.username || selectedApplication.email}\nPassword: ${selectedApplication.defaultPassword || 'Teacher@123'}\nPortal URL: ${portalUrl}`;
                          copyToClipboard(creds);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-primary text-white hover:bg-primary-hover text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Copy size={12} /> Copy Credentials
                      </button>
                    </div>
                  )}
                  <p>
                    <span className="text-gray-500">Department / Designation:</span>{' '}
                    <span className="font-semibold text-gray-800">
                      {selectedApplication.department} • {selectedApplication.designation || 'Faculty'}
                    </span>
                  </p>
                  {selectedApplication.remarks && (
                    <p>
                      <span className="text-gray-500">Remarks:</span>{' '}
                      <span className="text-gray-700">{selectedApplication.remarks}</span>
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-xs font-semibold hover:bg-gray-100"
              >
                Close
              </button>
              {selectedApplication.status === 'Pending' && (
                <>
                  <button
                    type="button"
                    disabled={reviewLoading}
                    onClick={handleRejectApplication}
                    className="px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <XCircle size={14} /> Reject
                  </button>
                  <button
                    type="button"
                    disabled={reviewLoading}
                    onClick={handleApproveApplication}
                    className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                  >
                    <CheckCircle size={14} />
                    {reviewLoading ? 'Processing...' : 'Approve & Add Teacher'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedTeacher && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100 bg-red-50">
              <AlertTriangle size={24} className="text-red-600" />
              <h3 className="text-lg font-bold text-gray-800">Delete Teacher</h3>
            </div>

            <div className="px-6 py-6">
              <p className="text-gray-600 text-sm">Are you sure you want to delete {selectedTeacher.name}? This action cannot be undone.</p>
            </div>

            <div className="flex gap-3 px-6 py-4 bg-gray-50 border-t border-gray-100">
              <button
                onClick={handleDeleteConfirm}
                className="flex-1 bg-red-500 text-white py-2 rounded-lg hover:bg-red-600 transition-colors font-medium text-sm"
              >
                Delete
              </button>
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Teacher Modal */}
      {showViewModal && selectedTeacher && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl my-8">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-primary to-primary-hover">
              <h3 className="text-lg font-bold text-white">Teacher Details</h3>
              <button 
                onClick={() => setShowViewModal(false)}
                className="text-white/80 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 max-h-[70vh] overflow-y-auto">
              {/* Basic Info Card */}
              <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl p-6 mb-6">
                <div className="flex items-center gap-4 mb-4">
                  {selectedTeacher.profileImage ? (
                    <img 
                      src={`${import.meta.env.VITE_API_URL?.replace('/api', '') || ''}${selectedTeacher.profileImage}`}
                      alt={selectedTeacher.name}
                      className="w-16 h-16 rounded-full object-cover border-2 border-primary"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-white text-2xl font-bold">
                      {selectedTeacher.name?.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h4 className="text-xl font-bold text-gray-800">{selectedTeacher.name}</h4>
                    <p className="text-sm text-gray-600">{selectedTeacher.designation}</p>
                  </div>
                  <div className="ml-auto">
                    <span className={`px-4 py-2 rounded-full text-xs font-bold tracking-wide inline-block ${getStatusColor(selectedTeacher.status)}`}>
                      {selectedTeacher.status}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-sm mt-4 sm:mt-0 pt-4 sm:pt-0 border-t border-primary/10 sm:border-none">
                  <div className="flex flex-col sm:flex-row sm:items-center">
                    <span className="text-gray-500 text-xs sm:text-sm">Employee ID:</span>
                    <span className="sm:ml-2 font-semibold text-primary break-all">{selectedTeacher.empId}</span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center">
                    <span className="text-gray-500 text-xs sm:text-sm">Department:</span>
                    <span className="sm:ml-2 font-semibold text-gray-800 break-words">{selectedTeacher.department}</span>
                  </div>
                </div>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Personal Information */}
                <div className="space-y-4">
                  <h5 className="text-sm font-bold text-gray-800 uppercase tracking-wide border-b pb-2">Personal Information</h5>
                  
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Email</label>
                    <p className="text-sm text-gray-800">{selectedTeacher.email}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Mobile</label>
                    <p className="text-sm text-gray-800">{selectedTeacher.mobile}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Date of Birth</label>
                    <p className="text-sm text-gray-800">{selectedTeacher.dateOfBirth ? formatDate(selectedTeacher.dateOfBirth) : 'N/A'}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Gender</label>
                    <p className="text-sm text-gray-800">{selectedTeacher.gender || 'N/A'}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Qualification</label>
                    <p className="text-sm text-gray-800">{selectedTeacher.qualification || 'N/A'}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Experience</label>
                    <p className="text-sm text-gray-800">{selectedTeacher.experience || 'N/A'}</p>
                  </div>
                </div>

                {/* Employment Information */}
                <div className="space-y-4">
                  <h5 className="text-sm font-bold text-gray-800 uppercase tracking-wide border-b pb-2">Employment Information</h5>
                  
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Department</label>
                    <p className="text-sm text-gray-800">{selectedTeacher.department}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Designation</label>
                    <p className="text-sm text-gray-800">{selectedTeacher.designation}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Date of Joining</label>
                    <p className="text-sm text-gray-800">{selectedTeacher.dateOfJoining ? formatDate(selectedTeacher.dateOfJoining) : 'N/A'}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Pay Scale / Grade</label>
                    <p className="text-sm text-gray-800">{selectedTeacher.payScale || 'N/A'}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Employment Status</label>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold tracking-wide inline-block ${getStatusColor(selectedTeacher.status)}`}>
                      {selectedTeacher.status}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Created On</label>
                    <p className="text-sm text-gray-800">{selectedTeacher.createdAt ? formatDate(selectedTeacher.createdAt) : 'N/A'}</p>
                  </div>
                </div>

              </div>

              {/* Login Credentials Section */}
              <div className="mt-6 p-6 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-100 rounded-xl">
                <div className="flex items-center gap-2 mb-4">
                  <Lock size={18} className="text-purple-600" />
                  <h4 className="text-[14px] font-bold text-gray-800">Login Credentials</h4>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                    <div>
                      <p className="text-[11px] text-gray-500 mb-1">Username</p>
                      <p className="text-[13px] font-semibold text-gray-800">{selectedTeacher.username || 'N/A'}</p>
                    </div>
                    <button
                      onClick={() => copyToClipboard(selectedTeacher.username)}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                      title="Copy username"
                    >
                      <Copy size={14} className="text-gray-600" />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                    <div>
                      <p className="text-[11px] text-gray-500 mb-1">Password</p>
                      <p className="text-[13px] font-semibold text-gray-800">{selectedTeacher.password || 'N/A'}</p>
                    </div>
                    <button
                      onClick={() => copyToClipboard(selectedTeacher.password)}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                      title="Copy password"
                    >
                      <Copy size={14} className="text-gray-600" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex gap-3 px-6 py-4 bg-gray-50 border-t border-gray-100">
              <button
                onClick={() => {
                  setShowViewModal(false);
                  handleEditClick(selectedTeacher);
                }}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors font-medium text-sm flex items-center gap-2"
              >
                <Edit size={14} />
                Edit Teacher
              </button>
              <button
                onClick={() => setShowViewModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Class Modal */}
      {showAssignModal && allocatingTeacher && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden font-['Inter']">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <BookOpen size={18} className="text-primary" />
                Assign Class
              </h2>
              <button 
                onClick={() => setShowAssignModal(false)}
                className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 p-1.5 rounded-lg transition-colors"
              >
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleAssignSubmit} className="p-5 space-y-4">
              <div className="bg-gray-50/50 p-3 rounded-lg border border-gray-100 mb-2">
                <p className="text-sm text-gray-600 font-medium">Teacher: <span className="text-primary font-bold">{allocatingTeacher.name}</span></p>
              </div>

              {teacherAllocations.length > 0 && (
                <div className="bg-emerald-50/50 border border-emerald-100 rounded-lg p-3">
                  <p className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider mb-2">
                    Currently Assigned Classes ({teacherAllocations.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {teacherAllocations.map((alloc) => (
                      <span
                        key={alloc._id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-emerald-200 text-[11px] font-semibold text-gray-700"
                      >
                        <span>{alloc.courseName} • Sem {alloc.semester} • {alloc.subjectName}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveTeacherAllocation(alloc._id)}
                          className="text-gray-400 hover:text-red-500 transition-colors"
                          title="Unassign"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Department / Course Type</label>
                <select 
                  value={assignFormData.department || ''}
                  onChange={(e) => setAssignFormData(prev => ({ 
                    ...prev, 
                    department: e.target.value, 
                    course: '', 
                    semester: '', 
                    subject: '' 
                  }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary appearance-none bg-white"
                >
                  <option value="">All Departments (Show All Branches)</option>
                  {departments.map(d => (
                    <option key={d._id || d.name} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Branch<span className="text-red-500">*</span>
                </label>
                <select 
                  value={assignFormData.course || ''}
                  onChange={(e) => {
                    const selectedId = e.target.value;
                    const crsObj = courses.find(c => c._id === selectedId);
                    setAssignFormData(prev => ({
                      ...prev,
                      course: selectedId,
                      department: crsObj?.department || prev.department,
                      semester: '',
                      subject: ''
                    }));
                  }}
                  required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary appearance-none bg-white"
                >
                  <option value="">Select Branch</option>
                  {courses
                    .filter(c => !assignFormData.department || c.department?.toLowerCase() === assignFormData.department?.toLowerCase())
                    .map(c => (
                      <option key={c._id} value={c._id}>
                        {c.name} {c.department ? `(${c.department})` : ''}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Semester<span className="text-red-500">*</span>
                </label>
                <select 
                  value={assignFormData.semester || ''}
                  onChange={(e) => setAssignFormData(prev => ({ ...prev, semester: e.target.value, subject: '' }))}
                  required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary appearance-none bg-white"
                >
                  <option value="">Select Semester</option>
                  {(() => {
                    const selectedCrs = courses.find(c => c._id === assignFormData.course);
                    const maxSems = selectedCrs?.totalSemesters || 8;
                    const semNumbers = Array.from(new Set([
                      ...semesters.map(s => Number(s.semesterNumber)).filter(n => !isNaN(n) && n > 0),
                      ...Array.from({ length: maxSems }, (_, i) => i + 1)
                    ])).sort((a, b) => a - b);

                    return semNumbers.map(num => (
                      <option key={num} value={num}>Semester {num}</option>
                    ));
                  })()}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Subject<span className="text-red-500">*</span>
                </label>
                <select 
                  value={assignFormData.subject || ''}
                  onChange={(e) => setAssignFormData(prev => ({ ...prev, subject: e.target.value }))}
                  required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary appearance-none bg-white"
                >
                  <option value="">Select Subject</option>
                  {(() => {
                    const selectedCrs = courses.find(c => c._id === assignFormData.course);
                    const selectedSem = assignFormData.semester ? parseInt(assignFormData.semester, 10) : null;

                    const filteredSubjects = subjects.filter(s => {
                      if (selectedCrs) {
                        const nameMatches = s.courseName?.toLowerCase() === selectedCrs.name?.toLowerCase();
                        if (!nameMatches && s.courseName) return false;
                      }
                      if (selectedSem !== null && !isNaN(selectedSem) && s.semester) {
                        if (s.semester !== selectedSem) return false;
                      }
                      return true;
                    });

                    return filteredSubjects.map(s => {
                      const alreadyAssigned = teacherAllocations.some(
                        a => String(a.course) === String(assignFormData.course) &&
                          Number(a.semester) === selectedSem &&
                          String(a.subject) === String(s._id)
                      );
                      return (
                        <option key={s._id} value={s._id} disabled={alreadyAssigned}>
                          {s.name} {s.code ? `(${s.code})` : ''} - Sem {s.semester}{alreadyAssigned ? ' (Already Assigned)' : ''}
                        </option>
                      );
                    });
                  })()}
                </select>
                {assignFormData.course && (() => {
                  const selectedCrs = courses.find(c => c._id === assignFormData.course);
                  const selectedSem = assignFormData.semester ? parseInt(assignFormData.semester, 10) : null;
                  const matchingCount = subjects.filter(s => {
                    if (selectedCrs && s.courseName && s.courseName.toLowerCase() !== selectedCrs.name.toLowerCase()) return false;
                    if (selectedSem !== null && s.semester && s.semester !== selectedSem) return false;
                    return true;
                  }).length;

                  if (matchingCount === 0 && subjects.length > 0) {
                    return (
                      <p className="text-[11px] text-amber-600 mt-1">
                        Notice: No subjects found specifically for {selectedCrs?.name} Sem {selectedSem || '...'}. You can add subjects in Academics &gt; Subjects.
                      </p>
                    );
                  }
                  return null;
                })()}
              </div>

              <div className="pt-3 flex justify-end gap-3 mt-4">
                <button 
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={assignLoading}
                  className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {assignLoading ? 'Assigning...' : 'Assign Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Teachers;
