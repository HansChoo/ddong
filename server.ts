import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';

// Initialize SQLite Database
const dbDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}
const db = new Database(path.join(dbDir, 'restrooms.db'));

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    oauth_id TEXT UNIQUE NOT NULL,
    provider TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT,
    points INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS restrooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    is_free BOOLEAN DEFAULT 1,
    is_accessible BOOLEAN DEFAULT 0,
    has_baby_station BOOLEAN DEFAULT 0,
    reporter_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reporter_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    restroom_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (restroom_id) REFERENCES restrooms(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

try {
  db.exec('ALTER TABLE users ADD COLUMN is_admin BOOLEAN DEFAULT 0');
} catch (e) {
  // Column might already exist, ignore error
}

// Seed some initial data if empty
const count = db.prepare('SELECT COUNT(*) as count FROM restrooms').get() as { count: number };
if (count.count === 0) {
  const insertRestroom = db.prepare(`
    INSERT INTO restrooms (lat, lng, name, description, is_free, is_accessible, has_baby_station, reporter_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
  `);
  
  // Seoul City Hall area dummy data (Public Restrooms)
  insertRestroom.run(37.5665, 126.9780, '서울시청 개방 화장실', '1층 로비 우측에 위치 (기본 등록)', 1, 1, 1);
  insertRestroom.run(37.5651, 126.9772, '덕수궁 돌담길 공중화장실', '깨끗하게 관리됨 (기본 등록)', 1, 0, 0);
  insertRestroom.run(37.5678, 126.9812, '스타벅스 무교동점', '영수증 비밀번호 필요할 수 있음 (기본 등록)', 0, 1, 0);
  insertRestroom.run(37.5640, 126.9750, '서울시립미술관 화장실', '미술관 1층 위치 (기본 등록)', 1, 1, 1);
  insertRestroom.run(37.5690, 126.9790, '청계광장 공중화장실', '청계천 시작점 부근 (기본 등록)', 1, 0, 0);
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_key_12345';

// Auth Middleware
const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const token = req.cookies.token;
  if (!token) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    (req as any).user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cookieParser());

  // --- Auth API Routes ---
  app.get('/api/auth/url', (req, res) => {
    const redirectUri = `${process.env.APP_URL || 'http://localhost:3000'}/auth/callback`;
    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID || '',
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'profile email',
      access_type: 'offline',
      prompt: 'consent'
    });
    res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` });
  });

  app.get('/auth/callback', async (req, res) => {
    const { code } = req.query;
    const redirectUri = `${process.env.APP_URL || 'http://localhost:3000'}/auth/callback`;

    try {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: code as string,
          client_id: process.env.GOOGLE_CLIENT_ID || '',
          client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
          redirect_uri: redirectUri,
          grant_type: 'authorization_code'
        })
      });
      const tokenData = await tokenRes.json();

      if (!tokenData.access_token) {
        throw new Error('Failed to get access token');
      }

      const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` }
      });
      const userData = await userRes.json();

      let user = db.prepare('SELECT * FROM users WHERE oauth_id = ? AND provider = ?').get(userData.id, 'google') as any;
      
      // 질문자님의 이메일을 관리자로 자동 지정합니다.
      const isAdmin = userData.email === 'chupin129@naver.com' ? 1 : 0;

      if (!user) {
        const stmt = db.prepare('INSERT INTO users (oauth_id, provider, name, email, is_admin) VALUES (?, ?, ?, ?, ?)');
        const result = stmt.run(userData.id, 'google', userData.name, userData.email, isAdmin);
        user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
      } else {
        db.prepare('UPDATE users SET is_admin = ? WHERE id = ?').run(isAdmin, user.id);
        user.is_admin = isAdmin;
      }

      const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

      res.cookie('token', token, {
        secure: true,
        sameSite: 'none',
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
            <p>Authentication successful. This window should close automatically.</p>
          </body>
        </html>
      `);
    } catch (error) {
      console.error('OAuth Error:', error);
      res.status(500).send('Authentication failed. Please check your Google Client ID and Secret.');
    }
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    const user = db.prepare('SELECT id, name, email, points, is_admin FROM users WHERE id = ?').get((req as any).user.id);
    res.json(user);
  });

  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie('token', { secure: true, sameSite: 'none', httpOnly: true });
    res.json({ success: true });
  });

  // --- Admin API Routes ---
  const requireAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const token = req.cookies.token;
    if (!token) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      const user = db.prepare('SELECT is_admin FROM users WHERE id = ?').get(decoded.id) as any;
      if (!user || !user.is_admin) {
        res.status(403).json({ error: 'Forbidden: Admins only' });
        return;
      }
      (req as any).user = decoded;
      next();
    } catch (err) {
      res.status(401).json({ error: 'Invalid token' });
    }
  };

  app.get('/api/admin/stats', requireAdmin, (req, res) => {
    try {
      const users = db.prepare('SELECT COUNT(*) as count FROM users').get() as any;
      const restrooms = db.prepare('SELECT COUNT(*) as count FROM restrooms').get() as any;
      const reviews = db.prepare('SELECT COUNT(*) as count FROM reviews').get() as any;
      res.json({
        users: users.count,
        restrooms: restrooms.count,
        reviews: reviews.count
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch stats' });
    }
  });

  app.get('/api/admin/users', requireAdmin, (req, res) => {
    try {
      const users = db.prepare('SELECT id, name, email, points, is_admin, created_at FROM users ORDER BY created_at DESC').all();
      res.json(users);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch users' });
    }
  });

  app.get('/api/admin/restrooms', requireAdmin, (req, res) => {
    try {
      const restrooms = db.prepare(`
        SELECT r.id, r.name, r.created_at, u.name as reporter_name 
        FROM restrooms r 
        LEFT JOIN users u ON r.reporter_id = u.id 
        ORDER BY r.created_at DESC
      `).all();
      res.json(restrooms);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch restrooms' });
    }
  });

  // --- Restroom API Routes ---
  app.get('/api/restrooms', (req, res) => {
    try {
      const restrooms = db.prepare(`
        SELECT r.*, 
               COALESCE(AVG(rv.rating), 0) as avg_rating,
               COUNT(rv.id) as review_count,
               u.name as reporter_name
        FROM restrooms r
        LEFT JOIN reviews rv ON r.id = rv.restroom_id
        LEFT JOIN users u ON r.reporter_id = u.id
        GROUP BY r.id
      `).all();
      res.json(restrooms);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to fetch restrooms' });
    }
  });

  app.post('/api/restrooms', requireAuth, (req, res) => {
    const { lat, lng, name, description, is_free, is_accessible, has_baby_station } = req.body;
    const userId = (req as any).user.id;
    
    if (!lat || !lng || !name) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    try {
      const stmt = db.prepare(`
        INSERT INTO restrooms (lat, lng, name, description, is_free, is_accessible, has_baby_station, reporter_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const result = stmt.run(
        lat, lng, name, 
        description || '', 
        is_free ? 1 : 0, 
        is_accessible ? 1 : 0, 
        has_baby_station ? 1 : 0,
        userId
      );
      
      // Add 10 points for reporting a restroom
      db.prepare('UPDATE users SET points = points + 10 WHERE id = ?').run(userId);
      
      const newRestroom = db.prepare('SELECT * FROM restrooms WHERE id = ?').get(result.lastInsertRowid);
      res.status(201).json(newRestroom);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to add restroom' });
    }
  });

  app.get('/api/restrooms/:id/reviews', (req, res) => {
    try {
      const reviews = db.prepare(`
        SELECT rv.*, u.name as user_name 
        FROM reviews rv
        JOIN users u ON rv.user_id = u.id
        WHERE rv.restroom_id = ? 
        ORDER BY rv.created_at DESC
      `).all(req.params.id);
      res.json(reviews);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to fetch reviews' });
    }
  });

  app.post('/api/restrooms/:id/reviews', requireAuth, (req, res) => {
    const { rating, comment } = req.body;
    const restroomId = req.params.id;
    const userId = (req as any).user.id;

    if (!rating || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Invalid rating' });
      return;
    }

    try {
      const stmt = db.prepare('INSERT INTO reviews (restroom_id, user_id, rating, comment) VALUES (?, ?, ?, ?)');
      const result = stmt.run(restroomId, userId, rating, comment || '');
      
      // Add 2 points for writing a review
      db.prepare('UPDATE users SET points = points + 2 WHERE id = ?').run(userId);

      const newReview = db.prepare('SELECT * FROM reviews WHERE id = ?').get(result.lastInsertRowid);
      res.status(201).json(newReview);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to add review' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
