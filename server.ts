import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
// import { createServer as createViteServer } from 'vite'; // Removed static import
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import multer from 'multer';
import webpush from 'web-push';

// ...
let __dirname;
let requireFn;

try {
  const filename = fileURLToPath(import.meta.url);
  __dirname = path.dirname(filename);
  requireFn = createRequire(import.meta.url);
} catch (e) {
  // Fallback for environments where import.meta.url is not available (e.g. Netlify CJS)
  __dirname = process.cwd();
  requireFn = createRequire(path.join(process.cwd(), 'server.js')); // Dummy path for require
}

const dbPath = path.join(__dirname, 'church.db');
let db: any;

const require = requireFn;
let Database: any;

// Skip better-sqlite3 on Netlify or if explicitly disabled
if (!process.env.NETLIFY) {
  try {
    Database = require('better-sqlite3');
  } catch (e) {
    console.error('Failed to load better-sqlite3:', e);
  }
}

if (Database && !process.env.NETLIFY) {
  try {
    db = new Database(dbPath);
  } catch (error) {
    // ... (existing error handling)
    console.error('Failed to open database, attempting to recreate:', error);
    try {
      if (fs.existsSync(dbPath)) {
        fs.unlinkSync(dbPath);
      }
      db = new Database(dbPath);
    } catch (retryError) {
      console.error('Fatal error: Could not initialize database:', retryError);
      // Don't exit, fall back to mock
    }
  }
}

if (!db) {
  console.warn('Using mock database because better-sqlite3 failed to load, initialize, or running on Netlify');
  
  // Create a mock admin user for login
  const mockUser = {
    id: 1,
    name: 'Admin User',
    email: 'admin@church.com',
    password: bcrypt.hashSync('admin123', 10),
    role: 'admin',
    can_upload_video: 1,
    department: 'Media'
  };

  const mockVideos = [
    { 
      id: 1, 
      title: 'Welcome to DMMI', 
      url: 'https://picsum.photos/seed/video1/1280/720', 
      thumbnail: 'https://picsum.photos/seed/thumb1/640/360', 
      views: 120, 
      created_at: new Date().toISOString(), 
      user_id: 1 
    },
    { 
      id: 2, 
      title: 'Sunday Service Highlights', 
      url: 'https://picsum.photos/seed/video2/1280/720', 
      thumbnail: 'https://picsum.photos/seed/thumb2/640/360', 
      views: 85, 
      created_at: new Date(Date.now() - 86400000).toISOString(), 
      user_id: 1 
    }
  ];

  const mockAnnouncements = [
    { id: 1, title: 'Welcome', content: 'Welcome to our church app! This is running in demo mode.', created_at: new Date().toISOString() }
  ];

  db = {
    prepare: (sql: string) => {
      const lowerSql = sql.toLowerCase();
      return {
        run: () => ({ lastInsertRowid: Math.floor(Math.random() * 1000) }),
        get: (arg: any) => {
          if (lowerSql.includes('from users') && lowerSql.includes('email = ?')) {
             if (arg === 'admin@church.com') return mockUser;
             // Allow login for any other email with same password for demo purposes
             if (arg && typeof arg === 'string' && arg.includes('@')) {
               return { ...mockUser, email: arg, name: arg.split('@')[0], id: 2, role: 'member' };
             }
             return null;
          }
          if (lowerSql.includes('from videos') && lowerSql.includes('id = ?')) {
             return mockVideos.find(v => v.id == arg) || mockVideos[0];
          }
          return null;
        },
        all: () => {
          if (lowerSql.includes('from videos')) return mockVideos;
          if (lowerSql.includes('from announcements')) return mockAnnouncements;
          if (lowerSql.includes('from chat_messages')) return [];
          if (lowerSql.includes('from adverts')) return [];
          return [];
        },
      };
    },
    exec: () => {},
    transaction: (fn: any) => fn,
    pragma: () => {},
  };
}

// Initialize VAPID Keys
let vapidKeys = { publicKey: '', privateKey: '' };
function initVapidKeys() {
  const existingKeys = db.prepare('SELECT * FROM vapid_keys LIMIT 1').get() as any;
  if (existingKeys) {
    vapidKeys = { publicKey: existingKeys.public_key, privateKey: existingKeys.private_key };
  } else {
    vapidKeys = webpush.generateVAPIDKeys();
    db.prepare('INSERT INTO vapid_keys (public_key, private_key) VALUES (?, ?)').run(vapidKeys.publicKey, vapidKeys.privateKey);
  }
  webpush.setVapidDetails(
    'mailto:admin@church.com',
    vapidKeys.publicKey,
    vapidKeys.privateKey
  );
}

