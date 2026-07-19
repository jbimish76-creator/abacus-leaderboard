(function() {
  const { getData } = window.AbacusStorage;
  const { showToast } = window.AbacusToast;

  // DOM Elements
  const selectorContainer = document.getElementById('category-selector-container');
  const leaderboardsContainer = document.getElementById('leaderboards-container');

  // State
  let activeCategoryId = null;

  function init() {
    initTheme();
    renderPage();
    
    // Listen for storage events (if the admin edits in another window, the public page updates immediately!)
    window.addEventListener('storage', (e) => {
      if (e.key === 'abacus_leaderboard_data') {
        renderPage();
        showToast('Leaderboard updated in real-time!', 'info');
      }
    });

    // Handle URL hash routing
    window.addEventListener('hashchange', () => {
      const hash = window.location.hash;
      if (hash && hash.startsWith('#cat_')) {
        const catId = hash.replace('#', '');
        const data = getData();
        if (data.categories.some(c => c.id === catId)) {
          activeCategoryId = catId;
          setActiveCategoryTab(catId);
          renderLeaderboards();
        }
      }
    });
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


  function renderPage() {
    const data = getData();
    const categories = data.categories || [];
    
    if (categories.length === 0) {
      renderGlobalEmptyState();
      return;
    }
    
    // Determine active category
    const hash = window.location.hash;
    let targetCatId = null;
    if (hash && hash.startsWith('#cat_')) {
      targetCatId = hash.replace('#', '');
    }
    
    // Verify target is valid, else fallback to first category
    const exists = categories.some(c => c.id === targetCatId);
    if (!exists) {
      targetCatId = categories[0].id;
      window.location.hash = targetCatId;
    }
    
    activeCategoryId = targetCatId;
    
    // Render Category Selectors
    renderCategorySelector(categories);
    
    // Render active Category Leaderboard tables
    renderLeaderboards();
  }

  function renderCategorySelector(categories) {
    selectorContainer.innerHTML = '';
    categories.forEach(cat => {
      const btn = document.createElement('button');
      btn.className = `category-tab-btn ${cat.id === activeCategoryId ? 'active' : ''}`;
      btn.id = `tab-${cat.id}`;
      btn.textContent = cat.name;
      btn.addEventListener('click', () => {
        window.location.hash = cat.id; // updates URL and triggers hashchange listener
      });
      selectorContainer.appendChild(btn);
    });
  }

  function setActiveCategoryTab(catId) {
    const buttons = selectorContainer.querySelectorAll('.category-tab-btn');
    buttons.forEach(btn => {
      if (btn.id === `tab-${catId}`) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  function renderLeaderboards() {
    const data = getData();
    const cat = data.categories.find(c => c.id === activeCategoryId);
    
    if (!cat) {
      renderGlobalEmptyState();
      return;
    }
    
    leaderboardsContainer.innerHTML = '';
    
    const subcategories = cat.subcategories || [];
    if (subcategories.length === 0) {
      renderCategoryEmptyState(cat.name);
      return;
    }
    
    subcategories.forEach(sub => {
      const subCard = document.createElement('article');
      subCard.className = 'subcategory-card glass-panel';
      subCard.setAttribute('aria-label', `Leaderboard for ${sub.name}`);
      
      // Header
      const studentCount = sub.students ? sub.students.length : 0;
      const countBadgeText = studentCount === 1 ? '1 student' : `${studentCount} students`;
      
      const headerHtml = `
        <div class="subcategory-header">
          <h2 class="subcategory-title">${sub.name}</h2>
          <span class="student-count-badge">${countBadgeText}</span>
        </div>
      `;
      subCard.innerHTML = headerHtml;
      
      // Body / Table
      if (studentCount === 0) {
        const emptyStateHtml = `
          <div class="empty-state">
            <span class="material-symbols-outlined empty-state-icon">group_off</span>
            <h3>No students yet</h3>
            <p>The administrator hasn't added any students to this sub-category yet.</p>
          </div>
        `;
        subCard.innerHTML += emptyStateHtml;
      } else {
        // Sort students descending by marksScored
        const sortedStudents = [...sub.students].sort((a, b) => b.marksScored - a.marksScored);
        
        const tableWrapper = document.createElement('div');
        tableWrapper.className = 'table-responsive';
        
        let tableHtml = `
          <table class="leaderboard-table">
            <thead>
              <tr>
                <th scope="col" class="rank-cell">Rank</th>
                <th scope="col">Student Name</th>
                <th scope="col" class="progress-cell">Progress to Target</th>
                <th scope="col" class="score-cell">Marks / Target</th>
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
        
        // Progress Calculation
        const percentage = student.targetMarks > 0 
          ? Math.round((student.marksScored / student.targetMarks) * 100)
          : 0;
        
        // Visual bar cap at 100% so it doesn't overflow container layout
        const visualWidth = Math.min(percentage, 100);
        
        // Check if student met or exceeded target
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
                <div class="progress-track" title="${percentage}% of target marks achieved">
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
            </tr>
          `;
        });
        
        tableHtml += `
            </tbody>
          </table>
        `;
        
        tableWrapper.innerHTML = tableHtml;
        subCard.appendChild(tableWrapper);
        
        // Micro-animation for progress bar loading
        setTimeout(() => {
          const fills = tableWrapper.querySelectorAll('.progress-bar-fill');
          fills.forEach(fill => {
            fill.style.width = fill.style.width;
          });
        }, 50);
      }
      
      leaderboardsContainer.appendChild(subCard);
    });
  }

  function renderGlobalEmptyState() {
    leaderboardsContainer.innerHTML = '';
    selectorContainer.innerHTML = '';
    
    const emptyState = document.createElement('div');
    emptyState.className = 'glass-panel empty-state';
    emptyState.style.padding = '5rem 2rem';
    emptyState.innerHTML = `
      <span class="material-symbols-outlined empty-state-icon" style="font-size: 4rem;">leaderboard</span>
      <h3 style="font-size: 1.5rem; margin-bottom: 0.75rem;">Leaderboard is Empty</h3>
      <p style="max-width: 400px; margin-bottom: 1.5rem; color: var(--text-secondary);">
        No categories have been created yet. Log in to the Admin Panel to configure categories, sub-categories, and student scores.
      </p>
      <a href="admin.html" class="btn btn-primary">
        <span class="material-symbols-outlined">admin_panel_settings</span>Go to Admin Panel
      </a>
    `;
    leaderboardsContainer.appendChild(emptyState);
  }

  function renderCategoryEmptyState(catName) {
    const emptyState = document.createElement('div');
    emptyState.className = 'glass-panel empty-state';
    emptyState.innerHTML = `
      <span class="material-symbols-outlined empty-state-icon">category</span>
      <h3>No sub-categories in "${escapeHtml(catName)}"</h3>
      <p>This category doesn't have any sub-categories configured yet. Admin needs to add sub-categories and students in the Admin Panel.</p>
    `;
    leaderboardsContainer.appendChild(emptyState);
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

  // Run init
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
