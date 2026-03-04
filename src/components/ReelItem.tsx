import { useState, useEffect, useRef } from 'react';
import { Video as VideoType, Comment } from '../types';
import { Heart, MessageSquare, Eye, Share2, X, VideoOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';

interface ReelItemProps {
  video: VideoType;
}

export default function ReelItem({ video }: ReelItemProps) {
  if (!video || !video.id) return null;
  const { token } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [likes, setLikes] = useState(0);
  const [userLiked, setUserLiked] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [showComments, setShowComments] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasViewed, setHasViewed] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsActive(entry.isIntersecting);
      },
      { threshold: 0.6 } // Video is active when 60% visible
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    fetch(`/api/videos/${video.id}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setComments(data.comments || []);
        setLikes(data.likes || 0);
        setUserLiked(data.userLiked || false);
      })
      .catch(err => console.error("Error fetching video details:", err));
  }, [video.id, token]);

  useEffect(() => {
    if (isActive) {
      if (videoRef.current) {
        videoRef.current.play().catch(e => console.log('Autoplay prevented:', e));
        setIsPlaying(true);
      }
      if (!hasViewed) {
        fetch(`/api/videos/${video.id}/view`, { method: 'POST' });
        setHasViewed(true);
      }
    } else {
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
        setIsPlaying(false);
      }
    }
  }, [isActive, video.id, hasViewed]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleLike = async () => {
    const res = await fetch(`/api/videos/${video.id}/like`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (data.success) {
      setUserLiked(data.action === 'liked');
      setLikes(prev => data.action === 'liked' ? prev + 1 : prev - 1);
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    
    const res = await fetch(`/api/videos/${video.id}/comment`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify({ content: newComment })
    });
    const comment = await res.json();
    setComments([comment, ...comments]);
    setNewComment('');
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return '';
    if (url.includes('youtube.com/watch?v=')) {
      const videoId = url.split('v=')[1].split('&')[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }
    if (url.includes('youtu.be/')) {
      const videoId = url.split('youtu.be/')[1].split('?')[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }
    if (url.includes('youtube.com/embed/')) {
      return url;
    }
    if (url.includes('youtube.com/shorts/')) {
      const videoId = url.split('shorts/')[1].split('?')[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }
    return url;
  };

  const embedUrl = getEmbedUrl(video.url);
  const isYouTube = embedUrl.includes('youtube.com/embed/');

  return (
    <div ref={containerRef} className="relative w-full h-full bg-black snap-start flex justify-center items-center overflow-hidden">
      {/* Video Player */}
      {isYouTube ? (
        <iframe 
          width="100%" 
          height="100%" 
          src={`${embedUrl}${embedUrl.includes('?') ? '&' : '?'}autoplay=${isActive ? 1 : 0}&mute=0&controls=0`} 
          title={video.title}
          frameBorder="0" 
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
          allowFullScreen
          className="w-full h-full object-cover pointer-events-none"
        ></iframe>
      ) : video.url && !hasError ? (
        <video 
          ref={videoRef}
          src={video.url}
          poster={video.thumbnail || undefined}
          className="w-full h-full object-cover cursor-pointer"
          loop
          playsInline
          onClick={togglePlay}
          onError={(e) => {
            const target = e.target as HTMLVideoElement;
            if (target.error) {
              console.error("Video error code:", target.error.code, target.error.message);
            } else {
              console.error("Video error occurred");
            }
            setHasError(true);
          }}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-stone-900 text-stone-500 gap-2">
          <VideoOff size={48} className="opacity-50" />
          <span className="text-sm font-medium">Video unavailable</span>
        </div>
      )}

      {/* Overlay Content */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/60 pointer-events-none" />

      {/* Video Info (Bottom Left) */}
      <div className="absolute bottom-0 left-0 p-6 w-[80%] pointer-events-auto">
        <h2 className="text-white text-xl font-bold mb-2 drop-shadow-md">{video.title}</h2>
        <p className="text-white/80 text-sm flex items-center gap-2 drop-shadow-md">
          <span>{new Date(video.created_at).toLocaleDateString()}</span>
          <span>•</span>
          <span className="flex items-center gap-1"><Eye size={14} /> {video.views + (hasViewed ? 1 : 0)} views</span>
        </p>
      </div>

      {/* Action Buttons (Bottom Right) */}
      <div className="absolute bottom-6 right-4 flex flex-col items-center gap-6 pointer-events-auto">
        <button onClick={handleLike} className="flex flex-col items-center gap-1 group">
          <div className={`p-3 rounded-full bg-black/40 backdrop-blur-sm transition-colors ${userLiked ? 'text-red-500' : 'text-white group-hover:bg-black/60'}`}>
            <Heart size={28} fill={userLiked ? "currentColor" : "none"} />
          </div>
          <span className="text-white text-xs font-semibold drop-shadow-md">{likes}</span>
        </button>

        <button onClick={() => setShowComments(true)} className="flex flex-col items-center gap-1 group">
          <div className="p-3 rounded-full bg-black/40 backdrop-blur-sm text-white transition-colors group-hover:bg-black/60">
            <MessageSquare size={28} />
          </div>
          <span className="text-white text-xs font-semibold drop-shadow-md">{comments.length}</span>
        </button>

        <button className="flex flex-col items-center gap-1 group">
          <div className="p-3 rounded-full bg-black/40 backdrop-blur-sm text-white transition-colors group-hover:bg-black/60">
            <Share2 size={28} />
          </div>
          <span className="text-white text-xs font-semibold drop-shadow-md">Share</span>
        </button>
      </div>

      {/* Comments Drawer */}
      <AnimatePresence>
        {showComments && (
          <motion.div 
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute bottom-0 left-0 right-0 h-[60%] bg-white rounded-t-3xl shadow-2xl flex flex-col pointer-events-auto z-50"
          >
            <div className="p-4 border-b border-stone-100 flex justify-between items-center">
              <h3 className="font-bold text-stone-800 text-lg">Comments ({comments.length})</h3>
              <button onClick={() => setShowComments(false)} className="p-2 bg-stone-100 rounded-full text-stone-600 hover:bg-stone-200 transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {comments.map(comment => (
                <div key={comment.id} className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold shrink-0">
                    {comment.user_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-semibold text-stone-800 text-sm">{comment.user_name}</span>
                      <span className="text-xs text-stone-400">{new Date(comment.created_at).toLocaleDateString()}</span>
                    </div>
                    <p className="text-stone-600 text-sm mt-1">{comment.content}</p>
                  </div>
                </div>
              ))}
              {comments.length === 0 && (
                <div className="text-center text-stone-500 mt-8">
                  No comments yet. Be the first to comment!
                </div>
              )}
            </div>

            <div className="p-4 border-t border-stone-100 bg-white">
              <form onSubmit={handleComment} className="flex gap-2">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Add a comment..."
                  className="flex-1 p-3 rounded-full bg-stone-100 border-transparent focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none"
                />
                <button 
                  type="submit"
                  disabled={!newComment.trim()}
                  className="bg-emerald-600 text-white px-6 py-2 rounded-full hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
                >
                  Post
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