// Configure multer for video uploads
let storage;

if (process.env.NETLIFY) {
  // Use memory storage on Netlify (ephemeral)
  storage = multer.memoryStorage();
} else {
  storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(__dirname, 'uploads');
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, uniqueSuffix + path.extname(file.originalname));
    }
  });
}

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 1024 * 1024 * 1024 } // 1GB limit
});

// Initialize Database
function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'member', -- 'admin', 'member'
      department TEXT,
      can_upload_video BOOLEAN DEFAULT 1,
      joined_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      thumbnail TEXT,
      views INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(video_id) REFERENCES videos(id),
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      UNIQUE(video_id, user_id),
      FOREIGN KEY(video_id) REFERENCES videos(id),
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS prayer_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      content TEXT NOT NULL,
      is_anonymous BOOLEAN DEFAULT 0,
      status TEXT DEFAULT 'pending', -- 'pending', 'prayed', 'answered'
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
    
    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      user_name TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS adverts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT,
      is_active BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      endpoint TEXT UNIQUE NOT NULL,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS vapid_keys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      public_key TEXT NOT NULL,
      private_key TEXT NOT NULL
    );
  `);

  // Seed Admin User if not exists
  try {
    db.exec('ALTER TABLE users ADD COLUMN can_upload_video BOOLEAN DEFAULT 1');
  } catch (e) {
    // Column already exists
  }

  try {
    db.exec('ALTER TABLE videos ADD COLUMN user_id INTEGER REFERENCES users(id)');
  } catch (e) {
    // Column already exists
  }

  const admin = db.prepare('SELECT * FROM users WHERE email = ?').get('admin@church.com');
  if (!admin) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run('Admin User', 'admin@church.com', hashedPassword, 'admin');
  }

  // Seed Departments
  const departmentsCount = db.prepare('SELECT count(*) as count FROM departments').get() as { count: number };
  if (departmentsCount.count === 0) {
    const insertDept = db.prepare('INSERT INTO departments (name) VALUES (?)');
    ['General', 'Choir', 'Ushering', 'Youth', 'Children', 'Media'].forEach(d => insertDept.run(d));
  }

  // Seed Sample Videos if empty
  const videosCount = db.prepare('SELECT count(*) as count FROM videos').get() as { count: number };
  if (videosCount.count === 0) {
    // No sample videos
  }

  // One-time deletion of seeded announcements
  try {
    db.prepare('DELETE FROM announcements WHERE title IN (?, ?)').run(
      "Welcome to Destiny Moulding Ministry Int'l (DMMI)",
      'Upcoming Charity Drive'
    );
  } catch (e) {
    // Ignore
  }
}

try {
  initDb();
} catch (error) {
  console.error('Failed to initialize database schema:', error);
}

try {
  if (db) {
    initVapidKeys();
  } else {
    console.warn('Database not initialized, skipping VAPID keys initialization');
  }
} catch (error) {
  console.error('Failed to initialize VAPID keys:', error);
}

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'secret_key_change_me';

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Middleware to verify JWT
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// API Routes

// Auth
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;
  if (!user) return res.status(400).json({ error: 'User not found' });

  if (bcrypt.compareSync(password, user.password)) {
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name, can_upload_video: user.can_upload_video }, JWT_SECRET);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, department: user.department, can_upload_video: user.can_upload_video } });
  } else {
    res.status(403).json({ error: 'Invalid password' });
  }
});

app.post('/api/register', (req, res) => {
  const { name, email, password, department } = req.body;
  const hashedPassword = bcrypt.hashSync(password, 10);
  try {
    const result = db.prepare('INSERT INTO users (name, email, password, department, can_upload_video) VALUES (?, ?, ?, ?, 1)').run(name, email, hashedPassword, department || 'General');
    const token = jwt.sign({ id: result.lastInsertRowid, email, role: 'member', name, can_upload_video: 1 }, JWT_SECRET);
    res.json({ token, user: { id: result.lastInsertRowid, name, email, role: 'member', department: department || 'General', can_upload_video: 1 } });
  } catch (err: any) {
    res.status(400).json({ error: 'Email already exists' });
  }
});

// Announcements
app.get('/api/announcements', (req, res) => {
  const announcements = db.prepare('SELECT * FROM announcements ORDER BY created_at DESC').all();
  res.json(announcements);
});

app.post('/api/announcements', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  const { title, content } = req.body;
  db.prepare('INSERT INTO announcements (title, content) VALUES (?, ?)').run(title, content);
  
  // Send push notification to all subscribers
  const payload = JSON.stringify({ title: 'New Announcement', body: title, url: '/announcements' });
  const subscriptions = db.prepare('SELECT * FROM push_subscriptions').all() as any[];
  
  subscriptions.forEach(sub => {
    const pushSubscription = {
      endpoint: sub.endpoint,
      keys: {
        p256dh: sub.p256dh,
        auth: sub.auth
      }
    };
    webpush.sendNotification(pushSubscription, payload).catch(error => {
      console.error('Error sending push notification', error);
      if (error.statusCode === 410 || error.statusCode === 404) {
        db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').run(sub.endpoint);
      }
    });
  });

  res.json({ success: true });
});

app.delete('/api/announcements/:id', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  db.prepare('DELETE FROM announcements WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Push Notifications
app.get('/api/vapidPublicKey', (req, res) => {
  res.send(vapidKeys.publicKey);
});

app.post('/api/subscribe', authenticateToken, (req: any, res) => {
  const subscription = req.body;
  try {
    db.prepare('INSERT OR REPLACE INTO push_subscriptions (user_id, endpoint, p256dh, auth) VALUES (?, ?, ?, ?)').run(
      req.user.id,
      subscription.endpoint,
      subscription.keys.p256dh,
      subscription.keys.auth
    );
    res.status(201).json({});
  } catch (error) {
    console.error('Error saving subscription', error);
    res.status(500).json({ error: 'Failed to save subscription' });
  }
});

// Videos
app.get('/api/videos', (req, res) => {
  const videos = db.prepare('SELECT * FROM videos ORDER BY created_at DESC').all();
  res.json(videos);
});

// Chunked video upload
app.post('/api/videos/chunk', authenticateToken, upload.single('chunk'), (req: any, res: any) => {
  try {
    const canUpload = req.user.can_upload_video !== 0 && req.user.can_upload_video !== false;
    if (!canUpload && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Video upload permission denied' });
    }

    const { chunkIndex, totalChunks, fileName, title, thumbnail } = req.body;
    const safeFileName = fileName ? fileName.replace(/[^a-zA-Z0-9.-]/g, '_') : 'upload.mp4';

    if (process.env.NETLIFY) {
      if (Number(chunkIndex) === Number(totalChunks) - 1) {
        const mockUrl = `https://picsum.photos/seed/${safeFileName}/1280/720`;
        const result = db.prepare('INSERT INTO videos (user_id, title, url, thumbnail) VALUES (?, ?, ?, ?)').run(req.user.id, title, mockUrl, thumbnail || null);
        const newVideo = db.prepare('SELECT * FROM videos WHERE id = ?').get(result.lastInsertRowid);
        return res.json(newVideo);
      }
      return res.json({ success: true, chunkIndex });
    }

    const tempDir = path.join(__dirname, 'uploads', 'temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const tempFilePath = path.join(tempDir, `${req.user.id}-${safeFileName}`);
    
    // Append chunk to temp file
    if (req.file) {
      const chunkData = fs.readFileSync(req.file.path);
      if (Number(chunkIndex) === 0 && fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath); // Clear previous if starting new
      }
      fs.appendFileSync(tempFilePath, chunkData);
      fs.unlinkSync(req.file.path); // Remove the uploaded chunk file
    }

    if (Number(chunkIndex) === Number(totalChunks) - 1) {
      // Last chunk received, finalize
      const finalFileName = `${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(safeFileName)}`;
      const finalFilePath = path.join(__dirname, 'uploads', finalFileName);
      fs.renameSync(tempFilePath, finalFilePath);

      const url = `/uploads/${finalFileName}`;
      const result = db.prepare('INSERT INTO videos (user_id, title, url, thumbnail) VALUES (?, ?, ?, ?)').run(req.user.id, title, url, thumbnail || null);
      
      const newVideo = db.prepare('SELECT * FROM videos WHERE id = ?').get(result.lastInsertRowid);
      return res.json(newVideo);
    }

    res.json({ success: true, chunkIndex });
  } catch (error) {
    console.error('Chunk upload error:', error);
    res.status(500).json({ error: 'Internal server error during upload' });
  }
});

