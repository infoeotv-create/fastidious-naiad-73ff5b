import { useState, useEffect } from 'react';
import { motion } from 'motion/react';

export default function Bible() {
  const [book, setBook] = useState('John');
  const [chapter, setChapter] = useState(1);
  const [text, setText] = useState('');
  const [version, setVersion] = useState('web'); // World English Bible
  const [loading, setLoading] = useState(false);

  const books = ['Genesis', 'Exodus', 'Psalms', 'Proverbs', 'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', 'Revelation'];

  useEffect(() => {
    fetchChapter();
  }, [book, chapter, version]);

  const fetchChapter = async () => {
    setLoading(true);
    try {
      // Using bible-api.com (free, no key)
      const res = await fetch(`https://bible-api.com/${book}+${chapter}?translation=${version}`);
      const data = await res.json();
      setText(data.text);
    } catch (e) {
      setText('Error loading scripture.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-8 rounded-2xl shadow-sm border border-stone-100"
      >
        <div className="flex flex-wrap gap-4 mb-6 items-center justify-between border-b pb-4">
          <div className="flex gap-2">
            <select 
              value={book} 
              onChange={(e) => setBook(e.target.value)}
              className="p-2 border rounded-lg bg-stone-50"
            >
              {books.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
            <input 
              type="number" 
              value={chapter} 
              onChange={(e) => setChapter(Number(e.target.value))}
              min={1}
              className="p-2 border rounded-lg w-20 bg-stone-50"
            />
          </div>
          <select 
            value={version} 
            onChange={(e) => setVersion(e.target.value)}
            className="p-2 border rounded-lg bg-stone-50"
          >
            <option value="web">World English Bible</option>
            <option value="kjv">King James Version</option>
            <option value="bbe">Bible in Basic English</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center py-10 text-stone-400">Loading scripture...</div>
        ) : (
          <div className="prose max-w-none">
            <h2 className="text-2xl font-serif font-bold text-stone-800 mb-4">{book} {chapter}</h2>
            <p className="whitespace-pre-wrap font-serif text-lg leading-relaxed text-stone-700">
              {text}
            </p>
          </div>
        )}
        
        <div className="mt-8 flex justify-between">
          <button 
            onClick={() => setChapter(Math.max(1, chapter - 1))}
            disabled={chapter <= 1}
            className="px-4 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 disabled:opacity-50"
          >
            Previous Chapter
          </button>
          <button 
            onClick={() => setChapter(chapter + 1)}
            className="px-4 py-2 rounded-lg bg-stone-100 hover:bg-stone-200"
          >
            Next Chapter
          </button>
        </div>
      </motion.div>
    </div>
  );
}
