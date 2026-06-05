const form = document.getElementById("loginForm");

if (form) {
    form.addEventListener("submit", async (e) => {

        e.preventDefault();

        const username =
            document.getElementById("username").value;

    const password =
        document.getElementById("password").value;

    try {

        const response = await fetch(
            `/api/login`,
            {
                method:"POST",
                headers:{
                    "Content-Type":"application/json"
                },
                body:JSON.stringify({
                    username,
                    password
                })
            }
        );

        const data = await response.json();

        if(response.ok){

            localStorage.setItem(
                "token",
                data.token
            );

            localStorage.setItem(
                "user",
                JSON.stringify(data.user)
            );

            loadDashboard(data.user);

        }
        else{

            document.getElementById("message")
                .innerText =
                data.error || "Login Failed";

        }

    }
    catch(err){

        document.getElementById("message")
            .innerText =
            "Server not reachable";

    }

});
}

function loadDashboard(user){

    document.querySelector(".login-container")
        .style.display = "none";

    document.getElementById("dashboard")
        .style.display = "block";

    document.getElementById("welcome")
        .innerText =
        `Welcome ${user.name} (${user.role})`;

    const menu =
        document.getElementById("menu");

    menu.innerHTML = "";

    if(user.role === "Admin"){

        menu.innerHTML = `
            <div class="card">Manage Departments</div>
            <div class="card">Manage Programs</div>
            <div class="card">Manage Students</div>
            <div class="card">Manage Instructors</div>
            <div class="card">Manage Courses</div>
            <div class="card">Manage Users</div>
        `;
    }

    else if(user.role === "Faculty"){

        menu.innerHTML = `
            <div class="card">Attendance</div>
            <div class="card">Results</div>
            <div class="card">Assignments</div>
            <div class="card">Exams</div>
        `;
    }

    else if(user.role === "Student"){

        menu.innerHTML = `
            <div class="card">My Profile</div>
            <div class="card">Attendance</div>
            <div class="card">Results</div>
            <div class="card">Fees</div>
            <div class="card">Timetable</div>
        `;
    }
}

function logout(){

    localStorage.clear();

    location.reload();

}

window.onload = () => {

    const user =
        JSON.parse(
            localStorage.getItem("user")
        );

    if(user){

        loadDashboard(user);

    }

};