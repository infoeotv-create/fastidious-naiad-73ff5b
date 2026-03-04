import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';

export default function Landing() {
  const [adverts, setAdverts] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/adverts')
      .then(res => res.json())
      .then(setAdverts)
      .catch(() => {});
  }, []);

  return (
    <div className="flex-1 overflow-y-auto bg-stone-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-stone-200 py-4 px-4 flex justify-between items-center sticky top-0 z-10">
        <h1 className="text-xl font-bold text-emerald-700 flex items-center gap-2">
          <span className="text-2xl">✝</span> DMMI
        </h1>
        <div className="flex gap-2">
          <Link to="/login" className="text-stone-600 hover:text-emerald-700 font-medium px-3 py-2 text-sm">Login</Link>
          <Link to="/register" className="bg-emerald-600 text-white px-3 py-2 rounded-xl hover:bg-emerald-700 font-medium transition-colors text-sm">Register</Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-emerald-800 text-white py-12 px-4 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md mx-auto"
        >
          <h2 className="text-3xl font-bold mb-4">Welcome to DMMI</h2>
          <p className="text-base text-emerald-100 mb-6">
            Join our community, grow in faith, and stay connected with everything happening in our church.
          </p>
          <Link to="/register" className="bg-white text-emerald-800 px-6 py-3 rounded-full font-bold text-base hover:bg-stone-100 transition-colors inline-block">
            Join Us Today
          </Link>
        </motion.div>
      </section>

      {/* Public Adverts / Upcoming Events */}
      <main className="flex-1 w-full px-4 py-8">
        <h3 className="text-xl font-bold text-stone-800 mb-6 text-center">Upcoming Events</h3>
        
        {adverts.length === 0 ? (
          <div className="text-center text-stone-500 py-8 bg-white rounded-2xl border border-stone-100 shadow-sm">
            <p className="text-sm">No upcoming events at the moment.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {adverts.map((advert, index) => (
              <motion.div
                key={advert.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-2xl overflow-hidden shadow-sm border border-stone-100"
              >
                {advert.image_url && (
                  <div className="aspect-video w-full overflow-hidden bg-stone-100">
                    <img 
                      src={advert.image_url} 
                      alt={advert.title} 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}
                <div className="p-4">
                  <h4 className="text-lg font-bold text-stone-800 mb-2">{advert.title}</h4>
                  <p className="text-stone-600 text-sm mb-4">{advert.description}</p>
                  <div className="text-xs text-stone-400 pt-3 border-t border-stone-100">
                    Posted on {new Date(advert.created_at).toLocaleDateString()}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-stone-900 text-stone-400 py-6 text-center text-xs">
        <p>&copy; {new Date().getFullYear()} DMMI. All rights reserved.</p>
      </footer>
    </div>
  );
}
