import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { PrayerRequest, Announcement } from '../types';
import { motion } from 'motion/react';
import { Users, Bell, HeartHandshake, Trash2, Check, X, Layers, Plus, Megaphone } from 'lucide-react';

export default function Admin() {
  const { token, user } = useAuth();
  const [activeTab, setActiveTab] = useState<'users' | 'announcements' | 'prayers' | 'departments' | 'adverts'>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [prayers, setPrayers] = useState<PrayerRequest[]>([]);
  const [departments, setDepartments] = useState<{id: number, name: string}[]>([]);
  const [adverts, setAdverts] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementContent, setAnnouncementContent] = useState('');
  const [newDeptName, setNewDeptName] = useState('');
  
  const [advertTitle, setAdvertTitle] = useState('');
  const [advertDescription, setAdvertDescription] = useState('');
  const [advertImage, setAdvertImage] = useState('');

  useEffect(() => {
    if (activeTab === 'users') {
      fetch('/api/admin/users', { headers: { 'Authorization': `Bearer ${token}` } })
        .then(res => res.json())
        .then(setUsers);
    } else if (activeTab === 'prayers') {
      fetch('/api/admin/prayers', { headers: { 'Authorization': `Bearer ${token}` } })
        .then(res => res.json())
        .then(setPrayers);
    } else if (activeTab === 'departments') {
      fetch('/api/departments')
        .then(res => res.json())
        .then(setDepartments);
    } else if (activeTab === 'adverts') {
      fetch('/api/admin/adverts', { headers: { 'Authorization': `Bearer ${token}` } })
        .then(res => res.json())
        .then(setAdverts);
    } else if (activeTab === 'announcements') {
      fetch('/api/announcements')
        .then(res => res.json())
        .then(setAnnouncements);
    }
  }, [activeTab, token]);

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/announcements', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify({ title: announcementTitle, content: announcementContent })
    });
    if (res.ok) {
      setAnnouncementTitle('');
      setAnnouncementContent('');
      // Refresh announcements
      fetch('/api/announcements')
        .then(res => res.json())
        .then(setAnnouncements);
      alert('Announcement created!');
    }
  };

  const deleteAnnouncement = async (id: number) => {
    const res = await fetch(`/api/announcements/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      setAnnouncements(announcements.filter(a => a.id !== id));
    }
  };

  const handleCreateAdvert = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/adverts', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify({ title: advertTitle, description: advertDescription, image_url: advertImage })
    });
    if (res.ok) {
      const newAdvert = await res.json();
      setAdverts([newAdvert, ...adverts]);
      setAdvertTitle('');
      setAdvertDescription('');
      setAdvertImage('');
      alert('Advert published to public landing page!');
    }
  };

  const toggleAdvertStatus = async (id: number) => {
    const res = await fetch(`/api/admin/adverts/${id}/toggle`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      const { is_active } = await res.json();
      setAdverts(adverts.map(a => a.id === id ? { ...a, is_active } : a));
    }
  };

  const deleteAdvert = async (id: number) => {
    const res = await fetch(`/api/admin/adverts/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      setAdverts(adverts.filter(a => a.id !== id));
    }
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    const res = await fetch('/api/departments', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify({ name: newDeptName })
    });
    if (res.ok) {
      const newDept = await res.json();
      setDepartments([...departments, newDept]);
      setNewDeptName('');
    } else {
      alert('Failed to create department. It may already exist.');
    }
  };

  const handleDeleteDepartment = async (id: number) => {
    const res = await fetch(`/api/departments/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      setDepartments(departments.filter(d => d.id !== id));
    }
  };

  const updatePrayerStatus = async (id: number, status: string) => {
    const res = await fetch(`/api/admin/prayers/${id}/status`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify({ status })
    });
    if (res.ok) {
      setPrayers(prayers.map(p => p.id === id ? { ...p, status: status as any } : p));
    }
  };

  if (user?.role !== 'admin') {
    return <div className="p-8 text-center text-red-500">Access Denied</div>;
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold text-stone-800 mb-8">Admin Panel</h1>

      <div className="flex gap-4 mb-8 border-b border-stone-200 overflow-x-auto">
        <button
          onClick={() => setActiveTab('users')}
          className={`pb-4 px-4 flex items-center gap-2 font-medium transition-colors whitespace-nowrap ${
            activeTab === 'users' ? 'border-b-2 border-emerald-600 text-emerald-700' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <Users size={20} /> Users
        </button>
        <button
          onClick={() => setActiveTab('announcements')}
          className={`pb-4 px-4 flex items-center gap-2 font-medium transition-colors whitespace-nowrap ${
            activeTab === 'announcements' ? 'border-b-2 border-emerald-600 text-emerald-700' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <Bell size={20} /> Announcements
        </button>
        <button
          onClick={() => setActiveTab('prayers')}
          className={`pb-4 px-4 flex items-center gap-2 font-medium transition-colors whitespace-nowrap ${
            activeTab === 'prayers' ? 'border-b-2 border-emerald-600 text-emerald-700' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <HeartHandshake size={20} /> Prayer Requests
        </button>
        <button
          onClick={() => setActiveTab('departments')}
          className={`pb-4 px-4 flex items-center gap-2 font-medium transition-colors whitespace-nowrap ${
            activeTab === 'departments' ? 'border-b-2 border-emerald-600 text-emerald-700' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <Layers size={20} /> Departments
        </button>
        <button
          onClick={() => setActiveTab('adverts')}
          className={`pb-4 px-4 flex items-center gap-2 font-medium transition-colors whitespace-nowrap ${
            activeTab === 'adverts' ? 'border-b-2 border-emerald-600 text-emerald-700' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <Megaphone size={20} /> Public Adverts
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-stone-100 p-6 min-h-[400px]">
        {activeTab === 'users' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-stone-100 text-stone-500 text-sm">
                  <th className="pb-3 font-medium">Name</th>
                  <th className="pb-3 font-medium">Email</th>
                  <th className="pb-3 font-medium">Role</th>
                  <th className="pb-3 font-medium">Department</th>
                  <th className="pb-3 font-medium">Video Upload</th>
                  <th className="pb-3 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-50">
                {users.map(u => (
                  <tr key={u.id} className="group hover:bg-stone-50">
                    <td className="py-3 font-medium text-stone-800">{u.name}</td>
                    <td className="py-3 text-stone-600">{u.email}</td>
                    <td className="py-3">
                      <span className={`px-2 py-1 rounded-full text-xs ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-stone-100 text-stone-600'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 text-stone-600">{u.department}</td>
                    <td className="py-3">
                      <button
                        onClick={async () => {
                          const res = await fetch(`/api/admin/users/${u.id}/video-permission`, {
                            method: 'PUT',
                            headers: { 'Authorization': `Bearer ${token}` }
                          });
                          if (res.ok) {
                            const data = await res.json();
                            setUsers(users.map(user => user.id === u.id ? { ...user, can_upload_video: data.can_upload_video } : user));
                          }
                        }}
                        className={`px-3 py-1 text-xs rounded-full font-medium transition-colors ${u.can_upload_video ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-red-100 text-red-700 hover:bg-red-200'}`}
                      >
                        {u.can_upload_video ? 'Allowed' : 'Blocked'}
                      </button>
                    </td>
                    <td className="py-3 text-stone-400 text-sm">{new Date(u.joined_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'announcements' && (
          <div className="max-w-2xl">
            <h3 className="text-lg font-bold text-stone-800 mb-4">Create New Announcement</h3>
            <form onSubmit={handleCreateAnnouncement} className="space-y-4 mb-12">
              <div>
                <label className="block text-sm font-medium text-stone-600 mb-1">Title</label>
                <input
                  type="text"
                  value={announcementTitle}
                  onChange={(e) => setAnnouncementTitle(e.target.value)}
                  className="w-full p-3 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-600 mb-1">Content</label>
                <textarea
                  value={announcementContent}
                  onChange={(e) => setAnnouncementContent(e.target.value)}
                  className="w-full p-3 border border-stone-200 rounded-xl min-h-[150px] focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
              <button
                type="submit"
                className="bg-emerald-600 text-white px-6 py-2 rounded-xl hover:bg-emerald-700 transition-colors"
              >
                Publish Announcement
              </button>
            </form>

            <h3 className="text-lg font-bold text-stone-800 mb-4">Manage Announcements</h3>
            <div className="space-y-4">
              {announcements.map(announcement => (
                <div key={announcement.id} className="p-4 border border-stone-100 rounded-xl bg-white shadow-sm flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-stone-800">{announcement.title}</h4>
                    <p className="text-stone-600 mt-1 text-sm">{announcement.content}</p>
                    <p className="text-xs text-stone-400 mt-2">{new Date(announcement.created_at).toLocaleDateString()}</p>
                  </div>
                  <button
                    onClick={() => deleteAnnouncement(announcement.id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete announcement"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              {announcements.length === 0 && (
                <p className="text-stone-500 italic">No announcements found.</p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'prayers' && (
          <div className="space-y-4">
            {prayers.map(prayer => (
              <div key={prayer.id} className="flex items-start justify-between p-4 border border-stone-100 rounded-xl hover:border-emerald-100 transition-colors">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-stone-800">{prayer.is_anonymous ? 'Anonymous' : prayer.user_name}</span>
                    <span className="text-xs text-stone-400">{new Date(prayer.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="text-stone-600 mb-2">{prayer.content}</p>
                  <div className="flex gap-2">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      prayer.status === 'answered' ? 'bg-emerald-100 text-emerald-700' : 
                      prayer.status === 'prayed' ? 'bg-blue-100 text-blue-700' : 
                      'bg-stone-100 text-stone-500'
                    }`}>
                      {prayer.status}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => updatePrayerStatus(prayer.id, 'prayed')}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                    title="Mark as Prayed"
                  >
                    <Check size={18} />
                  </button>
                  <button 
                    onClick={() => updatePrayerStatus(prayer.id, 'answered')}
                    className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                    title="Mark as Answered"
                  >
                    <HeartHandshake size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'departments' && (
          <div className="max-w-2xl">
            <h3 className="text-lg font-bold text-stone-800 mb-4">Manage Departments</h3>
            
            <form onSubmit={handleCreateDepartment} className="flex gap-2 mb-8">
              <input
                type="text"
                value={newDeptName}
                onChange={(e) => setNewDeptName(e.target.value)}
                placeholder="New Department Name"
                className="flex-1 p-3 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                required
              />
              <button
                type="submit"
                className="bg-emerald-600 text-white px-6 py-2 rounded-xl hover:bg-emerald-700 transition-colors flex items-center gap-2"
              >
                <Plus size={20} /> Add
              </button>
            </form>

            <div className="space-y-2">
              {departments.map(dept => (
                <div key={dept.id} className="flex items-center justify-between p-4 bg-stone-50 rounded-xl border border-stone-100">
                  <span className="font-medium text-stone-800">{dept.name}</span>
                  <button
                    onClick={() => handleDeleteDepartment(dept.id)}
                    className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors"
                    title="Delete Department"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              {departments.length === 0 && <p className="text-stone-500 italic">No departments found.</p>}
            </div>
          </div>
        )}
        {activeTab === 'adverts' && (
          <div className="max-w-4xl">
            <h3 className="text-lg font-bold text-stone-800 mb-4">Publish Public Advert / Event</h3>
            
            <form onSubmit={handleCreateAdvert} className="space-y-4 mb-12 bg-stone-50 p-6 rounded-2xl border border-stone-100">
              <div>
                <label className="block text-sm font-medium text-stone-600 mb-1">Title</label>
                <input
                  type="text"
                  value={advertTitle}
                  onChange={(e) => setAdvertTitle(e.target.value)}
                  className="w-full p-3 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-600 mb-1">Description</label>
                <textarea
                  value={advertDescription}
                  onChange={(e) => setAdvertDescription(e.target.value)}
                  className="w-full p-3 border border-stone-200 rounded-xl min-h-[100px] focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-600 mb-1">Image URL (Optional)</label>
                <input
                  type="url"
                  value={advertImage}
                  onChange={(e) => setAdvertImage(e.target.value)}
                  placeholder="https://example.com/image.jpg"
                  className="w-full p-3 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="bg-emerald-600 text-white px-6 py-2 rounded-xl hover:bg-emerald-700 transition-colors flex items-center gap-2"
              >
                <Megaphone size={20} /> Publish to Public Page
              </button>
            </form>

            <h3 className="text-lg font-bold text-stone-800 mb-4">Manage Adverts</h3>
            <div className="space-y-4">
              {adverts.map(advert => (
                <div key={advert.id} className="flex flex-col md:flex-row gap-4 p-4 bg-white rounded-xl border border-stone-200 shadow-sm">
                  {advert.image_url && (
                    <img src={advert.image_url} alt={advert.title} className="w-full md:w-32 h-24 object-cover rounded-lg" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-start justify-between">
                      <h4 className="font-bold text-stone-800">{advert.title}</h4>
                      <div className="flex gap-2">
                        <button
                          onClick={() => toggleAdvertStatus(advert.id)}
                          className={`px-3 py-1 text-xs rounded-full font-medium ${advert.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-200 text-stone-600'}`}
                        >
                          {advert.is_active ? 'Active' : 'Hidden'}
                        </button>
                        <button
                          onClick={() => deleteAdvert(advert.id)}
                          className="text-red-500 hover:bg-red-50 p-1 rounded-lg transition-colors"
                          title="Delete Advert"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                    <p className="text-stone-600 text-sm mt-1 line-clamp-2">{advert.description}</p>
                    <p className="text-xs text-stone-400 mt-2">Posted: {new Date(advert.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
              {adverts.length === 0 && <p className="text-stone-500 italic">No adverts published yet.</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
