(function() {
const { 
  getData, 
  verifyAdminPassword, 
  updateAdminPassword,
  createCategory, 
  updateCategory, 
  deleteCategory, 
  createSubcategory, 
  updateSubcategory, 
  deleteSubcategory, 
  addStudent, 
  updateStudent, 
  deleteStudent 
} = window.AbacusStorage;
const { showToast } = window.AbacusToast;


// Auth State Check
const authSessionKey = 'abacus_admin_authenticated';
let inMemorySession = {};

function getSessionItem(key) {
  try {
    return sessionStorage.getItem(key);
  } catch (e) {
    return inMemorySession[key] || null;
  }
}

function setSessionItem(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch (e) {
    inMemorySession[key] = value;
  }
}


// DOM Elements
const loginOverlay = document.getElementById('login-overlay');
const adminAppContainer = document.getElementById('admin-app-container');
const loginForm = document.getElementById('login-form');
const loginPasswordInput = document.getElementById('admin-password');
const loginPasswordToggle = document.getElementById('login-pwd-toggle');
const loginErrorMsg = document.getElementById('login-error');
const logoutBtn = document.getElementById('btn-logout');
const changePasswordBtn = document.getElementById('btn-change-password-modal');

// Sidebar Tree and Content Elements
const categoryTreeContainer = document.getElementById('category-tree');
const workspaceDetailContainer = document.getElementById('workspace-detail');
const addCategoryBtn = document.getElementById('btn-add-category');

// Form Modals Elements
const modalCategory = document.getElementById('modal-category');
const formCategory = document.getElementById('form-category');
const modalCategoryId = document.getElementById('modal-category-id');
const modalCategoryTitle = document.getElementById('modal-category-title');
const categoryNameInput = document.getElementById('category-name');

const modalSubcategory = document.getElementById('modal-subcategory');
const formSubcategory = document.getElementById('form-subcategory');
const modalSubcategoryId = document.getElementById('modal-subcategory-id');
const modalSubcategoryParentId = document.getElementById('modal-subcategory-parent-id');
const modalSubcategoryTitle = document.getElementById('modal-subcategory-title');
const subcategoryNameInput = document.getElementById('subcategory-name');

const modalStudent = document.getElementById('modal-student');
const formStudent = document.getElementById('form-student');
const modalStudentId = document.getElementById('modal-student-id');
const modalStudentParentCatId = document.getElementById('modal-student-parent-cat-id');
const modalStudentParentSubId = document.getElementById('modal-student-parent-sub-id');
const modalStudentTitle = document.getElementById('modal-student-title');
const studentNameInput = document.getElementById('student-name');
const studentMarksInput = document.getElementById('student-marks');
const studentTargetInput = document.getElementById('student-target');

const modalPassword = document.getElementById('modal-password');
const formPassword = document.getElementById('form-change-password');
const pwdCurrentInput = document.getElementById('pwd-current');
const pwdNewInput = document.getElementById('pwd-new');

// State Variables
let activeCategoryId = null;
let activeSubcategoryId = null;
const expandedCategories = new Set(); // Track which category nodes are expanded in the sidebar tree

// Initial check
function init() {
  initTheme();
  if (getSessionItem(authSessionKey) === 'true') {
    showDashboard();
  } else {
    showLogin();
  }
  setupAuthEvents();
}

function initTheme() {
  const currentTheme = localStorage.getItem('abacus_theme') || 'dark';
  if (currentTheme === 'light') {
    document.documentElement.classList.add('light-theme');
  } else {
    document.documentElement.classList.remove('light-theme');
  }
  
  const themeToggleBtn = document.getElementById('btn-theme-toggle');
  if (themeToggleBtn) {
    themeToggleBtn.querySelector('span').textContent = currentTheme === 'dark' ? 'light_mode' : 'dark_mode';
    
    themeToggleBtn.addEventListener('click', () => {
      const activeTheme = localStorage.getItem('abacus_theme') || 'dark';
      const newTheme = activeTheme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('abacus_theme', newTheme);
      
      if (newTheme === 'light') {
        document.documentElement.classList.add('light-theme');
        themeToggleBtn.querySelector('span').textContent = 'dark_mode';
        showToast('Light theme enabled', 'info');
      } else {
        document.documentElement.classList.remove('light-theme');
        themeToggleBtn.querySelector('span').textContent = 'light_mode';
        showToast('Dark theme enabled', 'info');
      }
    });
  }
}



// Authentication Screens toggle
function showLogin() {
  loginOverlay.style.display = 'flex';
  adminAppContainer.style.display = 'none';
  loginPasswordInput.focus();
}

function showDashboard() {
  loginOverlay.style.display = 'none';
  adminAppContainer.style.display = 'block';
  initDashboard();
}

function setupAuthEvents() {
  // Login Form Submission
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const pwd = loginPasswordInput.value;
    
    if (verifyAdminPassword(pwd)) {
      setSessionItem(authSessionKey, 'true');
      loginPasswordInput.value = '';
      loginErrorMsg.style.display = 'none';
      showToast('Welcome back, administrator!', 'success');
      showDashboard();
    } else {
      loginErrorMsg.style.display = 'block';
      loginPasswordInput.focus();
      
      // Shake animation effect for the login card
      const loginCard = loginOverlay.querySelector('.login-card');
      loginCard.style.animation = 'none';
      setTimeout(() => {
        loginCard.style.animation = 'shake 0.4s ease';
      }, 10);
    }
  });

  // Password Visibility Toggle
  loginPasswordToggle.addEventListener('click', () => {
    const isPassword = loginPasswordInput.getAttribute('type') === 'password';
    loginPasswordInput.setAttribute('type', isPassword ? 'text' : 'password');
    loginPasswordToggle.querySelector('span').textContent = isPassword ? 'visibility_off' : 'visibility';
  });

  // Logout Button
  logoutBtn.addEventListener('click', () => {
    try {
      sessionStorage.removeItem(authSessionKey);
    } catch (e) {}
    inMemorySession[authSessionKey] = 'false';
    activeCategoryId = null;
    activeSubcategoryId = null;
    expandedCategories.clear();
    showToast('Logged out successfully', 'info');
    showLogin();
  });
}

