/**
 * NEXUS Student Registration System - Core JavaScript
 * Handles dynamic grid card rendering, real-time validation, DOM manipulation, 
 * CRUD state, drag-and-drop image uploads, Chart.js analytics, and LocalStorage persistence.
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM SELECTORS ---
  const form = document.getElementById('registration-form');
  const fullNameInput = document.getElementById('fullName');
  const emailInput = document.getElementById('email');
  const phoneInput = document.getElementById('phone');
  const courseSelect = document.getElementById('courseName');
  
  const formCardContainer = document.getElementById('form-card-container');
  const formTitle = document.getElementById('form-title');
  const formSubtitle = document.getElementById('form-subtitle');
  const editBadge = document.getElementById('edit-badge');
  const submitBtn = document.getElementById('submit-btn');
  const btnText = document.getElementById('btn-text');
  const btnIcon = document.getElementById('btn-icon');
  const cancelBtn = document.getElementById('cancel-btn');
  
  const searchBox = document.getElementById('search-box');
  const btnExportCsv = document.getElementById('btn-export-csv');
  const studentsList = document.getElementById('students-list'); // Card grid container (marquee)
  const emptyState = document.getElementById('empty-state');
  
  // Navigation Buttons
  const btnPrev = document.getElementById('slider-prev-btn');
  const btnNext = document.getElementById('slider-next-btn');
  
  const statTotalStudents = document.getElementById('stat-total-students');
  const statActiveCourses = document.getElementById('stat-active-courses');
  const statEngagementMetric = document.getElementById('stat-engagement-metric');
  const toastMessage = document.getElementById('toast-message');
  const successToastEl = document.getElementById('success-toast');

  // Drag & Drop Photo elements
  const photoDropzone = document.getElementById('photo-dropzone');
  const photoInput = document.getElementById('photoInput');
  const dropzonePreview = document.getElementById('dropzone-preview');
  const previewImg = document.getElementById('preview-img');
  const btnRemovePhoto = document.getElementById('btn-remove-photo');

  // --- APPLICATION STATE ---
  let students = [];
  let editStudentId = null; 
  let uploadedPhotoBase64 = null; 
  
  // Chart Instances
  let studentDistributionChart = null;
  let visitorActivityChart = null;

  // Marquee Autoscrolling Loop State
  let autoscrollId = null;
  let currentX = 0;
  let isMouseOver = false;
  let manualScrolling = false;

  // Marquee Layout Cache
  let cardWidth = 0;
  let gap = 24;
  let stepWidth = 0;
  let totalOriginalWidth = 0;

  // Initialize Bootstrap Toast
  const successToast = new bootstrap.Toast(successToastEl, { delay: 3500 });

  // --- DRAG & DROP PHOTO UPLOAD HANDLER ---
  photoDropzone.addEventListener('click', (e) => {
    if (e.target.closest('#btn-remove-photo')) return; 
    photoInput.click();
  });

  photoDropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    photoDropzone.classList.add('dragover');
  });

  ['dragleave', 'dragend'].forEach(type => {
    photoDropzone.addEventListener(type, () => {
      photoDropzone.classList.remove('dragover');
    });
  });

  photoDropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    photoDropzone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file) {
      processPhoto(file);
    }
  });

  photoInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      processPhoto(file);
    }
  });

  btnRemovePhoto.addEventListener('click', (e) => {
    e.stopPropagation(); 
    clearPhotoUpload();
  });

  function processPhoto(file) {
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file.');
      return;
    }
    if (file.size > 1024 * 1024) {
      alert('File size exceeds the 1MB limit. Please upload a smaller photo.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      uploadedPhotoBase64 = e.target.result;
      previewImg.src = uploadedPhotoBase64;
      dropzonePreview.classList.remove('d-none');
      dropzonePreview.classList.add('d-flex');
    };
    reader.readAsDataURL(file);
  }

  function clearPhotoUpload() {
    uploadedPhotoBase64 = null;
    photoInput.value = '';
    previewImg.src = '';
    dropzonePreview.classList.add('d-none');
    dropzonePreview.classList.remove('d-flex');
  }

  // --- LOCAL STORAGE DATA SYNC ---
  function loadStudents() {
    const data = localStorage.getItem('nexus_students') || localStorage.getItem('aura_students');
    students = data ? JSON.parse(data) : [];
  }

  function saveStudents() {
    localStorage.setItem('nexus_students', JSON.stringify(students));
  }

  // --- CORE VALIDATORS ---
  const rules = {
    name: {
      regex: /^[A-Za-z\s]{3,50}$/,
      errorMsg: 'Full Name must be 3-50 characters and contain only letters.'
    },
    email: {
      regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      errorMsg: 'Please enter a valid email address (e.g., name@domain.com).'
    },
    phone: {
      regex: /^\+?[0-9\s\-]{10,15}$/,
      errorMsg: 'Please enter a valid phone number (10-15 digits, optional +).'
    }
  };

  function setValid(input) {
    input.classList.remove('is-invalid');
    input.classList.add('is-valid');
    const feedback = input.closest('.input-group-custom').querySelector('.invalid-feedback');
    feedback.classList.remove('active');
    feedback.textContent = '';
  }

  function setInvalid(input, msg) {
    input.classList.remove('is-valid');
    input.classList.add('is-invalid');
    const feedback = input.closest('.input-group-custom').querySelector('.invalid-feedback');
    feedback.textContent = msg;
    feedback.classList.add('active');
  }

  function clearValidationVisuals(input) {
    input.classList.remove('is-valid', 'is-invalid');
    const feedback = input.closest('.input-group-custom').querySelector('.invalid-feedback');
    feedback.classList.remove('active');
    feedback.textContent = '';
  }

  function validateFullName() {
    const value = fullNameInput.value.trim();
    if (!value) {
      setInvalid(fullNameInput, 'Full Name is required.');
      return false;
    }
    if (!rules.name.regex.test(value)) {
      setInvalid(fullNameInput, rules.name.errorMsg);
      return false;
    }
    setValid(fullNameInput);
    return true;
  }

  function validateEmail() {
    const value = emailInput.value.trim();
    if (!value) {
      setInvalid(emailInput, 'Email Address is required.');
      return false;
    }
    if (!rules.email.regex.test(value)) {
      setInvalid(emailInput, rules.email.errorMsg);
      return false;
    }
    const isDuplicate = students.some(student => 
      student.email.toLowerCase() === value.toLowerCase() && student.id !== editStudentId
    );
    if (isDuplicate) {
      setInvalid(emailInput, 'This email is already registered to another student.');
      return false;
    }
    setValid(emailInput);
    return true;
  }

  function validatePhone() {
    const value = phoneInput.value.trim();
    if (!value) {
      setInvalid(phoneInput, 'Phone Number is required.');
      return false;
    }
    if (!rules.phone.regex.test(value)) {
      setInvalid(phoneInput, rules.phone.errorMsg);
      return false;
    }
    setValid(phoneInput);
    return true;
  }

  function validateCourse() {
    const value = courseSelect.value;
    if (!value) {
      setInvalid(courseSelect, 'Please select a program/course.');
      return false;
    }
    setValid(courseSelect);
    return true;
  }

  function checkFormValidity() {
    const isNameValid = validateFullName();
    const isEmailValid = validateEmail();
    const isPhoneValid = validatePhone();
    const isCourseValid = validateCourse();
    
    return isNameValid && isEmailValid && isPhoneValid && isCourseValid;
  }

  fullNameInput.addEventListener('input', validateFullName);
  fullNameInput.addEventListener('blur', validateFullName);
  emailInput.addEventListener('input', validateEmail);
  emailInput.addEventListener('blur', validateEmail);
  phoneInput.addEventListener('input', validatePhone);
  phoneInput.addEventListener('blur', validatePhone);
  courseSelect.addEventListener('change', validateCourse);
  courseSelect.addEventListener('blur', validateCourse);

  // --- UI METRICS & ENGAGEMENT UPDATE ---
  function updateMetrics() {
    statTotalStudents.textContent = students.length;
    
    const activeProgramsSet = new Set(students.map(s => s.course));
    statActiveCourses.textContent = activeProgramsSet.size;

    // Dynamic Overall Engagement Rate formula based on enrolled and program diversity
    const engagementRate = students.length > 0 
      ? Math.min(98.8, 72.4 + (students.length * 1.8) + (activeProgramsSet.size * 2.2)).toFixed(1)
      : "0.0";
    statEngagementMetric.textContent = `${engagementRate}%`;
  }

  // --- TOAST UTILITY ---
  function showToast(message) {
    toastMessage.textContent = message;
    successToast.show();
  }

  // --- CAROUSEL GRID RENDERING & FILTERING ---
  function renderTable(filterQuery = '') {
    const query = filterQuery.toLowerCase().trim();
    
    // Clear list container
    studentsList.innerHTML = '';

    const filtered = students.filter(student => 
      student.name.toLowerCase().includes(query) ||
      student.email.toLowerCase().includes(query) ||
      student.phone.toLowerCase().includes(query) ||
      student.course.toLowerCase().includes(query)
    );

    if (students.length === 0) {
      emptyState.classList.remove('d-none');
      studentsList.classList.add('d-none');
      updateCharts(); // Keep charts in sync
      return;
    }

    emptyState.classList.add('d-none');
    studentsList.classList.remove('d-none');

    if (filtered.length === 0) {
      studentsList.innerHTML = `
        <div class="col-12 text-center py-5 text-muted fs-7">
          <i class="bi bi-search me-2"></i> No records match "${filterQuery}"
        </div>
      `;
      updateCharts();
      return;
    }

    filtered.forEach(student => {
      const nameParts = student.name.split(' ');
      const initials = nameParts.map(part => part.charAt(0).toUpperCase()).slice(0, 2).join('');
      
      // Determine Course Badge color
      let badgeClass = 'badge-other';
      if (student.course.includes('Cloud Computing')) {
        badgeClass = 'badge-amber';
      } else if (student.course.includes('Data Science')) {
        badgeClass = 'badge-coral';
      } else if (student.course.includes('Full-Stack')) {
        badgeClass = 'badge-purple';
      } else if (student.course.includes('UI/UX')) {
        badgeClass = 'badge-bronze';
      } else if (student.course.includes('Mobile')) {
        badgeClass = 'badge-rose';
      } else if (student.course.includes('Frontend')) {
        badgeClass = 'badge-amber'; // Warm tones mapping
      } else if (student.course.includes('Backend')) {
        badgeClass = 'badge-coral';
      } else if (student.course.includes('QA')) {
        badgeClass = 'badge-purple';
      }

      const colDiv = document.createElement('div');
      colDiv.className = 'col';
      colDiv.innerHTML = `
        <div class="student-card bg-glass rounded-4 overflow-hidden position-relative h-100 d-flex flex-column">
          <!-- Card Body -->
          <div class="card-body p-4 d-flex flex-column align-items-center text-center flex-grow-1">
            <!-- Circular Avatar -->
            <div class="student-avatar-wrapper mb-3 position-relative">
              ${student.photo ? 
                `<img src="${student.photo}" alt="${escapeHtml(student.name)}" class="student-avatar-img rounded-circle">` :
                `<div class="student-avatar rounded-circle d-flex align-items-center justify-content-center fw-bold font-outfit">${initials || 'S'}</div>`
              }
              <span class="avatar-camera-badge position-absolute bottom-0 end-0 rounded-circle d-flex align-items-center justify-content-center">
                <i class="bi bi-camera-fill fs-8"></i>
              </span>
            </div>
            
            <!-- Full Name -->
            <h3 class="student-card-name font-outfit mb-2">${escapeHtml(student.name)}</h3>
            
            <!-- Course Badge Pill -->
            <div class="mb-3">
              <span class="student-course-badge font-outfit text-uppercase ${badgeClass}">${escapeHtml(student.course)}</span>
            </div>
            
            <!-- Info List -->
            <div class="student-info-list w-100 text-start mt-auto">
              <div class="info-row d-flex align-items-center gap-2 py-2 border-bottom-warm">
                <i class="bi bi-envelope-fill text-muted"></i>
                <span class="text-truncate fs-7 text-cream" title="${escapeHtml(student.email)}">${escapeHtml(student.email)}</span>
              </div>
              <div class="info-row d-flex align-items-center gap-2 py-2 border-bottom-warm">
                <i class="bi bi-telephone-fill text-muted"></i>
                <span class="fs-7 text-cream">${escapeHtml(student.phone)}</span>
              </div>
              <div class="info-row d-flex align-items-center gap-2 py-2">
                <i class="bi bi-book-half text-muted"></i>
                <span class="text-truncate fs-7 text-cream" title="${escapeHtml(student.course)}">${escapeHtml(student.course)}</span>
              </div>
            </div>
          </div>
          
          <!-- Card Footer Actions -->
          <div class="card-footer p-3 bg-glass-footer d-flex align-items-center justify-content-between border-top-warm mt-auto">
            <button class="btn btn-edit-action py-1 px-3 rounded fw-bold btn-edit-hover" data-id="${student.id}" title="Edit Student">
              Edit Details
            </button>
            <button class="action-btn-circle btn-delete-hover" data-id="${student.id}" title="Delete Student">
              <i class="bi bi-trash-fill fs-7"></i>
            </button>
          </div>
        </div>
      `;
      studentsList.appendChild(colDiv);
    });

    // --- CAROUSEL MARQUEE CLONING MECHANISM ---
    const originalCards = Array.from(studentsList.children);
    
    // Only enable looping marquee if we have more than 3 cards
    if (originalCards.length > 3 && query === '') {
      originalCards.forEach(card => {
        const clone = card.cloneNode(true);
        
        // Rebind click events to clone edit/delete buttons
        const editBtn = clone.querySelector('.btn-edit-hover');
        const deleteBtn = clone.querySelector('.btn-delete-hover');
        const studentId = editBtn.getAttribute('data-id');

        editBtn.addEventListener('click', () => enterEditMode(studentId));
        deleteBtn.addEventListener('click', () => deleteStudent(studentId, clone));

        studentsList.appendChild(clone);
      });

      // Show navigation buttons
      btnPrev.classList.remove('d-none');
      btnNext.classList.remove('d-none');

      // Apply marquee styling
      studentsList.classList.add('marquee-active');
      
      // Start JS-based smooth scrolling
      startMarquee();
    } else {
      // Hide navigation buttons
      btnPrev.classList.add('d-none');
      btnNext.classList.add('d-none');

      // Remove marquee styling
      studentsList.classList.remove('marquee-active');
      studentsList.style.transform = '';
      studentsList.style.transition = '';
      
      // Stop JS-based scrolling
      if (autoscrollId) {
        cancelAnimationFrame(autoscrollId);
        autoscrollId = null;
      }
      currentX = 0;
    }

    attachRowEventListeners();
    updateCharts();
  }

  function attachRowEventListeners() {
    // Edit buttons
    document.querySelectorAll('.btn-edit-hover').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        enterEditMode(id);
      });
    });

    // Delete buttons
    document.querySelectorAll('.btn-delete-hover').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        deleteStudent(id, e.currentTarget.closest('.col'));
      });
    });
  }

  function escapeHtml(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
    );
  }

  // --- CRUD ACTIONS ---
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    if (!checkFormValidity()) {
      return;
    }

    const nameValue = fullNameInput.value.trim();
    const emailValue = emailInput.value.trim();
    const phoneValue = phoneInput.value.trim();
    const courseValue = courseSelect.value;

    if (editStudentId !== null) {
      // --- UPDATE MODE ---
      const idx = students.findIndex(s => s.id === editStudentId);
      if (idx !== -1) {
        students[idx].name = nameValue;
        students[idx].email = emailValue;
        students[idx].phone = phoneValue;
        students[idx].course = courseValue;
        students[idx].photo = uploadedPhotoBase64;
        
        saveStudents();
        updateMetrics();
        showToast('Student information successfully updated!');
        exitEditMode();
      }
    } else {
      // --- CREATE MODE ---
      const newStudent = {
        id: Date.now().toString(),
        name: nameValue,
        email: emailValue,
        phone: phoneValue,
        course: courseValue,
        photo: uploadedPhotoBase64
      };

      students.unshift(newStudent);
      saveStudents();
      updateMetrics();
      showToast('Student enrolled successfully!');
      
      form.reset();
      clearPhotoUpload();
      clearAllValidationVisuals();
    }

    renderTable(searchBox.value);
  });

  // ENTER EDIT MODE
  function enterEditMode(id) {
    const student = students.find(s => s.id === id);
    if (!student) return;

    editStudentId = id;
    
    // Fill Form inputs
    fullNameInput.value = student.name;
    emailInput.value = student.email;
    phoneInput.value = student.phone;
    courseSelect.value = student.course;

    // Load photo preview if present
    if (student.photo) {
      uploadedPhotoBase64 = student.photo;
      previewImg.src = uploadedPhotoBase64;
      dropzonePreview.classList.remove('d-none');
      dropzonePreview.classList.add('d-flex');
    } else {
      clearPhotoUpload();
    }

    clearAllValidationVisuals();

    // Toggle edit classes
    formCardContainer.classList.add('edit-active');
    formTitle.textContent = 'Update Student Details';
    formSubtitle.textContent = 'Modify credentials below and click update';
    editBadge.classList.remove('d-none');
    
    btnText.textContent = 'Update Student Details';
    btnIcon.className = 'bi bi-check-circle-fill me-2';
    cancelBtn.classList.remove('d-none');
    
    // Smooth scroll to form
    formCardContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // EXIT EDIT MODE
  function exitEditMode() {
    editStudentId = null;
    form.reset();
    clearPhotoUpload();
    clearAllValidationVisuals();

    formCardContainer.classList.remove('edit-active');
    formTitle.textContent = 'Student Registration';
    formSubtitle.textContent = 'Enter student credentials to enroll';
    editBadge.classList.add('d-none');
    
    btnText.textContent = 'Submit Registration';
    btnIcon.className = 'bi bi-person-plus-fill me-2';
    cancelBtn.classList.add('d-none');
  }

  cancelBtn.addEventListener('click', () => {
    exitEditMode();
  });

  // DELETE ACTION
  function deleteStudent(id, colElement) {
    if (confirm('Are you sure you want to delete this student registration?')) {
      if (editStudentId === id) {
        exitEditMode();
      }

      // Add fade transition
      colElement.classList.add('row-exit-animation');

      setTimeout(() => {
        students = students.filter(s => s.id !== id);
        saveStudents();
        updateMetrics();
        renderTable(searchBox.value);
        showToast('Student record deleted successfully.');
      }, 400);
    }
  }

  function clearAllValidationVisuals() {
    clearValidationVisuals(fullNameInput);
    clearValidationVisuals(emailInput);
    clearValidationVisuals(phoneInput);
    clearValidationVisuals(courseSelect);
  }

  // Search input filter
  searchBox.addEventListener('input', (e) => {
    renderTable(e.target.value);
  });

  // Export to CSV
  btnExportCsv.addEventListener('click', () => {
    if (students.length === 0) {
      alert('There is no student data available to export.');
      return;
    }

    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Full Name,Email Address,Phone Number,Course/Program\n';

    students.forEach(student => {
      const name = `"${student.name.replace(/"/g, '""')}"`;
      const email = `"${student.email.replace(/"/g, '""')}"`;
      const phone = `"${student.phone.replace(/"/g, '""')}"`;
      const course = `"${student.course.replace(/"/g, '""')}"`;
      csvContent += `${name},${email},${phone},${course}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Nexus_Academy_Student_Export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });

  // --- CHART.JS ANALYTICS INITIALIZATION ---
  function initCharts() {
    const distCtx = document.getElementById('studentDistributionChart').getContext('2d');
    const activityCtx = document.getElementById('visitorActivityChart').getContext('2d');

    // Chart.js Default styling configs for Dark Warm Charcoal Theme
    Chart.defaults.color = '#af9e8e'; // Muted warm cream labels
    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.borderColor = 'rgba(232, 160, 32, 0.08)'; // Subtle grid borders

    // 1. Doughnut Chart for Student Program Distribution
    studentDistributionChart = new Chart(distCtx, {
      type: 'doughnut',
      data: {
        labels: [
          'Full-Stack', 'Backend', 'Frontend', 'Data Science & AI', 
          'Mobile App', 'UI/UX Design', 'Cloud & DevOps', 'QA & Testing'
        ],
        datasets: [{
          data: [0, 0, 0, 0, 0, 0, 0, 0],
          backgroundColor: [
            '#ba68c8', // Purple
            '#f06e50', // Coral
            '#ebdcd0', // Muted Gold/Cream
            '#ff8a65', // Coral/Orange
            '#f48fb1', // Rose
            '#cd7f32', // Bronze
            '#e8a020', // Amber
            '#a26a5c'  // Reddish Clay/Warm brown
          ],
          borderWidth: 2,
          borderColor: '#272420', // Matches Card BG
          hoverOffset: 12
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: window.innerWidth < 768 ? 'bottom' : 'right',
            labels: {
              boxWidth: 12,
              padding: 15,
              font: { size: 11, weight: '500' }
            }
          },
          tooltip: {
            backgroundColor: '#272420',
            titleColor: '#e8a020',
            bodyColor: '#f5f0e8',
            borderColor: 'rgba(232, 160, 32, 0.2)',
            borderWidth: 1
          }
        },
        cutout: '65%'
      }
    });

    // 2. Line Chart for Visitor/Participant Activity
    visitorActivityChart = new Chart(activityCtx, {
      type: 'line',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [
          {
            label: 'External Visitors',
            data: [142, 185, 210, 245, 290, 320],
            borderColor: '#f06e50', // Coral Line
            backgroundColor: 'rgba(240, 110, 80, 0.05)',
            borderWidth: 3,
            tension: 0.35,
            fill: true,
            pointBackgroundColor: '#f06e50',
            pointRadius: 4
          },
          {
            label: 'Active Enrollments',
            data: [42, 60, 75, 98, 125, 150],
            borderColor: '#e8a020', // Amber Gold Line
            backgroundColor: 'rgba(232, 160, 32, 0.05)',
            borderWidth: 3,
            tension: 0.35,
            fill: true,
            pointBackgroundColor: '#e8a020',
            pointRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: {
              boxWidth: 15,
              padding: 15,
              font: { size: 11, weight: '500' }
            }
          },
          tooltip: {
            backgroundColor: '#272420',
            titleColor: '#e8a020',
            bodyColor: '#f5f0e8',
            borderColor: 'rgba(232, 160, 32, 0.2)',
            borderWidth: 1
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(232, 160, 32, 0.05)' },
            ticks: { font: { size: 10 } }
          },
          x: {
            grid: { display: false },
            ticks: { font: { size: 10 } }
          }
        }
      }
    });
  }

  // Aggregates student numbers by program in real-time
  function updateCharts() {
    if (!studentDistributionChart || !visitorActivityChart) return;

    const counts = {
      'Full-Stack Web Development': 0,
      'Backend Development': 0,
      'Frontend Development': 0,
      'Data Science & Artificial Intelligence': 0,
      'Mobile App Development (React Native)': 0,
      'UI/UX & Interactive Design': 0,
      'Cloud Computing & DevOps': 0,
      'QA & Testing': 0
    };

    students.forEach(student => {
      // Clean mapping to matching properties
      let matchedKey = null;
      if (student.course.includes('Full-Stack')) matchedKey = 'Full-Stack Web Development';
      else if (student.course.includes('Backend')) matchedKey = 'Backend Development';
      else if (student.course.includes('Frontend')) matchedKey = 'Frontend Development';
      else if (student.course.includes('Data Science')) matchedKey = 'Data Science & Artificial Intelligence';
      else if (student.course.includes('Mobile')) matchedKey = 'Mobile App Development (React Native)';
      else if (student.course.includes('UI/UX')) matchedKey = 'UI/UX & Interactive Design';
      else if (student.course.includes('Cloud')) matchedKey = 'Cloud Computing & DevOps';
      else if (student.course.includes('QA')) matchedKey = 'QA & Testing';

      if (matchedKey && counts[matchedKey] !== undefined) {
        counts[matchedKey]++;
      }
    });

    // Update doughnut data
    studentDistributionChart.data.datasets[0].data = Object.values(counts);
    studentDistributionChart.update();

    // Dynamically update active enrollments trend on line graph based on database
    const enrollmentData = [
      Math.max(5, Math.floor(students.length * 0.15)), 
      Math.max(10, Math.floor(students.length * 0.35)), 
      Math.max(22, Math.floor(students.length * 0.55)), 
      Math.max(35, Math.floor(students.length * 0.75)), 
      Math.max(48, Math.floor(students.length * 0.9)), 
      students.length
    ];

    visitorActivityChart.data.datasets[1].data = enrollmentData;
    
    // Add minor boost to visitor counts based on enrollments to show realistic metrics
    const visitorData = [142, 185, 210, 245, 290, 320 + (students.length * 4)];
    visitorActivityChart.data.datasets[0].data = visitorData;

    visitorActivityChart.update();
  }

  // --- JS MARQUEE LOOPER AND BUTTON SLIDER CONTROLLER ---
  function updateMarqueeParams() {
    const card = studentsList.querySelector('.col');
    if (!card) return;
    cardWidth = card.getBoundingClientRect().width;
    gap = parseFloat(window.getComputedStyle(studentsList).gap) || 24;
    stepWidth = cardWidth + gap;
    totalOriginalWidth = (studentsList.children.length / 2) * stepWidth;
  }

  function startMarquee() {
    if (autoscrollId) {
      cancelAnimationFrame(autoscrollId);
      autoscrollId = null;
    }

    updateMarqueeParams();

    function step() {
      // Don't scroll if mouse is over or manual sliding is active
      if (!isMouseOver && !manualScrolling) {
        if (totalOriginalWidth > 0) {
          currentX -= 0.65; // Scroll speed (px per frame)
          if (Math.abs(currentX) >= totalOriginalWidth) {
            currentX += totalOriginalWidth; // wrap seamlessly
          }
          studentsList.style.transform = `translateX(${currentX}px)`;
        }
      }
      autoscrollId = requestAnimationFrame(step);
    }
    autoscrollId = requestAnimationFrame(step);
  }

  function slideMarquee(direction) {
    if (manualScrolling) return;
    manualScrolling = true;

    updateMarqueeParams();
    if (totalOriginalWidth <= 0) {
      manualScrolling = false;
      return;
    }

    // Calculate alignment to nearest card slot
    let targetX;
    if (direction === 'next') {
      targetX = Math.floor((currentX - 10) / stepWidth) * stepWidth;
    } else {
      targetX = Math.ceil((currentX + 10) / stepWidth) * stepWidth;
    }

    // Apply animation classes/transitions dynamically
    studentsList.style.transition = 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)';

    // Wrap instantly if target goes out of boundaries
    if (targetX > 0) {
      // Jump instantly to matching clone location on left and animate right
      studentsList.style.transition = 'none';
      currentX = currentX - totalOriginalWidth;
      studentsList.style.transform = `translateX(${currentX}px)`;
      studentsList.offsetHeight; // force reflow
      
      studentsList.style.transition = 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)';
      targetX = targetX - totalOriginalWidth;
    } else if (Math.abs(targetX) > totalOriginalWidth) {
      // Jump instantly to matching original location on right and animate left
      studentsList.style.transition = 'none';
      currentX = currentX + totalOriginalWidth;
      studentsList.style.transform = `translateX(${currentX}px)`;
      studentsList.offsetHeight; // force reflow
      
      studentsList.style.transition = 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)';
      targetX = targetX + totalOriginalWidth;
    }

    currentX = targetX;
    studentsList.style.transform = `translateX(${currentX}px)`;

    // Remove transition once finished
    setTimeout(() => {
      studentsList.style.transition = 'none';
      manualScrolling = false;
    }, 500);
  }

  // Bind Slider Nav buttons clicks
  btnPrev.addEventListener('click', () => slideMarquee('prev'));
  btnNext.addEventListener('click', () => slideMarquee('next'));

  // Pause marquee on mouse hover (bound once)
  studentsList.addEventListener('mouseenter', () => {
    isMouseOver = true;
  });
  studentsList.addEventListener('mouseleave', () => {
    isMouseOver = false;
  });

  // Handle responsiveness and window resizing
  window.addEventListener('resize', () => {
    // Update marquee parameters and layout calculations
    updateMarqueeParams();

    // Dynamically adjust Doughnut chart legend position for small screens
    if (studentDistributionChart) {
      const newPos = window.innerWidth < 768 ? 'bottom' : 'right';
      if (studentDistributionChart.options.plugins.legend.position !== newPos) {
        studentDistributionChart.options.plugins.legend.position = newPos;
        studentDistributionChart.update();
      }
    }
  });

  // --- INITIALIZATION ---
  loadStudents();
  initCharts();
  updateMetrics();
  renderTable();
});
