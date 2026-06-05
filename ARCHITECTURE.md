# System Architecture & Data Flow

## 🏗️ System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     WEB BROWSER (Frontend)                       │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              public/app.js (UI Layer)                    │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │   │
│  │  │ Students UI  │  │Instructors UI│  │  Admins UI   │   │   │
│  │  │              │  │              │  │              │   │   │
│  │  │ • View Assgn │  │ • Create Assgn  │ • View All  │   │   │
│  │  │ • Submit Assgn  │ • Grade Assgn   │ • Manage    │   │   │
│  │  │ • View Grade │  │ • Create Sched  │ • Full      │   │   │
│  │  │ • View Sched │  │ • Manage Sched  │ Control     │   │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘   │   │
│  └──────────────────────────────────────────────────────────┘   │
└──────────────────────────┬──────────────────────────────────────┘
                          │ HTTP Requests (GET/POST/PUT/DELETE)
                          │ JSON with JWT Token
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Express.js (Backend)                          │
│                      index.js (API Layer)                        │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              API Routes & Controllers                    │   │
│  │                                                          │   │
│  │  ┌─────────────────────────────────────────────────┐    │   │
│  │  │         Assignment API Endpoints                 │    │   │
│  │  │ GET    /api/assignments                         │    │   │
│  │  │ GET    /api/assignments/course/:id              │    │   │
│  │  │ POST   /api/assignments                         │    │   │
│  │  │ PUT    /api/assignments/:id                     │    │   │
│  │  │ DELETE /api/assignments/:id                     │    │   │
│  │  └─────────────────────────────────────────────────┘    │   │
│  │                                                          │   │
│  │  ┌─────────────────────────────────────────────────┐    │   │
│  │  │     Assignment Submission Endpoints             │    │   │
│  │  │ GET    /api/submissions/assignment/:id         │    │   │
│  │  │ GET    /api/submissions/student/:id            │    │   │
│  │  │ POST   /api/submissions                        │    │   │
│  │  │ PUT    /api/submissions/:id                    │    │   │
│  │  └─────────────────────────────────────────────────┘    │   │
│  │                                                          │   │
│  │  ┌─────────────────────────────────────────────────┐    │   │
│  │  │         Schedule API Endpoints                   │    │   │
│  │  │ GET    /api/schedules                           │    │   │
│  │  │ GET    /api/schedules/course/:id                │    │   │
│  │  │ POST   /api/schedules                           │    │   │
│  │  │ PUT    /api/schedules/:id                       │    │   │
│  │  │ DELETE /api/schedules/:id                       │    │   │
│  │  └─────────────────────────────────────────────────┘    │   │
│  │                                                          │   │
│  │  ┌─────────────────────────────────────────────────┐    │   │
│  │  │      Existing Endpoints (Departments,           │    │   │
│  │  │       Users, Courses, Students, etc.)           │    │   │
│  │  └─────────────────────────────────────────────────┘    │   │
│  │                                                          │   │
│  │  ┌─────────────────────────────────────────────────┐    │   │
│  │  │        Authentication (JWT, Bcrypt)             │    │   │
│  │  └─────────────────────────────────────────────────┘    │   │
│  └──────────────────────────────────────────────────────────┘   │
└──────────────────────────┬──────────────────────────────────────┘
                          │ SQL Queries
                          │ Database Connection Pool
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│               PostgreSQL/NeonDB (Database)                       │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              Existing Tables                            │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐             │   │
│  │  │Department│  │ Program  │  │Classroom │  ...        │   │
│  │  ├─────────┤  ├─────────┤  ├─────────┤             │   │
│  │  │id, name │  │id, name │  │id, code │             │   │
│  │  │code     │  │code     │  │building │             │   │
│  │  └──────────┘  └──────────┘  └──────────┘             │   │
│  │                                                        │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐           │   │
│  │  │User      │  │Student   │  │Course    │           │   │
│  │  ├─────────┤  ├─────────┤  ├─────────┤           │   │
│  │  │id,      │  │id, user │  │id, code │           │   │
│  │  │username │  │_id      │  │name     │           │   │
│  │  │password │  │roll_#   │  │credits  │           │   │
│  │  │role     │  │email    │  │instr_id │           │   │
│  │  └──────────┘  └──────────┘  └──────────┘           │   │
│  │                                                        │   │
│  │  ┌──────────────────────────────────────────────┐   │   │
│  │  │         NEW TABLES (This Implementation)      │   │   │
│  │  │                                              │   │   │
│  │  │  ┌────────────────────────────────────────┐ │   │   │
│  │  │  │ Assignment Table                       │ │   │   │
│  │  │  │ id | course_id | title | description  │ │   │   │
│  │  │  │ deadline | total_marks | status       │ │   │   │
│  │  │  │ created_at | updated_at               │ │   │   │
│  │  │  └────────────────────────────────────────┘ │   │   │
│  │  │                                              │   │   │
│  │  │  ┌────────────────────────────────────────┐ │   │   │
│  │  │  │ AssignmentSubmission Table             │ │   │   │
│  │  │  │ id | assignment_id | student_id       │ │   │   │
│  │  │  │ submission_text | file_url             │ │   │   │
│  │  │  │ submitted_date | marks_obtained       │ │   │   │
│  │  │  │ feedback | status | graded_date       │ │   │   │
│  │  │  └────────────────────────────────────────┘ │   │   │
│  │  │                                              │   │   │
│  │  │  ┌────────────────────────────────────────┐ │   │   │
│  │  │  │ Schedule Table                         │ │   │   │
│  │  │  │ id | course_id | classroom_id        │ │   │   │
│  │  │  │ day | time_slot | created_at         │ │   │   │
│  │  │  └────────────────────────────────────────┘ │   │   │
│  │  │                                              │   │   │
│  │  └──────────────────────────────────────────────┘   │   │
│  │                                                        │   │
│  │  ┌─────────────────────────────────────────────────┐  │   │
│  │  │         Existing Tables (Enrollment,           │  │   │
│  │  │        Attendance, Results, Exam, Fees, etc.)  │  │   │
│  │  └─────────────────────────────────────────────────┘  │   │
│  │                                                        │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## 🔄 Data Flow Diagrams