app.post('/api/videos', authenticateToken, (req: any, res: any) => {
  upload.single('video')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    const canUpload = req.user.can_upload_video !== 0 && req.user.can_upload_video !== false;
    if (!canUpload && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Video upload permission denied' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No video file provided' });
    }
    const { title, thumbnail } = req.body;

    if (process.env.NETLIFY) {
      const mockUrl = `https://picsum.photos/seed/${title}/1280/720`;
      const result = db.prepare('INSERT INTO videos (user_id, title, url, thumbnail) VALUES (?, ?, ?, ?)').run(req.user.id, title, mockUrl, thumbnail || null);
      const newVideo = db.prepare('SELECT * FROM videos WHERE id = ?').get(result.lastInsertRowid);
      return res.json(newVideo);
    }

    const url = `/uploads/${req.file.filename}`;
    const result = db.prepare('INSERT INTO videos (user_id, title, url, thumbnail) VALUES (?, ?, ?, ?)').run(req.user.id, title, url, thumbnail || null);
    const newVideo = db.prepare('SELECT * FROM videos WHERE id = ?').get(result.lastInsertRowid);
    res.json(newVideo);
  });
});

app.get('/api/videos/:id', (req: any, res) => {
  const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(req.params.id);
  const comments = db.prepare(`
    SELECT c.*, u.name as user_name 
    FROM comments c 
    JOIN users u ON c.user_id = u.id 
    WHERE c.video_id = ? 
    ORDER BY c.created_at DESC
  `).all(req.params.id);
  const likes = db.prepare('SELECT count(*) as count FROM likes WHERE video_id = ?').get(req.params.id) as { count: number };
  
  let userLiked = false;
  if (req.headers['authorization']) {
     // Try to decode token to check if user liked, but don't fail if invalid
     try {
       const token = req.headers['authorization'].split(' ')[1];
       const user: any = jwt.verify(token, JWT_SECRET);
       const likeCheck = db.prepare('SELECT * FROM likes WHERE video_id = ? AND user_id = ?').get(req.params.id, user.id);
       userLiked = !!likeCheck;
     } catch (e) {}
  }

  res.json({ ...video, comments, likes: likes.count, userLiked });
});

