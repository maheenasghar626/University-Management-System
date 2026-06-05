// Global state
let currentUser = null;
let currentToken = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('loginForm');
    if (form) {
        form.addEventListener('submit', handleLogin);
    }

    const logoutBtn = document.getElementById('btnLogout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    const contentArea = document.getElementById('contentArea');
    if (contentArea) {
        contentArea.addEventListener('click', handleContentClick);
    }

    const stored = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (stored && token) {
        currentUser = JSON.parse(stored);
        currentToken = token;
        showDashboard();
    } else {
        showLogin();
    }
});

// LOGIN HANDLER
async function handleLogin(event) {
    event.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const msgEl = document.getElementById('loginMessage');
    msgEl.innerText = '';

    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        
        if (!res.ok) {
            msgEl.innerText = data.error || 'Login failed';
            return;
        }

        currentUser = data.user;
        currentToken = data.token;
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('token', data.token);
        
        document.getElementById('loginForm').reset();
        showDashboard();
    } catch (err) {
        msgEl.innerText = 'Server not reachable: ' + err.message;
    }
}

// LOGOUT HANDLER
function handleLogout() {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    currentUser = null;
    currentToken = null;
    showLogin();
}

// SHOW LOGIN
function showLogin() {
    document.getElementById('loginContainer').style.display = 'flex';
    document.getElementById('dashboardContainer').style.display = 'none';
}

// SHOW DASHBOARD
function showDashboard() {
    document.getElementById('loginContainer').style.display = 'none';
    document.getElementById('dashboardContainer').style.display = 'block';
    document.getElementById('userDisplay').innerText = `${currentUser.name} (${currentUser.role})`;
    renderSidebar();
    const role = currentUser.role.toLowerCase();
    if (role === 'admin') {
        renderAdminDashboard();
    } else if (role === 'faculty' || role === 'instructor') {
        renderInstructorDashboard();
    } else if (role === 'student') {
        renderStudentDashboard();
    } else {
        renderAdminDashboard();
    }
}

// RENDER SIDEBAR
function renderSidebar() {
    const nav = document.getElementById('sidebarNav');
    nav.innerHTML = '';
    
    const role = currentUser.role.toLowerCase();
    
    const menuItems = {
        admin: [
            { label: 'Dashboard', action: 'renderAdminDashboard' },
            { label: 'Departments', action: 'renderDepartments' },
            { label: 'Programs', action: 'renderPrograms' },
            { label: 'Classrooms', action: 'renderClassrooms' },
            { label: 'Users', action: 'renderUsers' },
            { label: 'Courses', action: 'renderCourses' },
            { label: 'Students', action: 'renderStudents' },
            { label: 'Instructors', action: 'renderInstructors' },
            { label: 'Assignments', action: 'renderAllAssignments' },
            { label: 'Schedules', action: 'renderAllSchedules' }
        ],
        faculty: [
            { label: 'Dashboard', action: 'renderInstructorDashboard' },
            { label: 'My Courses', action: 'renderMyCourses' },
            { label: 'Students', action: 'renderStudentList' },
            { label: 'Attendance', action: 'renderAttendance' },
            { label: 'Results', action: 'renderResults' },
            { label: 'Assignments', action: 'renderInstructorAssignments' },
            { label: 'Schedules', action: 'renderInstructorSchedules' }
        ],
        instructor: [
            { label: 'Dashboard', action: 'renderInstructorDashboard' },
            { label: 'My Courses', action: 'renderMyCourses' },
            { label: 'Students', action: 'renderStudentList' },
            { label: 'Attendance', action: 'renderAttendance' },
            { label: 'Results', action: 'renderResults' },
            { label: 'Assignments', action: 'renderInstructorAssignments' },
            { label: 'Schedules', action: 'renderInstructorSchedules' }
        ],
        student: [
            { label: 'Dashboard', action: 'renderStudentDashboard' },
            { label: 'My Profile', action: 'renderMyProfile' },
            { label: 'Courses', action: 'renderCourses' },
            { label: 'Enrollments', action: 'renderEnrollments' },
            { label: 'Attendance', action: 'renderMyAttendance' },
            { label: 'Results', action: 'renderMyResults' },
            { label: 'Fees', action: 'renderMyFees' },
            { label: 'Assignments', action: 'renderStudentAssignments' },
            { label: 'Schedule', action: 'renderStudentSchedule' }
        ]
    };

    const items = menuItems[role] || [];
    items.forEach(item => {
        const btn = document.createElement('button');
        btn.className = 'nav-btn';
        btn.innerText = item.label;
        btn.onclick = () => window[item.action]();
        nav.appendChild(btn);
    });
}

