import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('General');
  const [departments, setDepartments] = useState<{id: number, name: string}[]>([]);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/departments')
      .then(res => res.json())
      .then(data => {
        setDepartments(data);
        if (data.length > 0 && !data.find((d: any) => d.name === 'General')) {
           // If General doesn't exist (maybe deleted), default to first one
           setDepartment(data[0].name);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, department }),
      });
      const data = await res.json();
      if (res.ok) {
        login(data.token, data.user);
        navigate('/app');
      } else {
        setError(data.error || 'Registration failed');
      }
    } catch (err) {
      setError('An error occurred');
    }
  };

  return (
    <div className="flex-1 h-full flex flex-col items-center justify-center bg-stone-50 p-4 overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-6 rounded-3xl shadow-sm border border-stone-100 w-full max-w-sm my-auto"
      >
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-emerald-700 flex items-center justify-center gap-2 mb-2">
            <span className="text-4xl">✝</span> DMMI
          </h1>
          <h2 className="text-lg font-medium text-stone-600">Create Account</h2>
        </div>
        {error && <p className="text-red-500 text-sm mb-4 text-center bg-red-50 p-2 rounded-lg">{error}</p>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-600 mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border-stone-200 bg-stone-50 border p-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-600 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border-stone-200 bg-stone-50 border p-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-600 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border-stone-200 bg-stone-50 border p-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-600 mb-1">Department</label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-xl border-stone-200 bg-stone-50 border p-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
            >
              {departments.map(dept => (
                <option key={dept.id} value={dept.name}>{dept.name}</option>
              ))}
              {departments.length === 0 && <option value="General">General</option>}
            </select>
          </div>
          <button
            type="submit"
            className="w-full bg-emerald-600 text-white py-3 rounded-xl hover:bg-emerald-700 transition-colors font-bold mt-2"
          >
            Register
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-stone-500">
          Already have an account? <Link to="/login" className="text-emerald-600 font-bold hover:underline">Login</Link>
        </p>
      </motion.div>
    </div>
  );
}