app.post('/api/videos/:id/view', (req, res) => {
  db.prepare('UPDATE videos SET views = views + 1 WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

app.post('/api/videos/:id/like', authenticateToken, (req: any, res) => {
  try {
    db.prepare('INSERT INTO likes (video_id, user_id) VALUES (?, ?)').run(req.params.id, req.user.id);
    res.json({ success: true, action: 'liked' });
  } catch (e) {
    db.prepare('DELETE FROM likes WHERE video_id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ success: true, action: 'unliked' });
  }
});

app.post('/api/videos/:id/comment', authenticateToken, (req: any, res) => {
  const { content } = req.body;
  const result = db.prepare('INSERT INTO comments (video_id, user_id, content) VALUES (?, ?, ?)').run(req.params.id, req.user.id, content);
  res.json({ id: result.lastInsertRowid, user_name: req.user.name, content, created_at: new Date().toISOString() });
});

// Prayer Requests
app.get('/api/prayers', authenticateToken, (req: any, res) => {
  if (req.user.role === 'admin' || req.user.department === 'Prayer Band') {
    const prayers = db.prepare(`
      SELECT p.*, u.name as user_name 
      FROM prayer_requests p 
      LEFT JOIN users u ON p.user_id = u.id 
      ORDER BY p.created_at DESC
    `).all();
    res.json(prayers);
  } else {
    const prayers = db.prepare(`
      SELECT p.*, u.name as user_name 
      FROM prayer_requests p 
      LEFT JOIN users u ON p.user_id = u.id 
      WHERE p.user_id = ?
      ORDER BY p.created_at DESC
    `).all(req.user.id);
    res.json(prayers);
  }
});

app.post('/api/prayers', authenticateToken, (req: any, res) => {
  const { content, is_anonymous } = req.body;
  db.prepare('INSERT INTO prayer_requests (user_id, content, is_anonymous) VALUES (?, ?, ?)').run(req.user.id, content, is_anonymous ? 1 : 0);
  res.json({ success: true });
});

// Admin Routes
app.get('/api/admin/users', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  const users = db.prepare('SELECT id, name, email, role, department, can_upload_video, joined_at FROM users').all();
  res.json(users);
});

app.put('/api/admin/users/:id/video-permission', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  const user = db.prepare('SELECT can_upload_video FROM users WHERE id = ?').get(req.params.id) as any;
  if (!user) return res.status(404).json({ error: 'User not found' });
  const newStatus = user.can_upload_video ? 0 : 1;
  db.prepare('UPDATE users SET can_upload_video = ? WHERE id = ?').run(newStatus, req.params.id);
  res.json({ success: true, can_upload_video: newStatus });
});

app.get('/api/admin/prayers', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  const prayers = db.prepare(`
    SELECT p.*, u.name as user_name 
    FROM prayer_requests p 
    LEFT JOIN users u ON p.user_id = u.id 
    ORDER BY p.created_at DESC
  `).all();
  res.json(prayers);
});

app.post('/api/admin/prayers/:id/status', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin' && req.user.department !== 'Prayer Band') return res.sendStatus(403);
  const { status } = req.body;
  db.prepare('UPDATE prayer_requests SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ success: true });
});

// Departments
app.get('/api/departments', (req, res) => {
  const departments = db.prepare('SELECT * FROM departments ORDER BY name ASC').all();
  res.json(departments);
});

app.post('/api/departments', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  const { name } = req.body;
  try {
    const result = db.prepare('INSERT INTO departments (name) VALUES (?)').run(name);
    res.json({ id: result.lastInsertRowid, name });
  } catch (e) {
    res.status(400).json({ error: 'Department already exists' });
  }
});

