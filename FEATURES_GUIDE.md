# Assignment & Schedule Management Features

## Overview

This document describes the new Assignment and Schedule management features added to the University Management System.

## Features Added

### 1. **Assignment Management**

#### For Instructors:
- **Create Assignments**: Instructors can create new assignments for their courses
  - Set title, description, deadline, and total marks
  - Assignments are automatically associated with their courses
  
- **View Submissions**: Track all student submissions for each assignment
  - See submission dates and status
  - Review submission text/files
  
- **Grade Submissions**: Provide marks and feedback to students
  - Assign marks (must be ≤ total_marks)
  - Add detailed feedback
  - Automatically notify grading status

- **Delete Assignments**: Remove assignments (only if no submissions exist)

#### For Students:
- **View Assignments**: See all assignments for enrolled courses
  - View deadline, total marks, and assignment status
  - See your submission status
  
- **Submit Assignments**: Complete and submit assignments
  - Enter submission text
  - Upload file URL (optional)
  - Get confirmation of submission
  
- **Track Grades**: View marks and feedback from instructors
  - See graded submissions with marks
  - Read instructor feedback

### 2. **Class Schedule Management**

#### For Instructors:
- **Create Schedules**: Add class timings for each course
  - Select day of week
  - Set time slot
  - Assign classroom
  
- **View Schedules**: See all scheduled classes
  - Organized by day and time
  
- **Delete Schedules**: Remove schedule entries

#### For Students:
- **View Schedule**: See all class timings for enrolled courses
  - Organized by day of week
  - Shows classroom location and instructor name

#### For Admins:
- **Full Access**: View and manage all schedules

## User Interface

### Menu Items Added:
- **For Students**: 
  - "Assignments" - View and submit assignments
  - "Schedule" - View class schedule
  
- **For Instructors/Faculty**: 
  - "Assignments" - Create and grade assignments
  - "Schedules" - Manage class schedules
  
- **For Admins**: 
  - "Assignments" - View all system assignments
  - "Schedules" - View all system schedules

## Database Schema

The implementation requires 3 main tables:

1. **Assignment** - Stores assignment information
2. **AssignmentSubmission** - Tracks student submissions
3. **Schedule** - Stores class schedule information

See [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) for detailed schema and SQL creation scripts.

## API Usage Examples

### Creating an Assignment
```javascript
POST /api/assignments
{
    "course_id": 1,
    "title": "Assignment 1: Variables",
    "description": "Create variables and perform operations",
    "deadline": "2024-06-30T23:59:59",
    "total_marks": 100,
    "status": "active"
}
```

### Submitting an Assignment
```javascript
POST /api/submissions
{
    "assignment_id": 1,
    "student_id": 5,
    "submission_text": "Here is my assignment solution...",
    "file_url": "https://example.com/my-solution.pdf"
}
```

### Grading a Submission
```javascript
PUT /api/submissions/1
{
    "marks_obtained": 85,
    "feedback": "Good work! Improve documentation.",
    "status": "graded"
}
```

### Creating a Schedule
```javascript
POST /api/schedules
{
    "course_id": 1,
    "classroom_id": 5,
    "day": "Monday",
    "time_slot": "09:00-10:30"
}
```

## Workflow Example

### Student Workflow:
1. **Login** as a student
2. Navigate to **Assignments** menu
3. Click **Submit** on an assignment
4. Fill in submission text and optional file URL
5. Click **Submit** button
6. Check back later to see grades and feedback
7. View schedule in **Schedule** menu to know class times

### Instructor Workflow:
1. **Login** as an instructor
2. Navigate to **Assignments** menu
3. Click **Create Assignment**
4. Fill in assignment details and click **Create**
5. As students submit, click **View** to see submissions
6. Click **Grade** on each submission to assign marks and feedback
7. Manage **Schedules** to set class timings

## Status Codes

### Assignment Status:
- **active** - Assignment is available for submission
- **closed** - No new submissions accepted
- **archived** - Assignment is archived

### Submission Status:
- **submitted** - Awaiting grading
- **graded** - Graded and feedback provided
- **late** - Submitted after deadline

## Validation Rules

1. **Deadline**: Must be a valid future timestamp
2. **Total Marks**: Must be a positive integer
3. **Day**: Must be one of Mon-Sun
4. **Time Slot**: Must be in HH:MM-HH:MM format (e.g., "09:00-10:30")
5. **Marks Obtained**: Cannot exceed total_marks
6. **Student**: Can only submit one assignment once per assignment

## Error Handling

The system handles common errors:
- Missing required fields
- Invalid course/student/classroom IDs
- Duplicate submissions
- Invalid date/time formats
- Unauthorized access

## Security Notes

- All endpoints require authentication token
- Students can only view/submit their own assignments
- Instructors can only manage assignments for their courses
- Admins have full access to all features

## Future Enhancement Ideas

- 📧 Email notifications for submissions and grades
- 📎 File upload (instead of just URLs)
- 📊 Assignment analytics and grade distribution
- 🔄 Submission revision/resubmission workflow
- 📱 Mobile app integration
- ⏰ Automated deadline reminders
- 📝 Rubric-based grading
- 🗂️ Assignment templates

## Troubleshooting

### Assignments not showing:
- Ensure assignment course_id matches your enrolled courses
- Check assignment status is "active"

### Cannot submit assignment:
- Verify you're enrolled in the course
- Check deadline hasn't passed
- Ensure submission text is not empty

### Schedule not displaying:
- Verify you're enrolled in the course
- Check schedule exists in database
- Ensure classroom_id is valid

## Support

For issues or questions:
1. Check the DATABASE_SCHEMA.md for setup instructions
2. Verify all tables are created correctly
3. Check API endpoints in index.js
4. Review error messages in browser console
