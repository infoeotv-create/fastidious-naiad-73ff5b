import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { PrayerRequest } from '../types';
import { motion } from 'motion/react';
import { Plus, CheckCircle, Check } from 'lucide-react';

export default function Prayer() {
  const { token, user } = useAuth();
  const [prayers, setPrayers] = useState<PrayerRequest[]>([]);
  const [content, setContent] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetch('/api/prayers', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(setPrayers);
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/prayers', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify({ content, is_anonymous: isAnonymous })
    });
    
    if (res.ok) {
      setSuccess(true);
      setContent('');
      setTimeout(() => {
        setSuccess(false);
        setShowForm(false);
        // Refresh list
        fetch('/api/prayers', { headers: { 'Authorization': `Bearer ${token}` } })
          .then(r => r.json())
          .then(setPrayers);
      }, 2000);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-stone-800">Prayer Wall</h1>
          <p className="text-stone-600 mt-1">Share your burdens and pray for one another.</p>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="bg-emerald-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-emerald-700 transition-colors shadow-sm"
        >
          <Plus size={20} />
          New Request
        </button>
      </div>

      {showForm && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-white p-6 rounded-2xl shadow-sm border border-emerald-100 mb-8 overflow-hidden"
        >
          {success ? (
            <div className="flex flex-col items-center justify-center py-8 text-emerald-600">
              <CheckCircle size={48} className="mb-2" />
              <p className="font-medium">Request submitted successfully</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <h3 className="text-lg font-bold text-stone-800 mb-4">Submit a Prayer Request</h3>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="How can we pray for you?"
                className="w-full p-4 border border-stone-200 rounded-xl mb-4 focus:ring-2 focus:ring-emerald-500 focus:outline-none min-h-[120px]"
                required
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-stone-600 cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={isAnonymous} 
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500 w-5 h-5 border-stone-300"
                  />
                  Share anonymously
                </label>
                <div className="flex gap-2">
                  <button 
                    type="button" 
                    onClick={() => setShowForm(false)}
                    className="px-4 py-2 text-stone-500 hover:bg-stone-50 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="bg-emerald-600 text-white px-6 py-2 rounded-lg hover:bg-emerald-700"
                  >
                    Submit
                  </button>
                </div>
              </div>
            </form>
          )}
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {prayers.map((prayer, index) => (
          <motion.div
            key={prayer.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="bg-white p-6 rounded-2xl shadow-sm border border-stone-100 hover:border-emerald-200 transition-colors"
          >
            <div className="flex justify-between items-start mb-3">
              <span className="font-bold text-stone-700">
                {prayer.is_anonymous ? 'Anonymous' : prayer.user_name}
              </span>
              <span className={`text-xs px-2 py-1 rounded-full ${
                prayer.status === 'answered' ? 'bg-emerald-100 text-emerald-700' : 
                prayer.status === 'prayed' ? 'bg-blue-100 text-blue-700' : 
                'bg-stone-100 text-stone-500'
              }`}>
                {prayer.status}
              </span>
            </div>
            <p className="text-stone-600 leading-relaxed mb-4">"{prayer.content}"</p>
            <div className="flex justify-between items-center text-xs text-stone-400 border-t pt-3">
              <span>{new Date(prayer.created_at).toLocaleDateString()}</span>
              <button 
                onClick={async () => {
                  await fetch(`/api/admin/prayers/${prayer.id}/status`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ status: 'prayed' })
                  });
                  fetch('/api/prayers', { headers: { 'Authorization': `Bearer ${token}` } }).then(r => r.json()).then(setPrayers);
                }}
                className="text-emerald-600 hover:underline font-medium flex items-center gap-1"
              >
                <Check size={14} /> I prayed for this
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