// Modal Toggle Helpers
function openModal(modal) {
  modal.classList.add('active');
}

function closeModal(modal) {
  modal.classList.remove('active');
  const form = modal.querySelector('form');
  if (form) form.reset();
}

function setupModalClosers(modal, closeBtn, cancelBtn) {
  closeBtn.addEventListener('click', () => closeModal(modal));
  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => closeModal(modal));
  }
  // Click overlay to close
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeModal(modal);
    }
  });
}

// Initialise Dashboard Logic
function initDashboard() {
  renderSidebar();
  renderWorkspace();
  setupDashboardEvents();
}

function setupDashboardEvents() {
  // Add Category Button
  addCategoryBtn.addEventListener('click', () => {
    modalCategoryId.value = '';
    modalCategoryTitle.textContent = 'Create Category';
    categoryNameInput.value = '';
    openModal(modalCategory);
  });

  // Category Form Submit
  formCategory.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = categoryNameInput.value.trim();
    const id = modalCategoryId.value;
    
    try {
      if (id) {
        updateCategory(id, name);
        showToast('Category renamed successfully', 'success');
      } else {
        const newCat = createCategory(name);
        // Expand the newly created category automatically
        expandedCategories.add(newCat.id);
        showToast('Category created successfully', 'success');
      }
      closeModal(modalCategory);
      renderSidebar();
      renderWorkspace();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Subcategory Form Submit
  formSubcategory.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = subcategoryNameInput.value.trim();
    const subId = modalSubcategoryId.value;
    const catId = modalSubcategoryParentId.value;
    
    try {
      if (subId) {
        updateSubcategory(catId, subId, name);
        showToast('Sub-category renamed successfully', 'success');
      } else {
        const newSub = createSubcategory(catId, name);
        // Select newly created subcategory
        activeCategoryId = catId;
        activeSubcategoryId = newSub.id;
        showToast('Sub-category created successfully', 'success');
      }
      closeModal(modalSubcategory);
      renderSidebar();
      renderWorkspace();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Student Form Submit
  formStudent.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = studentNameInput.value.trim();
    const marks = Number(studentMarksInput.value);
    const target = Number(studentTargetInput.value);
    const studId = modalStudentId.value;
    const catId = modalStudentParentCatId.value;
    const subId = modalStudentParentSubId.value;
    
    try {
      if (studId) {
        updateStudent(catId, subId, studId, { name, marksScored: marks, targetMarks: target });
        showToast('Student updated successfully', 'success');
      } else {
        addStudent(catId, subId, { name, marksScored: marks, targetMarks: target });
        showToast('Student added successfully', 'success');
      }
      closeModal(modalStudent);
      renderSidebar(); // updates student counts
      renderWorkspace(); // updates table
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Change Password Modal Trigger
  changePasswordBtn.addEventListener('click', () => {
    pwdCurrentInput.value = '';
    pwdNewInput.value = '';
    openModal(modalPassword);
  });

  // Change Password Form Submit
  formPassword.addEventListener('submit', (e) => {
    e.preventDefault();
    const currentPwd = pwdCurrentInput.value;
    const newPwd = pwdNewInput.value;
    
    try {
      updateAdminPassword(currentPwd, newPwd);
      showToast('Admin password changed successfully', 'success');
      closeModal(modalPassword);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Setup modal closers
  setupModalClosers(modalCategory, document.getElementById('modal-category-close'), document.getElementById('modal-category-cancel'));
  setupModalClosers(modalSubcategory, document.getElementById('modal-subcategory-close'), document.getElementById('modal-subcategory-cancel'));
  setupModalClosers(modalStudent, document.getElementById('modal-student-close'), document.getElementById('modal-student-cancel'));
  setupModalClosers(modalPassword, document.getElementById('modal-password-close'), document.getElementById('modal-password-cancel'));
}

// Render Sidebar Tree
function renderSidebar() {
  const data = getData();
  const categories = data.categories || [];
  
  if (categories.length === 0) {
    categoryTreeContainer.innerHTML = `
      <div style="text-align: center; color: var(--text-muted); padding: 2rem 1rem; font-size: 0.9rem;">
        No categories found. Click "+ Category" to start.
      </div>
    `;
    return;
  }
  
  categoryTreeContainer.innerHTML = '';
  
  categories.forEach(cat => {
    const isExpanded = expandedCategories.has(cat.id);
    const node = document.createElement('div');
    node.className = `category-tree-node ${isExpanded ? 'expanded' : ''}`;
    
    // Header Node info
    const header = document.createElement('div');
    header.className = 'category-node-header';
    
    const info = document.createElement('div');
    info.className = 'category-node-info';
    info.innerHTML = `
      <span class="material-symbols-outlined category-node-arrow">chevron_right</span>
      <span class="material-symbols-outlined" style="color: var(--accent-primary); font-size: 1.25rem;">folder</span>
      <span class="category-node-name" title="${escapeHtml(cat.name)}">${escapeHtml(cat.name)}</span>
    `;
    
    // Toggle expand/collapse on clicking the name/info area
    info.addEventListener('click', () => {
      if (expandedCategories.has(cat.id)) {
        expandedCategories.delete(cat.id);
        node.classList.remove('expanded');
      } else {
        expandedCategories.add(cat.id);
        node.classList.add('expanded');
      }
    });
    
    // Actions on Category (Rename, Delete)
    const actions = document.createElement('div');
    actions.className = 'node-actions';
    
    const editBtn = document.createElement('button');
    editBtn.className = 'node-btn edit-btn';
    editBtn.title = 'Rename Category';
    editBtn.innerHTML = `<span class="material-symbols-outlined" style="font-size: 1.1rem;">edit</span>`;
    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      modalCategoryId.value = cat.id;
      modalCategoryTitle.textContent = 'Rename Category';
      categoryNameInput.value = cat.name;
      openModal(modalCategory);
    });
    
    const delBtn = document.createElement('button');
    delBtn.className = 'node-btn delete-btn';
    delBtn.title = 'Delete Category';
    delBtn.innerHTML = `<span class="material-symbols-outlined" style="font-size: 1.1rem;">delete</span>`;
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (confirm(`Are you sure you want to delete category "${cat.name}"? This will permanently delete all sub-categories and students within it.`)) {
        try {
          deleteCategory(cat.id);
          expandedCategories.delete(cat.id);
          if (activeCategoryId === cat.id) {
            activeCategoryId = null;
            activeSubcategoryId = null;
          }
          showToast('Category deleted successfully', 'success');
          renderSidebar();
          renderWorkspace();
        } catch (err) {
          showToast(err.message, 'error');
        }
      }
    });
    
    actions.appendChild(editBtn);
    actions.appendChild(delBtn);
    
    header.appendChild(info);
    header.appendChild(actions);
    node.appendChild(header);
    
    // Subcategories list container
    const subList = document.createElement('ul');
    subList.className = 'subcategory-list';
    
    const subs = cat.subcategories || [];
    subs.forEach(sub => {
      const subItem = document.createElement('li');
      subItem.className = `subcategory-tree-item ${sub.id === activeSubcategoryId ? 'active' : ''}`;
      
      const count = sub.students ? sub.students.length : 0;
      subItem.innerHTML = `
        <span class="material-symbols-outlined" style="font-size: 1.1rem; color: var(--accent-secondary); margin-right: 0.4rem;">table_chart</span>
        <span class="subcategory-node-name" title="${escapeHtml(sub.name)}">${escapeHtml(sub.name)} <span style="font-size: 0.75rem; color: var(--text-muted);">(${count})</span></span>
      `;
      
      // Select Subcategory Click
      subItem.addEventListener('click', () => {
        activeCategoryId = cat.id;
        activeSubcategoryId = sub.id;
        // Refresh active state selection classes
        document.querySelectorAll('.subcategory-tree-item').forEach(i => i.classList.remove('active'));
        subItem.classList.add('active');
        renderWorkspace();
      });
      
      // Subcategory Actions
      const subActions = document.createElement('div');
      subActions.className = 'node-actions';
      
      const subEditBtn = document.createElement('button');
      subEditBtn.className = 'node-btn edit-btn';
      subEditBtn.title = 'Rename Sub-category';
      subEditBtn.innerHTML = `<span class="material-symbols-outlined" style="font-size: 1rem;">edit</span>`;
      subEditBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        modalSubcategoryId.value = sub.id;
        modalSubcategoryParentId.value = cat.id;
        modalSubcategoryTitle.textContent = 'Rename Sub-category';
        subcategoryNameInput.value = sub.name;
        openModal(modalSubcategory);
      });
      
      const subDelBtn = document.createElement('button');
      subDelBtn.className = 'node-btn delete-btn';
      subDelBtn.title = 'Delete Sub-category';
      subDelBtn.innerHTML = `<span class="material-symbols-outlined" style="font-size: 1rem;">delete</span>`;
      subDelBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirm(`Are you sure you want to delete sub-category "${sub.name}"? All student records in this sub-category will be deleted.`)) {
          try {
            deleteSubcategory(cat.id, sub.id);
            if (activeSubcategoryId === sub.id) {
              activeCategoryId = null;
              activeSubcategoryId = null;
            }
            showToast('Sub-category deleted successfully', 'success');
            renderSidebar();
            renderWorkspace();
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      });
      
      subActions.appendChild(subEditBtn);
      subActions.appendChild(subDelBtn);
      subItem.appendChild(subActions);
      subList.appendChild(subItem);
    });
    
    // Add Subcategory button inside the list node
    const addSubNode = document.createElement('button');
    addSubNode.className = 'add-sub-node-btn';
    addSubNode.innerHTML = `<span class="material-symbols-outlined" style="font-size: 1rem;">add</span>Add Sub-category`;
    addSubNode.addEventListener('click', () => {
      modalSubcategoryId.value = '';
      modalSubcategoryParentId.value = cat.id;
      modalSubcategoryTitle.textContent = `New Sub-category in ${cat.name}`;
      subcategoryNameInput.value = '';
      openModal(modalSubcategory);
    });
    
    subList.appendChild(addSubNode);
    node.appendChild(subList);
    categoryTreeContainer.appendChild(node);
  });
}