// ADMIN FUNCTIONS
async function renderAdminDashboard() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading dashboard...</p>';

    try {
        const [usersRes, studentsRes, instructorsRes, departmentsRes] = await Promise.all([
            fetch('/api/users', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/students', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/instructors', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/departments', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);

        const [users, students, instructors, departments] = await Promise.all([
            usersRes.json(),
            studentsRes.json(),
            instructorsRes.json(),
            departmentsRes.json()
        ]);

        const userRoles = users.reduce((acc, user) => {
            const role = (user.role || 'unknown').toLowerCase();
            acc[role] = (acc[role] || 0) + 1;
            return acc;
        }, {});

        const studentByDept = departments.map(dept => ({
            label: dept.name,
            value: students.filter(student => student.department_id === dept.id).length
        }));

        const instructorByDept = departments.map(dept => ({
            label: dept.name,
            value: instructors.filter(instr => instr.department_id === dept.id).length
        }));

        const userGraphHtml = renderBarGraph(userRoles, 'User Roles');
        const studentGraphHtml = renderSimpleGraph(studentByDept, 'Students by Department');
        const instructorGraphHtml = renderSimpleGraph(instructorByDept, 'Instructors by Department');

        // Convert user roles to pie chart format
        const userRolePieData = Object.entries(userRoles).map(([label, value]) => ({
            label: label.charAt(0).toUpperCase() + label.slice(1),
            value: value
        }));

        content.innerHTML = `
            <div class="content-header">
                <h2>Admin Dashboard</h2>
            </div>
            <div class="dashboard-grid">
                <div class="stat-card">
                    <h3>Total Users</h3>
                    <p>${users.length}</p>
                </div>
                <div class="stat-card">
                    <h3>Total Students</h3>
                    <p>${students.length}</p>
                </div>
                <div class="stat-card">
                    <h3>Total Instructors</h3>
                    <p>${instructors.length}</p>
                </div>
            </div>
            <div class="graphs-grid">
                ${renderPieChartHTML('pieChartUserRoles', 'User Roles Distribution')}
                ${renderPieChartHTML('pieChartStudentsDept', 'Students by Department')}
                ${renderPieChartHTML('pieChartInstructorsDept', 'Instructors by Department')}
            </div>
        `;
        
        // Initialize pie charts after DOM is rendered
        setTimeout(() => {
            createPieChart('pieChartUserRoles', 'User Roles Distribution', userRolePieData);
            createPieChart('pieChartStudentsDept', 'Students by Department', studentByDept);
            createPieChart('pieChartInstructorsDept', 'Instructors by Department', instructorByDept);
        }, 100);
    } catch (err) {
        content.innerHTML = `<p class="error">Error loading dashboard: ${err.message}</p>`;
    }
}

function renderBarGraph(series, title) {
    const values = Object.values(series);
    const maxValue = Math.max(...values, 1);
    const total = values.reduce((s, v) => s + v, 0);
    return `
        <div class="graph-card">
            <h3>${title} <span class="muted" style="font-size:12px; margin-left:8px; color:#666;">Total: ${total}</span></h3>
            ${Object.entries(series).map(([label, value]) => `
                <div class="bar-row">
                    <span class="bar-label">${label} <span class="bar-count" style="font-size:12px; color:#333; margin-left:6px;">(${value})</span></span>
                    <span class="bar-wrap">
                        <span class="bar-fill" style="width: ${Math.round((value / maxValue) * 100)}%;">${value}</span>
                    </span>
                </div>
            `).join('')}
        </div>
    `;
}

function renderSimpleGraph(items, title) {
    const maxValue = Math.max(...items.map(item => item.value), 1);
    const sum = items.reduce((s, it) => s + (it.value || 0), 0);
    // Detect if this is GPA data (max value <= 4)
    const isGPA = maxValue <= 4;
    const total = isGPA ? (sum / Math.max(items.length, 1)).toFixed(2) : Math.round(sum);
    const formatValue = (v) => isGPA ? v.toFixed(2) : Math.round(v);
    
    return `
        <div class="graph-card">
            <h3>${title} <span class="muted" style="font-size:12px; margin-left:8px; color:#666;">Total: ${total}</span></h3>
            ${items.map(item => `
                <div class="bar-row">
                    <span class="bar-label">${item.label} <span class="bar-count" style="font-size:12px; color:#333; margin-left:6px;">(${formatValue(item.value)})</span></span>
                    <span class="bar-wrap">
                        <span class="bar-fill" style="width: ${Math.round((item.value / maxValue) * 100)}%;">${formatValue(item.value)}</span>
                    </span>
                </div>
            `).join('')}
        </div>
    `;
}

// PIE CHART FUNCTIONS - Using SVG
let chartInstances = {};

function renderPieChartHTML(elementId, title) {
    return `
        <div class="graph-card pie-chart-container">
            <h3 class="chart-title">${title}</h3>
            <div id="${elementId}" class="svg-pie-chart"></div>
        </div>
    `;
}

function createPieChart(elementId, title, data) {
    if (!data || data.length === 0) {
        console.warn(`No data for chart: ${elementId}`);
        return;
    }

    const container = document.getElementById(elementId);
    if (!container) {
        console.warn(`Container not found: ${elementId}`);
        return;
    }

    const colors = ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40', '#C9CBCF', '#FF8A65'];
    
    // Calculate percentages
    const total = data.reduce((sum, item) => sum + item.value, 0);
    if (total === 0) return;
    
    const percentages = data.map(item => (item.value / total) * 100);
    
    // Create SVG pie chart
    const svg = createSVGPie(percentages, colors.slice(0, data.length), 150, 150);
    
    // Create legend with color blocks and percentages
    const legend = data.map((item, idx) => {
        const percentage = percentages[idx].toFixed(1);
        return `
        <div class="chart-legend-item" style="border-left-color: ${colors[idx]};">
            <span class="legend-color" style="background-color: ${colors[idx]}"></span>
            <span class="legend-label">
                <strong style="color: ${colors[idx]}; font-size: 14px;">${item.label}</strong>
                <span style="color: #444; font-size: 12px;">${item.value} items <span class="legend-percentage">(${percentage}%)</span></span>
            </span>
        </div>
    `}).join('');
    
    container.innerHTML = `
        <div class="pie-chart-content">
            <div class="chart-svg-wrapper">${svg}</div>
            <div class="chart-legend">${legend}</div>
        </div>
    `;
    
    console.log(`Pie chart created: ${elementId}`);
}

function createSVGPie(percentages, colors, centerX, centerY) {
    const radius = 100;
    let svg = `<svg width="300" height="300" viewBox="0 0 300 300">`;
    
    let currentAngle = -90; // Start from top
    
    percentages.forEach((percent, idx) => {
        const sliceAngle = (percent / 100) * 360;
        const startAngle = (currentAngle * Math.PI) / 180;
        const endAngle = ((currentAngle + sliceAngle) * Math.PI) / 180;
        
        const x1 = centerX + radius * Math.cos(startAngle);
        const y1 = centerY + radius * Math.sin(startAngle);
        const x2 = centerX + radius * Math.cos(endAngle);
        const y2 = centerY + radius * Math.sin(endAngle);
        
        const largeArc = sliceAngle > 180 ? 1 : 0;
        
        const pathData = `
            M ${centerX} ${centerY}
            L ${x1} ${y1}
            A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}
            Z
        `;
        
        svg += `<path d="${pathData}" fill="${colors[idx]}" stroke="white" stroke-width="2"/>`;
        
        currentAngle += sliceAngle;
    });
    
    svg += `</svg>`;
    return svg;
}

async function renderDepartments() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading...</p>';
    
    try {
        const res = await fetch('/api/departments', {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const data = await res.json();
        
        const html = `
            <div class="content-header">
                <h2>Departments</h2>
                <button data-action="showAddDepartment" class="btn-primary">Add Department</button>
            </div>
            <table class="data-table">
                <thead>
                    <tr><th>ID</th><th>Name</th><th>Code</th><th>Action</th></tr>
                </thead>
                <tbody>
                    ${data.map(d => `
                        <tr>
                            <td>${d.id}</td>
                            <td>${d.name}</td>
                            <td>${d.code}</td>
                            <td><button data-action="deleteDepartment" data-id="${d.id}" class="btn-danger">Delete</button></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            <div id="formContainer"></div>
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

function showAddDepartmentForm() {
    const form = `
        <div class="form-card">
            <h3>Add Department</h3>
            <input type="text" id="deptName" placeholder="Department Name">
            <input type="text" id="deptCode" placeholder="Department Code">
            <button data-action="addDepartment" class="btn-primary">Create</button>
            <button data-action="cancelForm" class="btn-secondary">Cancel</button>
        </div>
    `;
    document.getElementById('formContainer').innerHTML = form;
}

async function addDepartment() {
    const name = document.getElementById('deptName').value;
    const code = document.getElementById('deptCode').value;
    
    try {
        const res = await fetch('/api/departments', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ name, code })
        });
        
        if (res.ok) {
            document.getElementById('formContainer').innerHTML = '';
            renderDepartments();
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

async function deleteDepartment(id) {
    if (!confirm('Delete this department?')) return;
    
    try {
        const res = await fetch(`/api/departments/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        if (res.ok) renderDepartments();
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

async function renderPrograms() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading...</p>';
    
    try {
        const res = await fetch('/api/programs', {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const data = await res.json();
        
        const html = `
            <div class="content-header">
                <h2>Programs</h2>
                <button data-action="showAddProgram" class="btn-primary">Add Program</button>
            </div>
            <table class="data-table">
                <thead>
                    <tr><th>ID</th><th>Name</th><th>Code</th><th>Department</th><th>Action</th></tr>
                </thead>
                <tbody>
                    ${data.map(p => `
                        <tr>
                            <td>${p.id}</td>
                            <td>${p.name}</td>
                            <td>${p.code}</td>
                            <td>${p.department_name || 'N/A'}</td>
                            <td><button data-action="deleteProgram" data-id="${p.id}" class="btn-danger">Delete</button></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

function showAddProgramForm() {
    const form = `
        <div class="form-card">
            <h3>Add Program</h3>
            <input type="text" id="progName" placeholder="Program Name">
            <input type="text" id="progCode" placeholder="Program Code">
            <input type="number" id="progDeptId" placeholder="Department ID">
            <button data-action="addProgram" class="btn-primary">Create</button>
            <button data-action="cancelForm" class="btn-secondary">Cancel</button>
        </div>
    `;
    const container = document.getElementById('contentArea');
    const existing = container.querySelector('.form-card');
    if (!existing) {
        container.innerHTML += form;
    }
}

async function addProgram() {
    const name = document.getElementById('progName').value;
    const code = document.getElementById('progCode').value;
    const department_id = document.getElementById('progDeptId').value;
    
    try {
        const res = await fetch('/api/programs', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ name, code, department_id: parseInt(department_id) })
        });
        if (res.ok) renderPrograms();
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

async function deleteProgram(id) {
    if (!confirm('Delete this program?')) return;
    try {
        await fetch(`/api/programs/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        renderPrograms();
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

function handleContentClick(event) {
    const target = event.target.closest('button');
    if (!target) return;

    const action = target.dataset.action;
    if (!action) return;

    if (action === 'showAddDepartment') {
        showAddDepartmentForm();
    } else if (action === 'deleteDepartment') {
        deleteDepartment(parseInt(target.dataset.id, 10));
    } else if (action === 'addDepartment') {
        addDepartment();
    } else if (action === 'showAddProgram') {
        showAddProgramForm();
    } else if (action === 'deleteProgram') {
        deleteProgram(parseInt(target.dataset.id, 10));
    } else if (action === 'addProgram') {
        addProgram();
    } else if (action === 'showAddAttendance') {
        showAddAttendanceForm();
    } else if (action === 'addAttendance') {
        addAttendance();
    } else if (action === 'showAddResult') {
        showAddResultForm();
    } else if (action === 'addResult') {
        addResult();
    } else if (action === 'showAddStudent') {
        showAddStudentForm();
    } else if (action === 'addStudent') {
        addStudent();
    } else if (action === 'showAddInstructor') {
        showAddInstructorForm();
    } else if (action === 'addInstructor') {
        addInstructor();
    } else if (action === 'showAddCourse') {
        showAddCourseForm();
    } else if (action === 'addCourse') {
        addCourse();
    } else if (action === 'enrollCourse') {
        enrollInCourse(parseInt(target.dataset.id, 10));
    } else if (action === 'showAddAssignment') {
        showAddAssignmentForm();
    } else if (action === 'addAssignment') {
        addAssignment();
    } else if (action === 'deleteAssignment') {
        deleteAssignment(parseInt(target.dataset.id, 10));
    } else if (action === 'submitAssignment') {
        showSubmitAssignmentForm(parseInt(target.dataset.id, 10));
    } else if (action === 'doSubmitAssignment') {
        submitAssignment();
    } else if (action === 'gradeSubmission') {
        showGradeSubmissionForm(parseInt(target.dataset.id, 10));
    } else if (action === 'doGradeSubmission') {
        gradeSubmission();
    } else if (action === 'showAddSchedule') {
        showAddScheduleForm();
    } else if (action === 'addSchedule') {
        addSchedule();
    } else if (action === 'deleteSchedule') {
        deleteSchedule(parseInt(target.dataset.id, 10));
    } else if (action === 'cancelForm') {
        const formCard = target.closest('.form-card');
        if (formCard) formCard.remove();
    }
}

async function renderClassrooms() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading...</p>';
    
    try {
        const res = await fetch('/api/classrooms', {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const data = await res.json();
        
        const html = `
            <div class="content-header">
                <h2>Classrooms</h2>
            </div>
            <table class="data-table">
                <thead>
                    <tr><th>ID</th><th>Code</th><th>Building</th><th>Capacity</th></tr>
                </thead>
                <tbody>
                    ${data.map(c => `
                        <tr>
                            <td>${c.id}</td>
                            <td>${c.code}</td>
                            <td>${c.building}</td>
                            <td>${c.capacity}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

async function renderUsers() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading...</p>';
    
    try {
        const res = await fetch('/api/users', {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const data = await res.json();
        
        const html = `
            <div class="content-header">
                <h2>Users</h2>
            </div>
            <table class="data-table">
                <thead>
                    <tr><th>ID</th><th>Username</th><th>Name</th><th>Role</th><th>Email</th></tr>
                </thead>
                <tbody>
                    ${data.map(u => `
                        <tr>
                            <td>${u.id}</td>
                            <td>${u.username}</td>
                            <td>${u.name}</td>
                            <td>${u.role}</td>
                            <td>${u.email}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

async function renderCourses() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading...</p>';
    
    try {
        const [res, studentRes, enrollmentRes] = await Promise.all([
            fetch('/api/courses', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/students', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/enrollments', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);

        const [courses, students, enrollments] = await Promise.all([res.json(), studentRes.json(), enrollmentRes.json()]);
        const role = currentUser.role.toLowerCase();
        const student = students.find(s => s.user_id == currentUser.id);
        const enrolledCourseIds = student ? enrollments.filter(e => e.student_id == student.id).map(e => e.course_id) : [];

        const html = `
            <div class="content-header">
                <h2>Courses</h2>
                ${currentUser.role.toLowerCase() === 'admin' ? '<button data-action="showAddCourse" class="btn-primary">Add Course</button>' : ''}
            </div>
            <table class="data-table">
                <thead>
                    <tr><th>ID</th><th>Code</th><th>Name</th><th>Credits</th><th>Instructor</th><th>Action</th></tr>
                </thead>
                <tbody>
                    ${courses.map(c => `
                        <tr>
                            <td>${c.id}</td>
                            <td>${c.code}</td>
                            <td>${c.name}</td>
                            <td>${c.credits}</td>
                            <td>${c.instructor_name || 'Unassigned'}</td>
                            <td>${role === 'student' ? (enrolledCourseIds.includes(c.id) ? 'Enrolled' : `<button data-action="enrollCourse" data-id="${c.id}" class="btn-primary">Enroll</button>`) : ''}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            <div id="formContainer"></div>
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

async function enrollInCourse(courseId) {
    try {
        const studentsRes = await fetch('/api/students', { headers: { 'Authorization': `Bearer ${currentToken}` } });
        const students = await studentsRes.json();
        const student = students.find(s => s.user_id == currentUser.id);
        if (!student) {
            alert('No student profile found for this user.');
            return;
        }

        const semestersRes = await fetch('/api/semesters', { headers: { 'Authorization': `Bearer ${currentToken}` } });
        const semesters = await semestersRes.json();
        const semester = semesters[0];
        if (!semester) {
            alert('No semester found.');
            return;
        }

        const res = await fetch('/api/enrollments', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ student_id: student.id, course_id: courseId, semester_id: semester.id })
        });
        if (!res.ok) {
            const data = await res.json();
            alert(data.error || 'Failed to enroll in course');
            return;
        }

        alert('Enrollment successful');
        renderCourses();
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

async function renderStudents() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading...</p>';
    
    try {
        const res = await fetch('/api/students', {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const data = await res.json();
        
        const html = `
            <div class="content-header">
                <h2>Students</h2>
                <button data-action="showAddStudent" class="btn-primary">Add Student</button>
            </div>
            <table class="data-table">
                <thead>
                    <tr><th>ID</th><th>Name</th><th>Roll Number</th><th>Email</th><th>Program</th><th>GPA</th></tr>
                </thead>
                <tbody>
                    ${data.map(s => `
                        <tr>
                            <td>${s.id}</td>
                            <td>${s.name}</td>
                            <td>${s.roll_number}</td>
                            <td>${s.email}</td>
                            <td>${s.program_name || 'N/A'}</td>
                            <td>${s.gpa}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            <div id="formContainer"></div>
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

async function renderInstructors() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading...</p>';
    
    try {
        const res = await fetch('/api/instructors', {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const data = await res.json();
        
        const html = `
            <div class="content-header">
                <h2>Instructors</h2>
                <button data-action="showAddInstructor" class="btn-primary">Add Instructor</button>
            </div>
            <table class="data-table">
                <thead>
                    <tr><th>ID</th><th>Name</th><th>Email</th><th>Department</th></tr>
                </thead>
                <tbody>
                    ${data.map(i => `
                        <tr>
                            <td>${i.id}</td>
                            <td>${i.name}</td>
                            <td>${i.email}</td>
                            <td>${i.department_name || 'N/A'}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            <div id="formContainer"></div>
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

async function showAddStudentForm() {
    try {
        const [departmentsRes, programsRes, semestersRes, usersRes] = await Promise.all([
            fetch('/api/departments', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/programs', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/semesters', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/users', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);
        const [departments, programs, semesters, users] = await Promise.all([
            departmentsRes.json(), programsRes.json(), semestersRes.json(), usersRes.json()
        ]);
        const studentUsers = users.filter(u => u.role.toLowerCase() === 'student');
        const userField = studentUsers.length > 0
            ? `<select id="studentUserId"><option value="">Select Student Account</option>${studentUsers.map(u => `<option value="${u.id}">${u.name} (${u.username})</option>`).join('')}</select>`
            : `<input type="number" id="studentUserId" placeholder="Student User ID">`;

        const departmentOptions = departments.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
        const programOptions = programs.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
        const semesterOptions = semesters.map(s => `<option value="${s.id}">${s.name} ${s.year}</option>`).join('');

        const form = `
            <div class="form-card">
                <h3>Add Student</h3>
                ${userField}
                <input type="text" id="studentName" placeholder="Full Name">
                <input type="text" id="studentRoll" placeholder="Roll Number">
                <input type="email" id="studentEmail" placeholder="Email">
                <input type="text" id="studentGender" placeholder="Gender">
                <select id="studentDeptId"><option value="">Department</option>${departmentOptions}</select>
                <select id="studentProgramId"><option value="">Program</option>${programOptions}</select>
                <select id="studentSemesterId"><option value="">Semester</option>${semesterOptions}</select>
                <input type="number" step="0.01" id="studentGpa" placeholder="GPA">
                <button data-action="addStudent" class="btn-primary">Create Student</button>
                <button data-action="cancelForm" class="btn-secondary">Cancel</button>
            </div>
        `;
        document.getElementById('formContainer').innerHTML = form;
    } catch (err) {
        alert('Error loading student form: ' + err.message);
    }
}

async function addStudent() {
    const user_id = parseInt(document.getElementById('studentUserId').value, 10);
    const name = document.getElementById('studentName').value;
    const roll_number = document.getElementById('studentRoll').value;
    const email = document.getElementById('studentEmail').value;
    const gender = document.getElementById('studentGender').value;
    const department_id = parseInt(document.getElementById('studentDeptId').value, 10);
    const program_id = parseInt(document.getElementById('studentProgramId').value, 10);
    const semester_id = parseInt(document.getElementById('studentSemesterId').value, 10);
    const gpa = parseFloat(document.getElementById('studentGpa').value);

    if (!user_id || !name || !roll_number || !email || !department_id || !program_id || !semester_id) {
        alert('Please complete all required fields.');
        return;
    }

    try {
        const res = await fetch('/api/students', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ user_id, name, roll_number, email, gender, department_id, program_id, semester_id, gpa })
        });
        const data = await res.json();
        if (!res.ok) {
            alert(data.error || 'Failed to create student.');
            return;
        }
        document.getElementById('formContainer').innerHTML = '';
        renderStudents();
    } catch (err) {
        alert('Error creating student: ' + err.message);
    }
}

async function showAddInstructorForm() {
    try {
        const [departmentsRes, usersRes] = await Promise.all([
            fetch('/api/departments', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/users', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);
        const [departments, users] = await Promise.all([departmentsRes.json(), usersRes.json()]);
        const instructorUsers = users.filter(u => u.role.toLowerCase() === 'instructor');
        const userField = instructorUsers.length > 0
            ? `<select id="instructorUserId"><option value="">Select Instructor Account</option>${instructorUsers.map(u => `<option value="${u.id}">${u.name} (${u.username})</option>`).join('')}</select>`
            : `<input type="number" id="instructorUserId" placeholder="Instructor User ID">`;

        const departmentOptions = departments.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
        const form = `
            <div class="form-card">
                <h3>Add Instructor</h3>
                ${userField}
                <input type="text" id="instructorName" placeholder="Full Name">
                <input type="email" id="instructorEmail" placeholder="Email">
                <select id="instructorDeptId"><option value="">Department</option>${departmentOptions}</select>
                <button data-action="addInstructor" class="btn-primary">Create Instructor</button>
                <button data-action="cancelForm" class="btn-secondary">Cancel</button>
            </div>
        `;
        document.getElementById('formContainer').innerHTML = form;
    } catch (err) {
        alert('Error loading instructor form: ' + err.message);
    }
}

async function addInstructor() {
    const user_id = parseInt(document.getElementById('instructorUserId').value, 10);
    const name = document.getElementById('instructorName').value;
    const email = document.getElementById('instructorEmail').value;
    const department_id = parseInt(document.getElementById('instructorDeptId').value, 10);

    if (!user_id || !name || !email || !department_id) {
        alert('Please complete all required fields.');
        return;
    }

    try {
        const res = await fetch('/api/instructors', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ user_id, name, email, department_id })
        });
        const data = await res.json();
        if (!res.ok) {
            alert(data.error || 'Failed to create instructor.');
            return;
        }
        document.getElementById('formContainer').innerHTML = '';
        renderInstructors();
    } catch (err) {
        alert('Error creating instructor: ' + err.message);
    }
}

async function showAddCourseForm() {
    try {
        const [departmentsRes, instructorsRes] = await Promise.all([
            fetch('/api/departments', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/instructors', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);
        const [departments, instructors] = await Promise.all([departmentsRes.json(), instructorsRes.json()]);
        const departmentOptions = departments.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
        const instructorOptions = instructors.map(i => `<option value="${i.id}">${i.name}</option>`).join('');

        const form = `
            <div class="form-card">
                <h3>Add Course</h3>
                <input type="text" id="courseCode" placeholder="Course Code">
                <input type="text" id="courseName" placeholder="Course Name">
                <input type="number" id="courseCredits" placeholder="Credits">
                <select id="courseDeptId"><option value="">Department</option>${departmentOptions}</select>
                <select id="courseInstructorId"><option value="">Instructor (optional)</option>${instructorOptions}</select>
                <button data-action="addCourse" class="btn-primary">Create Course</button>
                <button data-action="cancelForm" class="btn-secondary">Cancel</button>
            </div>
        `;
        document.getElementById('formContainer').innerHTML = form;
    } catch (err) {
        alert('Error loading course form: ' + err.message);
    }
}

async function addCourse() {
    const code = document.getElementById('courseCode').value;
    const name = document.getElementById('courseName').value;
    const credits = parseInt(document.getElementById('courseCredits').value, 10);
    const department_id = parseInt(document.getElementById('courseDeptId').value, 10);
    const instructorValue = document.getElementById('courseInstructorId').value;
    const instructor_id = instructorValue ? parseInt(instructorValue, 10) : null;

    if (!code || !name || !credits || !department_id) {
        alert('Please complete all required fields.');
        return;
    }

    try {
        const res = await fetch('/api/courses', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ code, name, credits, department_id, instructor_id })
        });
        const data = await res.json();
        if (!res.ok) {
            alert(data.error || 'Failed to create course.');
            return;
        }
        document.getElementById('formContainer').innerHTML = '';
        renderCourses();
    } catch (err) {
        alert('Error creating course: ' + err.message);
    }
}

// INSTRUCTOR FUNCTIONS
async function renderInstructorDashboard() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading dashboard...</p>';

    try {
        const [coursesRes, instructorsRes, studentsRes, assignmentsRes, examsRes, resultsRes, attendanceRes, enrollmentsRes] = await Promise.all([
            fetch('/api/courses', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/instructors', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/students', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/assignments', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/exams', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/results', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/attendances', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/enrollments', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);

        // Check response status
        if (!coursesRes.ok || !instructorsRes.ok || !studentsRes.ok || !assignmentsRes.ok || !examsRes.ok || !resultsRes.ok || !attendanceRes.ok || !enrollmentsRes.ok) {
            throw new Error(`API error`);
        }

        const [courses, instructors, students, assignments, exams, results, attendances, enrollments] = await Promise.all([
            coursesRes.json(),
            instructorsRes.json(),
            studentsRes.json(),
            assignmentsRes.json(),
            examsRes.json(),
            resultsRes.json(),
            attendanceRes.json(),
            enrollmentsRes.json()
        ]);

        const instructor = instructors.find(i => i.user_id == currentUser.id);
        const myCourses = instructor ? courses.filter(c => c.instructor_id == instructor.id) : [];
        const myAssignments = instructor ? assignments.filter(a => myCourses.some(c => c.id == a.course_id)) : [];
        
        const isPresent = (s) => {
            if (!s) return false;
            const v = s.toString().toLowerCase();
            return ['present','p','yes','1','attended'].includes(v);
        };

        // Build per-course student performance (average grade %) and attendance %
        const courseGradesItems = myCourses.map(c => {
            const examsForCourse = exams.filter(ex => ex.course_id == c.id);
            const examIds = examsForCourse.map(ex => ex.id);
            const totalPossible = examsForCourse.reduce((s, ex) => s + (ex.total_marks || 0), 0);
            const studentResults = results.filter(r => examIds.includes(r.exam_id));
            const totalObtained = studentResults.reduce((s, r) => s + (Number(r.marks_obtained) || 0), 0);
            const avgPercent = studentResults.length > 0 && totalPossible > 0 ? Math.round((totalObtained / (totalPossible * studentResults.length)) * 100) : 0;
            return { label: c.code || c.name || (`Course ${c.id}`), value: Math.max(0, Math.min(100, parseInt(avgPercent))) };
        });

        const attendanceItems = myCourses.map(c => {
            const records = attendances.filter(a => a.course_id == c.id);
            const total = records.length;
            const present = records.filter(r => isPresent(r.status)).length;
            const percent = total > 0 ? Math.round((present / total) * 100) : 0;
            return { label: c.code || c.name || (`Course ${c.id}`), value: Math.max(0, Math.min(100, parseInt(percent))) };
        });

        // Class performance trend: per-course average grade to GPA 0-4 scale
        const classPerformanceItems = courseGradesItems.map(item => {
            const gpa = Math.min(4, parseFloat((item.value / 25).toFixed(2)));
            return { label: item.label, value: gpa };
        });

        // My Courses list with student enrollment count
        const myCoursesListHtml = `
            <div class="graph-card">
                <h3>My Courses</h3>
                <div class="course-list">
                    ${myCourses.map(c => {
                        const enrolledCount = enrollments.filter(e => e.course_id == c.id).length;
                        return `
                            <div class="course-item">
                                <div>
                                    <div class="course-title">${c.name}</div>
                                    <div class="course-code">${c.code || ''}</div>
                                </div>
                                <div class="grade-badge">${enrolledCount}</div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;

        const totalStudents = enrollments.filter(e => myCourses.some(c => c.id == e.course_id)).length;

        content.innerHTML = `
            <div class="content-header">
                <h2>Instructor Dashboard</h2>
            </div>
            <p>Welcome ${currentUser.name}. Manage your courses and students below.</p>
            <div class="dashboard-grid">
                <div class="stat-card">
                    <h3>My Courses</h3>
                    <p>${myCourses.length}</p>
                </div>
                <div class="stat-card">
                    <h3>Total Assignments</h3>
                    <p>${myAssignments.length}</p>
                </div>
                <div class="stat-card">
                    <h3>Students Enrolled</h3>
                    <p>${totalStudents}</p>
                </div>
            </div>
            <div class="graphs-grid">
                ${renderSimpleGraph(courseGradesItems, 'Course Grades')}
                ${renderSimpleGraph(attendanceItems, 'Attendance by Course')}
                ${myCoursesListHtml}
                ${renderSimpleGraph(classPerformanceItems, 'Class Performance')}
            </div>
        `;
    } catch (err) {
        console.error('Instructor dashboard error:', err);
        content.innerHTML = `<p class="error">Error loading dashboard: ${err.message}</p>`;
    }
}

async function renderMyCourses() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading...</p>';

    try {
        const [coursesRes, instructorsRes] = await Promise.all([
            fetch('/api/courses', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/instructors', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);

        const [courses, instructors] = await Promise.all([coursesRes.json(), instructorsRes.json()]);
        const instructor = instructors.find(i => i.user_id === currentUser.id);
        const myCourses = instructor ? courses.filter(c => c.instructor_id === instructor.id) : [];

        const html = `
            <div class="content-header">
                <h2>My Courses</h2>
            </div>
            ${myCourses.length === 0 ? '<p>No courses assigned</p>' : `
                <table class="data-table">
                    <thead>
                        <tr><th>Code</th><th>Name</th><th>Credits</th><th>Students</th></tr>
                    </thead>
                    <tbody>
                        ${myCourses.map(c => `
                            <tr>
                                <td>${c.code}</td>
                                <td>${c.name}</td>
                                <td>${c.credits}</td>
                                <td>View Students</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `}
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

async function renderStudentList() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading...</p>';
    
    try {
        const res = await fetch('/api/students', {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const data = await res.json();
        
        const html = `
            <div class="content-header">
                <h2>Students</h2>
            </div>
            <table class="data-table">
                <thead>
                    <tr><th>Name</th><th>Roll Number</th><th>Email</th><th>GPA</th></tr>
                </thead>
                <tbody>
                    ${data.map(s => `
                        <tr>
                            <td>${s.name}</td>
                            <td>${s.roll_number}</td>
                            <td>${s.email}</td>
                            <td>${s.gpa}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

async function renderAttendance() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading attendance...</p>';

    try {
        const [attRes, courseRes, instructorRes] = await Promise.all([
            fetch('/api/attendances', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/courses', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/instructors', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);
        const [attendances, courses, instructors] = await Promise.all([attRes.json(), courseRes.json(), instructorRes.json()]);

        const role = currentUser.role.toLowerCase();
        const instructor = instructors.find(i => i.user_id === currentUser.id);
        let filtered = attendances;

        if (role === 'instructor' && instructor) {
            const myCourseIds = courses.filter(c => c.instructor_id === instructor.id).map(c => c.id);
            filtered = attendances.filter(a => myCourseIds.includes(a.course_id));
        }

        const canAdd = ['admin', 'instructor', 'faculty'].includes(role);
        const html = `
            <div class="content-header">
                <h2>Attendance Management</h2>
                ${canAdd ? '<button data-action="showAddAttendance" class="btn-primary">Add Attendance</button>' : ''}
            </div>
            ${filtered.length === 0 ? '<p>No attendance records found.</p>' : `
                <table class="data-table">
                    <thead>
                        <tr><th>Student ID</th><th>Course ID</th><th>Date</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                        ${filtered.map(a => `
                            <tr>
                                <td>${a.student_id}</td>
                                <td>${a.course_id}</td>
                                <td>${new Date(a.date).toLocaleDateString()}</td>
                                <td>${a.status}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `}
        `;

        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

async function renderResults() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading results...</p>';

    try {
        const [resultsRes, courseRes, instructorRes] = await Promise.all([
            fetch('/api/results', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/courses', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/instructors', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);
        const [results, courses, instructors] = await Promise.all([resultsRes.json(), courseRes.json(), instructorRes.json()]);

        const role = currentUser.role.toLowerCase();
        let filtered = results;

        if (role === 'student') {
            const studentsRes = await fetch('/api/students', { headers: { 'Authorization': `Bearer ${currentToken}` } });
            const students = await studentsRes.json();
            const student = students.find(s => s.user_id == currentUser.id);
            filtered = student ? results.filter(r => r.student_id == student.id) : [];
        }

        const canAdd = ['admin', 'instructor', 'faculty'].includes(role);
        const html = `
            <div class="content-header">
                <h2>Results Management</h2>
                ${canAdd ? '<button data-action="showAddResult" class="btn-primary">Add Result</button>' : ''}
            </div>
            ${filtered.length === 0 ? '<p>No results records found.</p>' : `
                <table class="data-table">
                    <thead>
                        <tr><th>Student ID</th><th>Exam ID</th><th>Marks</th><th>Grade</th></tr>
                    </thead>
                    <tbody>
                        ${filtered.map(r => `
                            <tr>
                                <td>${r.student_id}</td>
                                <td>${r.exam_id}</td>
                                <td>${r.marks_obtained}</td>
                                <td>${r.grade}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `}
        `;

        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

function showAddAttendanceForm() {
    const content = document.getElementById('contentArea');
    content.innerHTML += `
        <div class="form-card">
            <h3>Add Attendance</h3>
            <input type="number" id="attCourseId" placeholder="Course ID">
            <input type="number" id="attStudentId" placeholder="Student ID">
            <input type="date" id="attDate" placeholder="Date">
            <input type="text" id="attStatus" placeholder="Status (Present/Absent)">
            <button data-action="addAttendance" class="btn-primary">Save Attendance</button>
            <button data-action="cancelForm" class="btn-secondary">Cancel</button>
        </div>
    `;
}

async function addAttendance() {
    const course_id = parseInt(document.getElementById('attCourseId').value, 10);
    const student_id = parseInt(document.getElementById('attStudentId').value, 10);
    const date = document.getElementById('attDate').value;
    const status = document.getElementById('attStatus').value;

    try {
        const res = await fetch('/api/attendances', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ course_id, student_id, date, status })
        });
        if (res.ok) {
            renderAttendance();
        } else {
            const data = await res.json();
            alert(data.error || 'Failed to save attendance');
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

function showAddResultForm() {
    const content = document.getElementById('contentArea');
    content.innerHTML += `
        <div class="form-card">
            <h3>Add Result</h3>
            <input type="number" id="resStudentId" placeholder="Student ID">
            <input type="number" id="resExamId" placeholder="Exam ID">
            <input type="number" id="resMarks" placeholder="Marks Obtained">
            <input type="text" id="resGrade" placeholder="Grade">
            <button data-action="addResult" class="btn-primary">Save Result</button>
            <button data-action="cancelForm" class="btn-secondary">Cancel</button>
        </div>
    `;
}

async function addResult() {
    const student_id = parseInt(document.getElementById('resStudentId').value, 10);
    const exam_id = parseInt(document.getElementById('resExamId').value, 10);
    const marks_obtained = parseInt(document.getElementById('resMarks').value, 10);
    const grade = document.getElementById('resGrade').value;

    try {
        const res = await fetch('/api/results', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ student_id, exam_id, marks_obtained, grade })
        });
        if (res.ok) {
            renderResults();
        } else {
            const data = await res.json();
            alert(data.error || 'Failed to save result');
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

async function renderEnrollments() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading enrollments...</p>';

    try {
        const [res, studentsRes] = await Promise.all([
            fetch('/api/enrollments', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/students', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);
        const [data, students] = await Promise.all([res.json(), studentsRes.json()]);

        const role = currentUser.role.toLowerCase();
        let filtered = data;
        if (role === 'student') {
            const student = students.find(s => s.user_id == currentUser.id);
            filtered = student ? data.filter(e => e.student_id == student.id) : [];
        }

        const html = `
            <div class="content-header">
                <h2>My Enrollments</h2>
            </div>
            ${filtered.length === 0 ? '<p>No enrollments found.</p>' : `
                <table class="data-table">
                    <thead>
                        <tr><th>Student ID</th><th>Course ID</th><th>Semester ID</th></tr>
                    </thead>
                    <tbody>
                        ${filtered.map(e => `
                            <tr>
                                <td>${e.student_id}</td>
                                <td>${e.course_id}</td>
                                <td>${e.semester_id}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `}
        `;

        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

async function renderMyAttendance() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading attendance...</p>';

    try {
        const res = await fetch('/api/attendances', {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const data = await res.json();
        const studentsRes = await fetch('/api/students', { headers: { 'Authorization': `Bearer ${currentToken}` } });
        const students = await studentsRes.json();
        const student = students.find(s => s.user_id == currentUser.id);
        const filtered = student ? data.filter(a => a.student_id == student.id) : [];

        const html = `
            <div class="content-header">
                <h2>My Attendance</h2>
            </div>
            ${filtered.length === 0 ? '<p>No attendance records found.</p>' : `
                <table class="data-table">
                    <thead>
                        <tr><th>Course ID</th><th>Date</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                        ${filtered.map(a => `
                            <tr>
                                <td>${a.course_id}</td>
                                <td>${new Date(a.date).toLocaleDateString()}</td>
                                <td>${a.status}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `}
        `;

        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

async function renderMyResults() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading results...</p>';

    try {
        const res = await fetch('/api/results', {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const data = await res.json();
        const studentsRes = await fetch('/api/students', { headers: { 'Authorization': `Bearer ${currentToken}` } });
        const students = await studentsRes.json();
        const student = students.find(s => s.user_id == currentUser.id);
        const filtered = student ? data.filter(r => r.student_id == student.id) : [];

        const html = `
            <div class="content-header">
                <h2>My Results</h2>
            </div>
            ${filtered.length === 0 ? '<p>No results records found.</p>' : `
                <table class="data-table">
                    <thead>
                        <tr><th>Exam ID</th><th>Marks</th><th>Grade</th></tr>
                    </thead>
                    <tbody>
                        ${filtered.map(r => `
                            <tr>
                                <td>${r.exam_id}</td>
                                <td>${r.marks_obtained}</td>
                                <td>${r.grade}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `}
        `;

        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

async function renderMyFees() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading fees...</p>';

    try {
        const res = await fetch('/api/fees', {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const data = await res.json();
        const studentsRes = await fetch('/api/students', { headers: { 'Authorization': `Bearer ${currentToken}` } });
        const students = await studentsRes.json();
        const student = students.find(s => s.user_id == currentUser.id);
        const filtered = student ? data.filter(f => f.student_id == student.id) : [];

        const html = `
            <div class="content-header">
                <h2>Fees</h2>
            </div>
            ${filtered.length === 0 ? '<p>No fee records found.</p>' : `
                <table class="data-table">
                    <thead>
                        <tr><th>Amount</th><th>Paid</th><th>Status</th><th>Due Date</th></tr>
                    </thead>
                    <tbody>
                        ${filtered.map(f => `
                            <tr>
                                <td>${f.amount}</td>
                                <td>${f.paid ? 'Yes' : 'No'}</td>
                                <td>${f.status}</td>
                                <td>${new Date(f.due_date).toLocaleDateString()}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `}
        `;

        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

// STUDENT FUNCTIONS
async function renderStudentDashboard() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading dashboard...</p>';

    try {
        const [studentsRes, coursesRes, enrollmentsRes, assignmentsRes] = await Promise.all([
            fetch('/api/students', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/courses', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/enrollments', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/assignments', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);

        // Check response status
        if (!studentsRes.ok || !coursesRes.ok || !enrollmentsRes.ok || !assignmentsRes.ok) {
            throw new Error(`API error: students=${studentsRes.status}, courses=${coursesRes.status}, enrollments=${enrollmentsRes.status}, assignments=${assignmentsRes.status}`);
        }

        const [students, courses, enrollments, assignments] = await Promise.all([
            studentsRes.json(),
            coursesRes.json(),
            enrollmentsRes.json(),
            assignmentsRes.json()
        ]);

        const student = students.find(s => s.user_id == currentUser.id);
        const myEnrollments = student ? enrollments.filter(e => e.student_id == student.id) : [];
        const myCourses = myEnrollments.map(e => courses.find(c => c.id == e.course_id)).filter(c => c);
        
        const myAssignments = assignments.filter(a => 
            myEnrollments.some(e => e.course_id == a.course_id)
        );

        // Data for bar charts
        const coursesByStatus = {
            'Active': myEnrollments.filter(e => e.status === 'active').length,
            'Completed': myEnrollments.filter(e => e.status === 'completed').length,
            'Dropped': myEnrollments.filter(e => e.status === 'dropped').length
        };

        // Build assignment status counts dynamically (case-insensitive, robust to different status values)
        const assignmentsByStatusMap = myAssignments.reduce((acc, a) => {
            let st = (a.status || 'unknown').toString().toLowerCase();
            // normalize statuses: treat legacy 'active' as 'pending' for student-facing pending list
            if (st === 'active') st = 'pending';
            const label = st.charAt(0).toUpperCase() + st.slice(1);
            acc[label] = (acc[label] || 0) + 1;
            return acc;
        }, {});

        // Ensure common expected buckets exist for consistent display order
        const assignmentsByStatus = {
            'Pending': assignmentsByStatusMap['Pending'] || 0,
            'Submitted': assignmentsByStatusMap['Submitted'] || 0,
            'Graded': assignmentsByStatusMap['Graded'] || 0,
            // include any other dynamic statuses at the end
            ...Object.fromEntries(Object.entries(assignmentsByStatusMap).filter(([k]) => !['Pending','Submitted','Graded'].includes(k)))
        };

        // Prepare enrollment pie data (for visual pie chart)
        // Some deployments store no 'status' on Enrollment rows — treat missing status as 'active'
        const enrollmentStatus = {
            completed: myEnrollments.filter(e => (e.status || 'active') === 'completed').length,
            active: myEnrollments.filter(e => (e.status || 'active') === 'active').length,
            dropped: myEnrollments.filter(e => (e.status || 'active') === 'dropped').length
        };

        const enrollmentStatusData = Object.entries(enrollmentStatus).map(([status, count]) => ({
            label: status.charAt(0).toUpperCase() + status.slice(1),
            value: count
        })).filter(d => d.value > 0);

        // Build per-course enrollment counts (show how many students are enrolled in each of the student's courses)
        const courseEnrollmentItems = myCourses.map(c => {
            const count = enrollments.filter(e => e.course_id == c.id).length;
            return { label: c.name || (`Course ${c.id}`), value: count };
        });

        // Fetch exams, results and attendances to build course grades and attendance graphs
        const [examsRes, resultsRes, attendanceRes] = await Promise.all([
            fetch('/api/exams', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/results', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/attendances', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);

        const [exams, results, attendances] = await Promise.all([examsRes.json(), resultsRes.json(), attendanceRes.json()]);

        const isPresent = (s) => {
            if (!s) return false;
            const v = s.toString().toLowerCase();
            return ['present','p','yes','1','attended'].includes(v);
        };

        // Build per-course grade % and attendance % for student's courses
        const courseGradesItems = myCourses.map(c => {
            const examsForCourse = exams.filter(ex => ex.course_id == c.id);
            const examIds = examsForCourse.map(ex => ex.id);
            const totalPossible = examsForCourse.reduce((s, ex) => s + (ex.total_marks || 0), 0);
            const studentResults = results.filter(r => r.student_id == student.id && examIds.includes(r.exam_id));
            const totalObtained = studentResults.reduce((s, r) => s + (Number(r.marks_obtained) || 0), 0);
            const percent = totalPossible > 0 ? Math.round((totalObtained / totalPossible) * 100) : 0;
            return { label: c.code || c.name || (`Course ${c.id}`), value: Math.max(0, Math.min(100, parseInt(percent))) };
        });

        const attendanceItems = myCourses.map(c => {
            const records = attendances.filter(a => a.course_id == c.id && a.student_id == student.id);
            const total = records.length;
            const present = records.filter(r => isPresent(r.status)).length;
            const percent = total > 0 ? Math.round((present / total) * 100) : 0;
            return { label: c.code || c.name || (`Course ${c.id}`), value: Math.max(0, Math.min(100, parseInt(percent))) };
        });

        // GPA trend: map course percent -> GPA 0-4 scale (percent/25), formatted to 2 decimals
        const gpaItems = courseGradesItems.map(item => {
            const gpa = Math.min(4, parseFloat((item.value / 25).toFixed(2)));
            return { label: item.label, value: gpa };
        });

        // My Courses HTML list with latest grade badge
        // Helper to compute letter grade from percentage
        const percentToGrade = (percent) => {
            if (percent >= 90) return 'A';
            if (percent >= 80) return 'B+';
            if (percent >= 70) return 'B';
            if (percent >= 60) return 'C+';
            if (percent >= 50) return 'C';
            return 'D';
        };

        const myCoursesListHtml = `
            <div class="graph-card">
                <h3>My Courses</h3>
                <div class="course-list">
                    ${myCourses.map(c => {
                        const courseExams = exams.filter(ex => ex.course_id == c.id).map(ex => ex.id);
                        const courseResults = results.filter(r => r.student_id == student.id && courseExams.includes(r.exam_id));
                        const latestResult = courseResults.slice(-1)[0];
                        
                        // Determine grade: prefer latestResult.grade, fallback to computed grade, then '-'
                        let grade = '-';
                        if (latestResult) {
                            if (latestResult.grade && latestResult.grade.trim()) {
                                grade = latestResult.grade; // use existing grade if non-empty
                            } else {
                                // compute from marks
                                const examIds = courseExams;
                                const totalPossible = exams.filter(ex => examIds.includes(ex.id)).reduce((s, ex) => s + (ex.total_marks || 0), 0);
                                const totalObtained = courseResults.reduce((s, r) => s + (Number(r.marks_obtained) || 0), 0);
                                const percent = totalPossible > 0 ? Math.round((totalObtained / totalPossible) * 100) : 0;
                                grade = percentToGrade(percent);
                            }
                        }
                        
                        return `
                            <div class="course-item">
                                <div>
                                    <div class="course-title">${c.name}</div>
                                    <div class="course-code">${c.code || ''}</div>
                                </div>
                                <div class="grade-badge">${grade}</div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;

        const totalCourses = courses.length;
        const notEnrolledCount = totalCourses - myCourses.length;

        content.innerHTML = `
            <div class="content-header">
                <h2>Student Dashboard</h2>
            </div>
            <p>Welcome ${currentUser.name}. Check your courses and grades below.</p>
            <div class="dashboard-grid">
                <div class="stat-card">
                    <h3>Enrolled Courses</h3>
                    <p>${myCourses.length}</p>
                </div>
                <div class="stat-card">
                    <h3>Available Courses</h3>
                    <p>${totalCourses}</p>
                </div>
                <div class="stat-card">
                    <h3>Not Enrolled</h3>
                    <p>${notEnrolledCount}</p>
                </div>
                <div class="stat-card">
                    <h3>Total Assignments</h3>
                    <p>${myAssignments.length}</p>
                </div>
                <div class="stat-card">
                    <h3>GPA</h3>
                    <p>${student && student.gpa ? parseFloat(student.gpa).toFixed(2) : 'N/A'}</p>
                </div>
            </div>
            <div class="graphs-grid">
                ${renderSimpleGraph(courseGradesItems, 'Course Grades')}
                ${renderSimpleGraph(attendanceItems, 'Attendance by Course')}
                ${myCoursesListHtml}
                ${renderSimpleGraph(gpaItems, 'GPA Trend')}
            </div>
        `;
    } catch (err) {
        console.error('Student dashboard error:', err);
        content.innerHTML = `<p class="error">Error loading dashboard: ${err.message}</p>`;
    }
}

function renderMyProfile() {
    const content = document.getElementById('contentArea');
    content.innerHTML = `
        <div class="content-header">
            <h2>My Profile</h2>
        </div>
        <div class="profile-card">
            <p><strong>Name:</strong> ${currentUser.name}</p>
            <p><strong>Email:</strong> ${currentUser.email}</p>
            <p><strong>Role:</strong> ${currentUser.role}</p>
        </div>
    `;
}

// ====================== ASSIGNMENTS ======================

async function renderAllAssignments() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading assignments...</p>';

    try {
        const res = await fetch('/api/assignments', {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const assignments = await res.json();

        const html = `
            <div class="content-header">
                <h2>All Assignments</h2>
            </div>
            ${assignments.length === 0 ? '<p>No assignments found.</p>' : `
                <table class="data-table">
                    <thead>
                        <tr><th>ID</th><th>Title</th><th>Course</th><th>Instructor</th><th>Deadline</th><th>Total Marks</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                        ${assignments.map(a => `
                            <tr>
                                <td>${a.id}</td>
                                <td>${a.title}</td>
                                <td>${a.course_name || 'N/A'}</td>
                                <td>${a.instructor_name || 'N/A'}</td>
                                <td>${new Date(a.deadline).toLocaleDateString()}</td>
                                <td>${a.total_marks}</td>
                                <td>${a.status}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `}
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

async function renderInstructorAssignments() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading assignments...</p>';

    try {
        const [assignmentRes, courseRes, instructorRes] = await Promise.all([
            fetch('/api/assignments', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/courses', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/instructors', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);
        
        const [assignments, courses, instructors] = await Promise.all([
            assignmentRes.json(), 
            courseRes.json(), 
            instructorRes.json()
        ]);

        const instructor = instructors.find(i => i.user_id === currentUser.id);
        const myCourseIds = instructor ? courses.filter(c => c.instructor_id === instructor.id).map(c => c.id) : [];
        const myAssignments = assignments.filter(a => myCourseIds.includes(a.course_id));

        const html = `
            <div class="content-header">
                <h2>My Assignments</h2>
                <button data-action="showAddAssignment" class="btn-primary">Create Assignment</button>
            </div>
            ${myAssignments.length === 0 ? '<p>No assignments created yet.</p>' : `
                <table class="data-table">
                    <thead>
                        <tr><th>ID</th><th>Title</th><th>Course</th><th>Deadline</th><th>Total Marks</th><th>Status</th><th>Submissions</th><th>Action</th></tr>
                    </thead>
                    <tbody>
                        ${myAssignments.map(a => `
                            <tr>
                                <td>${a.id}</td>
                                <td>${a.title}</td>
                                <td>${a.course_name}</td>
                                <td>${new Date(a.deadline).toLocaleDateString()}</td>
                                <td>${a.total_marks}</td>
                                <td>${a.status}</td>
                                <td><a href="#" onclick="viewSubmissions(${a.id}); return false;">View</a></td>
                                <td>
                                    <button data-action="deleteAssignment" data-id="${a.id}" class="btn-danger">Delete</button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `}
            <div id="formContainer"></div>
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

async function renderStudentAssignments() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading assignments...</p>';

    try {
        const [assignmentRes, submissionRes, studentRes, enrollmentRes] = await Promise.all([
            fetch('/api/assignments', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch(`/api/submissions/student/${(await fetch('/api/students', { headers: { 'Authorization': `Bearer ${currentToken}` } }).then(r => r.json())).find(s => s.user_id == currentUser.id)?.id}`, { headers: { 'Authorization': `Bearer ${currentToken}` } }).catch(() => ({ json: async () => [] })),
            fetch('/api/students', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/enrollments', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);
        
        const [assignments, _, students, enrollments] = await Promise.all([
            assignmentRes.json(), 
            submissionRes.json ? submissionRes.json() : [],
            studentRes.json(),
            enrollmentRes.json()
        ]);

        const student = students.find(s => s.user_id == currentUser.id);
        if (!student) {
            content.innerHTML = '<p>No student profile found.</p>';
            return;
        }

        const enrolledCourses = enrollments.filter(e => e.student_id == student.id).map(e => e.course_id);
        const myAssignments = assignments.filter(a => enrolledCourses.includes(a.course_id));

        const submissions = await Promise.all(
            myAssignments.map(a => 
                fetch(`/api/submissions/student/${student.id}`, { headers: { 'Authorization': `Bearer ${currentToken}` } })
                    .then(r => r.json())
                    .then(subs => subs.filter(s => s.assignment_id === a.id))
            )
        ).catch(() => []);

        const html = `
            <div class="content-header">
                <h2>My Assignments</h2>
            </div>
            ${myAssignments.length === 0 ? '<p>No assignments assigned to your courses.</p>' : `
                <table class="data-table">
                    <thead>
                        <tr><th>Title</th><th>Course</th><th>Deadline</th><th>Total Marks</th><th>Status</th><th>Your Score</th><th>Action</th></tr>
                    </thead>
                    <tbody>
                        ${myAssignments.map((a, i) => {
                            const submission = submissions[i] && submissions[i][0];
                            const isSubmitted = submission && submission.status === 'submitted';
                            const isGraded = submission && submission.status === 'graded';
                            return `
                                <tr>
                                    <td>${a.title}</td>
                                    <td>${a.course_name}</td>
                                    <td>${new Date(a.deadline).toLocaleDateString()}</td>
                                    <td>${a.total_marks}</td>
                                    <td>${a.status}</td>
                                    <td>${isGraded ? submission.marks_obtained + '/' + a.total_marks : (isSubmitted ? 'Pending' : '-')}</td>
                                    <td>${!isSubmitted ? `<button data-action="submitAssignment" data-id="${a.id}" class="btn-primary">Submit</button>` : (isGraded ? 'Submitted' : 'Submitted (Pending)')}</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            `}
            <div id="formContainer"></div>
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

function showAddAssignmentForm() {
    const form = `
        <div class="form-card">
            <h3>Create Assignment</h3>
            <input type="number" id="assignCourseId" placeholder="Course ID" required>
            <input type="text" id="assignTitle" placeholder="Assignment Title" required>
            <textarea id="assignDescription" placeholder="Description" style="min-height: 100px;"></textarea>
            <input type="datetime-local" id="assignDeadline" required>
            <input type="number" id="assignMarks" placeholder="Total Marks" required>
            <button data-action="addAssignment" class="btn-primary">Create</button>
            <button data-action="cancelForm" class="btn-secondary">Cancel</button>
        </div>
    `;
    document.getElementById('formContainer').innerHTML = form;
}

async function addAssignment() {
    const course_id = parseInt(document.getElementById('assignCourseId').value, 10);
    const title = document.getElementById('assignTitle').value;
    const description = document.getElementById('assignDescription').value;
    const deadline = document.getElementById('assignDeadline').value;
    const total_marks = parseInt(document.getElementById('assignMarks').value, 10);

    try {
        const res = await fetch('/api/assignments', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ course_id, title, description, deadline, total_marks, status: 'active' })
        });
        if (res.ok) {
            renderInstructorAssignments();
        } else {
            const data = await res.json();
            alert(data.error || 'Failed to create assignment');
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

async function deleteAssignment(id) {
    if (!confirm('Delete this assignment?')) return;
    
    try {
        const res = await fetch(`/api/assignments/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        if (res.ok) {
            renderInstructorAssignments();
        } else {
            alert('Failed to delete assignment');
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

async function viewSubmissions(assignmentId) {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading submissions...</p>';

    try {
        const res = await fetch(`/api/submissions/assignment/${assignmentId}`, {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const submissions = await res.json();

        const html = `
            <div class="content-header">
                <h2>Assignment Submissions</h2>
                <button onclick="renderInstructorAssignments()" class="btn-secondary">Back</button>
            </div>
            ${submissions.length === 0 ? '<p>No submissions yet.</p>' : `
                <table class="data-table">
                    <thead>
                        <tr><th>Student</th><th>Roll Number</th><th>Submitted Date</th><th>Status</th><th>Marks</th><th>Feedback</th><th>Action</th></tr>
                    </thead>
                    <tbody>
                        ${submissions.map(s => `
                            <tr>
                                <td>${s.student_name}</td>
                                <td>${s.roll_number}</td>
                                <td>${new Date(s.submitted_date).toLocaleDateString()}</td>
                                <td>${s.status}</td>
                                <td>${s.marks_obtained || '-'}</td>
                                <td>${s.feedback || '-'}</td>
                                <td>${s.status === 'submitted' ? `<button data-action="gradeSubmission" data-id="${s.id}" class="btn-primary">Grade</button>` : 'Graded'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `}
            <div id="formContainer"></div>
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

function showSubmitAssignmentForm(assignmentId) {
    const form = `
        <div class="form-card">
            <h3>Submit Assignment</h3>
            <input type="hidden" id="submitAssignmentId" value="${assignmentId}">
            <textarea id="submitText" placeholder="Your submission text..." style="min-height: 200px;"></textarea>
            <input type="text" id="submitFileUrl" placeholder="File URL (optional)">
            <button data-action="doSubmitAssignment" class="btn-primary">Submit</button>
            <button data-action="cancelForm" class="btn-secondary">Cancel</button>
        </div>
    `;
    const content = document.getElementById('contentArea');
    content.innerHTML += form;
}

async function submitAssignment() {
    const assignment_id = parseInt(document.getElementById('submitAssignmentId').value, 10);
    const submission_text = document.getElementById('submitText').value;
    const file_url = document.getElementById('submitFileUrl').value || null;

    if (!submission_text.trim()) {
        alert('Please enter your submission');
        return;
    }

    try {
        const studentsRes = await fetch('/api/students', { headers: { 'Authorization': `Bearer ${currentToken}` } });
        const students = await studentsRes.json();
        const student = students.find(s => s.user_id == currentUser.id);

        if (!student) {
            alert('No student profile found');
            return;
        }

        const res = await fetch('/api/submissions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ assignment_id, student_id: student.id, submission_text, file_url })
        });

        if (res.ok) {
            alert('Assignment submitted successfully!');
            renderStudentAssignments();
        } else {
            const data = await res.json();
            alert(data.error || 'Failed to submit assignment');
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

function showGradeSubmissionForm(submissionId) {
    const form = `
        <div class="form-card">
            <h3>Grade Submission</h3>
            <input type="hidden" id="gradeSubmissionId" value="${submissionId}">
            <input type="number" id="gradeMarks" placeholder="Marks" required>
            <textarea id="gradeFeedback" placeholder="Feedback..." style="min-height: 100px;"></textarea>
            <button data-action="doGradeSubmission" class="btn-primary">Submit Grade</button>
            <button data-action="cancelForm" class="btn-secondary">Cancel</button>
        </div>
    `;
    document.getElementById('formContainer').innerHTML = form;
}

async function gradeSubmission() {
    const id = parseInt(document.getElementById('gradeSubmissionId').value, 10);
    const marks_obtained = parseInt(document.getElementById('gradeMarks').value, 10);
    const feedback = document.getElementById('gradeFeedback').value;

    try {
        const res = await fetch(`/api/submissions/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ marks_obtained, feedback, status: 'graded' })
        });

        if (res.ok) {
            alert('Submission graded successfully!');
            location.reload();
        } else {
            const data = await res.json();
            alert(data.error || 'Failed to grade submission');
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

// ====================== SCHEDULES ======================

async function renderAllSchedules() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading schedules...</p>';

    try {
        const res = await fetch('/api/schedules', {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const schedules = await res.json();

        const html = `
            <div class="content-header">
                <h2>All Class Schedules</h2>
            </div>
            ${schedules.length === 0 ? '<p>No schedules found.</p>' : `
                <table class="data-table">
                    <thead>
                        <tr><th>ID</th><th>Course</th><th>Instructor</th><th>Classroom</th><th>Day</th><th>Time</th></tr>
                    </thead>
                    <tbody>
                        ${schedules.map(s => `
                            <tr>
                                <td>${s.id}</td>
                                <td>${s.course_name || 'N/A'}</td>
                                <td>${s.instructor_name || 'N/A'}</td>
                                <td>${s.classroom_code || 'N/A'}</td>
                                <td>${s.day}</td>
                                <td>${s.time_slot}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `}
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

async function renderInstructorSchedules() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading schedules...</p>';

    try {
        const [scheduleRes, courseRes, instructorRes, classroomRes] = await Promise.all([
            fetch('/api/schedules', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/courses', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/instructors', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/classrooms', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);
        
        const [schedules, courses, instructors, classrooms] = await Promise.all([
            scheduleRes.json(), 
            courseRes.json(), 
            instructorRes.json(),
            classroomRes.json()
        ]);

        const instructor = instructors.find(i => i.user_id === currentUser.id);
        const myCourseIds = instructor ? courses.filter(c => c.instructor_id === instructor.id).map(c => c.id) : [];
        const mySchedules = schedules.filter(s => myCourseIds.includes(s.course_id));

        const html = `
            <div class="content-header">
                <h2>My Class Schedules</h2>
                <button data-action="showAddSchedule" class="btn-primary">Add Schedule</button>
            </div>
            ${mySchedules.length === 0 ? '<p>No schedules created yet.</p>' : `
                <table class="data-table">
                    <thead>
                        <tr><th>Course</th><th>Classroom</th><th>Day</th><th>Time Slot</th><th>Action</th></tr>
                    </thead>
                    <tbody>
                        ${mySchedules.map(s => `
                            <tr>
                                <td>${s.course_name}</td>
                                <td>${s.classroom_code}</td>
                                <td>${s.day}</td>
                                <td>${s.time_slot}</td>
                                <td>
                                    <button data-action="deleteSchedule" data-id="${s.id}" class="btn-danger">Delete</button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `}
            <div id="formContainer"></div>
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

async function renderStudentSchedule() {
    const content = document.getElementById('contentArea');
    content.innerHTML = '<p>Loading schedule...</p>';

    try {
        const [scheduleRes, studentRes, enrollmentRes] = await Promise.all([
            fetch('/api/schedules', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/students', { headers: { 'Authorization': `Bearer ${currentToken}` } }),
            fetch('/api/enrollments', { headers: { 'Authorization': `Bearer ${currentToken}` } })
        ]);
        
        const [schedules, students, enrollments] = await Promise.all([
            scheduleRes.json(), 
            studentRes.json(), 
            enrollmentRes.json()
        ]);

        const student = students.find(s => s.user_id == currentUser.id);
        if (!student) {
            content.innerHTML = '<p>No student profile found.</p>';
            return;
        }

        const enrolledCourses = enrollments.filter(e => e.student_id == student.id).map(e => e.course_id);
        const mySchedules = schedules.filter(s => enrolledCourses.includes(s.course_id));

        const daysOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const sortedSchedules = mySchedules.sort((a, b) => daysOrder.indexOf(a.day) - daysOrder.indexOf(b.day));

        const html = `
            <div class="content-header">
                <h2>My Class Schedule</h2>
            </div>
            ${mySchedules.length === 0 ? '<p>No schedules found for your courses.</p>' : `
                <table class="data-table">
                    <thead>
                        <tr><th>Course</th><th>Instructor</th><th>Classroom</th><th>Day</th><th>Time Slot</th></tr>
                    </thead>
                    <tbody>
                        ${sortedSchedules.map(s => `
                            <tr>
                                <td>${s.course_name}</td>
                                <td>${s.instructor_name}</td>
                                <td>${s.classroom_code}</td>
                                <td>${s.day}</td>
                                <td>${s.time_slot}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `}
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<p class="error">Error: ${err.message}</p>`;
    }
}

function showAddScheduleForm() {
    const form = `
        <div class="form-card">
            <h3>Add Class Schedule</h3>
            <input type="number" id="schedCourseId" placeholder="Course ID" required>
            <input type="number" id="schedClassroomId" placeholder="Classroom ID" required>
            <select id="schedDay" required>
                <option value="">Select Day</option>
                <option value="Monday">Monday</option>
                <option value="Tuesday">Tuesday</option>
                <option value="Wednesday">Wednesday</option>
                <option value="Thursday">Thursday</option>
                <option value="Friday">Friday</option>
                <option value="Saturday">Saturday</option>
                <option value="Sunday">Sunday</option>
            </select>
            <input type="time" id="schedTime" placeholder="Time Slot" required>
            <button data-action="addSchedule" class="btn-primary">Add Schedule</button>
            <button data-action="cancelForm" class="btn-secondary">Cancel</button>
        </div>
    `;
    document.getElementById('formContainer').innerHTML = form;
}

async function addSchedule() {
    const course_id = parseInt(document.getElementById('schedCourseId').value, 10);
    const classroom_id = parseInt(document.getElementById('schedClassroomId').value, 10);
    const day = document.getElementById('schedDay').value;
    const time_slot = document.getElementById('schedTime').value;

    try {
        const res = await fetch('/api/schedules', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ course_id, classroom_id, day, time_slot })
        });
        if (res.ok) {
            renderInstructorSchedules();
        } else {
            const data = await res.json();
            alert(data.error || 'Failed to add schedule');
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

async function deleteSchedule(id) {
    if (!confirm('Delete this schedule?')) return;
    
    try {
        const res = await fetch(`/api/schedules/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        if (res.ok) {
            renderInstructorSchedules();
        } else {
            alert('Failed to delete schedule');
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