app.delete('/api/departments/:id', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  db.prepare('DELETE FROM departments WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Adverts (Public)
app.get('/api/adverts', (req, res) => {
  const adverts = db.prepare('SELECT * FROM adverts WHERE is_active = 1 ORDER BY created_at DESC').all();
  res.json(adverts);
});

// Adverts (Admin)
app.get('/api/admin/adverts', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  const adverts = db.prepare('SELECT * FROM adverts ORDER BY created_at DESC').all();
  res.json(adverts);
});

app.post('/api/admin/adverts', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  const { title, description, image_url } = req.body;
  const result = db.prepare('INSERT INTO adverts (title, description, image_url) VALUES (?, ?, ?)').run(title, description, image_url);
  res.json({ id: result.lastInsertRowid, title, description, image_url, is_active: 1 });
});

app.put('/api/admin/adverts/:id/toggle', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  const advert = db.prepare('SELECT is_active FROM adverts WHERE id = ?').get(req.params.id) as any;
  if (!advert) return res.status(404).json({ error: 'Not found' });
  const newStatus = advert.is_active ? 0 : 1;
  db.prepare('UPDATE adverts SET is_active = ? WHERE id = ?').run(newStatus, req.params.id);
  res.json({ success: true, is_active: newStatus });
});

app.delete('/api/admin/adverts/:id', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  db.prepare('DELETE FROM adverts WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Chat History
app.get('/api/chat/history', authenticateToken, (req, res) => {
  const messages = db.prepare('SELECT * FROM chat_messages ORDER BY created_at DESC LIMIT 50').all();
  res.json(messages.reverse());
});


// Socket.IO
io.on('connection', (socket) => {
  console.log('User connected');

  socket.on('join_chat', () => {
    socket.join('general');
  });

  socket.on('send_message', (data) => {
    // data: { user_id, user_name, content }
    // Save to DB
    try {
      const stmt = db.prepare('INSERT INTO chat_messages (user_id, user_name, content) VALUES (?, ?, ?)');
      const result = stmt.run(data.user_id, data.user_name, data.content);
      
      const message = {
        id: result.lastInsertRowid,
        user_id: data.user_id,
        user_name: data.user_name,
        content: data.content,
        created_at: new Date().toISOString()
      };
      
      io.to('general').emit('receive_message', message);
    } catch (e) {
      console.error('Error saving message', e);
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected');
  });
});

async function startServer() {
  console.log('Starting server...');
  console.log('NODE_ENV:', process.env.NODE_ENV);

  if (process.env.NODE_ENV !== 'production' && !process.env.NETLIFY) {
    console.log('Initializing Vite middleware...');
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
      console.log('Vite middleware initialized.');
    } catch (error) {
      console.error('Failed to initialize Vite middleware:', error);
      process.exit(1);
    }
  } else if (!process.env.NETLIFY) {
    console.log('Serving static files from dist...');
    // In production, serve static files from dist
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  if (!process.env.NETLIFY) {
    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  }
}

// Only run startServer if not in Netlify environment (or if running locally)
if (!process.env.NETLIFY) {
  startServer().catch(err => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export { app };
