const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const session = require('express-session');
const path = require('path');
const multer = require('multer');

const app = express();
const upload = multer({ dest: 'public/uploads/' });

// Middleware
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use(session({ secret: 'vkm_secret', resave: false, saveUninitialized: true }));

// Database Connection
mongoose.connect('mongodb://127.0.0.1:27017/vkm_school');

// User Schema
const userSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['Admin', 'Teacher', 'Student'] },
    className: String,
    subject: String,
    marks: [{ subject: String, score: Number }],
    attendance: [{ date: String, status: String }]
});
const User = mongoose.model('User', userSchema);

// --- ROUTES ---

app.get('/', (req, res) => res.render('index'));

app.get('/login', (req, res) => res.render('login', { role: req.query.role }));

app.post('/login', async (req, res) => {
    const { email, password, role } = req.body;
    const user = await User.findOne({ email, role });
    if (user && await bcrypt.compare(password, user.password)) {
        req.session.userId = user._id;
        req.session.role = user.role;
        res.redirect(`/${role.toLowerCase()}-dashboard`);
    } else {
        res.send("Invalid credentials. <a href='/'>Try again</a>");
    }
});

// Admin Dashboard
app.get('/admin-dashboard', async (req, res) => {
    if (req.session.role !== 'Admin') return res.redirect('/');
    const teachers = await User.find({ role: 'Teacher' });
    const students = await User.find({ role: 'Student' });
    res.render('admin_dash', { teachers, students });
});

// Teacher Dashboard
app.get('/teacher-dashboard', async (req, res) => {
    if (req.session.role !== 'Teacher') return res.redirect('/');
    const students = await User.find({ role: 'Student' });
    res.render('teacher_dash', { students });
});

// Student Dashboard
app.get('/student-dashboard', async (req, res) => {
    if (req.session.role !== 'Student') return res.redirect('/');
    const student = await User.findById(req.session.userId);
    res.render('student_dash', { student });
});

// Create Admin (Run once to set up)
app.get('/setup-admin', async (req, res) => {
    const hashed = await bcrypt.hash('admin123', 10);
    await User.create({ name: 'Head Master', email: 'admin@vkm.com', password: hashed, role: 'Admin' });
    res.send("Admin created: admin@vkm.com / admin123");
});

app.listen(3000, () => console.log('Server: http://localhost:3000'));