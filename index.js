const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

// ====================== DATABASE CONNECTION (Combined) ======================
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

// Handle unexpected errors on idle clients to avoid uncaught exceptions
pool.on('error', (err) => {
    console.error('❌ Unexpected error on idle database client:', err.message || err);
    // Do not silently ignore in production — consider reconnect/restart strategy here
});

if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing');
}

const JWT_SECRET = process.env.JWT_SECRET;
// Test DB Connection
pool.query('SELECT NOW()')
    .then(() => console.log('✅ Connected to NeonDB successfully!'))
    .catch(err => console.error('❌ Database connection error:', err.message));

// ====================== EXPRESS APP ======================
const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// ====================== AUTHENTICATION ======================
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) return res.status(400).json({ error: 'Missing username or password' });
    try {
        const result = await pool.query('SELECT id, username, password, role, name, email FROM "User" WHERE username = $1', [username]);
        if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid credentials' });
        const user = result.rows[0];
        let match = false;
        try {
            match = await bcrypt.compare(password, user.password);
        } catch (e) {
            match = false;
        }
        // fallback to plaintext comparison for legacy/demo data
        if (!match && password === user.password) match = true;
        if (!match) return res.status(401).json({ error: 'Invalid credentials' });
        const token = jwt.sign({ id: user.id, role: user.role, username: user.username }, JWT_SECRET, { expiresIn: '8h' });
        res.json({ token, user: { id: user.id, username: user.username, role: user.role, name: user.name, email: user.email } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ====================== HEALTH CHECK ======================
app.get('/api/health', async (req, res) => {
    try {
        const result = await pool.query('SELECT NOW()');
        res.json({ 
            status: '✅ Server & NeonDB Connected Successfully!',
            time: result.rows[0].now,
            port: process.env.PORT || 3000
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ====================== FULL CRUD ROUTES ======================

// 1. Department
app.get('/api/departments', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM "Department" ORDER BY id');
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/departments', async (req, res) => {
    const { name, code } = req.body;
    try {
        const result = await pool.query('INSERT INTO "Department" (name, code) VALUES ($1, $2) RETURNING *', [name, code]);
        res.status(201).json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/departments/:id', async (req, res) => {
    const { name, code } = req.body;
    try {
        const result = await pool.query('UPDATE "Department" SET name=$1, code=$2 WHERE id=$3 RETURNING *', [name, code, req.params.id]);
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/departments/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM "Department" WHERE id = $1', [req.params.id]);
        res.json({ message: "Department deleted successfully" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// 2. Program
app.get('/api/programs', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT p.*, d.name as department_name 
            FROM "Program" p LEFT JOIN "Department" d ON p.department_id = d.id 
            ORDER BY p.id
        `);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/programs', async (req, res) => {
    const { name, code, department_id } = req.body;
    try {
        const result = await pool.query('INSERT INTO "Program" (name, code, department_id) VALUES ($1,$2,$3) RETURNING *', [name, code, department_id]);
        res.status(201).json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// 3. Semester
app.get('/api/semesters', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM "Semester" ORDER BY year DESC, id');
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/semesters', async (req, res) => {
    const { name, year } = req.body;
    try {
        const result = await pool.query('INSERT INTO "Semester" (name, year) VALUES ($1, $2) RETURNING *', [name, year]);
        res.status(201).json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// 4. Classroom
app.get('/api/classrooms', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM "Classroom" ORDER BY id');
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/classrooms', async (req, res) => {
    const { code, building, capacity } = req.body;
    try {
        const result = await pool.query('INSERT INTO "Classroom" (code, building, capacity) VALUES ($1,$2,$3) RETURNING *', [code, building, capacity]);
        res.status(201).json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// 5. User
app.get('/api/users', async (req, res) => {
    try {
        const result = await pool.query('SELECT id, username, role, name, email FROM "User" ORDER BY id');
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/users', async (req, res) => {
    const { username, password, role, name, email } = req.body;
    try {
        // Hash password before storing
        const hashed = await bcrypt.hash(password || '', 10);
        const result = await pool.query('INSERT INTO "User" (username, password, role, name, email) VALUES ($1,$2,$3,$4,$5) RETURNING id, username, role, name, email', [username, hashed, role, name, email]);
        res.status(201).json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// 6. Student
app.get('/api/students', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT s.*, d.name as department_name, p.name as program_name 
            FROM "Student" s 
            LEFT JOIN "Department" d ON s.department_id = d.id
            LEFT JOIN "Program" p ON s.program_id = p.id
            ORDER BY s.id
        `);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/students', async (req, res) => {
    const { user_id, name, roll_number, email, gender, department_id, program_id, semester_id, gpa } = req.body;
    try {
        const result = await pool.query(`
            INSERT INTO "Student" (user_id, name, roll_number, email, gender, department_id, program_id, semester_id, gpa)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *
        `, [user_id, name, roll_number, email, gender, department_id, program_id, semester_id, gpa]);
        res.status(201).json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// 7. Instructor
app.get('/api/instructors', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT i.*, d.name as department_name 
            FROM "Instructor" i LEFT JOIN "Department" d ON i.department_id = d.id 
            ORDER BY i.id
        `);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/instructors', async (req, res) => {
    const { user_id, name, email, department_id } = req.body;
    try {
        const result = await pool.query('INSERT INTO "Instructor" (user_id, name, email, department_id) VALUES ($1,$2,$3,$4) RETURNING *', [user_id, name, email, department_id]);
        res.status(201).json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// 8. Course
app.get('/api/courses', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT c.*, d.name as department_name, i.name as instructor_name 
            FROM "Course" c 
            LEFT JOIN "Department" d ON c.department_id = d.id
            LEFT JOIN "Instructor" i ON c.instructor_id = i.id
            ORDER BY c.id
        `);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/courses', async (req, res) => {
    const { code, name, credits, department_id, instructor_id } = req.body;
    try {
        const result = await pool.query('INSERT INTO "Course" (code, name, credits, department_id, instructor_id) VALUES ($1,$2,$3,$4,$5) RETURNING *', [code, name, credits, department_id, instructor_id]);
        res.status(201).json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// 9. Assignment Management
app.get('/api/assignments', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT a.*, c.name as course_name, i.name as instructor_name 
            FROM "Assignment" a
            LEFT JOIN "Course" c ON a.course_id = c.id
            LEFT JOIN "Instructor" i ON c.instructor_id = i.id
            ORDER BY a.deadline DESC
        `);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/assignments/course/:course_id', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT * FROM "Assignment" 
            WHERE course_id = $1 
            ORDER BY deadline DESC
        `, [req.params.course_id]);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/assignments', async (req, res) => {
    const { course_id, title, description, deadline, total_marks, status } = req.body;
    try {
        const result = await pool.query(`
            INSERT INTO "Assignment" (course_id, title, description, deadline, total_marks, status)
            VALUES ($1,$2,$3,$4,$5,$6) RETURNING *
        `, [course_id, title, description, deadline, total_marks, status || 'active']);
        res.status(201).json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/assignments/:id', async (req, res) => {
    const { title, description, deadline, total_marks, status } = req.body;
    try {
        const result = await pool.query(`
            UPDATE "Assignment" 
            SET title=$1, description=$2, deadline=$3, total_marks=$4, status=$5
            WHERE id=$6 RETURNING *
        `, [title, description, deadline, total_marks, status, req.params.id]);
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/assignments/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM "Assignment" WHERE id = $1', [req.params.id]);
        res.json({ message: "Assignment deleted successfully" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Assignment Submissions
app.get('/api/submissions/assignment/:assignment_id', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT s.*, st.name as student_name, st.roll_number
            FROM "AssignmentSubmission" s
            LEFT JOIN "Student" st ON s.student_id = st.id
            WHERE s.assignment_id = $1
            ORDER BY s.submitted_date DESC
        `, [req.params.assignment_id]);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/submissions/student/:student_id', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT s.*, a.title as assignment_title, a.deadline, a.total_marks, c.name as course_name
            FROM "AssignmentSubmission" s
            LEFT JOIN "Assignment" a ON s.assignment_id = a.id
            LEFT JOIN "Course" c ON a.course_id = c.id
            WHERE s.student_id = $1
            ORDER BY s.submitted_date DESC
        `, [req.params.student_id]);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/submissions', async (req, res) => {
    const { assignment_id, student_id, submission_text, file_url } = req.body;
    try {
        const result = await pool.query(`
            INSERT INTO "AssignmentSubmission" (assignment_id, student_id, submission_text, file_url, submitted_date, status)
            VALUES ($1,$2,$3,$4, NOW(), 'submitted')
            RETURNING *
        `, [assignment_id, student_id, submission_text, file_url]);
        res.status(201).json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/submissions/:id', async (req, res) => {
    const { marks_obtained, feedback, status } = req.body;
    try {
        const result = await pool.query(`
            UPDATE "AssignmentSubmission" 
            SET marks_obtained=$1, feedback=$2, status=$3, graded_date=NOW()
            WHERE id=$4 RETURNING *
        `, [marks_obtained, feedback, status, req.params.id]);
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// 10. Schedule Management
app.get('/api/schedules', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT s.*, c.name as course_name, cl.code as classroom_code, i.name as instructor_name
            FROM "Schedule" s
            LEFT JOIN "Course" c ON s.course_id = c.id
            LEFT JOIN "Classroom" cl ON s.classroom_id = cl.id
            LEFT JOIN "Instructor" i ON c.instructor_id = i.id
            ORDER BY s.day, s.time_slot
        `);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/schedules/course/:course_id', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT * FROM "Schedule" 
            WHERE course_id = $1
            ORDER BY day, time_slot
        `, [req.params.course_id]);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/schedules', async (req, res) => {
    const { course_id, classroom_id, day, time_slot } = req.body;
    try {
        const result = await pool.query(`
            INSERT INTO "Schedule" (course_id, classroom_id, day, time_slot)
            VALUES ($1,$2,$3,$4) RETURNING *
        `, [course_id, classroom_id, day, time_slot]);
        res.status(201).json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/schedules/:id', async (req, res) => {
    const { course_id, classroom_id, day, time_slot } = req.body;
    try {
        const result = await pool.query(`
            UPDATE "Schedule" 
            SET course_id=$1, classroom_id=$2, day=$3, time_slot=$4
            WHERE id=$5 RETURNING *
        `, [course_id, classroom_id, day, time_slot, req.params.id]);
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/schedules/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM "Schedule" WHERE id = $1', [req.params.id]);
        res.json({ message: "Schedule deleted successfully" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Dynamic Routes for remaining tables
const dynamicEntities = [
    { path: 'enrollments', table: 'Enrollment', cols: ['student_id', 'course_id', 'semester_id'] },
    { path: 'attendances', table: 'Attendance', cols: ['student_id', 'course_id', 'date', 'status'] },
    { path: 'exams', table: 'Exam', cols: ['course_id', 'name', 'exam_date', 'total_marks'] },
    { path: 'results', table: 'Result', cols: ['student_id', 'exam_id', 'marks_obtained', 'grade'] },
    { path: 'fees', table: 'Fees', cols: ['student_id', 'amount', 'paid', 'status', 'due_date'] }
];

dynamicEntities.forEach(({ path, table, cols }) => {
    app.get(`/api/${path}`, async (req, res) => {
        try {
            const result = await pool.query(`SELECT * FROM "${table}" ORDER BY id`);
            res.json(result.rows);
        } catch (err) { res.status(500).json({ error: err.message }); }
    });

    app.post(`/api/${path}`, async (req, res) => {
        const values = cols.map(col => req.body[col]);
        const placeholders = cols.map((_, i) => `$${i+1}`).join(',');
        try {
            const result = await pool.query(
                `INSERT INTO "${table}" (${cols.join(', ')}) VALUES (${placeholders}) RETURNING *`, 
                values
            );
            res.status(201).json(result.rows[0]);
        } catch (err) { res.status(500).json({ error: err.message }); }
    });
});


// ====================== SERVE FRONTEND STATIC FILES ======================
const path = require('path');

// Serve static files from public folder
app.use(express.static(path.join(__dirname, 'public')));

// Catch-all route for frontend (SPA support)
// Use a pathless middleware so Express doesn't parse the route with path-to-regexp
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ====================== START SERVER ======================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 University Management API is running on http://localhost:${PORT}`);
    console.log(`🌐 Frontend: http://localhost:${PORT}`);
    console.log(`📌 Test API: http://localhost:${PORT}/api/health`);
});