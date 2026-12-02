import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Eye, EyeOff, Building2, Mail, Phone, Globe, MapPin,
  UserCheck, Shield, Award, BookOpen, Users, UserSquare2,
  Briefcase, Layers, Bed, BookMarked, Calendar, ExternalLink,
  CheckCircle2, Lock, Sparkles, RefreshCw, AlertCircle,
  Upload, Edit3, Save
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosInstance, { getAssetUrl } from '../utils/axiosInstance';

const TABS = [
  { id: 'college', label: 'College & Overview' },
  { id: 'academics', label: 'Campus Stats & Academics' },
  { id: 'account', label: 'Edit College & Profile' },
];

const INITIAL_COLLEGE_FORM = {
  collegeName: '',
  collegeCode: '',
  collegeType: 'Private',
  aicteCode: '',
  affiliationNumber: '',
  establishedYear: '',
  officialEmail: '',
  contactNumber: '',
  website: '',
  principalName: '',
  principalEmail: '',
  principalQualification: '',
  address: '',
  city: '',
  district: '',
  state: '',
  pinCode: '',
  lat: '',
  lng: '',
};

const COLLEGE_TYPES = ['Government', 'Private', 'Aided', 'PPP'];

const COLLEGE_FORM_SECTIONS = [
  {
    title: 'College Information',
    fields: [
      { name: 'collegeName', label: 'College Name', type: 'text', required: true },
      { name: 'collegeCode', label: 'College Code', type: 'text', required: true },
      { name: 'collegeType', label: 'College Type', type: 'select', options: COLLEGE_TYPES },
      { name: 'aicteCode', label: 'AICTE Code', type: 'text' },
      { name: 'affiliationNumber', label: 'Affiliation Number', type: 'text' },
      { name: 'establishedYear', label: 'Established Year', type: 'text', placeholder: 'e.g. 2005' },
    ],
  },
  {
    title: 'Official Contact & Web',
    fields: [
      { name: 'officialEmail', label: 'Official Email', type: 'email' },
      { name: 'contactNumber', label: 'Contact Number', type: 'text' },
      { name: 'website', label: 'Website URL', type: 'text', placeholder: 'https://...' },
    ],
  },
  {
    title: 'Principal Information',
    fields: [
      { name: 'principalName', label: 'Principal Name', type: 'text' },
      { name: 'principalEmail', label: 'Principal Email', type: 'email' },
      { name: 'principalQualification', label: 'Principal Qualification', type: 'text' },
    ],
  },
  {
    title: 'Campus Address & Geo-Location',
    fields: [
      { name: 'address', label: 'Street Address', type: 'text', fullWidth: true },
      { name: 'city', label: 'City', type: 'text' },
      { name: 'district', label: 'District', type: 'text' },
      { name: 'state', label: 'State', type: 'text' },
      { name: 'pinCode', label: 'PIN Code', type: 'text' },
      { name: 'lat', label: 'Latitude', type: 'text', placeholder: 'e.g. 26.8467' },
      { name: 'lng', label: 'Longitude', type: 'text', placeholder: 'e.g. 80.9462' },
    ],
  },
];

const MODULE_LABELS = {
  all: 'All Premium Modules',
  hostel: 'Hostel Management',
  mess: 'Mess Management',
  library: 'Library Management',
  complaints: 'Complaints & Discipline',
  security: 'Security & Gate Pass',
};