### Student Assignment Submission Flow
```
┌──────────┐
│ Student  │
│ Logs In  │
└────┬─────┘
     │ Token Generated
     ▼
┌──────────────────────┐
│ View Assignments     │
│ GET /api/            │
│ assignments          │
└────┬─────────────────┘
     │ Show enrolled courses' assignments
     ▼
┌──────────────────────┐
│ Click Submit         │
│ on Assignment        │
└────┬─────────────────┘
     │ Open Submit Form
     ▼
┌──────────────────────┐
│ Enter Solution       │
│ + Optional File URL  │
└────┬─────────────────┘
     │ POST /api/submissions
     ▼
┌──────────────────────┐
│ Submission Saved     │
│ Status: submitted    │
└────┬─────────────────┘
     │ Later: Instructor Grades
     ▼
┌──────────────────────┐
│ View Grade           │
│ Marks + Feedback     │
│ Status: graded       │
└──────────────────────┘
```

### Instructor Assignment Creation Flow
```
┌──────────────┐
│ Instructor   │
│ Logs In      │
└────┬─────────┘
     │ Token Generated
     ▼
┌──────────────────────┐
│ Navigate to          │
│ Assignments Menu     │
└────┬─────────────────┘
     │ Display My Assignments
     ▼
┌──────────────────────┐
│ Click Create         │
│ Assignment           │
└────┬─────────────────┘
     │ Open Form
     ▼
┌──────────────────────┐
│ Fill Details:        │
│ • Title              │
│ • Description        │
│ • Deadline           │
│ • Total Marks        │
└────┬─────────────────┘
     │ POST /api/assignments
     ▼
┌──────────────────────┐
│ Assignment Created   │
│ Status: active       │
└────┬─────────────────┘
     │ Students see this assignment
     ▼
┌──────────────────────┐
│ Click View           │
│ Submissions          │
└────┬─────────────────┘
     │ See all student submissions
     ▼
┌──────────────────────┐
│ Click Grade on       │
│ Submission           │
└────┬─────────────────┘
     │ Enter Marks + Feedback
     ▼
┌──────────────────────┐
│ Submission Graded    │
│ Status: graded       │
└──────────────────────┘
```