// Render Workspace Panel (Right Sidebar detail view)
function renderWorkspace() {
  if (!activeSubcategoryId) {
    renderEmptyWorkspace();
    return;
  }
  
  const data = getData();
  const cat = data.categories.find(c => c.id === activeCategoryId);
  const sub = cat ? cat.subcategories.find(s => s.id === activeSubcategoryId) : null;
  
  if (!cat || !sub) {
    // Falls back to empty state if active selection is deleted
    activeCategoryId = null;
    activeSubcategoryId = null;
    renderEmptyWorkspace();
    return;
  }
  
  workspaceDetailContainer.innerHTML = '';
  
  // Breadcrumbs
  const breadcrumb = document.createElement('div');
  breadcrumb.className = 'breadcrumbs';
  breadcrumb.innerHTML = `
    <span>${escapeHtml(cat.name)}</span>
    <span class="material-symbols-outlined separator">chevron_right</span>
    <span class="active-crumb">${escapeHtml(sub.name)}</span>
  `;
  workspaceDetailContainer.appendChild(breadcrumb);
  
  // Title Row
  const titleRow = document.createElement('div');
  titleRow.className = 'workspace-title-row';
  titleRow.innerHTML = `
    <h2>${escapeHtml(sub.name)}</h2>
    <button class="btn btn-primary" id="btn-add-student">
      <span class="material-symbols-outlined">person_add</span>Add Student
    </button>
  `;
  workspaceDetailContainer.appendChild(titleRow);
  
  // Setup Add Student Click Event
  titleRow.querySelector('#btn-add-student').addEventListener('click', () => {
    modalStudentId.value = '';
    modalStudentParentCatId.value = cat.id;
    modalStudentParentSubId.value = sub.id;
    modalStudentTitle.textContent = `Add Student to ${sub.name}`;
    studentNameInput.value = '';
    studentMarksInput.value = '';
    studentTargetInput.value = '';
    openModal(modalStudent);
  });
  
  // Statistics Calculations
  const students = sub.students || [];
  const studentCount = students.length;
  
  let totalScore = 0;
  let topScore = 0;
  students.forEach(st => {
    totalScore += st.marksScored;
    if (st.marksScored > topScore) {
      topScore = st.marksScored;
    }
  });
  
  const avgScore = studentCount > 0 ? Math.round(totalScore / studentCount) : '-';
  const displayTopScore = studentCount > 0 ? topScore : '-';
  
  // Stat Panel HTML
  const statsPanel = document.createElement('div');
  statsPanel.className = 'stats-panel';
  statsPanel.style.marginTop = '1.5rem';
  statsPanel.innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Students</div>
      <div class="stat-value">${studentCount}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Average Marks</div>
      <div class="stat-value">${avgScore}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Highest Score</div>
      <div class="stat-value">${displayTopScore}</div>
    </div>
  `;
  workspaceDetailContainer.appendChild(statsPanel);
  
  // Student List Table
  if (studentCount === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.style.flexGrow = '1';
    empty.innerHTML = `
      <span class="material-symbols-outlined empty-state-icon">group_off</span>
      <h3>No students registered</h3>
      <p>Click "+ Add Student" to register a student and their marks for this leaderboard.</p>
    `;
    workspaceDetailContainer.appendChild(empty);
  } else {
    // Sort students descending by marks
    const sortedStudents = [...students].sort((a, b) => b.marksScored - a.marksScored);
    
    const tableWrapper = document.createElement('div');
    tableWrapper.className = 'table-responsive';
    tableWrapper.style.marginTop = '1rem';
    
    let tableHtml = `
      <table class="leaderboard-table">
        <thead>
          <tr>
            <th scope="col" class="rank-cell">Rank</th>
            <th scope="col">Name</th>
            <th scope="col" class="progress-cell">Progress</th>
            <th scope="col" class="score-cell">Marks / Target</th>
            <th scope="col" class="admin-actions-cell">Actions</th>
          </tr>
        </thead>
        <tbody>
    `;
    
    let currentRank = 0;
    let previousMarks = null;
    
    sortedStudents.forEach((student, index) => {
      if (previousMarks === null || student.marksScored < previousMarks) {
        currentRank++;
      }
      previousMarks = student.marksScored;

      
      const rank = currentRank;
      let rankClass = '';
      if (rank === 1) rankClass = 'rank-gold';
      else if (rank === 2) rankClass = 'rank-silver';
      else if (rank === 3) rankClass = 'rank-bronze';

      
      const percentage = student.targetMarks > 0 
        ? Math.round((student.marksScored / student.targetMarks) * 100)
        : 0;
      
      const visualWidth = Math.min(percentage, 100);
      const isGoalMet = percentage >= 100;
      const progressClass = isGoalMet ? 'goal-met' : '';
      
      // Prepend crown to Rank 1 name
      const namePrefix = rank === 1 ? '<span class="crown-icon">👑</span>' : '';
      
      tableHtml += `
        <tr>
          <td class="rank-cell">
            <span class="rank-badge ${rankClass}">${rank}</span>
          </td>
          <td class="student-name-cell">${namePrefix}${escapeHtml(student.name)}</td>
          <td class="progress-cell">
            <div class="progress-container">
              <div class="progress-track" title="${percentage}% of target achieved">
                <div class="progress-bar-fill ${progressClass}" style="width: ${visualWidth}%;"></div>
              </div>
              <span class="progress-percent-label" style="${isGoalMet ? 'color: #10b981; font-weight:700;' : ''}">${percentage}%</span>
            </div>
          </td>

          <td class="score-cell">
            <span class="score-scored">${student.marksScored}</span>
            <span class="score-divider">/</span>
            <span class="score-target">${student.targetMarks}</span>
          </td>
          <td class="admin-actions-cell">
            <button class="node-btn edit-btn btn-edit-student" data-id="${student.id}" title="Edit Student">
              <span class="material-symbols-outlined" style="font-size: 1.15rem;">edit</span>
            </button>
            <button class="node-btn delete-btn btn-del-student" data-id="${student.id}" title="Delete Student">
              <span class="material-symbols-outlined" style="font-size: 1.15rem;">delete</span>
            </button>
          </td>
        </tr>
      `;
    });
    
    tableHtml += `
        </tbody>
      </table>
    `;
    
    tableWrapper.innerHTML = tableHtml;
    workspaceDetailContainer.appendChild(tableWrapper);
    
    // Set widths immediately (with a tiny timeout to animate nicely)
    setTimeout(() => {
      tableWrapper.querySelectorAll('.progress-bar-fill').forEach(fill => {
        fill.style.width = fill.style.width;
      });
    }, 50);
    
    // Bind Edit/Delete buttons events
    tableWrapper.querySelectorAll('.btn-edit-student').forEach(btn => {
      btn.addEventListener('click', () => {
        const studId = btn.getAttribute('data-id');
        const student = students.find(s => s.id === studId);
        if (student) {
          modalStudentId.value = student.id;
          modalStudentParentCatId.value = cat.id;
          modalStudentParentSubId.value = sub.id;
          modalStudentTitle.textContent = `Edit Student Details`;
          studentNameInput.value = student.name;
          studentMarksInput.value = student.marksScored;
          studentTargetInput.value = student.targetMarks;
          openModal(modalStudent);
        }
      });
    });
    
    tableWrapper.querySelectorAll('.btn-del-student').forEach(btn => {
      btn.addEventListener('click', () => {
        const studId = btn.getAttribute('data-id');
        const student = students.find(s => s.id === studId);
        if (student && confirm(`Are you sure you want to delete student "${student.name}"?`)) {
          try {
            deleteStudent(cat.id, sub.id, student.id);
            showToast('Student deleted successfully', 'success');
            renderSidebar(); // updates counts in tree
            renderWorkspace(); // updates table
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      });
    });
  }
}

function renderEmptyWorkspace() {
  workspaceDetailContainer.innerHTML = `
    <div class="empty-state" style="margin: auto 0; flex-grow: 1; display: flex; flex-direction: column; justify-content: center;">
      <span class="material-symbols-outlined empty-state-icon" style="font-size: 4.5rem; color: var(--accent-primary);">account_tree</span>
      <h3>No Sub-category Selected</h3>
      <p style="max-width: 320px;">
        Choose a sub-category from the tree sidebar hierarchy to manage its registered students and score marks.
      </p>
    </div>
  `;
}

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Shake animation CSS dynamically appended for incorrect password feedback
const styleSheet = document.createElement("style");
styleSheet.textContent = `
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20%, 60% { transform: translateX(-8px); }
    40%, 80% { transform: translateX(8px); }
  }
`;
document.head.appendChild(styleSheet);

// Run init
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
})();