const formatDate = (value) => {
  if (!value) return 'Not available';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Not available'
    : date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const normalizeWebsiteUrl = (url) => {
  if (!url) return '';
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
};

const extractArray = (result) => {
  if (!result || result.status !== 'fulfilled') return [];
  const payload = result.value?.data;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const extractTotal = (result, fallback = 0) => {
  if (!result || result.status !== 'fulfilled') return fallback;
  const payload = result.value?.data;
  if (typeof payload?.total === 'number') return payload.total;
  if (Array.isArray(payload)) return payload.length;
  if (Array.isArray(payload?.data)) return payload.data.length;
  return fallback;
};

const InfoField = ({ label, value, href, isBadge = false, badgeClass = '' }) => (
  <div className="flex flex-col gap-0.5 py-2 border-b border-gray-100 last:border-b-0">
    <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{label}</span>
    {href && value ? (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[13.5px] font-semibold text-primary hover:underline inline-flex items-center gap-1 break-all"
      >
        {value}
        <ExternalLink size={12} className="shrink-0" />
      </a>
    ) : isBadge ? (
      <span className={`inline-flex items-center self-start px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold mt-0.5 ${badgeClass}`}>
        {value || 'Not set'}
      </span>
    ) : (
      <span className={`text-[13.5px] font-medium break-words ${value ? 'text-gray-800' : 'text-gray-400 italic'}`}>
        {value || 'Not provided'}
      </span>
    )}
  </div>
);

const PasswordInput = ({ label, placeholder, value, onChange, show, onToggle }) => (
  <>
    <label className="text-[13px] font-semibold text-gray-600">{label}</label>
    <div className="relative w-full">
      <input
        type={show ? 'text' : 'password'}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="w-full bg-white border border-gray-200 text-gray-700 py-2.5 px-4 rounded-lg text-[13px] font-medium focus:outline-none focus:ring-1 focus:ring-primary shadow-sm pr-10"
      />
      <button
        type="button"
        onClick={onToggle}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
      >
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  </>
);

const Profile = () => {
  const [activeTab, setActiveTab] = useState('college');
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [profileData, setProfileData] = useState(null);

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const storedAdminInfo = JSON.parse(localStorage.getItem('admin_info') || '{}');

  const [userName, setUserName] = useState(storedAdminInfo.name || 'Admin User');
  const [userEmail, setUserEmail] = useState(storedAdminInfo.email || storedAdminInfo.adminEmail || '');
  const [userMobile, setUserMobile] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  const [collegeForm, setCollegeForm] = useState(INITIAL_COLLEGE_FORM);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [isUpdatingCollege, setIsUpdatingCollege] = useState(false);
  const logoInputRef = useRef(null);

  const fetchProfileDetails = useCallback(async () => {
    setLoadingProfile(true);
    setFetchError('');
    try {
      const res = await axiosInstance.get('/college-admin/me');
      const data = { ...(res.data || {}) };

      // Fallback to direct endpoints if `/college-admin/me` doesn't return stats/academics yet
      if (!data.collegeStats || !data.collegeAcademics) {
        const [
          deptRes,
          courseRes,
          semRes,
          subRes,
          desRes,
          overviewRes,
          studentRes,
          teacherRes,
          employeeRes,
        ] = await Promise.allSettled([
          axiosInstance.get('/academics/departments'),
          axiosInstance.get('/academics/courses'),
          axiosInstance.get('/academics/semesters'),
          axiosInstance.get('/academics/subjects'),
          axiosInstance.get('/designations', { params: { limit: 500 } }),
          axiosInstance.get('/dashboard/overview'),
          axiosInstance.get('/students', { params: { limit: 1 } }),
          axiosInstance.get('/teachers', { params: { limit: 1 } }),
          axiosInstance.get('/employees', { params: { limit: 1 } }),
        ]);

        const departments = extractArray(deptRes);
        const courses = extractArray(courseRes);
        const semesters = extractArray(semRes).sort(
          (a, b) => Number(a.semesterNumber || 0) - Number(b.semesterNumber || 0)
        );
        const subjects = extractArray(subRes);
        const designations = extractArray(desRes);
        const overviewData =
          overviewRes.status === 'fulfilled' ? overviewRes.value?.data || {} : {};

        data.collegeAcademics = data.collegeAcademics || {
          departments,
          courses,
          semesters,
          subjects,
          designations,
        };

        data.collegeStats = data.collegeStats || {
          totalStudents: overviewData.totalStudents ?? extractTotal(studentRes),
          totalTeachers: extractTotal(teacherRes, overviewData.facultyCount ?? 0),
          totalEmployees: overviewData.totalEmployees ?? extractTotal(employeeRes),
          totalHostelRooms: overviewData.totalHostelRooms ?? 0,
          totalLibraryBooks: overviewData.totalLibraryBooks ?? 0,
          totalCourses: departments.length,
          totalBranches: courses.length,
          totalSemesters: semesters.length,
          totalSubjects: subjects.length,
          totalDesignations: designations.length,
        };
      }

      setProfileData(data);
      setUserName(data.name || storedAdminInfo.name || 'Admin User');
      setUserEmail(data.email || storedAdminInfo.email || storedAdminInfo.adminEmail || '');
      setUserMobile(data.mobile || data.collegeDetails?.adminMobile || '');

      const c = data.collegeDetails || {};
      setCollegeForm({
        collegeName: c.collegeName || data.collegeName || storedAdminInfo.collegeName || '',
        collegeCode: c.collegeCode || '',
        collegeType: c.collegeType || 'Private',
        aicteCode: c.aicteCode || '',
        affiliationNumber: c.affiliationNumber || '',
        establishedYear: c.establishedYear || '',
        officialEmail: c.officialEmail || '',
        contactNumber: c.contactNumber || '',
        website: c.website || '',
        principalName: c.principalName || '',
        principalEmail: c.principalEmail || '',
        principalQualification: c.principalQualification || '',
        address: c.address || '',
        city: c.city || '',
        district: c.district || '',
        state: c.state || '',
        pinCode: c.pinCode || '',
        lat: c.location?.lat != null ? String(c.location.lat) : '',
        lng: c.location?.lng != null ? String(c.location.lng) : '',
      });
      setLogoFile(null);
      setLogoPreview(c.collegeLogo ? getAssetUrl(c.collegeLogo) : '');

      // Keep localStorage synced so Header displays updated name/collegeName/collegeLogo/profilePhoto
      const currentLocal = JSON.parse(localStorage.getItem('admin_info') || '{}');
      const nextLogo = c.collegeLogo || data.collegeLogo || currentLocal.collegeLogo || '';
      const nextPhoto = data.profilePhoto || currentLocal.profilePhoto || '';
      const nextCollegeName = c.collegeName || data.collegeName || currentLocal.collegeName || '';
      const nextName = data.name || currentLocal.name || '';
      if (
        currentLocal.collegeLogo !== nextLogo ||
        currentLocal.profilePhoto !== nextPhoto ||
        currentLocal.collegeName !== nextCollegeName ||
        currentLocal.name !== nextName
      ) {
        localStorage.setItem(
          'admin_info',
          JSON.stringify({
            ...currentLocal,
            name: nextName,
            collegeName: nextCollegeName,
            collegeLogo: nextLogo,
            profilePhoto: nextPhoto,
          })
        );
        window.dispatchEvent(new Event('storage'));
      }
    } catch (error) {
      console.error('Failed to fetch full profile:', error);
      setFetchError(error.response?.data?.message || 'Unable to load complete college details right now.');
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    fetchProfileDetails();
  }, [fetchProfileDetails]);

  const roleRaw = profileData?.role || storedAdminInfo.role || 'college_admin';
  const designationRaw = profileData?.designation || storedAdminInfo.designation;
  const roleName =
    designationRaw === 'HOD'
      ? 'HOD'
      : roleRaw === 'college_admin'
      ? 'College Admin'
      : roleRaw;

  const college = profileData?.collegeDetails || {};
  const stats = profileData?.collegeStats || {};
  const academics = profileData?.collegeAcademics || {};

  const collegeLogoUrl = college.collegeLogo ? getAssetUrl(college.collegeLogo) : '';
  const userPhotoUrl = profileData?.profilePhoto ? getAssetUrl(profileData.profilePhoto) : '';
  const avatarFallback = `https://ui-avatars.com/api/?name=${encodeURIComponent(userName)}&background=022A36&color=fff&size=200`;

  const hasGeoLocation =
    college.location &&
    college.location.lat !== null &&
    college.location.lat !== undefined &&
    college.location.lng !== null &&
    college.location.lng !== undefined &&
    college.location.lat !== '' &&
    college.location.lng !== '';

  const googleMapsUrl = hasGeoLocation
    ? `https://www.google.com/maps?q=${college.location.lat},${college.location.lng}`
    : '';

  const fullAddress = [
    college.address,
    college.city,
    college.district,
    college.state,
    college.pinCode ? `PIN: ${college.pinCode}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const handleProfileUpdate = async () => {
    if (!userName.trim() || !userEmail.trim()) {
      toast.error('Name and Email are required');
      return;
    }
    try {
      setIsUpdatingProfile(true);
      const res = await axiosInstance.put('/college-admin/profile', {
        name: userName.trim(),
        email: userEmail.trim(),
        mobile: userMobile.trim(),
      });

      const currentLocal = JSON.parse(localStorage.getItem('admin_info') || '{}');
      const updatedInfo = { ...currentLocal, name: res.data.user.name };
      if (currentLocal.role === 'college_admin') {
        updatedInfo.adminEmail = res.data.user.email;
      } else {
        updatedInfo.email = res.data.user.email;
      }
      localStorage.setItem('admin_info', JSON.stringify(updatedInfo));

      toast.success('Profile details updated successfully!');
      window.dispatchEvent(new Event('storage'));
      fetchProfileDetails();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleCollegeInputChange = (field, value) => {
    setCollegeForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Logo size must be under 10MB');
      return;
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleCollegeUpdate = async (e) => {
    e.preventDefault();
    if (!collegeForm.collegeName.trim() || !collegeForm.collegeCode.trim()) {
      toast.error('College Name and College Code are required');
      return;
    }

    try {
      setIsUpdatingCollege(true);
      const submitData = new FormData();
      Object.entries(collegeForm).forEach(([key, val]) => {
        submitData.append(key, val ?? '');
      });
      if (logoFile) {
        submitData.append('collegeLogo', logoFile);
      }

      const res = await axiosInstance.put('/college-admin/profile', submitData);

      const currentLocal = JSON.parse(localStorage.getItem('admin_info') || '{}');
      const updatedInfo = {
        ...currentLocal,
        collegeName: res.data?.collegeDetails?.collegeName || collegeForm.collegeName.trim(),
        collegeLogo: res.data?.collegeDetails?.collegeLogo ?? currentLocal.collegeLogo ?? '',
      };
      localStorage.setItem('admin_info', JSON.stringify(updatedInfo));

      toast.success('College details updated successfully!');
      window.dispatchEvent(new Event('storage'));
      fetchProfileDetails();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update college details');
    } finally {
      setIsUpdatingCollege(false);
    }
  };

  const handlePasswordUpdate = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('Please fill in all password fields');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    try {
      setIsUpdatingPassword(true);
      await axiosInstance.put('/college-admin/profile', {
        currentPassword,
        newPassword,
      });
      toast.success('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update password');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  if (loadingProfile && !profileData) {
    return (
      <div className="space-y-6 animate-pulse font-['Inter']">
        <div className="h-44 bg-white rounded-2xl border border-gray-100 p-6" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-64 bg-white rounded-2xl border border-gray-100" />
          <div className="h-64 bg-white rounded-2xl border border-gray-100" />
          <div className="h-64 bg-white rounded-2xl border border-gray-100" />
        </div>
      </div>
    );
  }

  const statCards = [
    { label: 'Total Students', value: stats.totalStudents ?? 0, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Total Teachers', value: stats.totalTeachers ?? 0, icon: UserSquare2, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Total Employees', value: stats.totalEmployees ?? 0, icon: Briefcase, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Courses (Depts)', value: stats.totalCourses ?? 0, icon: Layers, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Branches', value: stats.totalBranches ?? 0, icon: BookOpen, color: 'text-teal-600', bg: 'bg-teal-50' },
    { label: 'Subjects', value: stats.totalSubjects ?? 0, icon: BookMarked, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: 'Semesters', value: stats.totalSemesters ?? 0, icon: Calendar, color: 'text-cyan-600', bg: 'bg-cyan-50' },
    { label: 'Designations', value: stats.totalDesignations ?? 0, icon: Award, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Hostel Rooms', value: stats.totalHostelRooms ?? 0, icon: Bed, color: 'text-rose-600', bg: 'bg-rose-50' },
    { label: 'Library Books', value: stats.totalLibraryBooks ?? 0, icon: BookOpen, color: 'text-sky-600', bg: 'bg-sky-50' },
  ];

  const unlockedList = profileData?.unlockedModules || college.unlockedModules || [];
  const isPremium = Boolean(profileData?.isPremiumUnlocked || college.isPremiumUnlocked);

  return (
    <div className="space-y-6 font-['Inter']">
      {fetchError && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-amber-800 text-[13px]">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{fetchError}</span>
          </div>
          <button
            type="button"
            onClick={fetchProfileDetails}
            className="px-3 py-1 bg-white border border-amber-300 rounded-lg text-[12px] font-semibold hover:bg-amber-100 transition-colors inline-flex items-center gap-1"
          >
            <RefreshCw size={12} /> Retry
          </button>
        </div>
      )}

      {/* Hero College + Admin Header */}
      <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 overflow-hidden">
        <div className="h-20 bg-gradient-to-r from-sidebar via-primary to-primary-hover relative">
          <div className="absolute top-3.5 right-5 flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-bold tracking-wide ${
                college.isActive !== false
                  ? 'bg-emerald-400/20 text-white border border-white/30'
                  : 'bg-red-500/30 text-white border border-red-200/40'
              }`}
            >
              {college.isActive !== false ? 'Active Campus' : 'Inactive Campus'}
            </span>
            {college.collegeType && (
              <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-white/15 text-white border border-white/25">
                {college.collegeType}
              </span>
            )}
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-4 pb-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
              <div className="-mt-12 sm:-mt-14 w-24 h-24 rounded-2xl border-4 border-white shadow-lg bg-white overflow-hidden flex items-center justify-center shrink-0">
                <img
                  src={
                    roleRaw === 'college_admin'
                      ? (collegeLogoUrl || userPhotoUrl || avatarFallback)
                      : (userPhotoUrl || collegeLogoUrl || avatarFallback)
                  }
                  alt={roleRaw === 'college_admin' ? (college.collegeName || userName) : userName}
                  className={`w-full h-full ${
                    roleRaw !== 'college_admin' && userPhotoUrl ? 'object-cover' : 'object-contain p-1'
                  }`}
                  onError={(e) => {
                    e.currentTarget.src = avatarFallback;
                  }}
                />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-[20px] sm:text-[22px] font-extrabold text-sidebar font-['Outfit'] leading-tight">
                    {college.collegeName || profileData?.collegeName || storedAdminInfo.collegeName || 'DigiCampusPro'}
                  </h1>
                  {college.collegeCode && (
                    <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-primary border border-emerald-200 text-[11.5px] font-bold shrink-0">
                      Code: {college.collegeCode}
                    </span>
                  )}
                </div>
                <div className="text-[13px] text-gray-500 mt-1.5 flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-gray-800">{userName}</span>
                  <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[11.5px] font-semibold">
                    {roleName}
                  </span>
                  {(profileData?.department || storedAdminInfo.department) && (
                    <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 text-[11.5px] font-medium">
                      {profileData?.department || storedAdminInfo.department}
                    </span>
                  )}
                  {(profileData?.username || storedAdminInfo.username) && (
                    <span className="text-gray-500 text-[12px] font-medium">
                      @{profileData?.username || storedAdminInfo.username}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {college.website && (
                <a
                  href={normalizeWebsiteUrl(college.website)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-[12.5px] font-semibold text-gray-700 hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
                >
                  <Globe size={14} className="text-primary" /> Website
                </a>
              )}
              {googleMapsUrl && (
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-[12.5px] font-semibold text-gray-700 hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
                >
                  <MapPin size={14} className="text-primary" /> View on Map
                </a>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('account')}
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-[12.5px] font-semibold transition-colors inline-flex items-center gap-1.5 shadow-sm"
              >
                <Edit3 size={14} /> {roleRaw === 'college_admin' ? 'Edit College & Profile' : 'Edit Profile'}
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap gap-2 mt-6 pt-4 border-t border-gray-100">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-[13px] font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* TAB 1: COLLEGE & OVERVIEW */}
      {activeTab === 'college' && (
        <div className="space-y-6">
          {/* Quick Campus Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {statCards.slice(0, 5).map((item) => (
              <div
                key={item.label}
                className="bg-white rounded-2xl p-4 border border-gray-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)] flex items-center gap-3"
              >
                <div className={`w-10 h-10 rounded-xl ${item.bg} flex items-center justify-center shrink-0`}>
                  <item.icon size={18} className={item.color} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-gray-400 truncate">{item.label}</p>
                  <p className="text-[20px] font-bold text-gray-800 leading-tight">{item.value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* 3-Column Detailed Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* College Information */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)] p-6">
              <h3 className="text-[15px] font-bold text-sidebar flex items-center gap-2 mb-4">
                <Building2 size={17} className="text-primary" /> College Information
              </h3>
              <div>
                <InfoField label="College Name" value={college.collegeName || profileData?.collegeName} />
                <InfoField label="College Code" value={college.collegeCode} />
                <InfoField label="College Type" value={college.collegeType} />
                <InfoField label="AICTE Code" value={college.aicteCode} />
                <InfoField label="Affiliation Number" value={college.affiliationNumber} />
                <InfoField label="Established Year" value={college.establishedYear} />
                <InfoField label="Registered On" value={formatDate(college.createdAt)} />
              </div>
            </div>

            {/* Official Contact & Principal Details */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)] p-6 space-y-6">
              <div>
                <h3 className="text-[15px] font-bold text-sidebar flex items-center gap-2 mb-4">
                  <Phone size={17} className="text-primary" /> Official Contact Details
                </h3>
                <div>
                  <InfoField
                    label="Official Email"
                    value={college.officialEmail}
                    href={college.officialEmail ? `mailto:${college.officialEmail}` : ''}
                  />
                  <InfoField
                    label="Contact Number"
                    value={college.contactNumber}
                    href={college.contactNumber ? `tel:${college.contactNumber}` : ''}
                  />
                  <InfoField
                    label="College Website"
                    value={college.website}
                    href={normalizeWebsiteUrl(college.website)}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-gray-100">
                <h3 className="text-[15px] font-bold text-sidebar flex items-center gap-2 mb-4">
                  <UserCheck size={17} className="text-primary" /> Principal Details
                </h3>
                <div>
                  <InfoField label="Principal Name" value={college.principalName} />
                  <InfoField
                    label="Principal Email"
                    value={college.principalEmail}
                    href={college.principalEmail ? `mailto:${college.principalEmail}` : ''}
                  />
                  <InfoField label="Qualification" value={college.principalQualification} />
                </div>
              </div>
            </div>

            {/* Address, Location & Account Details */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)] p-6 space-y-6">
              <div>
                <h3 className="text-[15px] font-bold text-sidebar flex items-center gap-2 mb-4">
                  <MapPin size={17} className="text-primary" /> Campus Address &amp; Location
                </h3>
                <div>
                  <InfoField label="Full Address" value={fullAddress} />
                  <InfoField label="City / District" value={[college.city, college.district].filter(Boolean).join(', ')} />
                  <InfoField label="State / PIN Code" value={[college.state, college.pinCode].filter(Boolean).join(' - ')} />
                  <InfoField
                    label="GPS Coordinates"
                    value={hasGeoLocation ? `${college.location.lat}, ${college.location.lng}` : ''}
                    href={googleMapsUrl}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-gray-100">
                <h3 className="text-[15px] font-bold text-sidebar flex items-center gap-2 mb-4">
                  <Shield size={17} className="text-primary" /> Logged-In Account &amp; College Admin
                </h3>
                <div>
                  <InfoField label="Your Name" value={profileData?.name || userName} />
                  <InfoField label="Your Email" value={profileData?.email || userEmail} />
                  <InfoField label="Your Mobile" value={profileData?.mobile || userMobile} />
                  <InfoField label="Username" value={profileData?.username || storedAdminInfo.username} />
                  <InfoField label="College Admin" value={college.adminName} />
                  <InfoField label="Admin Contact Email" value={college.adminEmail} />
                  <InfoField label="Admin Mobile" value={college.adminMobile} />
                  {profileData?.empId && <InfoField label="Employee ID" value={profileData.empId} />}
                  {profileData?.qualification && <InfoField label="Qualification" value={profileData.qualification} />}
                  {profileData?.experience && <InfoField label="Experience" value={profileData.experience} />}
                </div>
              </div>
            </div>
          </div>

          {/* Premium License & Unlocked Modules */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Sparkles size={18} className="text-primary" />
                <h3 className="text-[15px] font-bold text-sidebar">Campus Plan &amp; Unlocked Modules</h3>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1.5 ${
                  isPremium
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                {isPremium ? <CheckCircle2 size={13} /> : <Lock size={13} />}
                {isPremium ? 'Premium Unlocked' : 'Standard Core Features'}
              </span>
            </div>

            {unlockedList.length === 0 ? (
              <p className="text-[13px] text-gray-500">
                Core Features (Students, Teachers, Admissions, Academics, Assignments, Notices, Reports &amp; Administration) are active.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {unlockedList.map((mod) => (
                  <span
                    key={mod}
                    className="px-3 py-1.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-primary text-[12px] font-semibold inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 size={13} />
                    {MODULE_LABELS[mod] || mod}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CAMPUS STATS & ACADEMICS */}
      {activeTab === 'academics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {statCards.map((item) => (
              <div
                key={item.label}
                className="bg-white rounded-2xl p-4 border border-gray-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)] flex items-center gap-3"
              >
                <div className={`w-10 h-10 rounded-xl ${item.bg} flex items-center justify-center shrink-0`}>
                  <item.icon size={18} className={item.color} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-gray-400 truncate">{item.label}</p>
                  <p className="text-[20px] font-bold text-gray-800 leading-tight">{item.value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[
              {
                key: 'departments',
                title: 'Courses (Departments)',
                empty: 'No courses added yet.',
                render: (d) => (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-gray-800">{d.name}</span>
                    <span className="text-[11.5px] text-gray-500">Faculty: {d.totalFaculty ?? 0}</span>
                  </div>
                ),
              },
              {
                key: 'courses',
                title: 'Branches',
                empty: 'No branches added yet.',
                render: (c) => (
                  <div>
                    <div className="text-[13px] font-semibold text-gray-800">{c.name}</div>
                    <div className="text-[11.5px] text-gray-500 mt-0.5">
                      Code: {c.code} | Course: {c.department} | Duration: {c.duration} | Semesters: {c.totalSemesters}
                    </div>
                  </div>
                ),
              },
              {
                key: 'semesters',
                title: 'Semesters',
                empty: 'No semesters configured yet.',
                render: (s) => (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-gray-800">Semester {s.semesterNumber}</span>
                    <span className="text-[11.5px] text-gray-500">Start: {formatDate(s.startDate)}</span>
                  </div>
                ),
              },
              {
                key: 'subjects',
                title: 'Subjects',
                empty: 'No subjects added yet.',
                render: (sub) => (
                  <div>
                    <div className="text-[13px] font-semibold text-gray-800">{sub.name}</div>
                    <div className="text-[11.5px] text-gray-500 mt-0.5">
                      Code: {sub.code} | Sem {sub.semester} | {sub.department} - {sub.courseName} | Credits: {sub.credits ?? 0}
                    </div>
                  </div>
                ),
              },
            ].map((section) => {
              const items = academics[section.key] || [];
              return (
                <div
                  key={section.key}
                  className="bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)] overflow-hidden flex flex-col"
                >
                  <div className="px-5 py-3.5 bg-gray-50/80 border-b border-gray-100 flex items-center justify-between">
                    <h4 className="text-[14px] font-bold text-sidebar">{section.title}</h4>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-gray-200 text-gray-600">
                      {items.length} total
                    </span>
                  </div>
                  <div className="p-4 flex flex-col gap-2.5 max-h-72 overflow-y-auto custom-scrollbar">
                    {items.length === 0 ? (
                      <p className="text-[12.5px] text-gray-400 italic text-center py-6">{section.empty}</p>
                    ) : (
                      items.map((item) => (
                        <div
                          key={item._id}
                          className="p-3 rounded-xl border border-gray-100 bg-gray-50/40 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">{section.render(item)}</div>
                          {item.masterId && (
                            <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-primary border border-emerald-200">
                              Master Synced
                            </span>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}

            {/* Designations */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)] overflow-hidden">
              <div className="px-5 py-3.5 bg-gray-50/80 border-b border-gray-100 flex items-center justify-between">
                <h4 className="text-[14px] font-bold text-sidebar">Designations</h4>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-gray-200 text-gray-600">
                  {(academics.designations || []).length} total
                </span>
              </div>
              <div className="p-4 flex flex-wrap gap-2.5">
                {(academics.designations || []).length === 0 ? (
                  <p className="text-[12.5px] text-gray-400 italic text-center py-6 w-full">No designations configured yet.</p>
                ) : (
                  academics.designations.map((des) => (
                    <div
                      key={des._id}
                      className="px-3 py-2 rounded-xl border border-gray-200 bg-gray-50/70 text-[12.5px] flex items-center gap-2"
                    >
                      <span className="font-semibold text-gray-800">{des.name}</span>
                      {des.level != null && <span className="text-[11px] text-gray-500">Lv.{des.level}</span>}
                      {des.masterId && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-50 text-primary border border-emerald-200">
                          Master
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: EDIT COLLEGE & PROFILE */}
      {activeTab === 'account' && (
        <div className="space-y-6">
          {roleRaw === 'college_admin' && (
            <form
              onSubmit={handleCollegeUpdate}
              className="bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 p-6 sm:p-8 space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-5">
                <div>
                  <h3 className="text-[16px] font-bold text-sidebar flex items-center gap-2">
                    <Building2 size={18} className="text-primary" /> Edit College Profile &amp; Branding
                  </h3>
                  <p className="text-[12.5px] text-gray-500 mt-0.5">
                    Update your college logo, official contact details, principal info, and campus address.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={isUpdatingCollege}
                  className="bg-primary hover:bg-primary-hover text-white px-5 py-2.5 rounded-xl text-[13px] font-semibold transition-colors shadow-sm disabled:opacity-50 inline-flex items-center gap-2"
                >
                  <Save size={15} />
                  {isUpdatingCollege ? 'Saving College Info...' : 'Save College Details'}
                </button>
              </div>

              {/* College Logo Upload */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-4 rounded-xl bg-gray-50/70 border border-gray-100">
                <div className="w-20 h-20 rounded-xl bg-white border border-gray-200 overflow-hidden flex items-center justify-center shrink-0 p-1">
                  <img
                    src={logoPreview || avatarFallback}
                    alt="College Logo"
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      e.currentTarget.src = avatarFallback;
                    }}
                  />
                </div>
                <div className="flex-1">
                  <p className="text-[13px] font-bold text-gray-800">College Logo</p>
                  <p className="text-[12px] text-gray-500 mt-0.5 mb-2.5">
                    PNG, JPG or WEBP image (max 10MB).
                  </p>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="px-3.5 py-1.5 rounded-lg bg-white border border-gray-200 hover:bg-gray-100 text-[12.5px] font-semibold text-gray-700 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Upload size={14} className="text-primary" />
                    {logoFile ? logoFile.name : 'Choose New Logo'}
                  </button>
                </div>
              </div>

              {/* Dynamic College Field Sections */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {COLLEGE_FORM_SECTIONS.map((section) => (
                  <div key={section.title} className="p-5 rounded-xl border border-gray-100 bg-gray-50/30 space-y-4">
                    <h4 className="text-[14px] font-bold text-sidebar">{section.title}</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {section.fields.map((field) => (
                        <div key={field.name} className={field.fullWidth ? 'sm:col-span-2' : ''}>
                          <label className="block text-[12px] font-semibold text-gray-600 mb-1.5">
                            {field.label}
                            {field.required && <span className="text-red-500 ml-0.5">*</span>}
                          </label>
                          {field.type === 'select' ? (
                            <select
                              value={collegeForm[field.name]}
                              onChange={(e) => handleCollegeInputChange(field.name, e.target.value)}
                              className="w-full bg-white border border-gray-200 text-gray-700 py-2.5 px-3.5 rounded-lg text-[13px] font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                            >
                              {field.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type={field.type}
                              placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                              required={field.required}
                              value={collegeForm[field.name]}
                              onChange={(e) => handleCollegeInputChange(field.name, e.target.value)}
                              className="w-full bg-white border border-gray-200 text-gray-700 py-2.5 px-3.5 rounded-lg text-[13px] font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Basic Profile Details */}
            <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 p-6 sm:p-8">
              <h3 className="text-[16px] font-bold text-sidebar mb-6">My Account Details</h3>

              <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] items-center gap-y-5 gap-x-5">
                <label className="text-[13px] font-semibold text-gray-600">Full Name</label>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full bg-white border border-gray-200 text-gray-700 py-2.5 px-4 rounded-lg text-[13px] font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                />

                <label className="text-[13px] font-semibold text-gray-600">Email</label>
                <input
                  type="email"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  className="w-full bg-white border border-gray-200 text-gray-700 py-2.5 px-4 rounded-lg text-[13px] font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                />

                <label className="text-[13px] font-semibold text-gray-600">Mobile Number</label>
                <input
                  type="text"
                  placeholder="Enter mobile number"
                  value={userMobile}
                  onChange={(e) => setUserMobile(e.target.value)}
                  className="w-full bg-white border border-gray-200 text-gray-700 py-2.5 px-4 rounded-lg text-[13px] font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                />

                <label className="text-[13px] font-semibold text-gray-600">Username</label>
                <input
                  type="text"
                  value={profileData?.username || storedAdminInfo.username || ''}
                  readOnly
                  className="w-full bg-gray-50 border border-gray-200 text-gray-500 py-2.5 px-4 rounded-lg text-[13px] font-medium focus:outline-none cursor-not-allowed"
                />

                <label className="text-[13px] font-semibold text-gray-600">Role &amp; Access</label>
                <input
                  type="text"
                  value={roleName}
                  readOnly
                  className="w-full bg-gray-50 border border-gray-200 text-gray-500 py-2.5 px-4 rounded-lg text-[13px] font-medium focus:outline-none cursor-not-allowed"
                />

                <div className="sm:col-start-2 mt-2">
                  <button
                    type="button"
                    onClick={handleProfileUpdate}
                    disabled={isUpdatingProfile}
                    className="bg-primary hover:bg-primary-hover text-white px-6 py-2.5 rounded-lg text-[13px] font-semibold transition-colors shadow-sm disabled:opacity-50"
                  >
                    {isUpdatingProfile ? 'Saving...' : 'Save Account Details'}
                  </button>
                </div>
              </div>
            </div>

            {/* Change Password */}
            <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 p-6 sm:p-8">
              <h3 className="text-[16px] font-bold text-sidebar mb-6">Change Password</h3>

              <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] items-center gap-y-5 gap-x-5">
                <PasswordInput
                  label="Current Password"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  show={showCurrentPassword}
                  onToggle={() => setShowCurrentPassword((s) => !s)}
                />

                <PasswordInput
                  label="New Password"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  show={showNewPassword}
                  onToggle={() => setShowNewPassword((s) => !s)}
                />

                <PasswordInput
                  label="Confirm Password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  show={showConfirmPassword}
                  onToggle={() => setShowConfirmPassword((s) => !s)}
                />

                <div className="sm:col-start-2 mt-2">
                  <button
                    type="button"
                    onClick={handlePasswordUpdate}
                    disabled={isUpdatingPassword}
                    className="bg-primary hover:bg-primary-hover text-white px-6 py-2.5 rounded-lg text-[13px] font-semibold transition-colors shadow-sm disabled:opacity-50"
                  >
                    {isUpdatingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