### Schedule Management Flow
```
Instructor                          Database                        Student
┌────────────┐                                                    ┌───────────┐
│ Create     │                                                    │ View      │
│ Schedule   │                                                    │ Schedule  │
└─────┬──────┘                                                    └─────▲─────┘
      │                                                                 │
      │ POST /api/schedules                                            │
      │ (course_id, classroom_id, day, time_slot)                     │
      ├────────────────────────┬────────────────────────────────┬─────┘
      │                        │                                │
      ▼                        ▼                                │
┌─────────────────────┐  ┌──────────────────────────┐          │
│ Validate Data       │  │ Insert into Schedule     │          │
│ - Course exists     │  │ Table                    │          │
│ - Classroom exists  │  │                          │          │
│ - Day valid         │  │ Return Schedule with ID  │          │
│ - Time format ok    │  └──────────────────────────┘          │
└─────┬───────────────┘                                         │
      │                                                         │
      │ Success Response                                        │
      ▼                                                         │
┌──────────────────────┐     GET /api/schedules      ┌────────┘
│ Confirm Creation     │   /course/:student_courses  │
│ Show in My Schedules │◄─────────────────────────┬──┴─────┐
└──────────────────────┘                          │         │
                                                   │         │
                                                   ▼         ▼
                                            ┌──────────────────────┐
                                            │ Filter schedules for │
                                            │ enrolled courses     │
                                            │ Sort by day (Mon-Sun)│
                                            └──────────────────────┘
```

## 📊 Entity Relationship Diagram

```
┌──────────────────┐
│   Department     │
│ ┌──────────────┐ │
│ │ id (PK)      │ │
│ │ name         │ │
│ │ code         │ │
│ └──────────────┘ │
└────────┬─────────┘
         │ 1:N
         │
    ┌────▼──────────┐
    │               │
    │               │
    ▼               ▼
┌──────────────┐ ┌──────────────────┐
│ Program      │ │ Instructor       │
├──────────────┤ ├──────────────────┤
│ id (PK)      │ │ id (PK)          │
│ dept_id (FK) │ │ user_id (FK)     │
│ name         │ │ dept_id (FK)     │
└──────────────┘ │ name, email      │
                 └────────┬─────────┘
                          │
                          │ 1:N
                          │
┌──────────────┐ ┌────────▼──────────┐
│ Classroom    │ │ Course           │
├──────────────┤ ├──────────────────┤
│ id (PK)      │ │ id (PK)          │
│ code         │ │ dept_id (FK)     │
│ building     │ │ instr_id (FK)    │
│ capacity     │ │ code, name       │
└──────┬───────┘ │ credits          │
       │         └────────┬─────────┘
       │ 1:N               │ 1:N
       │                   │
       │        ┌──────────┼──────────────┐
       │        │          │              │
       │        ▼          ▼              ▼
       │   ┌─────────┐ ┌──────────────┐ ┌─────────────────────┐
       │   │Schedule │ │Assignment    │ │ Enrollment          │
       │   ├─────────┤ ├──────────────┤ ├─────────────────────┤
       │   │ id (PK) │ │ id (PK)      │ │ id (PK)             │
       └───┤crs_id*─┤ │ crs_id* (FK) │ │ student_id (FK)     │
           │cls_id*─┤ │ title        │ │ course_id (FK)      │
           │day     │ │ description  │ │ semester_id (FK)    │
           │time    │ │ deadline     │ └─────────────────────┘
           └─────────┘ │ marks        │         │ 1:N
                       │ status       │         │
                       └────┬──────────┘         │
                            │ 1:N               │
                            │                   │
                            ▼                   ▼
                       ┌──────────────────────────────┐
                       │ AssignmentSubmission         │
                       ├──────────────────────────────┤
                       │ id (PK)                      │
                       │ assign_id (FK)               │
                       │ student_id (FK)              │
                       │ submission_text              │
                       │ file_url                     │
                       │ marks_obtained               │
                       │ feedback                     │
                       │ status                       │
                       │ submitted_date               │
                       │ graded_date                  │
                       └──────────────────────────────┘
                              ▲
                              │ Many
                              │
                           Student
                        ┌──────────────┐
                        │ id (PK)      │
                        │ user_id (FK) │
                        │ name         │
                        │ roll_number  │
                        │ email        │
                        │ gpa          │
                        └──────────────┘

(FK) = Foreign Key
(PK) = Primary Key
1:N = One to Many relationship
```

