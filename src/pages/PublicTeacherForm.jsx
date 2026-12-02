import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import axios from 'axios';
import {
  User, CheckCircle, UploadCloud, Building2, Briefcase,
  Award, Calendar, Mail, Phone, MapPin, Copy, Check, AlertCircle
} from 'lucide-react';
import { getAssetUrl } from '../utils/axiosInstance';
import MultiSelect from '../components/MultiSelect';

const INITIAL_FORM = {
  name: '',
  email: '',
  mobile: '',
  dateOfBirth: '',
  gender: 'Male',
  department: '',
  designation: '',
  qualification: '',
  experience: '',
  address: '',
};

const PublicTeacherForm = () => {
  const { collegeId } = useParams();
  const [formOptions, setFormOptions] = useState({
    collegeName: '',
    collegeLogo: '',
    departments: [],
    designations: [],
  });
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [invalidCollege, setInvalidCollege] = useState(false);

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedAppNo, setSubmittedAppNo] = useState('');
  const [submittedCredentials, setSubmittedCredentials] = useState({ username: '', email: '', password: '' });
  const [copiedRef, setCopiedRef] = useState(false);
  const [copiedCreds, setCopiedCreds] = useState(false);

  useEffect(() => {
    if (!collegeId) {
      setInvalidCollege(true);
      setOptionsLoading(false);
      return;
    }

    setOptionsLoading(true);
    axios
      .get(`${import.meta.env.VITE_API_URL}/teachers/public/${collegeId}/form-options`)
      .then((res) => {
        const data = res.data || {};
        setFormOptions({
          collegeName: data.collegeName || 'DigiCampusPro College',
          collegeLogo: data.collegeLogo || '',
          departments: Array.isArray(data.departments) ? data.departments : [],
          designations: Array.isArray(data.designations) ? data.designations : [],
        });
        setInvalidCollege(false);
      })
      .catch(() => {
        setInvalidCollege(true);
      })
      .finally(() => {
        setOptionsLoading(false);
      });
  }, [collegeId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload a valid image file (JPG, PNG)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be under 5MB');
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!collegeId || invalidCollege) {
      toast.error('Invalid college link.');
      return;
    }
    if (!formData.department || !String(formData.department).trim()) {
      toast.error('Please select at least one department');
      return;
    }
    if (formOptions.designations.length > 0 && (!formData.designation || !String(formData.designation).trim())) {
      toast.error('Please select at least one designation');
      return;
    }

    try {
      setSubmitting(true);
      const submitData = new FormData();
      Object.entries(formData).forEach(([key, val]) => {
        submitData.append(key, val ?? '');
      });
      if (photoFile) {
        submitData.append('profileImage', photoFile);
      }

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/teachers/public/${collegeId}`,
        submitData
      );

      setSubmittedAppNo(res.data?.appNo || 'SUBMITTED');
      setSubmittedCredentials({
        username: res.data?.credentials?.username || res.data?.data?.username || '',
        email: res.data?.credentials?.email || formData.email,
        password: res.data?.credentials?.password || 'Teacher@123'
      });
      toast.success('Teacher registration submitted successfully!');
    } catch (error) {
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Failed to submit registration');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyRef = () => {
    if (!submittedAppNo) return;
    navigator.clipboard?.writeText(submittedAppNo);
    setCopiedRef(true);
    toast.success('Reference number copied!');
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const handleCopyCredentials = () => {
    const loginLink = `${window.location.origin}/login`;
    const message = `👨‍🏫 Faculty Portal Registration Credentials (${formOptions.collegeName})

Reference No: ${submittedAppNo}
Login ID (Username): ${submittedCredentials.username || submittedCredentials.email}
Login Email: ${submittedCredentials.email}
Default Password: ${submittedCredentials.password}
Portal Link: ${loginLink}

Note: Your account will become active after College Admin approval.`;

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(message).then(() => {
        setCopiedCreds(true);
        toast.success('Credentials (ID & Password) copied!');
        setTimeout(() => setCopiedCreds(false), 2000);
      });
    } else {
      const el = document.createElement('textarea');
      el.value = message;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedCreds(true);
      toast.success('Credentials (ID & Password) copied!');
      setTimeout(() => setCopiedCreds(false), 2000);
    }
  };

  if (optionsLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 font-['Inter']">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 max-w-md w-full text-center space-y-3 animate-pulse">
          <div className="w-16 h-16 rounded-2xl bg-gray-100 mx-auto" />
          <div className="h-5 bg-gray-100 rounded w-3/4 mx-auto" />
          <div className="h-4 bg-gray-100 rounded w-1/2 mx-auto" />
        </div>
      </div>
    );
  }

  if (invalidCollege) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 font-['Inter']">
        <div className="bg-white rounded-2xl shadow-lg border border-red-100 p-8 max-w-md w-full text-center space-y-3">
          <AlertCircle size={44} className="text-red-500 mx-auto" />
          <h2 className="text-lg font-bold text-gray-800">Invalid Registration Link</h2>
          <p className="text-sm text-gray-500">
            This teacher registration link is invalid or the college is currently inactive. Please request a fresh link from the college administration.
          </p>
        </div>
      </div>
    );
  }

  if (submittedAppNo) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 font-['Inter']">
        <div className="bg-white rounded-3xl shadow-xl border border-emerald-100 p-8 sm:p-10 max-w-lg w-full text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle size={36} />
          </div>
          <div>
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-primary text-[11px] font-bold uppercase tracking-wider">
              Registration Received
            </span>
            <h2 className="text-2xl font-extrabold text-gray-900 mt-3 font-['Outfit']">
              Thank You, {formData.name}!
            </h2>
            <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">
              Your faculty onboarding details have been submitted to <b>{formOptions.collegeName}</b>. Once reviewed and approved by the College Admin, your Employee ID and login credentials will be issued.
            </p>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="text-left">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Application Reference No.</p>
              <p className="text-lg font-extrabold text-primary font-mono">{submittedAppNo}</p>
            </div>
            <button
              type="button"
              onClick={handleCopyRef}
              className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-100 text-xs font-bold text-gray-700 inline-flex items-center gap-1.5"
            >
              {copiedRef ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              {copiedRef ? 'Copied' : 'Copy'}
            </button>
          </div>

          {/* Login Credentials Card */}
          <div className="bg-gradient-to-br from-emerald-50/70 to-teal-50/50 border border-emerald-200 rounded-2xl p-4 text-left space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  Teacher Portal Credentials
                </p>
                <p className="text-[11px] text-gray-500">
                  Active immediately after College Admin approval
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyCredentials}
                className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
              >
                {copiedCreds ? <Check size={14} /> : <Copy size={14} />}
                {copiedCreds ? 'Copied!' : 'Copy Credentials'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="bg-white rounded-xl border border-emerald-100 px-3 py-2.5">
                <span className="text-gray-400 block text-[11px]">Login ID (Username)</span>
                <span className="font-bold text-gray-800 font-mono break-all">
                  {submittedCredentials.username || submittedCredentials.email}
                </span>
              </div>
              <div className="bg-white rounded-xl border border-emerald-100 px-3 py-2.5">
                <span className="text-gray-400 block text-[11px]">Default Password</span>
                <span className="font-bold text-primary font-mono">
                  {submittedCredentials.password}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-left bg-emerald-50/40 border border-emerald-100 rounded-2xl p-4 text-xs">
            <div>
              <span className="text-gray-400 block">Department</span>
              <span className="font-bold text-gray-800">{formData.department}</span>
            </div>
            <div>
              <span className="text-gray-400 block">Designation</span>
              <span className="font-bold text-gray-800">{formData.designation}</span>
            </div>
            <div>
              <span className="text-gray-400 block">Email</span>
              <span className="font-bold text-gray-800 break-all">{formData.email}</span>
            </div>
            <div>
              <span className="text-gray-400 block">Status</span>
              <span className="font-bold text-amber-600">Pending Approval</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const logoSrc = formOptions.collegeLogo ? getAssetUrl(formOptions.collegeLogo) : '/DigiCampus Logo.png';

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-8 px-4 sm:px-6 font-['Inter']">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header Card */}
        <div className="bg-gradient-to-r from-sidebar via-primary to-primary-hover rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
          <div className="w-20 h-20 rounded-2xl bg-white p-2 shadow-md flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src={logoSrc}
              alt={formOptions.collegeName}
              className="w-full h-full object-contain"
              onError={(e) => {
                e.currentTarget.src = '/DigiCampus Logo.png';
              }}
            />
          </div>
          <div className="flex-1">
            <span className="inline-block px-3 py-0.5 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold uppercase tracking-wider mb-2">
              Faculty Onboarding Portal
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold font-['Outfit'] leading-tight">
              {formOptions.collegeName}
            </h1>
            <p className="text-xs sm:text-[13px] text-white/80 mt-1">
              Fill out your personal, academic, and professional details below for verification and account activation.
            </p>
          </div>
        </div>

        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-7"
        >
          {/* Profile Photo Upload */}
          <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-gray-50/80 border border-gray-100">
            <div className="w-20 h-20 rounded-full bg-white border-2 border-dashed border-gray-300 overflow-hidden flex items-center justify-center shrink-0">
              {photoPreview ? (
                <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <User size={28} className="text-gray-400" />
              )}
            </div>
            <div className="flex-1 text-center sm:text-left">
              <p className="text-sm font-bold text-gray-800">Profile Photograph</p>
              <p className="text-xs text-gray-500 mt-0.5 mb-2.5">Upload a clear passport-size photo (JPG/PNG, max 5MB).</p>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-100 text-xs font-bold text-gray-700 cursor-pointer transition-colors">
                <UploadCloud size={15} className="text-primary" />
                {photoFile ? photoFile.name : 'Choose Photo'}
                <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
              </label>
            </div>
          </div>

          {/* Personal Details */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-sidebar uppercase tracking-wider flex items-center gap-2 border-b border-gray-100 pb-2">
              <User size={16} className="text-primary" /> Personal Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  <span className="inline-flex items-center gap-1"><Mail size={12} /> Email Address <span className="text-red-500">*</span></span>
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  <span className="inline-flex items-center gap-1"><Phone size={12} /> Mobile Number <span className="text-red-500">*</span></span>
                </label>
                <input
                  type="tel"
                  name="mobile"
                  required
                  placeholder="Enter 10-digit mobile number"
                  value={formData.mobile}
                  onChange={handleChange}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  <span className="inline-flex items-center gap-1"><Calendar size={12} /> Date of Birth <span className="text-red-500">*</span></span>
                </label>
                <input
                  type="date"
                  name="dateOfBirth"
                  required
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Gender <span className="text-red-500">*</span>
                </label>
                <select
                  name="gender"
                  required
                  value={formData.gender}
                  onChange={handleChange}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  <span className="inline-flex items-center gap-1"><MapPin size={12} /> Address</span>
                </label>
                <input
                  type="text"
                  name="address"
                  placeholder="Enter residential address"
                  value={formData.address}
                  onChange={handleChange}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          </div>

          {/* Academic & Employment Details */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-sidebar uppercase tracking-wider flex items-center gap-2 border-b border-gray-100 pb-2">
              <Briefcase size={16} className="text-primary" /> Academic &amp; Role Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  <span className="inline-flex items-center gap-1"><Building2 size={12} /> Department / Course <span className="text-red-500">*</span></span>
                </label>
                {formOptions.departments.length > 0 ? (
                  <MultiSelect
                    options={formOptions.departments}
                    value={formData.department}
                    onChange={(val) => setFormData((prev) => ({ ...prev, department: val }))}
                    placeholder="Select Department(s)"
                    emptyText="No departments added in Academics yet"
                  />
                ) : (
                  <input
                    type="text"
                    name="department"
                    required
                    placeholder="e.g. Computer Science"
                    value={formData.department}
                    onChange={handleChange}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  <span className="inline-flex items-center gap-1">
                    <Award size={12} /> Designation
                    {formOptions.designations.length > 0 && <span className="text-red-500">*</span>}
                  </span>
                </label>
                <MultiSelect
                  options={formOptions.designations}
                  value={formData.designation}
                  onChange={(val) => setFormData((prev) => ({ ...prev, designation: val }))}
                  placeholder={
                    formOptions.designations.length > 0
                      ? 'Select Designation(s)'
                      : 'No designations added in Academics'
                  }
                  emptyText="No designations added in Academics yet"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Qualification</label>
                <input
                  type="text"
                  name="qualification"
                  placeholder="e.g. Ph.D., M.Tech, MCA"
                  value={formData.qualification}
                  onChange={handleChange}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Teaching Experience</label>
                <input
                  type="text"
                  name="experience"
                  placeholder="e.g. 5 Years"
                  value={formData.experience}
                  onChange={handleChange}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-colors shadow-md disabled:opacity-50"
          >
            {submitting ? 'Submitting Registration...' : 'Submit Teacher Onboarding Form'}
          </button>

          <p className="text-center text-xs text-gray-400">
            Powered by DigiCampusPro • Your details will be verified by the College Administration
          </p>
        </form>
      </div>
    </div>
  );
};

export default PublicTeacherForm;
