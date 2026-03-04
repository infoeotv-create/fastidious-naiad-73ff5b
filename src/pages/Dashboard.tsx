import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Announcement } from '../types';
import { motion } from 'motion/react';

export default function Dashboard() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    fetch('/api/announcements')
      .then(res => res.json())
      .then(setAnnouncements);
  }, []);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold text-stone-800">Welcome, {user?.name}</h1>
        <p className="text-stone-600 mt-2">Here is what's happening in our community.</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-stone-700 border-b pb-2">Announcements</h2>
          {announcements.map((announcement, index) => (
            <motion.div
              key={announcement.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white p-6 rounded-2xl shadow-sm border border-stone-100"
            >
              <h3 className="text-lg font-bold text-emerald-800">{announcement.title}</h3>
              <p className="text-stone-500 text-sm mb-2">{new Date(announcement.created_at).toLocaleDateString()}</p>
              <p className="text-stone-700 leading-relaxed">{announcement.content}</p>
            </motion.div>
          ))}
          {announcements.length === 0 && (
            <p className="text-stone-500 italic">No announcements yet.</p>
          )}
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-stone-700 border-b pb-2">Department: {user?.department}</h2>
          <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-100">
            <h3 className="text-lg font-bold text-emerald-800 mb-2">Department Updates</h3>
            <p className="text-stone-700">
              Welcome to the {user?.department} department section. Check here for rosters, meeting times, and specific departmental news.
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-100">
            <h3 className="text-lg font-bold text-stone-800 mb-2">Daily Verse</h3>
            <blockquote className="italic text-stone-600 border-l-4 border-emerald-500 pl-4 py-2">
              "For where two or three are gathered together in my name, there am I in the midst of them."
            </blockquote>
            <p className="text-right text-stone-500 text-sm mt-2">- Matthew 18:20</p>
          </div>
        </div>
      </div>
    </div>
  );
}