## 🔐 Authentication & Authorization Flow

```
┌─────────────┐
│  Browser    │
│  Login Form │
└────────┬────┘
         │ POST /api/login
         │ (username, password)
         ▼
┌────────────────────────┐
│ Express Server         │
│ - Hash password        │
│ - Compare with DB      │
└────────┬───────────────┘
         │
    ┌────┴────┐
    │          │
    ▼          ▼
 VALID    INVALID
    │          │
    │          └──→ Return 401 Error
    │
    ▼
┌─────────────────────────────┐
│ Generate JWT Token          │
│ Payload: { id, role, user } │
│ Expiry: 8 hours             │
└────────┬────────────────────┘
         │
         ▼
┌──────────────────────────┐
│ Store in localStorage    │
│ token & user info        │
└────────┬─────────────────┘
         │
         ▼
┌──────────────────────────┐
│ All API Requests Now:    │
│ Include Token in Header  │
│ Authorization: Bearer X  │
└────────┬─────────────────┘
         │
         ▼
┌──────────────────────────────┐
│ Server Middleware:           │
│ - Verify Token Signature     │
│ - Check Expiry               │
│ - Check User Role            │
│ - Check Resource Access      │
└────────┬─────────────────────┘
         │
    ┌────┴──────┐
    │            │
    ▼            ▼
 VALID     INVALID (401/403)
    │            │
    │            └──→ Return Error
    │
    ▼
┌──────────────────────────┐
│ Process API Request      │
│ - Get user context       │
│ - Filter data by role    │
│ - Execute query          │
└────────┬─────────────────┘
         │
         ▼
┌──────────────────────────┐
│ Return Data              │
│ (Filtered by role)       │
└──────────────────────────┘
```

## 📱 API Request/Response Examples

### Create Assignment Request
```javascript
POST /api/assignments
Headers:
  Content-Type: application/json
  Authorization: Bearer eyJhbGciOiJIUzI1NiIs...

Body:
{
  "course_id": 1,
  "title": "Assignment 1: Variables",
  "description": "Write programs using variables",
  "deadline": "2024-06-30T23:59:59",
  "total_marks": 100,
  "status": "active"
}

Response (201):
{
  "id": 5,
  "course_id": 1,
  "title": "Assignment 1: Variables",
  "description": "Write programs using variables",
  "deadline": "2024-06-30T23:59:59.000Z",
  "total_marks": 100,
  "status": "active",
  "created_at": "2024-06-15T10:30:00.000Z",
  "updated_at": "2024-06-15T10:30:00.000Z"
}
```

### Submit Assignment Request
```javascript
POST /api/submissions
Headers:
  Content-Type: application/json
  Authorization: Bearer eyJhbGciOiJIUzI1NiIs...

Body:
{
  "assignment_id": 5,
  "student_id": 10,
  "submission_text": "Here's my solution: ...",
  "file_url": "https://example.com/solution.pdf"
}

Response (201):
{
  "id": 23,
  "assignment_id": 5,
  "student_id": 10,
  "submission_text": "Here's my solution: ...",
  "file_url": "https://example.com/solution.pdf",
  "submitted_date": "2024-06-15T14:30:00.000Z",
  "marks_obtained": null,
  "feedback": null,
  "status": "submitted",
  "graded_date": null,
  "created_at": "2024-06-15T14:30:00.000Z"
}
```

### Grade Submission Request
```javascript
PUT /api/submissions/23
Headers:
  Content-Type: application/json
  Authorization: Bearer eyJhbGciOiJIUzI1NiIs...

Body:
{
  "marks_obtained": 85,
  "feedback": "Good solution! Improve comments.",
  "status": "graded"
}

Response (200):
{
  "id": 23,
  "assignment_id": 5,
  "student_id": 10,
  "marks_obtained": 85,
  "feedback": "Good solution! Improve comments.",
  "status": "graded",
  "graded_date": "2024-06-16T10:00:00.000Z",
  ...
}
```

---

This architecture ensures:
- ✅ Scalability
- ✅ Security
- ✅ Role-based access control
- ✅ Data integrity
- ✅ Efficient queries with proper indexing
