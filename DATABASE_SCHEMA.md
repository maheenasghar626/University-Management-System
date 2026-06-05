# University Management System - Database Schema

## Required Tables for Assignment & Schedule Features

### 1. Assignment Table
```sql
CREATE TABLE IF NOT EXISTS "Assignment" (
    id SERIAL PRIMARY KEY,
    course_id INTEGER NOT NULL REFERENCES "Course"(id),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    deadline TIMESTAMP NOT NULL,
    total_marks INTEGER DEFAULT 100,
    status VARCHAR(50) DEFAULT 'active' CHECK(status IN ('active', 'closed', 'archived')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_assignment_course ON "Assignment"(course_id);
CREATE INDEX idx_assignment_deadline ON "Assignment"(deadline);
```

### 2. AssignmentSubmission Table
```sql
CREATE TABLE IF NOT EXISTS "AssignmentSubmission" (
    id SERIAL PRIMARY KEY,
    assignment_id INTEGER NOT NULL REFERENCES "Assignment"(id),
    student_id INTEGER NOT NULL REFERENCES "Student"(id),
    submission_text TEXT,
    file_url VARCHAR(500),
    submitted_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    marks_obtained INTEGER,
    feedback TEXT,
    status VARCHAR(50) DEFAULT 'submitted' CHECK(status IN ('submitted', 'graded', 'late')),
    graded_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_submission_assignment ON "AssignmentSubmission"(assignment_id);
CREATE INDEX idx_submission_student ON "AssignmentSubmission"(student_id);
CREATE UNIQUE INDEX idx_submission_unique ON "AssignmentSubmission"(assignment_id, student_id);
```

### 3. Schedule Table
```sql
CREATE TABLE IF NOT EXISTS "Schedule" (
    id SERIAL PRIMARY KEY,
    course_id INTEGER NOT NULL REFERENCES "Course"(id),
    classroom_id INTEGER NOT NULL REFERENCES "Classroom"(id),
    day VARCHAR(20) NOT NULL CHECK(day IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')),
    time_slot VARCHAR(10) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_schedule_course ON "Schedule"(course_id);
CREATE INDEX idx_schedule_classroom ON "Schedule"(classroom_id);
CREATE INDEX idx_schedule_day ON "Schedule"(day);
```

## How to Create These Tables

1. **Using SQL Client:**
   - Connect to your PostgreSQL/NeonDB database
   - Run the SQL queries above in order
   - Verify tables are created with `\dt` command

2. **Using DBeaver or pgAdmin:**
   - Right-click on your database
   - Select "New" → "Table"
   - Enter the table name and columns as per schema above

## Features Enabled

### For Students:
- ✅ View assignments for enrolled courses
- ✅ Submit assignments (text or file URL)
- ✅ View assignment grades and feedback
- ✅ View class schedule
- ✅ Track submission status (submitted/pending/graded)

### For Instructors/Faculty:
- ✅ Create assignments for courses
- ✅ View all submissions for an assignment
- ✅ Grade submissions with marks and feedback
- ✅ Delete assignments
- ✅ Create and manage class schedules
- ✅ View their courses' schedules

### For Admins:
- ✅ View all assignments and schedules
- ✅ View all submissions
- ✅ Full management access

## API Endpoints

### Assignment Endpoints:
- `GET /api/assignments` - Get all assignments
- `GET /api/assignments/course/:course_id` - Get assignments for a course
- `POST /api/assignments` - Create new assignment
- `PUT /api/assignments/:id` - Update assignment
- `DELETE /api/assignments/:id` - Delete assignment

### Submission Endpoints:
- `GET /api/submissions/assignment/:assignment_id` - Get submissions for assignment
- `GET /api/submissions/student/:student_id` - Get submissions by student
- `POST /api/submissions` - Submit assignment
- `PUT /api/submissions/:id` - Grade submission

### Schedule Endpoints:
- `GET /api/schedules` - Get all schedules
- `GET /api/schedules/course/:course_id` - Get schedules for a course
- `POST /api/schedules` - Create new schedule
- `PUT /api/schedules/:id` - Update schedule
- `DELETE /api/schedules/:id` - Delete schedule

## Sample Data (Optional)

```sql
-- Insert sample assignment
INSERT INTO "Assignment" (course_id, title, description, deadline, total_marks, status)
VALUES (1, 'Assignment 1', 'First assignment of the semester', '2024-06-30 23:59:59', 100, 'active');

-- Insert sample schedule
INSERT INTO "Schedule" (course_id, classroom_id, day, time_slot)
VALUES (1, 1, 'Monday', '09:00-10:30');
```
