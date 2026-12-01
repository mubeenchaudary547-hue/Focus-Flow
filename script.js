
/* =========================
   FOCUSFLOW APPLICATION
========================= */

// Get HTML elements
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskPriority = document.getElementById("taskPriority");
const taskList = document.getElementById("taskList");

const totalTasks = document.getElementById("totalTasks");
const completedTasks = document.getElementById("completedTasks");
const pendingTasks = document.getElementById("pendingTasks");
const focusSessions = document.getElementById("focusSessions");

// Save and load data
function loadData(key, fallback) {
    try {
        const data = JSON.parse(localStorage.getItem(key));
        return data === null ? fallback : data;
    } catch (error) {
        return fallback;
    }
}

let tasks = loadData("focusflow_tasks", []);
let goals = loadData("focusflow_goals", []);
let sessions = Number(loadData("focusflow_sessions", 0)) || 0;

let currentFilter = "all";

function saveData() {
    localStorage.setItem("focusflow_tasks", JSON.stringify(tasks));
    localStorage.setItem("focusflow_goals", JSON.stringify(goals));
    localStorage.setItem("focusflow_sessions", sessions);
}

// Prevent user-entered text from being interpreted as HTML
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

/* =========================
   CURRENT DATE
========================= */

const dateElement = document.getElementById("currentDate");

const today = new Date();

dateElement.textContent = today.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
});

/* =========================
   TASK MANAGEMENT
========================= */

// Add new task
taskForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = taskInput.value.trim();

    if (name === "") {
        return;
    }

    const task = {
        id: Date.now() + Math.random(),
        name: name,
        priority: taskPriority.value,
        completed: false
    };

    tasks.push(task);

    saveData();

    taskInput.value = "";

    renderTasks();

});

// Display tasks
function renderTasks() {

    let filteredTasks = tasks;

    if (currentFilter === "pending") {
        filteredTasks = tasks.filter(task => !task.completed);
    }

    if (currentFilter === "completed") {
        filteredTasks = tasks.filter(task => task.completed);
    }

    if (filteredTasks.length === 0) {

        taskList.innerHTML = `
            <div class="empty-state">
                <span>📝</span>
                <p>No tasks found. Add a task to get started!</p>
            </div>
        `;

    } else {

        taskList.innerHTML = filteredTasks.map(task => `

            <div class="task-item ${task.completed ? "done" : ""}">

                <input
                    type="checkbox"
                    class="task-check"
                    data-id="${task.id}"
                    ${task.completed ? "checked" : ""}
                    aria-label="Complete task"
                >

                <span class="task-name">
                    ${escapeHTML(task.name)}
                </span>

                <span class="priority ${task.priority}">
                    ${task.priority}
                </span>

                <button
                    class="delete-btn"
                    data-id="${task.id}"
                    aria-label="Delete task"
                >×</button>

            </div>

        `).join("");

    }

    updateStatistics();

}

// Handle task completion and deletion
taskList.addEventListener("change", function(event) {

    if (event.target.classList.contains("task-check")) {

        const id = Number(event.target.dataset.id);

        const task = tasks.find(task => task.id === id);

        if (task) {
            task.completed = event.target.checked;
            saveData();
            renderTasks();
        }

    }

});

taskList.addEventListener("click", function(event) {

    if (event.target.classList.contains("delete-btn")) {

        const id = Number(event.target.dataset.id);

        tasks = tasks.filter(task => task.id !== id);

        saveData();
        renderTasks();

    }

});

