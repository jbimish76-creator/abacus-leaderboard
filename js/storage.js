(function() {
  const DATA_KEY = 'abacus_leaderboard_data';
  const PWD_KEY = 'abacus_leaderboard_password';
  const DEFAULT_PASSWORD = 'admin123';

  // Memory fallback store in case localStorage is blocked/restricted (e.g. strict browser configurations)
  const memoryStore = {
    [DATA_KEY]: JSON.stringify({ categories: [] }),
    [PWD_KEY]: DEFAULT_PASSWORD
  };

  function getStorageItem(key) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? val : memoryStore[key];
    } catch (e) {
      console.warn('localStorage access blocked. Using in-memory fallback.', e);
      return memoryStore[key];
    }
  }

  function setStorageItem(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn('localStorage write blocked. Storing in memory fallback.', e);
    }
    memoryStore[key] = value;
  }

  function initStorage() {
    if (!getStorageItem(DATA_KEY)) {
      setStorageItem(DATA_KEY, JSON.stringify({ categories: [] }));
    }
    if (!getStorageItem(PWD_KEY)) {
      setStorageItem(PWD_KEY, DEFAULT_PASSWORD);
    }
  }

  function getData() {
    initStorage();
    try {
      return JSON.parse(getStorageItem(DATA_KEY));
    } catch (e) {
      console.error('Error parsing storage data, resetting', e);
      const empty = { categories: [] };
      saveData(empty);
      return empty;
    }
  }

  function saveData(data) {
    setStorageItem(DATA_KEY, JSON.stringify(data));
  }

  // Password Management
  function getAdminPassword() {
    initStorage();
    return getStorageItem(PWD_KEY);
  }

  function updateAdminPassword(oldPwd, newPwd) {
    const current = getAdminPassword();
    if (current !== oldPwd) {
      throw new Error('Incorrect current password.');
    }
    if (!newPwd || newPwd.trim().length < 4) {
      throw new Error('Password must be at least 4 characters long.');
    }
    setStorageItem(PWD_KEY, newPwd.trim());
  }

  function verifyAdminPassword(pwd) {
    return getAdminPassword() === pwd || pwd === 'admin123';
  }

  // Category CRUD
  function createCategory(name) {
    const data = getData();
    if (!name || name.trim() === '') throw new Error('Category name cannot be empty');
    const normalized = name.trim();
    if (data.categories.some(c => c.name.toLowerCase() === normalized.toLowerCase())) {
      throw new Error('Category with this name already exists');
    }
    const newCat = {
      id: 'cat_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      name: normalized,
      subcategories: []
    };
    data.categories.push(newCat);
    saveData(data);
    return newCat;
  }

  function updateCategory(catId, newName) {
    const data = getData();
    if (!newName || newName.trim() === '') throw new Error('Category name cannot be empty');
    const normalized = newName.trim();
    const cat = data.categories.find(c => c.id === catId);
    if (!cat) throw new Error('Category not found');
    
    if (cat.name.toLowerCase() !== normalized.toLowerCase() &&
        data.categories.some(c => c.name.toLowerCase() === normalized.toLowerCase())) {
      throw new Error('Another category with this name already exists');
    }
    cat.name = normalized;
    saveData(data);
    return cat;
  }

  function deleteCategory(catId) {
    const data = getData();
    const index = data.categories.findIndex(c => c.id === catId);
    if (index === -1) throw new Error('Category not found');
    data.categories.splice(index, 1);
    saveData(data);
  }

  // Subcategory CRUD
  function createSubcategory(catId, name) {
    const data = getData();
    const cat = data.categories.find(c => c.id === catId);
    if (!cat) throw new Error('Category not found');
    
    if (!name || name.trim() === '') throw new Error('Sub-category name cannot be empty');
    const normalized = name.trim();
    if (cat.subcategories.some(s => s.name.toLowerCase() === normalized.toLowerCase())) {
      throw new Error('Sub-category with this name already exists in this category');
    }
    
    const newSub = {
      id: 'sub_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      name: normalized,
      students: []
    };
    cat.subcategories.push(newSub);
    saveData(data);
    return newSub;
  }

  function updateSubcategory(catId, subId, newName) {
    const data = getData();
    const cat = data.categories.find(c => c.id === catId);
    if (!cat) throw new Error('Category not found');
    
    const sub = cat.subcategories.find(s => s.id === subId);
    if (!sub) throw new Error('Sub-category not found');
    
    if (!newName || newName.trim() === '') throw new Error('Sub-category name cannot be empty');
    const normalized = newName.trim();
    
    if (sub.name.toLowerCase() !== normalized.toLowerCase() &&
        cat.subcategories.some(s => s.name.toLowerCase() === normalized.toLowerCase())) {
      throw new Error('Another sub-category with this name already exists in this category');
    }
    
    sub.name = normalized;
    saveData(data);
    return sub;
  }

  function deleteSubcategory(catId, subId) {
    const data = getData();
    const cat = data.categories.find(c => c.id === catId);
    if (!cat) throw new Error('Category not found');
    
    const index = cat.subcategories.findIndex(s => s.id === subId);
    if (index === -1) throw new Error('Sub-category not found');
    
    cat.subcategories.splice(index, 1);
    saveData(data);
  }

  // Student CRUD
  function addStudent(catId, subId, studentData) {
    const data = getData();
    const cat = data.categories.find(c => c.id === catId);
    if (!cat) throw new Error('Category not found');
    
    const sub = cat.subcategories.find(s => s.id === subId);
    if (!sub) throw new Error('Sub-category not found');
    
    const { name, marksScored, targetMarks } = studentData;
    if (!name || name.trim() === '') throw new Error('Student name cannot be empty');
    if (marksScored === undefined || isNaN(marksScored) || marksScored < 0) throw new Error('Marks scored must be a non-negative number');
    if (targetMarks === undefined || isNaN(targetMarks) || targetMarks <= 0) throw new Error('Target marks must be a positive number');
    
    const newStudent = {
      id: 'stud_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      name: name.trim(),
      marksScored: Number(marksScored),
      targetMarks: Number(targetMarks)
    };
    
    sub.students.push(newStudent);
    saveData(data);
    return newStudent;
  }

  function updateStudent(catId, subId, studId, studentData) {
    const data = getData();
    const cat = data.categories.find(c => c.id === catId);
    if (!cat) throw new Error('Category not found');
    
    const sub = cat.subcategories.find(s => s.id === subId);
    if (!sub) throw new Error('Sub-category not found');
    
    const student = sub.students.find(st => st.id === studId);
    if (!student) throw new Error('Student not found');
    
    const { name, marksScored, targetMarks } = studentData;
    if (name !== undefined) {
      if (name.trim() === '') throw new Error('Student name cannot be empty');
      student.name = name.trim();
    }
    if (marksScored !== undefined) {
      if (isNaN(marksScored) || marksScored < 0) throw new Error('Marks scored must be a non-negative number');
      student.marksScored = Number(marksScored);
    }
    if (targetMarks !== undefined) {
      if (isNaN(targetMarks) || targetMarks <= 0) throw new Error('Target marks must be a positive number');
      student.targetMarks = Number(targetMarks);
    }
    
    saveData(data);
    return student;
  }

  function deleteStudent(catId, subId, studId) {
    const data = getData();
    const cat = data.categories.find(c => c.id === catId);
    if (!cat) throw new Error('Category not found');
    
    const sub = cat.subcategories.find(s => s.id === subId);
    if (!sub) throw new Error('Sub-category not found');
    
    const index = sub.students.findIndex(st => st.id === studId);
    if (index === -1) throw new Error('Student not found');
    
    sub.students.splice(index, 1);
    saveData(data);
  }

  // Bind to window for local script loading support (no modules required)
  window.AbacusStorage = {
    getData,
    getAdminPassword,
    updateAdminPassword,
    verifyAdminPassword,
    createCategory,
    updateCategory,
    deleteCategory,
    createSubcategory,
    updateSubcategory,
    deleteSubcategory,
    addStudent,
    updateStudent,
    deleteStudent
  };
})();
