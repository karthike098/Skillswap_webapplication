const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const User = require('./models/User');
const bcrypt = require('bcrypt');

const app = express();
const PORT = process.env.PORT || 3001;

// view engine (Pug/Jade)
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/skillswapss';
mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
  .then(async () => {
    console.log('MongoDB connected');
    // Seed default admin (Bharath) if not present
    try {
      const existing = await User.findOne({ email: 'Bharath@23' });
      if (!existing) {
        const hashed = await bcrypt.hash('BB', 10);
        const admin = new User({ name: 'Bharath', email: 'Bharath@23', password: hashed, role: 'admin' });
        await admin.save();
        console.log('Default admin created: Bharath (Bharath@23)');
      } else if (existing.role !== 'admin') {
        existing.role = 'admin';
        await existing.save();
        console.log('Existing user Bharath@23 promoted to admin');
      }
    } catch (e) {
      console.error('Error seeding default admin:', e && e.message ? e.message : e);
    }
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
    // Do not exit the process; allow the API to start so static files and health checks still work.
  });

// API Routes
const userRoutes = require('./routes/userRoutes');
const skillRoutes = require('./routes/skillRoutes');
const adminRoutes = require('./routes/adminRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const { middleware: activityMiddleware } = require('./middleware/activityLogger');

// Attach activity middleware early so controllers can call req.logActivity
app.use(activityMiddleware);
app.use('/api/users', userRoutes);
app.use('/api/skills', skillRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reviews', reviewRoutes);

// Pug-rendered views (shell) - keep API under /api
app.get('/', (req, res) => {
  res.render('index');
});

app.get('/admin', (req, res) => {
  res.render('admin');
});

// Root route
app.get('/api', (req, res) => {
  res.json({ 
    message: 'Skill Swap Backend API', 
    status: 'Running',
    port: PORT,
    endpoints: [
      'GET /api/health',
      'GET /api/users',
      'POST /api/users',
      'GET /api/skills',
      'POST /api/skills',
      'POST /api/skills/swap'
    ]
  });
});

// Health check
// Serve static frontend files from /public
app.use('/public', express.static(path.join(__dirname, 'public')));

// Fallback: serve index.html for client-side routes (keep API routes working)
app.use((req, res, next) => {
  // let API routes pass through
  if (req.path && req.path.startsWith('/api')) return next();
  // only serve for GET requests (avoid interfering with API POST/PUT)
  if (req.method !== 'GET') return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
app.get('/api/health', (req, res) => {
  res.json({ status: 'Backend running', port: PORT });
});

app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});