// Task filters
document.querySelectorAll(".filter-btn").forEach(button => {

    button.addEventListener("click", function() {

        document.querySelectorAll(".filter-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        this.classList.add("active");

        currentFilter = this.dataset.filter;

        renderTasks();

    });

});

// Clear completed tasks
document.getElementById("clearCompleted").addEventListener("click", function() {

    tasks = tasks.filter(task => !task.completed);

    saveData();
    renderTasks();

});

/* =========================
   DASHBOARD STATISTICS
========================= */

function updateStatistics() {

    const total = tasks.length;

    const completed = tasks.filter(task => task.completed).length;

    const pending = total - completed;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    totalTasks.textContent = total;

    completedTasks.textContent = completed;

    pendingTasks.textContent = pending;

    focusSessions.textContent = sessions;

    document.getElementById("completionRate").textContent =
        percentage + "%";

    document.getElementById("completionBar").style.width =
        percentage + "%";

    document.getElementById("overviewCompleted").textContent =
        completed;

    document.getElementById("overviewPending").textContent =
        pending;

    document.getElementById("taskSummary").textContent =
        `${total} tasks | ${completed} completed`;

    // Motivational messages
    const motivation = document.getElementById("motivationText");

    if (total === 0) {
        motivation.textContent =
            "Start adding tasks and make today productive!";
    } else if (percentage === 100) {
        motivation.textContent =
            "Amazing! You completed all your tasks!";
    } else if (percentage >= 50) {
        motivation.textContent =
            "Great progress! Keep moving forward!";
    } else {
        motivation.textContent =
            "Every small step brings you closer to your goals!";
    }

}

/* =========================
   POMODORO TIMER
========================= */

const timerDisplay = document.getElementById("timerDisplay");
const timerMode = document.getElementById("timerMode");
const timerCircle = document.getElementById("timerCircle");

const startTimer = document.getElementById("startTimer");
const resetTimer = document.getElementById("resetTimer");

let selectedMinutes = 25;
let remainingSeconds = selectedMinutes * 60;

let timerInterval = null;
let isRunning = false;
let currentMode = "Focus";

// Display timer
function updateTimer() {

    const minutes = Math.floor(remainingSeconds / 60);

    const seconds = remainingSeconds % 60;

    timerDisplay.textContent =
        String(minutes).padStart(2, "0") +
        ":" +
        String(seconds).padStart(2, "0");

    // Update circular progress
    const totalSeconds = selectedMinutes * 60;

    const progress = totalSeconds === 0
        ? 0
        : (remainingSeconds / totalSeconds) * 100;

    timerCircle.style.background =
        `conic-gradient(
            var(--primary) ${progress}%,
            var(--border) ${progress}%
        )`;

}

// Timer modes
document.querySelectorAll(".timer-tab").forEach(button => {

    button.addEventListener("click", function() {

        clearInterval(timerInterval);

        timerInterval = null;
        isRunning = false;

        selectedMinutes = Number(this.dataset.time);

        currentMode = this.dataset.mode;

        remainingSeconds = selectedMinutes * 60;

        document.querySelectorAll(".timer-tab").forEach(tab => {
            tab.classList.remove("active");
        });

        this.classList.add("active");

        timerMode.textContent = currentMode;

        startTimer.textContent = "▶ Start";

        updateTimer();

    });

});

// Start and pause timer
startTimer.addEventListener("click", function() {

    if (isRunning) {

        clearInterval(timerInterval);

        timerInterval = null;
        isRunning = false;

        startTimer.textContent = "▶ Resume";

        return;

    }

    if (remainingSeconds <= 0) {
        return;
    }

    isRunning = true;

    startTimer.textContent = "Ⅱ Pause";

    timerInterval = setInterval(function() {

        remainingSeconds--;

        updateTimer();

        if (remainingSeconds <= 0) {

            clearInterval(timerInterval);

            timerInterval = null;
            isRunning = false;

            startTimer.textContent = "▶ Start";

            if (currentMode === "Focus") {

                sessions++;

                saveData();

                updateStatistics();

            }

            alert(currentMode + " session completed! Great work!");

        }

    }, 1000);

});

// Reset timer
resetTimer.addEventListener("click", function() {

    clearInterval(timerInterval);

    timerInterval = null;
    isRunning = false;

    remainingSeconds = selectedMinutes * 60;

    startTimer.textContent = "▶ Start";

    updateTimer();

});

/* =========================
   DAILY GOALS
========================= */

const goalInput = document.getElementById("goalInput");

const goalList = document.getElementById("goalList");

const addGoalBtn = document.getElementById("addGoalBtn");

// Add a goal
function addGoal() {

    const name = goalInput.value.trim();

    if (name === "") {
        return;
    }

    goals.push({
        id: Date.now() + Math.random(),
        name: name,
        completed: false
    });

    goalInput.value = "";

    saveData();

    renderGoals();

}

addGoalBtn.addEventListener("click", addGoal);

goalInput.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {
        addGoal();
    }

});

// Display goals
function renderGoals() {

    if (goals.length === 0) {

        goalList.innerHTML = `
            <div class="empty-state">
                <span>🎯</span>
                <p>No goals added yet.</p>
            </div>
        `;

    } else {

        goalList.innerHTML = goals.map(goal => `

            <div class="goal-item ${goal.completed ? "done" : ""}">

                <input
                    type="checkbox"
                    data-id="${goal.id}"
                    ${goal.completed ? "checked" : ""}
                    aria-label="Complete goal"
                >

                <span>${escapeHTML(goal.name)}</span>

                <button
                    class="goal-delete"
                    data-delete="${goal.id}"
                    aria-label="Delete goal"
                >×</button>

            </div>

        `).join("");

    }

    updateGoalProgress();

}

// Handle goal completion
goalList.addEventListener("change", function(event) {

    if (event.target.type === "checkbox") {

        const id = Number(event.target.dataset.id);

        const goal = goals.find(goal => goal.id === id);

        if (goal) {
            goal.completed = event.target.checked;

            saveData();

            renderGoals();
        }

    }

});

// Delete goals
goalList.addEventListener("click", function(event) {

    if (event.target.dataset.delete) {

        const id = Number(event.target.dataset.delete);

        goals = goals.filter(goal => goal.id !== id);

        saveData();

        renderGoals();

    }

});

// Calculate goal progress
function updateGoalProgress() {

    const total = goals.length;

    const completed = goals.filter(goal => goal.completed).length;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("goalPercentage").textContent =
        percentage + "%";

    document.getElementById("goalProgressBar").style.width =
        percentage + "%";

}

/* =========================
   DARK / LIGHT MODE
========================= */

const themeBtn = document.getElementById("themeBtn");

const themeIcon = document.getElementById("themeIcon");

const themeText = document.getElementById("themeText");

let darkMode = localStorage.getItem("focusflow_theme") === "dark";

function applyTheme() {

    document.body.classList.toggle("dark", darkMode);

    themeIcon.textContent = darkMode ? "☀" : "☾";

    themeText.textContent = darkMode ? "Light Mode" : "Dark Mode";

    localStorage.setItem(
        "focusflow_theme",
        darkMode ? "dark" : "light"
    );

}

themeBtn.addEventListener("click", function() {

    darkMode = !darkMode;

    applyTheme();

});

/* =========================
   SIDEBAR NAVIGATION
========================= */

document.querySelectorAll(".nav-link").forEach(link => {

    link.addEventListener("click", function() {

        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        this.classList.add("active");

    });

});

/* =========================
   INITIALIZE APPLICATION
========================= */

function initializeApp() {

    applyTheme();

    renderTasks();

    renderGoals();

    updateStatistics();

    updateTimer();

}

initializeApp();
