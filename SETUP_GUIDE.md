# Quick Setup Guide - Assignment & Schedule Features

## ✅ What's Been Added

1. **Backend API Routes** for assignments and schedules
2. **Frontend UI Components** for all user roles
3. **Database Schema** documentation
4. **Comprehensive Feature Guide**

## 🔧 Setup Steps

### Step 1: Create Database Tables

Open your PostgreSQL/NeonDB client and run:

```sql
-- Assignment Table
CREATE TABLE IF NOT EXISTS "Assignment" (
    id SERIAL PRIMARY KEY,
    course_id INTEGER NOT NULL REFERENCES "Course"(id),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    deadline TIMESTAMP NOT NULL,
    total_marks INTEGER DEFAULT 100,
    status VARCHAR(50) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Assignment Submission Table
CREATE TABLE IF NOT EXISTS "AssignmentSubmission" (
    id SERIAL PRIMARY KEY,
    assignment_id INTEGER NOT NULL REFERENCES "Assignment"(id),
    student_id INTEGER NOT NULL REFERENCES "Student"(id),
    submission_text TEXT,
    file_url VARCHAR(500),
    submitted_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    marks_obtained INTEGER,
    feedback TEXT,
    status VARCHAR(50) DEFAULT 'submitted',
    graded_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Schedule Table
CREATE TABLE IF NOT EXISTS "Schedule" (
    id SERIAL PRIMARY KEY,
    course_id INTEGER NOT NULL REFERENCES "Course"(id),
    classroom_id INTEGER NOT NULL REFERENCES "Classroom"(id),
    day VARCHAR(20) NOT NULL,
    time_slot VARCHAR(10) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Indexes (recommended for performance)
CREATE INDEX idx_assignment_course ON "Assignment"(course_id);
CREATE INDEX idx_assignment_deadline ON "Assignment"(deadline);
CREATE INDEX idx_submission_assignment ON "AssignmentSubmission"(assignment_id);
CREATE INDEX idx_submission_student ON "AssignmentSubmission"(student_id);
CREATE INDEX idx_schedule_course ON "Schedule"(course_id);
CREATE INDEX idx_schedule_classroom ON "Schedule"(classroom_id);
```

### Step 2: Start Your Application

```bash
npm start
# or for development
npm run dev
```

### Step 3: Test the Features

#### Option A: Via Web Interface

1. **Login as Instructor:**
   - Navigate to "Assignments" → Click "Create Assignment"
   - Fill in assignment details and create
   - Navigate to "Schedules" → Click "Add Schedule"
   - Select day, time, course, and classroom

2. **Login as Student:**
   - Go to "Assignments" to see created assignments
   - Click "Submit" and fill in your solution
   - View your submissions and grades
   - Check "Schedule" to see class timings

3. **Login as Admin:**
   - View all assignments and schedules in the system

#### Option B: Via API (Using cURL/Postman)

```bash
# Login and get token
curl -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"instructor1","password":"password"}'

# Get the token from response
export TOKEN="your_token_here"

# Create assignment
curl -X POST http://localhost:3000/api/assignments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "course_id": 1,
    "title": "Assignment 1",
    "description": "First assignment",
    "deadline": "2024-06-30T23:59:59",
    "total_marks": 100,
    "status": "active"
  }'

# Get all assignments
curl -X GET http://localhost:3000/api/assignments \
  -H "Authorization: Bearer $TOKEN"

# Create schedule
curl -X POST http://localhost:3000/api/schedules \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "course_id": 1,
    "classroom_id": 1,
    "day": "Monday",
    "time_slot": "09:00-10:30"
  }'
```

## 📋 Sample Data for Testing

```sql
-- Sample assignment
INSERT INTO "Assignment" (course_id, title, description, deadline, total_marks, status)
VALUES (1, 'Arrays & Loops', 'Write programs using arrays and loops', '2024-06-30T23:59:59', 100, 'active');

-- Sample schedule
INSERT INTO "Schedule" (course_id, classroom_id, day, time_slot)
VALUES (1, 1, 'Monday', '09:00-10:30');
VALUES (1, 1, 'Wednesday', '09:00-10:30');
VALUES (1, 1, 'Friday', '09:00-10:30');
```

## 📁 File Structure

```
/workspaces/University-Management-System/
├── index.js                    (Updated with new routes)
├── public/
│   └── app.js                 (Updated with new UI functions)
├── DATABASE_SCHEMA.md         (NEW - Schema documentation)
├── FEATURES_GUIDE.md          (NEW - Complete feature guide)
└── SETUP_GUIDE.md             (NEW - This file)
```

## ✨ New Features at a Glance

### Menu Items Added
- **Students**: Assignments, Schedule
- **Instructors**: Assignments, Schedules  
- **Admins**: Assignments, Schedules

### New API Endpoints (20+ endpoints)

**Assignments:**
- `GET/POST /api/assignments`
- `GET /api/assignments/course/:id`
- `PUT/DELETE /api/assignments/:id`

**Submissions:**
- `GET /api/submissions/assignment/:id`
- `GET /api/submissions/student/:id`
- `POST /api/submissions`
- `PUT /api/submissions/:id`

**Schedules:**
- `GET/POST /api/schedules`
- `GET /api/schedules/course/:id`
- `PUT/DELETE /api/schedules/:id`

## 🧪 Testing Checklist

- [ ] Create assignment as instructor
- [ ] View assignment as student (if enrolled)
- [ ] Submit assignment as student
- [ ] View submissions as instructor
- [ ] Grade submission with marks and feedback
- [ ] View grade as student
- [ ] Create schedule as instructor
- [ ] View schedule as student
- [ ] Delete assignment as instructor
- [ ] Delete schedule as instructor

## ⚠️ Important Notes

1. **Database**: Ensure all 3 tables are created before testing
2. **Enrollment**: Students must be enrolled in a course to see assignments
3. **Courses**: Assignments and schedules must reference valid courses
4. **Classrooms**: Schedules must reference valid classrooms

## 🐛 Troubleshooting

### Assignments not showing up
- Check student is enrolled in the course
- Verify assignment status is "active"
- Confirm course_id exists

### Can't submit assignment
- Ensure you're logged in as a student
- Verify you have a student profile
- Check you're enrolled in the course

### Schedule not visible
- Verify schedule is created for your course
- Check classroom exists
- Ensure course enrollment

### API errors
- Check token is valid and not expired
- Verify JSON format is correct
- Check all required fields are included

## 📚 Documentation Files

- **DATABASE_SCHEMA.md** - Complete SQL schema and table definitions
- **FEATURES_GUIDE.md** - Detailed feature documentation
- **This file** - Quick setup and testing guide

## ✅ Verification

After setup, verify by:
1. Check tables exist: `\dt` in psql
2. Test endpoint: `curl http://localhost:3000/api/health`
3. Login and use UI
4. Check browser console for any errors

## 🚀 You're All Set!

The assignment and schedule features are now fully integrated. Start by:
1. Creating a test assignment
2. Enrolling a test student in the course
3. Submitting the assignment as student
4. Grading it as instructor
5. Checking the grade as student

Enjoy! 🎓
