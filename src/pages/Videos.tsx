import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Video as VideoType } from '../types';
import { motion } from 'motion/react';
import { Plus, X } from 'lucide-react';
import ReelItem from '../components/ReelItem';

export default function Videos() {
  const { token, user } = useAuth();
  const [videos, setVideos] = useState<VideoType[]>([]);
  
  const [showUpload, setShowUpload] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadThumbnail, setUploadThumbnail] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    fetch('/api/videos')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setVideos(data);
        } else {
          console.error("Failed to fetch videos:", data);
          setVideos([]);
        }
      })
      .catch(err => {
        console.error("Error fetching videos:", err);
        setVideos([]);
      });
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      alert('Please select a video file.');
      return;
    }
    
    setIsUploading(true);
    
    const CHUNK_SIZE = 500 * 1024; // 500KB chunks to bypass Nginx limits
    const totalChunks = Math.ceil(uploadFile.size / CHUNK_SIZE);
    let finalVideo = null;

    try {
      for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, uploadFile.size);
        const chunk = uploadFile.slice(start, end);

        const formData = new FormData();
        formData.append('chunk', chunk, uploadFile.name);
        formData.append('chunkIndex', i.toString());
        formData.append('totalChunks', totalChunks.toString());
        formData.append('fileName', uploadFile.name);
        formData.append('title', uploadTitle);
        if (uploadThumbnail) {
          formData.append('thumbnail', uploadThumbnail);
        }

        const res = await fetch('/api/videos/chunk', {
          method: 'POST',
          headers: { 
            'Authorization': `Bearer ${token}` 
          },
          body: formData
        });

        if (!res.ok) {
          const errorData = await res.json().catch(() => null);
          throw new Error(errorData?.error || 'Failed to upload chunk');
        }

        const responseData = await res.json();

        if (i === totalChunks - 1) {
          finalVideo = responseData;
        }
      }

      if (finalVideo) {
        // Refetch videos to ensure we have the correct data structure
        const res = await fetch('/api/videos');
        const data = await res.json();
        if (Array.isArray(data)) {
          setVideos(data);
        }
      }
      setShowUpload(false);
      setUploadTitle('');
      setUploadFile(null);
      setUploadThumbnail('');
    } catch (err: any) {
      alert(`Failed to upload video: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="relative h-[calc(100vh-3.5rem)] md:h-screen w-full bg-black overflow-hidden flex flex-col">
      {/* Header overlay for upload button */}
      <div className="absolute top-0 left-0 right-0 p-4 z-20 flex justify-between items-center bg-gradient-to-b from-black/60 to-transparent pointer-events-none">
        <h1 className="text-2xl font-bold text-white drop-shadow-md">Social Videos</h1>
        {(user && (user.can_upload_video !== false) || user?.role === 'admin') && (
          <button 
            onClick={() => setShowUpload(!showUpload)}
            className="bg-white/20 backdrop-blur-md text-white px-4 py-2 rounded-full flex items-center gap-2 hover:bg-white/30 transition-colors shadow-sm pointer-events-auto"
          >
            {showUpload ? <X size={20} /> : <Plus size={20} />}
            <span className="hidden sm:inline">{showUpload ? 'Cancel' : 'Upload'}</span>
          </button>
        )}
      </div>

      {/* Upload Modal */}
      {showUpload && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm pointer-events-auto">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-6 rounded-3xl shadow-2xl w-full max-w-md relative"
          >
            <button 
              onClick={() => setShowUpload(false)}
              className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-600 bg-stone-100 rounded-full"
            >
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-stone-800 mb-6">Upload a New Reel</h3>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-600 mb-1">Video Title</label>
                <input
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="w-full p-3 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-600 mb-1">Video File</label>
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="w-full p-3 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-600 mb-1">Thumbnail URL (Optional)</label>
                <input
                  type="url"
                  value={uploadThumbnail}
                  onChange={(e) => setUploadThumbnail(e.target.value)}
                  className="w-full p-3 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-emerald-600 text-white px-6 py-3 rounded-xl hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2 font-medium"
                disabled={isUploading}
              >
                {isUploading ? 'Uploading...' : 'Upload Reel'}
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* Reels Container */}
      <div className="flex-1 w-full h-full overflow-y-scroll snap-y snap-mandatory hide-scrollbar">
        {videos.map((video) => (
          video && video.id ? <ReelItem key={video.id} video={video} /> : null
        ))}
        {videos.length === 0 && (
          <div className="w-full h-full flex flex-col items-center justify-center text-white/50 snap-start">
            <p>No videos available.</p>
          </div>
        )}
      </div>
    </div>
  );
}
