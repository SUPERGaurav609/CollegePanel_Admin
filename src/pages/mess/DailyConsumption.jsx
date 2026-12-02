import React, { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import axiosInstance from '../../utils/axiosInstance';
import SkeletonLoader from '../../components/SkeletonLoader';

const DailyConsumption = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);
  const [newLog, setNewLog] = useState({
    mealType: 'Lunch',
    item: '',
    quantityUsed: '',
    unit: 'kg',
    studentsServed: '',
    wastage: '',
    estimatedCost: '',
  });

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get('/mess/consumption');
      setLogs(res.data || []);
    } catch (error) {
      toast.error('Failed to load consumption logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleLogConsumption = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await axiosInstance.post('/mess/consumption', {
        mealType: newLog.mealType,
        item: newLog.item,
        quantityUsed: parseFloat(newLog.quantityUsed) || 0,
        unit: newLog.unit,
        studentsServed: parseInt(newLog.studentsServed, 10) || 0,
        wastage: parseFloat(newLog.wastage) || 0,
        estimatedCost: parseFloat(newLog.estimatedCost) || 0,
      });
      setShowLogModal(false);
      toast.success('Daily raw usage logged & stock updated!');
      setNewLog({
        mealType: 'Lunch',
        item: '',
        quantityUsed: '',
        unit: 'kg',
        studentsServed: '',
        wastage: '',
        estimatedCost: '',
      });
      fetchLogs();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to log usage');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axiosInstance.delete(`/mess/consumption/${id}`);
      toast.success('Log deleted');
      fetchLogs();
    } catch {
      toast.error('Failed to delete log');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-full font-['Inter']">
      {/* Header */}
      <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-[16px] font-bold text-gray-800">Daily Kitchen Consumption Logs</h2>
          <p className="text-[12px] text-gray-500 mt-0.5 font-medium">Verify raw food wastage counts, auto-deduct stock quantity used, and review students served</p>
        </div>
        <button onClick={() => setShowLogModal(true)} className="bg-primary hover:bg-primary-hover text-white px-5 py-2.5 rounded-lg text-[13px] font-semibold flex items-center gap-2 transition-colors">
          <Plus size={16} /> Log Usage
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto flex-1">
        {loading ? (
          <SkeletonLoader type="table" rows={5} cols={7} />
        ) : logs.length === 0 ? (
          <div className="py-12 text-center text-gray-500 text-[13px]">No consumption logs recorded yet.</div>
        ) : (
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Date</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Meal Session</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Raw Item Used</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800 text-center">Quantity Used</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800 text-center">Students Served</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800 text-center">Wastage (kg)</th>
                <th className="py-4 px-6 text-[12px] font-bold text-gray-800">Actions</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(item => (
                <tr key={item._id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6 text-[13px] text-gray-500">{item.date ? new Date(item.date).toLocaleDateString('en-IN') : '-'}</td>
                  <td className="py-4 px-6 text-[13px] text-primary font-bold">{item.mealType}</td>
                  <td className="py-4 px-6 text-[13px] text-gray-800 font-semibold">{item.item}</td>
                  <td className="py-4 px-6 text-[13px] text-center font-bold text-gray-900">{item.quantityUsed} {item.unit}</td>
                  <td className="py-4 px-6 text-[13px] text-center font-semibold text-gray-700">{item.studentsServed} Students</td>
                  <td className="py-4 px-6 text-[13px] text-center font-bold text-red-500">{item.wastage || 0} kg</td>
                  <td className="py-4 px-6">
                    <button onClick={() => handleDelete(item._id)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-500 transition-colors" title="Delete Log">
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Log Modal */}
      {showLogModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-gray-800 text-[15px]">Log Kitchen Usage</h3>
              <button onClick={() => setShowLogModal(false)} className="text-gray-400 hover:text-gray-600 text-lg font-semibold">&times;</button>
            </div>
            <form onSubmit={handleLogConsumption} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-gray-600 mb-1">Meal Session</label>
                  <select 
                    value={newLog.mealType} 
                    onChange={(e) => setNewLog({...newLog, mealType: e.target.value})}
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px]"
                  >
                    <option value="Breakfast">Breakfast</option>
                    <option value="Lunch">Lunch</option>
                    <option value="Snacks">Snacks</option>
                    <option value="Dinner">Dinner</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-gray-600 mb-1">Raw Item</label>
                  <input 
                    type="text" 
                    required
                    value={newLog.item}
                    onChange={(e) => setNewLog({...newLog, item: e.target.value})}
                    placeholder="e.g. Basmati Rice"
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-gray-600 mb-1">Quantity Used</label>
                  <input 
                    type="number" 
                    required
                    min="0.1"
                    step="0.1"
                    value={newLog.quantityUsed}
                    onChange={(e) => setNewLog({...newLog, quantityUsed: e.target.value})}
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-gray-600 mb-1">Unit</label>
                  <select 
                    value={newLog.unit} 
                    onChange={(e) => setNewLog({...newLog, unit: e.target.value})}
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px]"
                  >
                    <option value="kg">kg</option>
                    <option value="Liters">Liters</option>
                    <option value="Bags">Bags</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-gray-600 mb-1">Served</label>
                  <input 
                    type="number" 
                    required
                    value={newLog.studentsServed}
                    onChange={(e) => setNewLog({...newLog, studentsServed: e.target.value})}
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-gray-600 mb-1">Wastage (kg)</label>
                  <input 
                    type="number" 
                    step="0.1"
                    value={newLog.wastage}
                    onChange={(e) => setNewLog({...newLog, wastage: e.target.value})}
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-gray-600 mb-1">Cost (₹)</label>
                  <input 
                    type="number" 
                    value={newLog.estimatedCost}
                    onChange={(e) => setNewLog({...newLog, estimatedCost: e.target.value})}
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-[13px]"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button 
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="flex-1 py-2.5 border border-gray-200 rounded-lg text-[13px] font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-primary hover:bg-primary-hover disabled:opacity-50 text-white rounded-lg text-[13px] font-semibold"
                >
                  {submitting ? 'Saving...' : 'Post Usage'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DailyConsumption;
