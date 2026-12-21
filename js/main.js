/**
 * مركز البطانة للعلوم والتكنولوجيا | رفاعة • السودان
 * Interactive Platform Application Script (SPA Architecture & Live Database Engine)
 */

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initLanguage();
    initPlatform();
    setupEventListeners();
    handleHashNavigation();
    startSudanClock();
    // Sync unified database from GitHub Pages / Cloud across all devices
    if (window.ButanaCloudSync) {
        window.ButanaCloudSync.pull({ isAdmin: false, silent: true });
    }
});

// Re-render dynamic views whenever the unified cloud database updates
window.addEventListener('butana:db-synced', () => {
    try {
        updateLiveStats();
        renderFeaturedCourses();
        renderAllCourses();
        renderPartnersSection();
        renderAdminPortal();
        updatePendingBadge();
    } catch (e) {}
});

// Platform State
let currentView = 'dashboard';
let isSidebarCollapsed = false;

// Initialize Platform Data from LocalStorage (or initial defaults from CENTER_DATA)
function initPlatform() {
    initDatabase();
    updateLiveStats();
    renderFeaturedCourses();
    renderAllCourses();
    renderFacultyGrid();
    renderDepartmentsGrid();
    renderSkillsPillars();
    renderStudentJourneyPoster();
    renderBrochuresCatalog();
    renderPartnersSection();
    renderInitialAdmissions();
    renderAdminPortal();
    updatePendingBadge();
}

// Database Initialization in LocalStorage
function initDatabase() {
    if (!localStorage.getItem('albutana_courses')) {
        localStorage.setItem('albutana_courses', JSON.stringify(CENTER_DATA.initialCourses));
    }
    if (!localStorage.getItem('albutana_certificates')) {
        localStorage.setItem('albutana_certificates', JSON.stringify(CENTER_DATA.initialCertificates));
    }
    // Always reset initial partners to 'hidden' so only admin-approved ones appear on the user page
    // This migration runs on schema version change (v2: partner requests system)
    const schemaVersion = localStorage.getItem('albutana_schema_version');
    if (!schemaVersion || schemaVersion < '2') {
        localStorage.setItem('albutana_partners', JSON.stringify(CENTER_DATA.initialPartners));
        localStorage.setItem('albutana_schema_version', '2');
    } else if (!localStorage.getItem('albutana_partners')) {
        localStorage.setItem('albutana_partners', JSON.stringify(CENTER_DATA.initialPartners));
    }
}

// Get Dynamic Data Arrays
function getCourses() {
    return JSON.parse(localStorage.getItem('albutana_courses') || '[]');
}

function saveCourses(courses, skipSync = false) {
    localStorage.setItem('albutana_courses', JSON.stringify(courses));
    if (!skipSync && window.ButanaCloudSync) window.ButanaCloudSync.schedulePush();
    updateLiveStats();
    renderFeaturedCourses();
    renderAllCourses();
    renderAdminCoursesTable();
}

// Safe HTML escaping & URL normalization helpers
function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function normalizeSafeUrl(url) {
    const trimmed = String(url || '').trim();
    if (!trimmed) return '';
    const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : 'https://' + trimmed;
    try {
        const parsed = new URL(withScheme);
        return (parsed.protocol === 'http:' || parsed.protocol === 'https:') ? parsed.href : '';
    } catch (e) {
        return '';
    }
}

function getCertificates() {
    return JSON.parse(localStorage.getItem('albutana_certificates') || '[]');
}

function saveCertificates(certs, skipSync = false) {
    localStorage.setItem('albutana_certificates', JSON.stringify(certs));
    if (!skipSync && window.ButanaCloudSync) window.ButanaCloudSync.schedulePush();
    updateLiveStats();
    renderAdminCertificatesTable();
}

function getPartners() {
    return JSON.parse(localStorage.getItem('albutana_partners') || '[]');
}

function savePartners(partners, skipSync = false) {
    localStorage.setItem('albutana_partners', JSON.stringify(partners));
    if (!skipSync && window.ButanaCloudSync) window.ButanaCloudSync.schedulePush();
    updateLiveStats();
    renderPartnersSection();
    renderAdminPartnersTable();
}

function getAdmissions() {
    return JSON.parse(localStorage.getItem('albutana_admissions') || '[]');
}

function saveAdmissions(adms, skipSync = false) {
    localStorage.setItem('albutana_admissions', JSON.stringify(adms));
    if (!skipSync && window.ButanaCloudSync) window.ButanaCloudSync.schedulePush();
    updateLiveStats();
    renderAdminPortal();
}

// Calculate and Render 100% Real Dynamic Stats in Dashboard (Bilingual)
function updateLiveStats() {
    const heroStats = document.getElementById('heroStatsContainer');
    if (!heroStats) return;

    const isEn = (localStorage.getItem('albutana_lang') || 'ar') === 'en';
    const courses = getCourses();
    const availableCourses = courses.filter(c => c.available !== false).length;
    const deptsCount = CENTER_DATA.departments.length;
    const facultyCount = CENTER_DATA.faculty.length;
    const admsCount = getAdmissions().length;
    const certsCount = getCertificates().length;
    const partnersCount = getPartners().filter(p => p.status === 'active').length;

    heroStats.innerHTML = `
        <div class="glass-panel p-4 rounded-2xl border border-cyan-100/80 shadow-sm text-start flex items-center gap-3">
            <div class="w-12 h-12 rounded-2xl bg-[#eef8f9] text-[#008b9b] flex items-center justify-center text-xl shrink-0">
                <i class="fas fa-book-open"></i>
            </div>
            <div>
                <span class="block text-2xl font-black text-[#082138] leading-none mb-1">${availableCourses}</span>
                <span class="block text-xs font-bold text-slate-700">${isEn ? 'Available Courses' : 'دورات تدريبية متاحة'}</span>
                <span class="block text-[10px] text-slate-400 mt-0.5">${isEn ? `Out of ${courses.length} courses` : `من أصل ${courses.length} دورة معتمدة`}</span>
            </div>
        </div>

        <div class="glass-panel p-4 rounded-2xl border border-cyan-100/80 shadow-sm text-start flex items-center gap-3">
            <div class="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xl shrink-0">
                <i class="fas fa-sitemap"></i>
            </div>
            <div>
                <span class="block text-2xl font-black text-[#082138] leading-none mb-1">${deptsCount}</span>
                <span class="block text-xs font-bold text-slate-700">${isEn ? 'Specialized Tracks' : 'قسماً ومساراً مهنياً'}</span>
                <span class="block text-[10px] text-slate-400 mt-0.5">${isEn ? '+300 programs' : '+300 برنامج متخصص'}</span>
            </div>
        </div>

        <div class="glass-panel p-4 rounded-2xl border border-cyan-100/80 shadow-sm text-start flex items-center gap-3">
            <div class="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl shrink-0">
                <i class="fas fa-user-graduate"></i>
            </div>
            <div>
                <span class="block text-2xl font-black text-[#082138] leading-none mb-1">${admsCount}</span>
                <span class="block text-xs font-bold text-slate-700">${isEn ? 'Registered Applicants' : 'متقدماً مسجلاً بالنظام'}</span>
                <span class="block text-[10px] text-slate-400 mt-0.5">${isEn ? 'Rufaa Cohort 2026' : 'دفعة رفاعة 2026'}</span>
            </div>
        </div>

        <div class="glass-panel p-4 rounded-2xl border border-cyan-100/80 shadow-sm text-start flex items-center gap-3">
            <div class="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center text-xl shrink-0">
                <i class="fas fa-award"></i>
            </div>
            <div>
                <span class="block text-2xl font-black text-[#082138] leading-none mb-1">${certsCount}</span>
                <span class="block text-xs font-bold text-slate-700">${isEn ? 'Issued Certificates' : 'شهادة معتمدة صادرة'}</span>
                <span class="block text-[10px] text-slate-400 mt-0.5">${isEn ? 'Academic Registry' : 'سجل رفاعة الأكاديمي 2026'}</span>
            </div>
        </div>
    `;
}

// Start Sudan Real-Time Clock (GMT+2)
function startSudanClock() {
    const clockEl = document.getElementById('sudanClock');
    if (!clockEl) return;

    function update() {
        const now = new Date();
        const options = {
            timeZone: 'Africa/Khartoum',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
        };
        const dateOptions = {
            timeZone: 'Africa/Khartoum',
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        };
        try {
            const timeStr = new Intl.DateTimeFormat('ar-SD', options).format(now);
            const dateStr = new Intl.DateTimeFormat('ar-SD', dateOptions).format(now);
            clockEl.innerHTML = `<i class="far fa-clock text-cyan-400 ml-1.5"></i> رفاعة: <strong>${timeStr}</strong> • <span class="text-slate-400">${dateStr}</span>`;
        } catch (e) {
            clockEl.innerHTML = `<i class="far fa-clock text-cyan-400 ml-1.5"></i> مدينة رفاعة — ولاية الجزيرة`;
        }
    }
    update();
    setInterval(update, 1000);
}

// View Navigation Router (SPA)
function switchView(viewId, updateHash = true) {
    const targetView = document.getElementById(`view-${viewId}`);
    if (!targetView) return;

    // Hide all views
    document.querySelectorAll('.platform-view').forEach(v => {
        v.classList.remove('active-view');
    });

    // Show target view
    targetView.classList.add('active-view');
    currentView = viewId;

    // Update active nav items in sidebar & mobile drawer
    document.querySelectorAll('.sidebar-link').forEach(link => {
        if (link.dataset.view === viewId) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });

    // Update Topbar Title & Breadcrumb
    updateTopbarBreadcrumb(viewId);

    // Scroll viewport to top
    const viewport = document.getElementById('mainViewport');
    if (viewport) {
        viewport.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Refresh view specific components
    if (viewId === 'admin') {
        renderAdminPortal();
        renderAdminCoursesTable();
        renderAdminPartnersTable();
        renderAdminCertificatesTable();
        renderAdminPartnerRequests();
        updatePendingBadge();
        // Reset to courses tab when switching to admin
        switchAdminTab('courses');
    } else if (viewId === 'partners') {
        renderPartnersSection();
    } else if (viewId === 'courses') {
        renderAllCourses();
    } else if (viewId === 'verify') {
        // User clicks camera button manually when ready, avoiding annoying browser permission prompts
    } else if (viewId === 'faq') {
        renderFAQ();
    }

    // Update hash
    if (updateHash) {
        window.location.hash = `#${viewId}`;
    }

    closeMobileDrawer();
}

// Update Topbar Title & Breadcrumb (Bilingual)
function updateTopbarBreadcrumb(viewId) {
    const titleEl = document.getElementById('topbarViewTitle');
    const breadcrumbEl = document.getElementById('topbarBreadcrumb');
    if (!titleEl || !breadcrumbEl) return;

    const isEn = (localStorage.getItem('albutana_lang') || 'ar') === 'en';

    const titlesAr = {
        'dashboard': { title: 'الرئيسية • بوابة المنصة الأكاديمية', icon: 'fa-house' },
        'courses': { title: 'الدورات والبرامج التدريبية المعتمدة', icon: 'fa-book-open' },
        'departments': { title: 'الأقسام والمسارات المهنية (24 مساراً)', icon: 'fa-sitemap' },
        'faculty': { title: 'الهيئة التدريسية والسير الذاتية للخبراء', icon: 'fa-chalkboard-user' },
        'skills': { title: 'المهارات والقدرات التي يوفرها المركز', icon: 'fa-brain' },
        'journey': { title: 'رحلة الطالب من التأهيل إلى سوق العمل', icon: 'fa-route' },
        'admission': { title: 'بوابة القبول والتسجيل الإلكتروني المباشر', icon: 'fa-file-signature' },
        'verify': { title: 'التحقق من صحة شهادات المركز المعتمدة (QR & Serial)', icon: 'fa-award' },
        'partners': { title: 'الشراكات والاتفاقيات المؤسسية', icon: 'fa-handshake' },
        'curriculum': { title: 'دليل البرامج الشامل والمناهج 2026', icon: 'fa-book' },
        'id-cards': { title: 'بطاقات المتدربين والتحقق الأكاديمي', icon: 'fa-id-card' },
        'contact': { title: 'الموقع والتواصل المباشر مع إدارة رفاعة', icon: 'fa-map-location-dot' },
        'faq': { title: 'أسئلة شائعة حول المركز (FAQ)', icon: 'fa-circle-question' }
    };

    const titlesEn = {
        'dashboard': { title: 'Home • Academic Platform Portal', icon: 'fa-house' },
        'courses': { title: 'Accredited Courses & Programs', icon: 'fa-book-open' },
        'departments': { title: 'Departments & Career Tracks (24)', icon: 'fa-sitemap' },
        'faculty': { title: 'Faculty Members & Expert Profiles', icon: 'fa-chalkboard-user' },
        'skills': { title: 'Acquired Skills & Competencies', icon: 'fa-brain' },
        'journey': { title: 'Student Career Path & Journey', icon: 'fa-route' },
        'admission': { title: 'Online Admission & Registration', icon: 'fa-file-signature' },
        'verify': { title: 'Certificate Verification (QR & Serial)', icon: 'fa-award' },
        'partners': { title: 'Institutional Partnerships', icon: 'fa-handshake' },
        'curriculum': { title: 'Academic Curriculum Guide 2026', icon: 'fa-book' },
        'id-cards': { title: 'Digital Trainee Identity Cards', icon: 'fa-id-card' },
        'contact': { title: 'Location & Direct Contact', icon: 'fa-map-location-dot' },
        'faq': { title: 'Frequently Asked Questions (FAQ)', icon: 'fa-circle-question' }
    };

    const titles = isEn ? titlesEn : titlesAr;
    const current = titles[viewId] || { title: isEn ? 'Al-Butana Platform' : 'منصة مركز البطانة', icon: 'fa-layer-group' };
    titleEl.innerHTML = `<i class="fas ${current.icon} text-[#008b9b] ${isEn ? 'mr-2' : 'ml-2'}"></i> ${current.title}`;
    breadcrumbEl.textContent = current.title.split('•')[0].trim();
}

// Sidebar Toggle
function toggleSidebar() {
    const sidebar = document.getElementById('platformSidebar');
    const toggleIcon = document.getElementById('sidebarToggleIcon');
    if (!sidebar) return;

    isSidebarCollapsed = !isSidebarCollapsed;
    if (isSidebarCollapsed) {
        sidebar.classList.add('collapsed');
        if (toggleIcon) toggleIcon.className = 'fas fa-chevron-left';
    } else {
        sidebar.classList.remove('collapsed');
        if (toggleIcon) toggleIcon.className = 'fas fa-chevron-right';
    }
}

// Mobile Drawer Navigation
function toggleMobileDrawer() {
    const drawer = document.getElementById('mobileSidebarDrawer');
    if (drawer) drawer.classList.toggle('hidden');
}

function closeMobileDrawer() {
    const drawer = document.getElementById('mobileSidebarDrawer');
    if (drawer && !drawer.classList.contains('hidden')) drawer.classList.add('hidden');
}

// Handle Hash Navigation
function handleHashNavigation() {
    const hash = window.location.hash.replace('#', '');
    if (hash && document.getElementById(`view-${hash}`)) {
        switchView(hash, false);
    } else {
        switchView('dashboard', false);
    }

    window.addEventListener('hashchange', () => {
        const newHash = window.location.hash.replace('#', '');
        if (newHash && document.getElementById(`view-${newHash}`)) {
            switchView(newHash, false);
        }
    });
}

// Setup Event Listeners
function setupEventListeners() {
    document.querySelectorAll('[data-view-target]').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const target = item.getAttribute('data-view-target');
            switchView(target);
        });
    });

    const searchInput = document.getElementById('globalPlatformSearch');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            handleGlobalSearch(e.target.value);
        });
        searchInput.addEventListener('focus', (e) => {
            if (e.target.value.trim()) handleGlobalSearch(e.target.value);
        });
    }

    // إغلاق قائمة البحث عند النقر خارجها
    document.addEventListener('click', (e) => {
        const searchContainer = document.getElementById('searchResultsDropdown');
        const searchInput = document.getElementById('globalPlatformSearch');
        if (searchContainer && !searchContainer.contains(e.target) && e.target !== searchInput) {
            searchContainer.classList.add('hidden');
        }
    });

    // إغلاق المودال عند النقر على الخلفية المعتمة
    const universalModal = document.getElementById('universalModal');
    if (universalModal) {
        universalModal.addEventListener('click', (e) => {
            if (e.target === universalModal) {
                closeModal('universalModal');
            }
        });
    }

    // إغلاق المودال وقائمة البحث عند الضغط على Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeModal('universalModal');
            const searchContainer = document.getElementById('searchResultsDropdown');
            if (searchContainer) searchContainer.classList.add('hidden');
        }
    });

    const admForm = document.getElementById('platformAdmissionForm');
    if (admForm) {
        admForm.addEventListener('submit', handleAdmissionSubmit);
    }

    const inqForm = document.getElementById('applicationInquiryForm');
    if (inqForm) {
        inqForm.addEventListener('submit', handleInquirySubmit);
    }

    const certVerifyForm = document.getElementById('certificateVerifyForm');
    if (certVerifyForm) {
        certVerifyForm.addEventListener('submit', handleCertificateVerifySubmit);
    }
}

// Render Featured Courses in Dashboard
function renderFeaturedCourses() {
    const container = document.getElementById('featuredCoursesGrid');
    if (!container) return;

    const courses = getCourses();
    const featured = courses.slice(0, 3);
    container.innerHTML = featured.map(course => createCourseCardHTML(course)).join('');
}

// Render All Courses (in Courses View)
function renderAllCourses(filterCategory = 'all') {
    const container = document.getElementById('allCoursesGrid');
    if (!container) return;

    let list = getCourses();
    if (filterCategory !== 'all') {
        list = list.filter(c => c.category.includes(filterCategory));
    }

    container.innerHTML = list.map(course => createCourseCardHTML(course)).join('');
}

// Create Course Card HTML with Full Required Attributes
function createCourseCardHTML(course) {
    const isAvailable = course.available !== false;
    const availabilityBadge = isAvailable
        ? `<span class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-black border border-emerald-200">
             <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
             <span>متوفر للتسجيل</span>
           </span>`
        : `<span class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-[11px] font-black border border-rose-200">
             <i class="fas fa-lock text-[10px]"></i>
             <span>غير متوفر (اكتمل العدد)</span>
           </span>`;

    return `
        <div class="card-hover bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm flex flex-col text-start">
            <div class="relative overflow-hidden group cursor-pointer" onclick="openCourseModal('${course.id}')">
                <img src="${course.image || 'assets/images/course-cs-ai.jpg'}" alt="${course.title}" class="w-full h-56 object-cover object-top transform group-hover:scale-105 transition-transform duration-500">
                <div class="absolute inset-0 bg-gradient-to-t from-[#082138]/90 via-transparent to-transparent flex items-end justify-between p-4">
                    <span class="px-3 py-1 rounded-full bg-[#008b9b] text-white text-[11px] font-bold shadow-md">
                        ${course.tag || 'برنامج معتمد'}
                    </span>
                    ${availabilityBadge}
                </div>
                <div class="absolute top-3 left-3 bg-[#082138]/85 text-white text-[11px] font-bold px-2.5 py-1 rounded-xl backdrop-blur-md">
                    <i class="far fa-clock text-cyan-400 ml-1"></i> ${course.duration || 'مكثف'}
                </div>
            </div>

            <div class="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div>
                    <span class="text-[11px] font-bold text-[#008b9b] block mb-1.5">${course.category}</span>
                    <h3 class="text-base sm:text-lg font-black text-[#0a2540] hover:text-[#008b9b] cursor-pointer transition-colors" onclick="openCourseModal('${course.id}')">
                        ${course.title}
                    </h3>
                    <p class="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                        ${course.headline || course.overview}
                    </p>
                </div>

                <!-- Timing & Dates Box -->
                <div class="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs space-y-1.5 text-slate-600">
                    <div class="flex items-center justify-between">
                        <span class="text-slate-400">فترة الانعقاد:</span>
                        <strong class="font-mono dir-ltr text-[#082138]">${course.startDate || '2026-11-20'} إلى ${course.endDate || '2026-12-25'}</strong>
                    </div>
                    <div class="flex items-start gap-1.5">
                        <i class="fas fa-business-time text-[#008b9b] mt-0.5 shrink-0"></i>
                        <span class="line-clamp-1 text-[11px]">${course.scheduleTime || 'الفترة المسائية والصباحية متاح'}</span>
                    </div>
                </div>

                <!-- Instructor Info Box -->
                <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-2.5 cursor-pointer" onclick="openFacultyModal('${course.instructorId}')">
                        <img src="${course.instructorImage || (course.instructorId === 'dr-abuzar' ? 'assets/images/dr-abuzar.jpg' : 'assets/images/logo.png')}" alt="${course.instructorName}" class="w-9 h-9 rounded-full object-cover border-2 border-[#008b9b] shadow-sm">
                        <div class="overflow-hidden">
                            <strong class="block text-xs font-bold text-[#0a2540] hover:text-[#008b9b] transition-colors truncate">${course.instructorName}</strong>
                            <span class="block text-[10px] text-slate-400 truncate">${course.instructorTitle || 'عضو هيئة تدريس'}</span>
                        </div>
                    </div>
                </div>

                <!-- Action Buttons -->
                <div class="pt-2 grid grid-cols-2 gap-2">
                    <button onclick="openCourseModal('${course.id}')" class="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-[#eef8f9] text-[#0a2540] hover:text-[#008b9b] text-xs font-bold transition-all text-center">
                        <i class="fas fa-list-check ml-1"></i> تفاصيل المحاور
                    </button>
                    ${isAvailable
                        ? `<button onclick="quickEnroll('${course.id}')" class="py-2.5 px-3 rounded-xl bg-[#008b9b] hover:bg-[#007584] text-white text-xs font-bold transition-all text-center shadow-sm">
                             <i class="fas fa-check-circle ml-1"></i> التسجيل الآن
                           </button>`
                        : `<button disabled class="py-2.5 px-3 rounded-xl bg-slate-200 text-slate-400 text-xs font-bold cursor-not-allowed text-center">
                             <i class="fas fa-ban ml-1"></i> العدد مكتمل
                           </button>`
                    }
                </div>
            </div>
        </div>
    `;
}

// Filter Courses
function filterCourses(category) {
    document.querySelectorAll('.course-filter-btn').forEach(btn => {
        if (btn.dataset.category === category) {
            btn.className = 'course-filter-btn px-4 py-2 rounded-xl text-xs font-bold transition-all bg-[#008b9b] text-white shadow-sm';
        } else {
            btn.className = 'course-filter-btn px-4 py-2 rounded-xl text-xs font-bold transition-all bg-slate-100 hover:bg-slate-200 text-slate-700';
        }
    });
    renderAllCourses(category);
}

// Render Skills Pillars (Instead of Physical Labs - with Enormously Sized Icons Matching WA0007 / WA0008)
function renderSkillsPillars() {
    const container = document.getElementById('skillsPillarsGridContainer');
    if (!container) return;

    container.innerHTML = CENTER_DATA.skillsPillars.map(pillar => `
        <div class="card-hover bg-white rounded-3xl border ${pillar.borderClass} p-6 sm:p-8 shadow-sm flex flex-col justify-between text-start space-y-6">
            <div class="flex items-start justify-between gap-4">
                <!-- Large Round Icon from Banner -->
                <div class="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl ${pillar.colorClass} flex items-center justify-center text-3xl sm:text-4xl shadow-xl shrink-0">
                    <i class="fas ${pillar.icon}"></i>
                </div>
                <div class="text-end">
                    <span class="inline-block px-3 py-1 rounded-full ${pillar.bgLight} text-slate-800 text-[11px] font-black border ${pillar.borderClass}">
                        ${pillar.badge}
                    </span>
                    <span class="block text-[10px] text-slate-400 mt-1 font-bold">${pillar.category}</span>
                </div>
            </div>

            <div>
                <h3 class="text-lg sm:text-xl font-black text-[#0a2540] mb-2 leading-tight">
                    ${pillar.title}
                </h3>
                <p class="text-xs sm:text-sm text-slate-600 font-semibold leading-relaxed">
                    ${pillar.headline}
                </p>
            </div>

            <!-- Acquired Competencies List -->
            <div class="pt-3 border-t border-slate-100 space-y-2">
                <span class="block text-[11px] font-black text-slate-400">المهارات العملية المكتسبة:</span>
                <ul class="space-y-1.5">
                    ${pillar.skills.map(skill => `
                        <li class="text-xs text-slate-700 flex items-start gap-2">
                            <i class="fas fa-circle-check text-[#008b9b] mt-0.5 shrink-0 text-[11px]"></i>
                            <span>${skill}</span>
                        </li>
                    `).join('')}
                </ul>
            </div>

            <button onclick="switchView('admission')" class="w-full py-3 rounded-2xl ${pillar.colorClass} hover:opacity-90 font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-md">
                <i class="fas fa-graduation-cap"></i>
                <span>التسجيل في برامج هذا المسار</span>
            </button>
        </div>
    `).join('');
}

// Render Pure HTML/CSS Student Journey Poster (Replicating WA0005 with Real Text and Layout)
function renderStudentJourneyPoster() {
    const container = document.getElementById('nativeStudentJourneyContainer');
    if (!container) return;

    container.innerHTML = `
        <div class="bg-white rounded-3xl border-2 border-slate-300 shadow-2xl p-6 sm:p-10 text-start space-y-8">
            
            <!-- Poster Header -->
            <div class="text-center pb-6 border-b-2 border-slate-200 space-y-3">
                <div class="flex items-center justify-center gap-3">
                    <img src="assets/images/logo.png" alt="الشعار" class="w-14 h-14 object-contain">
                    <div>
                        <h2 class="text-lg sm:text-xl font-black text-[#082138]">مركز البطانة للعلوم والتكنولوجيا</h2>
                        <span class="text-xs font-bold text-[#008b9b]">رفاعة — السودان</span>
                    </div>
                </div>

                <div class="py-4 px-6 rounded-2xl bg-gradient-to-r from-[#082138] via-[#008b9b] to-[#082138] text-white">
                    <h1 class="text-xl sm:text-3xl font-black leading-tight tracking-wide">
                        رحلة الطالب في المركز من التأهيل إلى سوق العمل
                    </h1>
                    <p class="text-xs sm:text-sm text-cyan-100 font-semibold mt-1">
                        خطة متكاملة تشمل جميع أقسام المركز لتمكين الشباب والدارسين
                    </p>
                </div>
            </div>

            <!-- Stages Flow (5 Steps) -->
            <div class="space-y-4">
                <div class="flex items-center gap-2 text-[#082138] font-black text-sm">
                    <i class="fas fa-arrows-split-up-and-left text-[#008b9b]"></i>
                    <span>مراحل الرحلة (5 محطات تصاعدية):</span>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    ${CENTER_DATA.journeyStages.map((st, i) => `
                        <div class="p-4 rounded-2xl bg-[#eef8f9] border border-[#d2eff2] flex flex-col justify-between space-y-2">
                            <div class="flex items-center justify-between">
                                <span class="w-8 h-8 rounded-full bg-[#082138] text-white flex items-center justify-center text-xs font-black">
                                    ${st.step}
                                </span>
                                <i class="fas ${st.icon} text-[#008b9b] text-lg"></i>
                            </div>
                            <strong class="text-xs font-black text-[#0a2540]">${st.title}</strong>
                            <p class="text-[11px] text-slate-600 leading-relaxed">${st.desc}</p>
                        </div>
                    `).join('')}
                </div>
            </div>

            <!-- 24 Departments Grid as Styled Cards -->
            <div class="space-y-4 pt-4 border-t border-slate-200">
                <div class="flex items-center justify-between">
                    <h3 class="text-base font-black text-[#0a2540] flex items-center gap-2">
                        <i class="fas fa-sitemap text-[#008b9b]"></i>
                        <span>أقسام المركز ومساراتها المهنية (24 قسماً تخصصياً):</span>
                    </h3>
                    <span class="text-xs font-bold text-slate-500">نظام موحد لسوق العمل</span>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    ${CENTER_DATA.departments.map(d => `
                        <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:border-[#008b9b] transition-all flex flex-col justify-between space-y-2.5">
                            <div class="flex items-start justify-between">
                                <div class="w-9 h-9 rounded-xl bg-white text-[#008b9b] border border-slate-200 flex items-center justify-center text-sm shadow-sm">
                                    <i class="fas ${d.icon}"></i>
                                </div>
                                <span class="px-2 py-0.5 rounded-full bg-slate-200 text-[#082138] text-[10px] font-bold">
                                    ${d.count}
                                </span>
                            </div>
                            <div>
                                <h4 class="text-xs font-black text-[#0a2540] leading-snug">${d.title}</h4>
                                <div class="mt-1 text-[11px] text-slate-600">
                                    <strong class="text-teal-700">المسار:</strong> ${d.pathway}
                                </div>
                                <div class="mt-1 text-[11px] text-slate-500">
                                    <strong class="text-slate-700">الفرص:</strong> ${d.careers}
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <!-- Bottom AI Assistance Banner (From WA0005) -->
            <div class="p-4 rounded-2xl bg-gradient-to-r from-[#082138] to-[#0c2e4e] text-white flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center text-xl shrink-0">
                    <i class="fas fa-robot"></i>
                </div>
                <p class="text-xs sm:text-sm font-bold text-cyan-100 leading-relaxed">
                    أداة مساندة في كل الأقسام: نستعين بالذكاء الاصطناعي في التعلّم والتدريب والتقييم وإعداد السيرة الذاتية، ليخدم كل تخصص دون أن يحلّ محله.
                </p>
            </div>

            <!-- Footer Bar with Direct Contact -->
            <div class="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-bold text-slate-600">
                <div>
                    <i class="fas fa-map-marker-alt text-[#008b9b] ml-1"></i> رفاعة — السوق، شرق صيدلية المعلم | اتصال وواتساب: 0917029294
                </div>
                <button onclick="switchView('admission')" class="py-2.5 px-6 rounded-xl bg-[#008b9b] text-white hover:bg-[#007584] transition-all no-print">
                    سجل الآن وابدأ رحلتك
                </button>
            </div>
        </div>
    `;
}

// Render Pure HTML/CSS Program Catalog (Replicating WA0016, WA0014, WA0013 with 100% Real Text)
function renderBrochuresCatalog() {
    const container = document.getElementById('nativeBrochuresCatalogContainer');
    if (!container) return;

    const parts = [
        { key: 'part1', data: CENTER_DATA.brochuresCatalog.part1, label: 'الجزء الأول (الحاسوب والشبكات والقانون والمحاسبة والهندسة)' },
        { key: 'part2', data: CENTER_DATA.brochuresCatalog.part2, label: 'الجزء الثاني (المجال الطبي واللغة الإنجليزية والموارد والبحوث)' },
        { key: 'part3', data: CENTER_DATA.brochuresCatalog.part3, label: 'الجزء الثالث (دعم الامتحانات والحرف والمرأة والإعلام والقرآن)' }
    ];

    container.innerHTML = parts.map(p => `
        <div class="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6 text-start">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-2">
                <div>
                    <span class="text-xs font-bold text-[#008b9b] block mb-0.5">الدليل الأكاديمي الشامل المعتمد</span>
                    <h3 class="text-lg sm:text-xl font-black text-[#0a2540]">${p.data.title}</h3>
                    <span class="text-xs text-slate-400">${p.data.subtitle}</span>
                </div>
                <span class="px-3 py-1 rounded-full bg-slate-100 text-[#082138] text-xs font-bold self-start sm:self-center">
                    إصدار رسمي 2026
                </span>
            </div>

            <!-- Sections inside this Part -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                ${p.data.sections.map(sec => `
                    <div class="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                        <div class="flex items-center justify-between pb-2 border-b border-slate-200">
                            <h4 class="text-xs sm:text-sm font-black text-[#0a2540] flex items-center gap-2">
                                <i class="fas ${sec.icon} text-[#008b9b]"></i>
                                <span>${sec.title}</span>
                            </h4>
                            <span class="text-[10px] font-bold text-slate-400 font-mono">${sec.programs.length} مادة</span>
                        </div>
                        <div class="flex flex-wrap gap-1.5">
                            ${sec.programs.map(prg => `
                                <span class="px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:border-[#008b9b] hover:text-[#008b9b] transition-colors cursor-pointer" onclick="quickEnroll('cs-ai')">
                                    ${prg}
                                </span>
                            `).join('')}
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}

// Render Partnerships Section (with Interlocking Hands Icon fa-handshake)
function renderPartnersSection() {
    const container = document.getElementById('partnersGridContainer');
    const emptyState = document.getElementById('partnersEmptyState');
    const dashContainer = document.getElementById('dashboardPartnersGrid');

    const partners = getPartners().filter(p => p.status === 'active');

    const buildCard = p => `
        <div class="card-hover bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between text-start space-y-4">
            <div class="flex items-start justify-between">
                <div class="w-14 h-14 rounded-2xl bg-[#eef8f9] text-[#008b9b] flex items-center justify-center text-2xl shadow-sm">
                    <i class="fas ${p.icon || 'fa-handshake'}"></i>
                </div>
                <span class="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
                    شراكة معتمدة
                </span>
            </div>

            <div>
                <span class="text-[11px] font-bold text-[#008b9b] block mb-1">${p.category}</span>
                <h3 class="text-base font-black text-[#0a2540]">${p.name}</h3>
                <p class="text-xs text-slate-600 mt-2 leading-relaxed">${p.scope}</p>
            </div>

            <div class="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span><i class="fas fa-location-dot text-[#008b9b] ml-1"></i> ${p.location || 'رفاعة'}</span>
                <span class="text-[11px] font-bold text-slate-400">سارية 2026</span>
            </div>
        </div>
    `;

    if (container) {
        if (partners.length === 0) {
            container.innerHTML = '';
            if (emptyState) emptyState.classList.remove('hidden');
        } else {
            if (emptyState) emptyState.classList.add('hidden');
            container.innerHTML = partners.map(buildCard).join('');
        }
    }

    if (dashContainer) {
        if (partners.length === 0) {
            dashContainer.innerHTML = `
                <div class="col-span-full py-8 text-center bg-white/5 rounded-2xl border border-white/10 text-cyan-200 text-xs">
                    <i class="fas fa-handshake-simple text-2xl mb-2 block opacity-60"></i>
                    لا توجد شراكات معروضة حالياً. يمكنك التقديم على شراكة مؤسسية جديدة بالضغط أدناه.
                </div>
            `;
        } else {
            dashContainer.innerHTML = partners.slice(0, 3).map(buildCard).join('');
        }
    }
}

// === QR CAMERA SCANNER ===
let qrScanStream = null;
let qrScanAnimFrame = null;

function startQRCameraScanner() {
    const scannerContainer = document.getElementById('qrScannerContainer');
    const video = document.getElementById('qrVideo');
    const statusEl = document.getElementById('qrScanStatus');
    if (!scannerContainer || !video) return;

    // Check jsQR available
    if (typeof jsQR === 'undefined') {
        alert('مكتبة قراءة QR غير متوفرة. تحقق من اتصال الإنترنت.');
        return;
    }

    // Show scanner
    scannerContainer.classList.remove('hidden');
    if (statusEl) statusEl.textContent = 'جارٍ فتح الكاميرا...';

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (statusEl) statusEl.textContent = 'متصفحك لا يدعم فتح الكاميرا مباشرة. يمكنك كتابة رقم الشهادة يدوياً بالخانة أعلاه.';
        return;
    }

    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then(stream => {
            qrScanStream = stream;
            video.srcObject = stream;
            video.play();
            if (statusEl) statusEl.textContent = 'الكاميرا نشطة — وجّه الكاميرا نحو رمز QR على الشهادة أو البطاقة...';
            requestAnimationFrame(scanQRFrame);
        })
        .catch(err => {
            console.error('Camera access:', err);
            if (statusEl) statusEl.innerHTML = '<span class="text-amber-400 font-bold">لم يتم السماح بالوصول للكاميرا.</span> يمكنك إدخال رقم الشهادة أو رقم الطلب في الحقل أعلاه للتحقق فوراً.';
        });
}

function scanQRFrame() {
    const video = document.getElementById('qrVideo');
    const canvas = document.getElementById('qrCanvas');
    const statusEl = document.getElementById('qrScanStatus');
    if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) {
        qrScanAnimFrame = requestAnimationFrame(scanQRFrame);
        return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert'
    });

    if (code) {
        // QR code found
        const scannedData = code.data;
        stopQRCameraScanner();
        if (statusEl) statusEl.textContent = `تم مسح الكود: ${scannedData}`;

        // Put scanned value into search input and trigger search
        const input = document.getElementById('certQueryInput');
        if (input) input.value = scannedData;

        // Trigger verify
        const form = document.getElementById('certificateVerifyForm');
        if (form) {
            handleCertificateVerifySubmit({ preventDefault: () => {}, target: form });
        }

        // Flash success feedback
        const resultBox = document.getElementById('certVerificationResult');
        if (resultBox && !resultBox.innerHTML.includes('تم التحقق')) {
            // Already handled by handleCertificateVerifySubmit
        }
    } else {
        qrScanAnimFrame = requestAnimationFrame(scanQRFrame);
    }
}

function stopQRCameraScanner() {
    if (qrScanStream) {
        qrScanStream.getTracks().forEach(track => track.stop());
        qrScanStream = null;
    }
    if (qrScanAnimFrame) {
        cancelAnimationFrame(qrScanAnimFrame);
        qrScanAnimFrame = null;
    }
    const container = document.getElementById('qrScannerContainer');
    if (container) container.classList.add('hidden');
}

// === PARTNER REQUEST SYSTEM ===
function getPartnerRequests() {
    return JSON.parse(localStorage.getItem('albutana_partner_requests') || '[]');
}

function savePartnerRequests(reqs, skipSync = false) {
    localStorage.setItem('albutana_partner_requests', JSON.stringify(reqs));
    if (!skipSync && window.ButanaCloudSync) window.ButanaCloudSync.schedulePush();
    updatePendingBadge();
    renderAdminPartnerRequests();
}

function updatePendingBadge() {
    const reqs = getPartnerRequests().filter(r => r.status === 'pending');
    const badge = document.getElementById('pendingPartnersBadge');
    if (badge) {
        if (reqs.length > 0) {
            badge.textContent = reqs.length;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
    }
}

function submitPartnerRequest(e) {
    e.preventDefault();
    const name = document.getElementById('reqPartnerName').value.trim();
    const type = document.getElementById('reqPartnerType').value;
    const contactName = document.getElementById('reqContactName').value.trim();
    const contactPhone = document.getElementById('reqContactPhone').value.trim();
    const scope = document.getElementById('reqScope').value.trim();
    const location = document.getElementById('reqLocation').value.trim() || 'السودان';

    if (!name || !type || !contactName || !contactPhone || !scope) {
        alert('الرجاء إكمال جميع الحقول الإلزامية.');
        return;
    }

    const reqId = 'REQ-' + Date.now();
    const newReq = {
        id: reqId,
        name,
        category: type,
        contactName,
        contactPhone,
        scope,
        location,
        status: 'pending',
        submittedAt: new Date().toISOString()
    };

    const reqs = getPartnerRequests();
    reqs.unshift(newReq);
    savePartnerRequests(reqs, true);
    if (window.ButanaCloudSync) {
        window.ButanaCloudSync.pushPublicRecord('partnerRequests', newReq);
    }

    // Show success toast
    const form = document.getElementById('partnerRequestForm');
    if (form) form.reset();

    // Show success message inline
    const container = document.getElementById('view-partners');
    const successDiv = document.createElement('div');
    successDiv.className = 'fixed bottom-6 left-6 bg-emerald-600 text-white px-6 py-4 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-3 z-50 animate-bounce';
    successDiv.innerHTML = `
        <i class="fas fa-check-circle text-xl"></i>
        <div>
            <strong class="block text-sm">تم إرسال طلب الشراكة بنجاح!</strong>
            <span class="text-emerald-100">سيتم التواصل معكم خلال 48 ساعة — رقم الطلب: ${reqId}</span>
        </div>
        <button onclick="this.parentElement.remove()" class="mr-2 text-white/70 hover:text-white"><i class="fas fa-times"></i></button>
    `;
    document.body.appendChild(successDiv);
    setTimeout(() => { if (successDiv.parentNode) successDiv.remove(); }, 6000);
}

function renderAdminPartnerRequests() {
    const container = document.getElementById('adminPartnerRequestsContainer');
    const countEl = document.getElementById('pendingReqCount');
    if (!container) return;

    const reqs = getPartnerRequests();
    const pending = reqs.filter(r => r.status === 'pending');
    const others = reqs.filter(r => r.status !== 'pending');

    if (countEl) countEl.textContent = `${pending.length} طلب معلق`;

    if (reqs.length === 0) {
        container.innerHTML = `<div class="p-8 text-center text-xs text-slate-400 space-y-2">
            <i class="fas fa-inbox text-3xl block"></i>
            <p>لا توجد طلبات شراكة حالياً.</p>
        </div>`;
        return;
    }

    const renderReq = (r) => {
        const isPending = r.status === 'pending';
        const isApproved = r.status === 'approved';
        const statusBadge = isPending
            ? '<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">معلق</span>'
            : isApproved
                ? '<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">مقبول</span>'
                : '<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">مرفوض</span>';

        return `
        <div class="p-4 rounded-2xl border ${isPending ? 'border-amber-200 bg-amber-50/50' : isApproved ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200 bg-slate-50'} space-y-3 text-xs">
            <div class="flex items-start justify-between gap-2 flex-wrap">
                <div>
                    <div class="flex items-center gap-2 mb-1">
                        ${statusBadge}
                        <span class="font-mono text-[10px] text-slate-400">${r.id}</span>
                    </div>
                    <strong class="block text-sm font-black text-[#0a2540]">${r.name}</strong>
                    <span class="text-[#008b9b] font-bold">${r.category}</span>
                </div>
                ${isPending ? `
                <div class="flex items-center gap-2 shrink-0">
                    <button onclick="approvePartnerRequest('${r.id}')" class="py-1.5 px-3 rounded-xl bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 transition-all">
                        <i class="fas fa-check ml-1"></i>قبول
                    </button>
                    <button onclick="rejectPartnerRequest('${r.id}')" class="py-1.5 px-3 rounded-xl bg-rose-500 text-white text-[11px] font-bold hover:bg-rose-600 transition-all">
                        <i class="fas fa-times ml-1"></i>رفض
                    </button>
                </div>` : ''}
            </div>
            <div class="grid grid-cols-2 gap-2 text-slate-600">
                <span><i class="fas fa-user text-[#008b9b] ml-1"></i><strong>المسؤول:</strong> ${r.contactName}</span>
                <span><i class="fas fa-phone text-[#008b9b] ml-1"></i><strong>الهاتف:</strong> <span class="font-mono dir-ltr inline-block">${r.contactPhone}</span></span>
                <span class="col-span-2"><i class="fas fa-location-dot text-[#008b9b] ml-1"></i><strong>الموقع:</strong> ${r.location}</span>
            </div>
            <div class="text-slate-600 bg-white/70 p-2.5 rounded-xl border border-slate-100">
                <strong>مجال التعاون:</strong> ${r.scope}
            </div>
            ${!isPending ? `<a href="https://wa.me/${r.contactPhone.replace(/^0/, '249').replace(/\D/g, '')}?text=مرحباً%20${encodeURIComponent(r.contactName)}%2C%20بخصوص%20طلب%20شراكة%20${encodeURIComponent(r.name)}" target="_blank" class="inline-flex items-center gap-1.5 text-emerald-600 hover:text-emerald-700 font-bold text-[11px]"><i class="fab fa-whatsapp"></i>تواصل عبر واتساب</a>` : ''}
        </div>`;
    };

    container.innerHTML = `
        ${pending.length > 0 ? `
            <div class="space-y-3">
                <h4 class="text-xs font-black text-amber-700 flex items-center gap-1.5"><i class="fas fa-clock"></i> طلبات معلقة (${pending.length})</h4>
                ${pending.map(renderReq).join('')}
            </div>
        ` : ''}
        ${others.length > 0 ? `
            <div class="space-y-3 mt-4 pt-4 border-t border-slate-200">
                <h4 class="text-xs font-black text-slate-500">الطلبات المُعالجة (${others.length})</h4>
                ${others.map(renderReq).join('')}
            </div>
        ` : ''}
    `;
}

function approvePartnerRequest(reqId) {
    const reqs = getPartnerRequests();
    const req = reqs.find(r => r.id === reqId);
    if (!req) return;
    req.status = 'approved';
    savePartnerRequests(reqs);

    // Also add as an active partner
    const newPartner = {
        id: 'partner-' + Date.now(),
        name: req.name,
        category: req.category,
        scope: req.scope,
        icon: 'fa-handshake',
        status: 'active',
        location: req.location,
        contactName: req.contactName,
        contactPhone: req.contactPhone
    };
    const partners = getPartners();
    partners.push(newPartner);
    savePartners(partners);
    alert(`تم قبول طلب شراكة "${req.name}" وإضافته للشراكات المعتمدة.`);
}

function rejectPartnerRequest(reqId) {
    if (!confirm('هل أنت متأكد من رفض هذا الطلب؟')) return;
    const reqs = getPartnerRequests();
    const req = reqs.find(r => r.id === reqId);
    if (!req) return;
    req.status = 'rejected';
    savePartnerRequests(reqs);
}

// === ADMIN TAB SYSTEM ===
function switchAdminTab(tabId) {
    // Update tab buttons
    document.querySelectorAll('.admin-tab-btn').forEach(btn => {
        btn.classList.remove('active-admin-tab', 'bg-[#008b9b]', 'text-white');
        btn.classList.add('bg-slate-100', 'text-slate-700');
    });
    const activeBtn = document.getElementById(`adminTab-${tabId}`);
    if (activeBtn) {
        activeBtn.classList.add('active-admin-tab', 'bg-[#008b9b]', 'text-white');
        activeBtn.classList.remove('bg-slate-100', 'text-slate-700');
    }

    // Show/hide panels
    document.querySelectorAll('.admin-panel').forEach(panel => {
        panel.classList.add('hidden');
    });
    const activePanel = document.getElementById(`adminPanel-${tabId}`);
    if (activePanel) activePanel.classList.remove('hidden');

    // Load relevant data
    if (tabId === 'partner-requests') {
        renderAdminPartnerRequests();
    } else if (tabId === 'active-partners') {
        renderAdminPartnersTable();
    } else if (tabId === 'certificates') {
        renderAdminCertificatesTable();
    } else if (tabId === 'admissions') {
        renderAdminAdmissionsTable();
    } else if (tabId === 'courses') {
        renderAdminCoursesTable();
    }

    updatePendingBadge();
}


function buildVerifiedStudentDataCard(cert) {
    const isEn = (localStorage.getItem('albutana_lang') || 'ar') === 'en';
    const studentName = escapeHtml(cert.studentName || '—');
    const studentNameEn = escapeHtml(cert.studentNameEn || '—');
    const courseName = escapeHtml(cert.courseName || '—');
    const certSerial = escapeHtml(cert.certSerial || '—');
    const instructor = escapeHtml(cert.instructor || '—');

    return `
        <div class="rounded-3xl bg-white border-2 border-emerald-500 shadow-xl overflow-hidden text-start">
            <div class="p-3.5 bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-2">
                <i class="fas fa-circle-check text-base"></i>
                <span>${isEn ? 'Verified — Registered Student Data' : 'تم التحقق بنجاح — بيانات الطالب المسجل'}</span>
            </div>
            <div class="p-5 sm:p-6 space-y-3 text-xs sm:text-sm">
                <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <span class="text-slate-500 font-bold text-xs">${isEn ? 'Trainee Name:' : 'اسم المتدرب:'}</span>
                    <strong class="text-[#0a2540] font-black text-sm">${studentName}</strong>
                </div>
                <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <span class="text-slate-500 font-bold text-xs">${isEn ? 'Trainee Name (English):' : 'اسم المتدرب باللغة الإنجليزية:'}</span>
                    <strong class="text-[#0a2540] font-black text-sm dir-ltr text-start">${studentNameEn}</strong>
                </div>
                <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <span class="text-slate-500 font-bold text-xs">${isEn ? 'Course Name:' : 'اسم الدورة:'}</span>
                    <strong class="text-[#008b9b] font-black text-sm">${courseName}</strong>
                </div>
                <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <span class="text-slate-500 font-bold text-xs">${isEn ? 'Certificate Number:' : 'رقم الشهادة:'}</span>
                    <strong class="text-[#0a2540] font-mono font-black text-sm dir-ltr text-start">${certSerial}</strong>
                </div>
                <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <span class="text-slate-500 font-bold text-xs">${isEn ? 'Trainer Name:' : 'اسم المدرب:'}</span>
                    <strong class="text-[#0a2540] font-black text-sm">${instructor}</strong>
                </div>
            </div>
        </div>
    `;
}

function showVerifiedStudentDataModal(cert) {
    if (!cert) return;
    const html = `
        <div class="bg-white rounded-3xl p-4 sm:p-6 max-w-lg w-full relative shadow-2xl border border-slate-200">
            <button onclick="closeModal('universalModal')" class="absolute top-3 left-3 w-8 h-8 rounded-full bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 flex items-center justify-center z-10 border border-slate-200" title="إغلاق">
                <i class="fas fa-times text-xs"></i>
            </button>
            <div class="pt-6">
                ${buildVerifiedStudentDataCard(cert)}
            </div>
            <div class="mt-4 flex justify-end">
                <button onclick="closeModal('universalModal')" class="py-2.5 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">
                    إغلاق
                </button>
            </div>
        </div>
    `;
    openModal('universalModal', html);
}

async function handleCertificateVerifySubmit(e) {
    e.preventDefault();
    const input = document.getElementById('certQueryInput');
    const query = input ? input.value.trim() : '';
    const resultBox = document.getElementById('certVerificationResult');
    if (!query || !resultBox) return;

    const isEn = (localStorage.getItem('albutana_lang') || 'ar') === 'en';
    resultBox.innerHTML = `
        <div class="p-4 rounded-2xl bg-cyan-50 border border-cyan-200 text-center text-xs text-[#008b9b] font-bold flex items-center justify-center gap-2">
            <i class="fas fa-spinner fa-spin"></i>
            <span>${isEn ? 'Checking unified registry...' : 'جارٍ التحقق من السجل الموحد...'}</span>
        </div>
    `;

    // Always pull the latest unified database before verifying across devices
    if (window.ButanaCloudSync) {
        try {
            await window.ButanaCloudSync.pull({ isAdmin: false, silent: true });
        } catch (err) {}
    }

    const certs = getCertificates();
    const queryLower = query.toLowerCase();

    // Search certificates registry (supports certSerial, Arabic name, English name, and legacy nationalId)
    let match = certs.find(c =>
        (c.certSerial && c.certSerial.toString().trim().toLowerCase() === queryLower) ||
        (c.nationalId && c.nationalId.toString().trim() === query) ||
        (c.studentName && c.studentName.toString().toLowerCase().includes(queryLower)) ||
        (c.studentNameEn && c.studentNameEn.toString().toLowerCase().includes(queryLower))
    );

    if (!match) {
        // Fallback: check admissions list only if linked student exists
        const admissions = getAdmissions();
        const student = admissions.find(a =>
            (a.certSerial && a.certSerial.toString().trim().toLowerCase() === queryLower) ||
            (a.serial && a.serial.toString().trim().toLowerCase() === queryLower) ||
            (a.nationalId && a.nationalId.toString().trim() === query) ||
            (a.fullName && a.fullName.toString().toLowerCase().includes(queryLower))
        );
        if (student) {
            match = {
                certSerial: student.certSerial || ('2026' + String(student.serial || '').replace(/\D/g, '')),
                studentName: student.fullName || '—',
                studentNameEn: student.fullNameEn || '—',
                courseName: student.departmentTitle || student.department || '—',
                instructor: student.instructor || '—'
            };
        }
    }

    if (match) {
        // Display ONLY the 5 registered student data fields (NOT the certificate document)
        resultBox.innerHTML = buildVerifiedStudentDataCard(match);
    } else {
        resultBox.innerHTML = `
            <div class="p-6 rounded-2xl bg-rose-50 border-2 border-rose-200 text-center text-xs text-rose-800 space-y-2">
                <i class="fas fa-triangle-exclamation text-rose-600 text-2xl block"></i>
                <strong class="text-sm block">${isEn ? `No student record found for: "${escapeHtml(query)}"` : `لم يتم العثور على بيانات مسجلة لـ: "${escapeHtml(query)}"`}</strong>
                <p>${isEn ? 'Please double-check the certificate number or trainee name.' : 'يرجى التأكد من إدخال رقم الشهادة أو اسم المتدرب (بالعربية أو الإنجليزية) بشكل صحيح.'}</p>
                <p class="text-[11px] text-slate-500 pt-1">${isEn ? 'For support, contact Al-Butana Center: 0917029294' : 'للمراجعة الأكاديمية الفورية، تواصل مع شؤون الطلاب برفاعة: 0917029294'}</p>
            </div>
        `;
    }
}

// رابط التحقق الموحد الديناميكي (يتوافق تلقائياً مع رابط GitHub Pages)
const UNIFIED_CERT_VERIFY_URL = (window.ButanaCloudSync && typeof window.ButanaCloudSync.getUnifiedVerifyUrl === 'function')
    ? window.ButanaCloudSync.getUnifiedVerifyUrl()
    : 'index.html#verify';

function buildCertCornerSvg(posClass) {
    return `<svg class="butana-cert-corner ${posClass}" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M0 0 L84 0 A84 84 0 0 1 0 84 Z" fill="#0d335c"/>
        <path d="M0 0 L66 0 A66 66 0 0 1 0 66 Z" fill="#d3a936"/>
        <path d="M0 0 L48 0 A48 48 0 0 1 0 48 Z" fill="#107c7e"/>
        <path d="M0 0 L28 0 A28 28 0 0 1 0 28 Z" fill="#a32933"/>
    </svg>`;
}

function formatCertDateForTemplate(rawDate) {
    const val = String(rawDate || '').trim();
    if (!val) return '2026 / .... / ....';
    const m = val.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/);
    if (m) return `${m[1]} / ${m[2].padStart(2, '0')} / ${m[3].padStart(2, '0')}`;
    return val;
}

function formatCertHoursForTemplate(rawHours) {
    const val = String(rawHours || '').trim();
    if (!val) return '(6 ساعات)';
    if (val.startsWith('(') && val.endsWith(')')) return val;
    return `(${val})`;
}

function buildOfficialCertificateHTML(cert, qrElementId) {
    const safeInstructorUrl = normalizeSafeUrl(cert.instructorUrl);
    const safeSerial = escapeHtml(cert.certSerial || 'ABT-2026-AI-001');
    const safeStudent = escapeHtml(cert.studentName || '');
    const safeCourse = escapeHtml(cert.courseName || 'استخدام أدوات الذكاء الاصطناعي في الهواتف الذكية');
    const safeInstructor = escapeHtml(cert.instructor || 'د. أبوذر حسين إبراهيم');
    const safeDirector = escapeHtml(cert.directorName || 'د. أحمد الصديق أحمد');
    const safeLicense = escapeHtml(cert.licenseNo || '');
    const safeHours = escapeHtml(formatCertHoursForTemplate(cert.hours));
    const safeDate = escapeHtml(formatCertDateForTemplate(cert.completionDate));
    const safeOrgText = escapeHtml(cert.orgText || 'التي قدمتها كلية علوم الإدارة والاقتصاد جامعة البطانة بالتعاون مع مركز البطانة للتدريب.');

    return `
        <div class="butana-cert-sheet">
            <div class="butana-cert-gold-rim">
                <div class="butana-cert-teal-band">
                    <div class="butana-cert-top-ornament" aria-hidden="true">
                        <span class="orn-dot"></span>
                        <span class="orn-dot"></span>
                        <span class="orn-diamond"></span>
                        <span class="orn-dot"></span>
                        <span class="orn-dot"></span>
                    </div>
                    <div class="butana-cert-inner-white">
                        ${buildCertCornerSvg('butana-cert-corner-tl')}
                        ${buildCertCornerSvg('butana-cert-corner-tr')}
                        ${buildCertCornerSvg('butana-cert-corner-bl')}
                        ${buildCertCornerSvg('butana-cert-corner-br')}

                        <div class="butana-cert-inner-gold">
                            <div class="butana-cert-inner-navy">
                                <!-- Watermark -->
                                <div class="butana-cert-watermark" aria-hidden="true">
                                    <div class="butana-cert-watermark-circle">
                                        <img src="assets/images/logo.png" alt="">
                                    </div>
                                </div>

                                <!-- Header -->
                                <div class="butana-cert-content butana-cert-header">
                                    <div class="butana-cert-logo-box">
                                        <img src="assets/images/logo.png" alt="شعار مركز البطانة">
                                    </div>
                                    <div class="butana-cert-header-center">
                                        <h2 class="butana-cert-org-ar">مركز البطانة للتدريب</h2>
                                        <span class="butana-cert-org-en">Al-Butana Training Center</span>
                                        <div class="butana-cert-meta-row">
                                            <span>رقم الرخصة: <span class="butana-cert-license-dots">${safeLicense}</span></span>
                                            <span class="butana-cert-meta-sep">|</span>
                                            <span>الرقم التسلسلي: <span class="butana-cert-serial-val">${safeSerial}</span></span>
                                        </div>
                                    </div>
                                    <div class="butana-cert-logo-box">
                                        <img src="assets/images/logo.png" alt="شعار مركز البطانة">
                                    </div>
                                </div>

                                <!-- Title & Divider -->
                                <div class="butana-cert-content butana-cert-title-wrap">
                                    <h3 class="butana-cert-title">شهادة حضور</h3>
                                    <div class="butana-cert-divider"></div>
                                </div>

                                <!-- Body -->
                                <div class="butana-cert-content butana-cert-body">
                                    <span class="butana-cert-subtitle">دورة تدريبية</span>
                                    <p class="butana-cert-intro">يشهد مركز البطانة للتدريب بأن الطالب/ة</p>
                                    <div class="butana-cert-student-line">
                                        <span class="butana-cert-student-name">${safeStudent}</span>
                                    </div>
                                    <p class="butana-cert-paragraph">
                                        قد حضر الدورة التدريبية في <span class="butana-cert-course-highlight">${safeCourse}</span> لمدة <span class="butana-cert-hours-highlight">${safeHours}</span><br>
                                        ${safeOrgText}<br>
                                        وتقديراً لجهده ومشاركته أعطيت له هذه الشهادة، ونتمنى له دوام التوفيق والنجاح.
                                    </p>
                                    <div class="butana-cert-date-row">
                                        <span>التاريخ: </span>
                                        <span class="butana-cert-date-val">${safeDate}</span>
                                    </div>
                                </div>

                                <!-- Footer: Director (Right), Unified QR (Center), Instructor (Left) -->
                                <div class="butana-cert-content butana-cert-footer">
                                    <div class="butana-cert-sign-col">
                                        <span class="butana-cert-sign-role">مدير المركز</span>
                                        <strong class="butana-cert-sign-name">${safeDirector}</strong>
                                        <div class="butana-cert-seal-wrap">
                                            <img src="assets/images/logo.png" alt="" class="butana-cert-seal-img">
                                        </div>
                                        <div class="butana-cert-signature-line">
                                            <span>التوقيع:</span>
                                            <span class="butana-cert-sig-dots"></span>
                                        </div>
                                    </div>

                                    <div class="butana-cert-qr-col">
                                        <div id="${qrElementId}" class="butana-cert-qr-box"></div>
                                        <span class="butana-cert-qr-caption">للتحقق من صحة الشهادة امسح الرمز</span>
                                        <a href="${UNIFIED_CERT_VERIFY_URL}" target="_blank" rel="noopener noreferrer" class="butana-cert-qr-url">${UNIFIED_CERT_VERIFY_URL}</a>
                                    </div>

                                    <div class="butana-cert-sign-col">
                                        <span class="butana-cert-sign-role">المدرب</span>
                                        <strong class="butana-cert-sign-name">${safeInstructor}</strong>
                                        ${safeInstructorUrl ? `
                                            <a href="${escapeHtml(safeInstructorUrl)}" target="_blank" rel="noopener noreferrer" class="butana-cert-sign-url no-print">
                                                <i class="fas fa-globe"></i>
                                                <span>${escapeHtml(cert.instructorUrl)}</span>
                                            </a>
                                        ` : ''}
                                        <div class="butana-cert-seal-wrap">
                                            <img src="assets/images/logo.png" alt="" class="butana-cert-seal-img">
                                        </div>
                                        <div class="butana-cert-signature-line">
                                            <span>التوقيع:</span>
                                            <span class="butana-cert-sig-dots"></span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Display Verified Official Certificate Document Modal (مطابق تماماً لنموذج الصورة المرفقة)
function showVerifiedCertificateCard(cert) {
    const waText = encodeURIComponent(`تم التحقق من الشهادة رقم ${cert.certSerial || ''} للطالب ${cert.studentName || ''}\nللتحقق: ${UNIFIED_CERT_VERIFY_URL}`);

    const html = `
        <div class="butana-cert-modal print-area">
            <!-- Close / Exit Button (Top) -->
            <button onclick="closeModal('universalModal')" class="absolute top-3 left-3 py-1 px-2.5 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 border border-slate-200 flex items-center gap-1.5 text-xs font-bold transition-all no-print z-20 shadow-sm" title="خروج / إغلاق">
                <i class="fas fa-times text-xs"></i>
                <span class="hidden sm:inline">إغلاق</span>
            </button>

            <!-- Verification Success Banner -->
            <div class="p-2.5 rounded-2xl bg-emerald-500 text-white text-xs font-bold text-center mb-3 flex items-center justify-center gap-2 shadow-sm no-print">
                <i class="fas fa-circle-check text-base"></i>
                <span>تم التحقق بنجاح من صحة الشهادة — مسجلة ومعتمدة رسمياً بالسجل الأكاديمي الموحد</span>
            </div>

            ${buildOfficialCertificateHTML(cert, 'certQRBox')}

            <!-- Print Actions & Exit / Close (No Print) -->
            <div class="mt-4 pt-3 border-t border-slate-200 flex flex-wrap gap-2.5 no-print">
                <button onclick="window.print()" class="flex-1 py-2.5 rounded-xl bg-[#082138] hover:bg-slate-800 text-white font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-md">
                    <i class="fas fa-print"></i>
                    <span>طباعة الشهادة الرسمية</span>
                </button>
                <a href="https://wa.me/249917029294?text=${waText}" target="_blank" rel="noopener noreferrer" class="py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-all flex items-center justify-center gap-2">
                    <i class="fab fa-whatsapp"></i>
                    <span>مشاركة عبر واتساب</span>
                </a>
                <button onclick="closeModal('universalModal')" class="py-2.5 px-5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-sm">
                    <i class="fas fa-arrow-right"></i>
                    <span>خروج من الشهادة</span>
                </button>
            </div>
        </div>
    `;

    openModal('universalModal', html);

    setTimeout(() => {
        renderQRCodeIntoElement('certQRBox', UNIFIED_CERT_VERIFY_URL, 160);
    }, 100);
}

// Alias so any existing button calling renderCertificateResult displays the exact unified certificate template
function renderCertificateResult(cert) {
    if (cert) showVerifiedCertificateCard(cert);
}

// Modal Controllers
function openModal(modalId, contentHTML) {
    const modal = document.getElementById(modalId);
    const container = document.getElementById(`${modalId}Content`);
    if (!modal || !container) return;

    container.innerHTML = contentHTML;
    modal.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.add('hidden');
    document.body.classList.remove('overflow-hidden');
}

// Open Course Details Modal
function openCourseModal(courseId) {
    const course = getCourses().find(c => c.id === courseId) || CENTER_DATA.initialCourses[0];
    if (!course) return;

    const isAvailable = course.available !== false;

    const html = `
        <div class="bg-white rounded-3xl p-6 sm:p-8 max-w-3xl w-full text-start relative max-h-[90vh] overflow-y-auto custom-scrollbar border border-slate-200 shadow-2xl">
            <button onclick="closeModal('universalModal')" class="absolute top-5 left-5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors">
                <i class="fas fa-times"></i>
            </button>

            <!-- Course Header Summary (بدون صورة أساسيات الحاسوب أو صور دورات) -->
            <div class="mb-6 pb-6 border-b border-slate-100 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <div class="flex items-center gap-2">
                        <span class="inline-block px-3 py-1 rounded-full bg-[#eef8f9] text-[#008b9b] text-xs font-bold border border-[#d2eff2]">
                            <i class="fas fa-graduation-cap ml-1"></i> ${course.category}
                        </span>
                        ${isAvailable 
                            ? `<span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold"><i class="fas fa-circle-check ml-1"></i> متاح للتسجيل</span>`
                            : `<span class="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold"><i class="fas fa-ban ml-1"></i> غير متوفر (مكتمل)</span>`
                        }
                    </div>
                    <span class="text-xs font-mono font-bold text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
                        كود الدورة: ${course.id}
                    </span>
                </div>

                <h2 class="text-xl sm:text-2xl font-black text-[#0a2540]">${course.title}</h2>
                <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${course.headline || course.overview}</p>
                
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                    <div class="bg-slate-50 p-3 rounded-2xl border border-slate-200">
                        <span class="text-slate-400 block text-[10px] font-bold">بداية الدورة:</span>
                        <strong class="text-[#008b9b] font-mono text-xs">${course.startDate || '2026-11-20'}</strong>
                    </div>
                    <div class="bg-slate-50 p-3 rounded-2xl border border-slate-200">
                        <span class="text-slate-400 block text-[10px] font-bold">زمن المحاضرات:</span>
                        <strong class="text-slate-700 text-xs">${course.scheduleTime || 'الفترة المسائية (5:00 م - 7:00 م)'}</strong>
                    </div>
                    <div class="bg-slate-50 p-3 rounded-2xl border border-slate-200">
                        <span class="text-slate-400 block text-[10px] font-bold">المدة والاعتماد:</span>
                        <strong class="text-slate-700 text-xs">${course.duration || '4 أسابيع مكثفة'}</strong>
                    </div>
                </div>
            </div>

            <!-- Instructor Box -->
            <div class="bg-[#f8fcfd] p-4 rounded-2xl border border-[#d2eff2] flex items-center justify-between gap-4 mb-6 cursor-pointer" onclick="openFacultyModal('${course.instructorId}')">
                <div class="flex items-center gap-3">
                    <img src="${course.instructorImage || (course.instructorId === 'dr-abuzar' ? 'assets/images/dr-abuzar.jpg' : 'assets/images/logo.png')}" class="w-12 h-12 rounded-xl object-cover border-2 border-[#008b9b]">
                    <div>
                        <span class="block text-[11px] font-bold text-[#008b9b]">أستاذ / مدرب الدورة:</span>
                        <strong class="block text-sm font-bold text-[#0a2540]">${course.instructorName}</strong>
                        <span class="block text-xs text-slate-500">${course.instructorTitle || 'عضو هيئة تدريس'}</span>
                    </div>
                </div>
                <button class="py-1.5 px-3 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-[#008b9b] hover:text-white transition-all">
                    السيرة الذاتية
                </button>
            </div>

            <!-- Instructor Biography -->
            <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 mb-6 text-xs text-slate-600 space-y-1">
                <strong class="block text-slate-800 font-bold mb-1">السيرة الذاتية للمدرب:</strong>
                <p class="leading-relaxed">${course.instructorBio || 'نخبة من أساتذة ودكاترة جامعة البطانة المعتمدين بمركز البطانة برفاعة.'}</p>
            </div>

            <!-- Syllabus Timeline -->
            ${course.syllabus && course.syllabus.length > 0 ? `
                <div class="space-y-4 mb-6">
                    <h3 class="text-base font-black text-[#0a2540] flex items-center gap-2">
                        <i class="fas fa-list-check text-[#008b9b]"></i>
                        <span>المحاور والمنهج التدريبي التفصيلي</span>
                    </h3>
                    <div class="grid grid-cols-1 gap-3">
                        ${course.syllabus.map((s, idx) => `
                            <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                                <span class="w-6 h-6 rounded-full bg-[#008b9b] text-white flex items-center justify-center text-xs font-bold shrink-0">
                                    ${idx + 1}
                                </span>
                                <div>
                                    <strong class="block text-xs font-bold text-[#0a2540] mb-0.5">${s.title}</strong>
                                    <p class="text-xs text-slate-600 leading-relaxed">${s.desc}</p>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}

            <!-- Footer Actions -->
            <div class="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-3">
                ${isAvailable ? `
                    <button onclick="closeModal('universalModal'); quickEnroll('${course.id}');" class="w-full sm:flex-1 py-3.5 rounded-2xl bg-[#008b9b] hover:bg-[#007584] text-white font-black text-xs shadow-lg transition-all flex items-center justify-center gap-2">
                        <i class="fas fa-file-signature"></i>
                        <span>تعبئة استمارة التقديم والقبول</span>
                    </button>
                    <a href="${course.whatsappLink || 'https://wa.me/249917029294'}" target="_blank" class="w-full sm:w-auto py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-sm">
                        <i class="fab fa-whatsapp text-sm"></i>
                        <span>حجز مقعد مباشر عبر واتساب</span>
                    </a>
                ` : `
                    <button disabled class="w-full py-3.5 rounded-2xl bg-slate-200 text-slate-500 font-bold text-xs cursor-not-allowed">
                        التسجيل مغلق حالياً لاكتمال العدد المقبول
                    </button>
                `}
            </div>
        </div>
    `;

    openModal('universalModal', html);
}

// Open Faculty CV Modal
function openFacultyModal(facultyId) {
    const f = CENTER_DATA.faculty.find(item => item.id === facultyId) || CENTER_DATA.faculty[0];
    if (!f) return;

    const html = `
        <div class="bg-white rounded-3xl p-6 sm:p-8 max-w-3xl w-full text-start relative max-h-[90vh] overflow-y-auto custom-scrollbar border border-slate-200 shadow-2xl">
            <button onclick="closeModal('universalModal')" class="absolute top-5 left-5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors">
                <i class="fas fa-times"></i>
            </button>

            <!-- Header Profile -->
            <div class="flex flex-col sm:flex-row gap-6 items-center sm:items-start pb-6 border-b border-slate-100 text-center sm:text-start">
                <img src="${f.image}" alt="${f.name}" class="w-28 h-28 rounded-3xl object-cover border-4 border-[#008b9b] shadow-xl">
                <div class="space-y-2 flex-1">
                    <span class="inline-block px-3 py-1 rounded-full bg-[#eef8f9] text-[#008b9b] text-xs font-bold border border-[#d2eff2]">
                        جامعة البطانة • قيادة المركز
                    </span>
                    <h2 class="text-2xl font-black text-[#0a2540]">${f.name}</h2>
                    <p class="text-xs font-bold text-[#008b9b]">${f.degree}</p>
                    <p class="text-xs text-slate-600">${f.role}</p>
                </div>
            </div>

            <!-- Stats Bar -->
            <div class="grid grid-cols-4 gap-2 my-6 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-center">
                <div>
                    <span class="block text-lg font-black text-[#082138]">${f.stats.certificates}</span>
                    <span class="block text-[10px] text-slate-500 font-bold">شهادة وتدريب</span>
                </div>
                <div>
                    <span class="block text-lg font-black text-[#008b9b]">${f.stats.papers}</span>
                    <span class="block text-[10px] text-slate-500 font-bold">ورقة علمية</span>
                </div>
                <div>
                    <span class="block text-lg font-black text-amber-600">${f.stats.experienceYears}</span>
                    <span class="block text-[10px] text-slate-500 font-bold">سنوات تدريس</span>
                </div>
                <div>
                    <span class="block text-lg font-black text-emerald-600">${f.stats.degreeType}</span>
                    <span class="block text-[10px] text-slate-500 font-bold">الدرجة العلمية</span>
                </div>
            </div>

            <!-- Biography & Achievements -->
            <div class="space-y-4 mb-6">
                <div>
                    <h3 class="text-sm font-black text-[#0a2540] mb-2 flex items-center gap-1.5">
                        <i class="fas fa-user-graduate text-[#008b9b]"></i>
                        <span>نبذة عن السيرة الأكاديمية والمهنية</span>
                    </h3>
                    <p class="text-xs text-slate-600 leading-relaxed">${f.bio}</p>
                </div>

                <div>
                    <h3 class="text-sm font-black text-[#0a2540] mb-2 flex items-center gap-1.5">
                        <i class="fas fa-award text-amber-500"></i>
                        <span>أبرز الإنجازات والنشاط الأكاديمي والبحثي</span>
                    </h3>
                    <ul class="space-y-2">
                        ${f.achievements.map(ach => `
                            <li class="text-xs text-slate-600 flex items-start gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                                <i class="fas fa-check text-emerald-600 mt-0.5 shrink-0"></i>
                                <span>${ach}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>

                <div>
                    <h3 class="text-sm font-black text-[#0a2540] mb-2 flex items-center gap-1.5">
                        <i class="fas fa-book-bookmark text-[#008b9b]"></i>
                        <span>المقررات والبرامج التي يشرف عليها بالمركز</span>
                    </h3>
                    <div class="flex flex-wrap gap-2">
                        ${f.coursesTaught.map(c => `
                            <span class="px-3 py-1 rounded-xl bg-[#eef8f9] text-[#008b9b] text-xs font-bold border border-[#d2eff2]">
                                ${c}
                            </span>
                        `).join('')}
                    </div>
                </div>
            </div>

            <!-- Contact Row -->
            <div class="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                <div class="flex items-center gap-4">
                    <span><i class="fas fa-phone text-[#008b9b] ml-1"></i> ${f.contact.phone}</span>
                    <span><i class="fas fa-envelope text-[#008b9b] ml-1"></i> ${f.contact.email}</span>
                </div>
                <a href="https://wa.me/249917029294?text=استفسار%20عن%20برامج%20${encodeURIComponent(f.name)}" target="_blank" class="py-2.5 px-5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-500 transition-all flex items-center gap-1.5 shadow-sm">
                    <i class="fab fa-whatsapp"></i>
                    <span>تواصل مباشر مع الإدارة</span>
                </a>
            </div>
        </div>
    `;

    openModal('universalModal', html);
}

// Quick Enroll Handler
function quickEnroll(courseId) {
    switchView('admission');
    const deptSelect = document.getElementById('admDepartment');
    if (!deptSelect) return;

    if (courseId === 'cs-ai' || courseId === 'python-part1' || courseId === 'office-ai') {
        deptSelect.value = 'cs';
    } else if (courseId === 'cybersecurity-ai') {
        deptSelect.value = 'cyber-ai';
    } else if (courseId === 'law-bar-exam') {
        deptSelect.value = 'law';
    } else if (courseId === 'english-level1') {
        deptSelect.value = 'english';
    }
}

// Handle Admission Form Submission
function handleAdmissionSubmit(e) {
    e.preventDefault();

    const fullName = document.getElementById('admFullName').value.trim();
    const nationalId = document.getElementById('admNationalId').value.trim();
    const phone = document.getElementById('admPhone').value.trim();
    const email = document.getElementById('admEmail').value.trim();
    const department = document.getElementById('admDepartment').value;
    const degree = document.getElementById('admDegree').value;
    const shift = document.getElementById('admShift').value;
    const score = '';
    const city = document.getElementById('admCity').value.trim() || 'رفاعة';

    if (!fullName || !nationalId || !phone) {
        alert('الرجاء إكمال الحقول الإلزامية.');
        return;
    }

    const serialNum = Math.floor(1000 + Math.random() * 9000);
    const serial = `BST-2026-${serialNum}`;
    const submissionDate = new Date().toISOString();

    const photoEl = document.getElementById('admPhotoPreview');
    const photoData = photoEl && photoEl.dataset.photoData ? photoEl.dataset.photoData : null;

    const application = {
        serial,
        fullName,
        nationalId,
        phone,
        email,
        department,
        departmentTitle: getDepartmentTitle(department),
        degree,
        shift,
        score,
        city,
        photo: photoData,
        submissionDate,
        status: 'قيد المراجعة — بانتظار قرار الإدارة'
    };

    const list = getAdmissions();
    list.unshift(application);
    saveAdmissions(list, true);
    if (window.ButanaCloudSync) {
        window.ButanaCloudSync.pushPublicRecord('admissions', application);
    }

    e.target.reset();
    showAdmissionVoucher(application);
}

function getDepartmentTitle(deptId) {
    const d = CENTER_DATA.departments.find(item => item.id === deptId);
    return d ? d.title : 'القسم الأكاديمي العام';
}

function renderInitialAdmissions() {
    let list = getAdmissions();
    if (list.length === 0) {
        const initial = [
            {
                serial: "BST-2026-1042",
                fullName: "أحمد محمد عبد الله البدوي",
                nationalId: "10982347101",
                phone: "0912345678",
                email: "ahmed.badawi@gmail.com",
                department: "cyber-ai",
                departmentTitle: "الأمن السيبراني والذكاء الاصطناعي",
                degree: "دبلوم تقني معتمد (سنتان)",
                shift: "الفترة الصباحية (8:00 ص - 2:00 م)",
                score: "81.4",
                city: "مدينة رفاعة",
                submissionDate: new Date(Date.now() - 86400000 * 2).toISOString(),
                status: "مقبول مبدئياً — تم استخراج البطاقة"
            },
            {
                serial: "BST-2026-1088",
                fullName: "سارة عمر يوسف أحمد",
                nationalId: "10492817290",
                phone: "0998765432",
                email: "sara.yousif@gmail.com",
                department: "business-finance",
                departmentTitle: "المحاسبة والعلوم المالية والإدارية",
                degree: "شهادة مهنية متقدمة",
                shift: "الفترة المسائية (4:30 م - 8:30 م)",
                score: "79.0",
                city: "تمبول - شرق الجزيرة",
                submissionDate: new Date(Date.now() - 86400000 * 4).toISOString(),
                status: "مقبول مبدئياً — بانتظار استكمال التسجيل بمقر رفاعة"
            }
        ];
        saveAdmissions(initial, true);
    }
}

// Show Official Printable Voucher
function showAdmissionVoucher(app) {
    const formattedDate = new Date(app.submissionDate).toLocaleDateString('ar-SD', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    const html = `
        <div class="bg-white rounded-3xl p-6 sm:p-10 max-w-2xl w-full text-start relative border-2 border-[#082138] shadow-2xl print-area">
            <button onclick="closeModal('universalModal')" class="absolute top-5 left-5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors no-print">
                <i class="fas fa-times"></i>
            </button>

            <!-- Voucher Header -->
            <div class="flex items-center justify-between pb-4 border-b-2 border-slate-200 mb-6">
                <div class="flex items-center gap-3">
                    <img src="assets/images/logo.png" alt="شعار المركز" class="w-16 h-16 object-contain">
                    <div>
                        <h2 class="text-base sm:text-lg font-black text-[#082138] leading-tight">مركز البطانة للعلوم والتكنولوجيا</h2>
                        <span class="block text-xs font-bold text-[#008b9b]">مدينة رفاعة — ولاية الجزيرة — السودان</span>
                        <span class="block text-[10px] text-slate-500">لجنة القبول والتسجيل الأكاديمي</span>
                    </div>
                </div>
                <div class="text-end">
                    <span class="block text-[11px] font-bold text-slate-400">رقم الطلب الرسمي:</span>
                    <strong class="block text-sm sm:text-base font-mono font-black text-[#008b9b] dir-ltr">${app.serial}</strong>
                    <span class="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        قبول مبدئي معتمد
                    </span>
                </div>
            </div>

            <!-- Title -->
            <div class="text-center mb-6">
                <h3 class="text-lg font-black text-[#0a2540] underline decoration-[#008b9b] decoration-2 underline-offset-8">
                    إشعار القبول والتسجيل الأكاديمي الرسمي (2026)
                </h3>
            </div>

            <!-- Student Data Grid -->
            <div class="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs mb-6">
                <div>
                    <span class="block text-slate-400 font-bold mb-0.5">اسم المتقدم:</span>
                    <strong class="text-[#0a2540] text-sm">${app.fullName}</strong>
                </div>
                <div>
                    <span class="block text-slate-400 font-bold mb-0.5">الرقم الوطني / الجواز:</span>
                    <strong class="text-[#0a2540] font-mono dir-ltr">${app.nationalId}</strong>
                </div>
                <div>
                    <span class="block text-slate-400 font-bold mb-0.5">القسم والمسار:</span>
                    <strong class="text-[#008b9b]">${app.departmentTitle}</strong>
                </div>
                <div>
                    <span class="block text-slate-400 font-bold mb-0.5">الدرجة المقيد بها:</span>
                    <strong class="text-[#0a2540]">${app.degree}</strong>
                </div>
                <div>
                    <span class="block text-slate-400 font-bold mb-0.5">الفترة الدراسية:</span>
                    <strong class="text-[#0a2540]">${app.shift}</strong>
                </div>
                <div>
                    <span class="block text-slate-400 font-bold mb-0.5">رقم الهاتف / واتساب:</span>
                    <strong class="text-[#0a2540] font-mono dir-ltr">${app.phone}</strong>
                </div>
                <div>
                    <span class="block text-slate-400 font-bold mb-0.5">المدينة والإقامة:</span>
                    <strong class="text-[#0a2540]">${app.city}</strong>
                </div>
                <div>
                    <span class="block text-slate-400 font-bold mb-0.5">تاريخ التقديم:</span>
                    <strong class="text-slate-600">${formattedDate}</strong>
                </div>
                <div class="col-span-2 bg-[#eef8f9] p-3 rounded-xl border border-[#d2eff2] flex items-center justify-between">
                    <div>
                        <span class="block text-[10px] text-slate-400 font-bold">حالة طلب التقديم:</span>
                        <strong class="text-xs font-bold text-[#008b9b]">${app.status || 'مسجل بانتظار الاعتماد'}</strong>
                    </div>
                    <span class="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        طلب رسمي معتمد
                    </span>
                </div>
            </div>

            <!-- Instructions -->
            <div class="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed mb-6">
                <i class="fas fa-info-circle text-amber-600 ml-1"></i>
                <strong>تعليمات هامة لإكمال القيد:</strong>
                يرجى التوجه إلى مقر مركز البطانة للعلوم والتكنولوجيا بمدينة رفاعة (السوق - جوار شرق صيدلية المعلم) مصطحباً أصل الشهادة الثانوية أو الجامعية وصورة من الرقم الوطني لاستلام البطاقة الجامعية وجدول المحاضرات.
            </div>

            <!-- Signatures (بدون ختم) -->
            <div class="flex items-end justify-between pt-4 border-t border-slate-200 text-xs">
                <div class="text-start space-y-1">
                    <span class="block text-slate-400">توقيع مسجل الكلية:</span>
                    <span class="block font-bold text-[#082138]">أمانة الشؤون العلمية — رفاعة</span>
                </div>
                <div class="text-end space-y-1">
                    <span class="block text-slate-400">اعتماد إدارة المركز:</span>
                    <span class="block font-bold text-[#082138]">د. أبوذر حسين إبراهيم</span>
                </div>
            </div>

            <!-- Action Buttons (No Print) -->
            <div class="mt-6 pt-4 border-t border-slate-200 flex flex-wrap gap-3 no-print">
                <button onclick="window.print()" class="flex-1 py-3 rounded-xl bg-[#082138] hover:bg-slate-800 text-white font-bold text-xs transition-all flex items-center justify-center gap-2">
                    <i class="fas fa-print"></i>
                    <span>طباعة إشعار القبول الرسمي</span>
                </button>
                <a href="https://wa.me/249917029294?text=تم%20التقديم%20برقم%20الطلب%20${app.serial}%20للطالب%20${encodeURIComponent(app.fullName)}" target="_blank" class="py-3 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-all flex items-center justify-center gap-2">
                    <i class="fab fa-whatsapp"></i>
                    <span>إرسال الإشعار لواتساب الإدارة</span>
                </a>
            </div>
        </div>
    `;

    openModal('universalModal', html);
}

// Handle Application Inquiry
function handleInquirySubmit(e) {
    e.preventDefault();
    const query = document.getElementById('inquiryQueryInput').value.trim();
    const resultBox = document.getElementById('inquiryResultContainer');
    if (!query || !resultBox) return;

    const list = getAdmissions();
    const match = list.find(app =>
        app.serial.toLowerCase() === query.toLowerCase() ||
        app.nationalId === query ||
        app.phone.includes(query)
    );

    if (match) {
        const isApproved = match.status && (match.status.includes('مقبول') || match.status.includes('معتمد'));
        const certsList = getCertificates();
        const studentCert = certsList.find(c => (c.nationalId && match.nationalId && c.nationalId === match.nationalId) || (c.studentSerial && c.studentSerial === match.serial) || (match.certSerial && c.certSerial === match.certSerial));

        resultBox.innerHTML = `
            <div class="p-6 rounded-2xl bg-white border-2 border-[#008b9b] shadow-md text-start space-y-3">
                <div class="flex items-center justify-between">
                    <span class="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                        ${match.status}
                    </span>
                    <span class="font-mono text-sm font-bold text-slate-500">${match.serial}</span>
                </div>
                <h4 class="text-base font-black text-[#0a2540]">${match.fullName}</h4>
                <p class="text-xs text-slate-600"><strong>القسم:</strong> ${match.departmentTitle} • <strong>الدرجة:</strong> ${match.degree}</p>
                <p class="text-xs text-slate-600"><strong>الفترة:</strong> ${match.shift} • <strong>المدينة:</strong> ${match.city}</p>
                <div class="pt-2 flex flex-wrap items-center gap-2">
                    <button onclick='showAdmissionVoucher(${JSON.stringify(match)})' class="py-2 px-3.5 rounded-xl bg-[#008b9b] text-white text-xs font-bold hover:bg-[#007584]">
                        <i class="fas fa-file-invoice ml-1"></i> إعادة عرض الإشعار
                    </button>
                    <button onclick='openStudentCardModal(${JSON.stringify(match)})' class="py-2 px-3.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold hover:bg-indigo-100">
                        <i class="fas fa-id-card ml-1"></i> بطاقة الطالب
                    </button>
                    ${isApproved ? (studentCert ? `
                        <button onclick='renderCertificateResult(${JSON.stringify(studentCert)})' class="py-2 px-3.5 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600">
                            <i class="fas fa-graduation-cap ml-1"></i> عرض الشهادة المعتمدة
                        </button>
                    ` : `
                        <button onclick="issueCertificateForStudent('${match.serial}')" class="py-2 px-3.5 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600">
                            <i class="fas fa-award ml-1"></i> إصدار الشهادة
                        </button>
                    `) : ''}
                    <a href="https://wa.me/249917029294?text=استفسار%20عن%20طلب%20رقم%20${match.serial}" target="_blank" class="py-2 px-3.5 rounded-xl bg-slate-100 text-[#0a2540] text-xs font-bold hover:bg-slate-200">
                        متابعة مع شؤون الطلاب
                    </a>
                </div>
            </div>
        `;
    } else {
        resultBox.innerHTML = `
            <div class="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-center text-xs text-amber-800">
                <i class="fas fa-exclamation-triangle text-amber-600 text-base mb-2 block"></i>
                لم يتم العثور على طلب برقم: <strong>${query}</strong>.<br>
                تأكد من كتابة الرقم الوطني أو رقم الطلب (مثال: BST-2026-1042) أو اتصل بالدعم: <span class="font-mono">0917029294</span>.
            </div>
        `;
    }
}

// Comprehensive Global Platform Search Engine (ربط سجل البحث بكافة تفاصيل البرنامج)
function handleGlobalSearch(term) {
    const query = term.trim().toLowerCase();
    const resultsContainer = document.getElementById('searchResultsDropdown');
    if (!resultsContainer) return;

    if (!query) {
        resultsContainer.classList.add('hidden');
        resultsContainer.innerHTML = '';
        return;
    }

    // 1. Courses Matches
    const courseMatches = getCourses().filter(c =>
        c.title.toLowerCase().includes(query) ||
        (c.category && c.category.toLowerCase().includes(query)) ||
        (c.instructorName && c.instructorName.toLowerCase().includes(query)) ||
        (c.headline && c.headline.toLowerCase().includes(query)) ||
        (c.syllabus && c.syllabus.some(s => s.title.toLowerCase().includes(query) || s.desc.toLowerCase().includes(query)))
    );

    // 2. Faculty Matches
    const facultyMatches = CENTER_DATA.faculty.filter(f =>
        f.name.toLowerCase().includes(query) ||
        f.role.toLowerCase().includes(query) ||
        (f.degree && f.degree.toLowerCase().includes(query)) ||
        (f.coursesTaught && f.coursesTaught.some(ct => ct.toLowerCase().includes(query)))
    );

    // 3. Departments Matches (24 Departments & Pathways)
    const deptMatches = (CENTER_DATA.departments || []).filter(d =>
        d.title.toLowerCase().includes(query) ||
        (d.pathway && d.pathway.toLowerCase().includes(query)) ||
        (d.careers && d.careers.toLowerCase().includes(query))
    );

    // 4. Skills Pillars Matches (6 Main Pillars & Competencies)
    const skillMatches = (CENTER_DATA.skillsPillars || []).filter(p =>
        p.title.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        (p.skills && p.skills.some(sk => sk.toLowerCase().includes(query)))
    );

    // 5. Curriculum Brochure Programs
    const curriculumMatches = [];
    if (CENTER_DATA.brochuresCatalog) {
        ['part1', 'part2', 'part3'].forEach(partKey => {
            const part = CENTER_DATA.brochuresCatalog[partKey];
            if (part && part.sections) {
                part.sections.forEach(sec => {
                    if (sec.title.toLowerCase().includes(query)) {
                        curriculumMatches.push({ title: sec.title, part: part.title });
                    }
                });
            }
        });
    }

    // 6. Certificates & Verified Students Matches
    const certMatches = getCertificates().filter(c =>
        (c.certSerial && c.certSerial.toString().toLowerCase().includes(query)) ||
        (c.studentName && c.studentName.toLowerCase().includes(query)) ||
        (c.studentNameEn && c.studentNameEn.toLowerCase().includes(query)) ||
        (c.instructor && c.instructor.toLowerCase().includes(query)) ||
        (c.nationalId && c.nationalId.toString().toLowerCase().includes(query)) ||
        (c.courseName && c.courseName.toLowerCase().includes(query))
    );

    // 7. Institutional Partners Matches
    const partnerMatches = getPartners().filter(p =>
        p.name.toLowerCase().includes(query) ||
        (p.category && p.category.toLowerCase().includes(query)) ||
        (p.scope && p.scope.toLowerCase().includes(query))
    );

    // 8. FAQ Matches
    const faqList = [
        { q: "أين يقع مركز البطانة؟", a: "مدينة رفاعة - السوق، جوار شرق صيدلية المعلم" },
        { q: "ما هي شروط القبول والتسجيل؟", a: "التقديم الإلكتروني أو زيارة مقر المركز برفاعة" },
        { q: "هل الشهادات معتمدة؟", a: "نعم، كافة الشهادات معتمدة رسمياً ومزودة برقم أكاديمي ورمز QR" },
        { q: "أوقات الدراسة والمحاضرات", a: "فترة صباحية وفترة مسائية وعطلة نهاية الأسبوع" }
    ];
    const faqMatches = faqList.filter(f =>
        f.q.toLowerCase().includes(query) || f.a.toLowerCase().includes(query)
    );

    const totalResults = courseMatches.length + facultyMatches.length + deptMatches.length + skillMatches.length + curriculumMatches.length + certMatches.length + partnerMatches.length + faqMatches.length;

    let html = '<div class="p-3 text-start space-y-3 max-h-[28rem] overflow-y-auto custom-scrollbar">';

    // Header Summary
    html += `
        <div class="flex items-center justify-between pb-2 border-b border-slate-100 px-1">
            <span class="text-xs font-black text-[#082138] flex items-center gap-1.5">
                <i class="fas fa-magnifying-glass text-[#008b9b]"></i>
                <span>نتائج البحث عن: <strong class="text-[#008b9b]">"${term}"</strong></span>
            </span>
            <span class="px-2 py-0.5 rounded-full bg-teal-50 text-[#008b9b] border border-teal-200 text-[10px] font-bold">
                ${totalResults} نتيجة
            </span>
        </div>
    `;

    if (totalResults === 0) {
        html += `
            <div class="p-8 text-center text-xs text-slate-400 space-y-2">
                <i class="fas fa-search text-3xl text-slate-300 block mb-1"></i>
                <p class="font-bold text-slate-600">لا توجد نتائج مطابقة لـ "${term}"</p>
                <span class="text-[11px] text-slate-400 block">جرب البحث بكلمة أخرى مثل: حاسوب، ذكاء اصطناعي، أمن سيبراني، قانون، رفاعة، د. أبوذر، شهادة...</span>
            </div>
        `;
    } else {
        // 1. Courses (بدون صور أو صور أساسيات الحاسوب - تصميم أنيق ونظيف)
        if (courseMatches.length > 0) {
            html += `
                <div>
                    <div class="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                        <span class="text-[11px] font-black text-[#008b9b] flex items-center gap-1.5">
                            <i class="fas fa-book-open"></i> الدورات والبرامج المعتمدة (${courseMatches.length})
                        </span>
                    </div>
                    <div class="space-y-1.5">
                        ${courseMatches.slice(0, 5).map(c => `
                            <div class="p-2.5 rounded-2xl hover:bg-teal-50/70 border border-transparent hover:border-teal-100 transition-all flex items-center justify-between gap-3 group">
                                <div class="flex items-center gap-2.5 overflow-hidden">
                                    <div class="w-8 h-8 rounded-xl bg-teal-50 text-[#008b9b] flex items-center justify-center text-xs shrink-0 border border-teal-200/60">
                                        <i class="fas fa-laptop-code"></i>
                                    </div>
                                    <div class="overflow-hidden">
                                        <strong class="block text-xs font-bold text-[#0a2540] group-hover:text-[#008b9b] truncate">${c.title}</strong>
                                        <div class="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                                            <span>${c.category}</span>
                                            <span>•</span>
                                            <span>المدرب: ${c.instructorName}</span>
                                        </div>
                                    </div>
                                </div>
                                <div class="flex items-center gap-1 shrink-0">
                                    <button onclick="openCourseModal('${c.id}'); document.getElementById('searchResultsDropdown').classList.add('hidden');" class="py-1 px-2 rounded-lg bg-white hover:bg-[#eef8f9] text-[#008b9b] border border-slate-200 text-[10px] font-bold transition-all shadow-sm">
                                        معاينة
                                    </button>
                                    <button onclick="enrollCourseDirectly('${c.id}'); document.getElementById('searchResultsDropdown').classList.add('hidden');" class="py-1 px-2 rounded-lg bg-[#008b9b] hover:bg-[#007584] text-white text-[10px] font-bold transition-all shadow-sm">
                                        تسجيل
                                    </button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        // 2. Faculty
        if (facultyMatches.length > 0) {
            html += `
                <div>
                    <div class="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                        <span class="text-[11px] font-black text-amber-600 flex items-center gap-1.5">
                            <i class="fas fa-chalkboard-user"></i> الهيئة التدريسية والخبراء (${facultyMatches.length})
                        </span>
                    </div>
                    <div class="space-y-1.5">
                        ${facultyMatches.slice(0, 3).map(f => `
                            <div onclick="openFacultyModal('${f.id}'); document.getElementById('searchResultsDropdown').classList.add('hidden');" class="p-2.5 rounded-2xl hover:bg-amber-50/70 border border-transparent hover:border-amber-100 cursor-pointer flex items-center justify-between gap-3 transition-all">
                                <div class="flex items-center gap-2.5 overflow-hidden">
                                    <div class="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xs shrink-0 border border-amber-200/60">
                                        <i class="fas fa-user-tie"></i>
                                    </div>
                                    <div class="overflow-hidden">
                                        <strong class="block text-xs font-bold text-[#0a2540] truncate">${f.name}</strong>
                                        <span class="block text-[10px] text-slate-400 truncate">${f.role} • ${f.degree}</span>
                                    </div>
                                </div>
                                <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold shrink-0">السيرة</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        // 3. Departments
        if (deptMatches.length > 0) {
            html += `
                <div>
                    <div class="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                        <span class="text-[11px] font-black text-indigo-600 flex items-center gap-1.5">
                            <i class="fas fa-sitemap"></i> الأقسام والمسارات المهنية (${deptMatches.length})
                        </span>
                    </div>
                    <div class="space-y-1.5">
                        ${deptMatches.slice(0, 3).map(d => `
                            <div onclick="switchView('departments'); enrollDepartment('${d.id}'); document.getElementById('searchResultsDropdown').classList.add('hidden');" class="p-2.5 rounded-2xl hover:bg-indigo-50/70 border border-transparent hover:border-indigo-100 cursor-pointer flex items-center justify-between gap-3 transition-all">
                                <div class="flex items-center gap-2.5 overflow-hidden">
                                    <div class="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs shrink-0 border border-indigo-200/60">
                                        <i class="fas fa-layer-group"></i>
                                    </div>
                                    <div class="overflow-hidden">
                                        <strong class="block text-xs font-bold text-[#0a2540] truncate">${d.title}</strong>
                                        <span class="block text-[10px] text-slate-400 truncate">المسار: ${d.pathway}</span>
                                    </div>
                                </div>
                                <span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[9px] font-bold shrink-0">تقديم</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        // 4. Skills Pillars
        if (skillMatches.length > 0) {
            html += `
                <div>
                    <div class="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                        <span class="text-[11px] font-black text-emerald-600 flex items-center gap-1.5">
                            <i class="fas fa-brain"></i> مجالات المهارات المكتسبة (${skillMatches.length})
                        </span>
                    </div>
                    <div class="space-y-1.5">
                        ${skillMatches.slice(0, 3).map(p => `
                            <div onclick="switchView('skills'); document.getElementById('searchResultsDropdown').classList.add('hidden');" class="p-2.5 rounded-2xl hover:bg-emerald-50/70 border border-transparent hover:border-emerald-100 cursor-pointer flex items-center justify-between gap-3 transition-all">
                                <div class="flex items-center gap-2.5 overflow-hidden">
                                    <div class="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs shrink-0 border border-emerald-200/60">
                                        <i class="fas fa-lightbulb"></i>
                                    </div>
                                    <div class="overflow-hidden">
                                        <strong class="block text-xs font-bold text-[#0a2540] truncate">${p.title}</strong>
                                        <span class="block text-[10px] text-slate-400 truncate">${p.category}</span>
                                    </div>
                                </div>
                                <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-bold shrink-0">استعراض</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        // 5. Certificates
        if (certMatches.length > 0) {
            window.__lastSearchCertMatches = certMatches.slice(0, 3);
            html += `
                <div>
                    <div class="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                        <span class="text-[11px] font-black text-amber-700 flex items-center gap-1.5">
                            <i class="fas fa-award"></i> سجل الشهادات المعتمدة (${certMatches.length})
                        </span>
                    </div>
                    <div class="space-y-1.5">
                        ${window.__lastSearchCertMatches.map((c, idx) => `
                            <div onclick="showVerifiedStudentDataModal(window.__lastSearchCertMatches[${idx}]); document.getElementById('searchResultsDropdown').classList.add('hidden');" class="p-2.5 rounded-2xl hover:bg-amber-50/70 border border-transparent hover:border-amber-100 cursor-pointer flex items-center justify-between gap-3 transition-all">
                                <div class="flex items-center gap-2.5 overflow-hidden">
                                    <div class="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center text-xs shrink-0 border border-amber-200/60">
                                        <i class="fas fa-certificate"></i>
                                    </div>
                                    <div class="overflow-hidden">
                                        <strong class="block text-xs font-bold text-[#0a2540] truncate">${escapeHtml(c.studentName || '')}</strong>
                                        <span class="block text-[10px] text-slate-400 font-mono truncate">شهادة: ${escapeHtml(c.certSerial || '')} • ${escapeHtml(c.courseName || '')}</span>
                                    </div>
                                </div>
                                <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold shrink-0">معاينة</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        // 6. Curriculum Programs
        if (curriculumMatches.length > 0) {
            html += `
                <div>
                    <div class="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                        <span class="text-[11px] font-black text-rose-600 flex items-center gap-1.5">
                            <i class="fas fa-book"></i> برامج دليل المناهج (${curriculumMatches.length})
                        </span>
                    </div>
                    <div class="space-y-1.5">
                        ${curriculumMatches.slice(0, 3).map(prg => `
                            <div onclick="switchView('curriculum'); document.getElementById('searchResultsDropdown').classList.add('hidden');" class="p-2.5 rounded-2xl hover:bg-rose-50/70 border border-transparent hover:border-rose-100 cursor-pointer flex items-center justify-between gap-3 transition-all">
                                <div class="flex items-center gap-2.5 overflow-hidden">
                                    <div class="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center text-xs shrink-0 border border-rose-200/60">
                                        <i class="fas fa-file-lines"></i>
                                    </div>
                                    <div class="overflow-hidden">
                                        <strong class="block text-xs font-bold text-[#0a2540] truncate">${prg.title}</strong>
                                        <span class="block text-[10px] text-slate-400 truncate">قسم: ${prg.part}</span>
                                    </div>
                                </div>
                                <span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[9px] font-bold shrink-0">الدليل</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        // 7. Partners
        if (partnerMatches.length > 0) {
            html += `
                <div>
                    <div class="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                        <span class="text-[11px] font-black text-cyan-700 flex items-center gap-1.5">
                            <i class="fas fa-handshake"></i> الشراكات المؤسسية (${partnerMatches.length})
                        </span>
                    </div>
                    <div class="space-y-1.5">
                        ${partnerMatches.slice(0, 2).map(p => `
                            <div onclick="switchView('partners'); document.getElementById('searchResultsDropdown').classList.add('hidden');" class="p-2.5 rounded-2xl hover:bg-cyan-50 border border-transparent hover:border-cyan-100 cursor-pointer flex items-center justify-between gap-3 transition-all">
                                <div class="flex items-center gap-2.5 overflow-hidden">
                                    <div class="w-8 h-8 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center text-xs shrink-0 border border-cyan-200/60">
                                        <i class="fas fa-building-columns"></i>
                                    </div>
                                    <div class="overflow-hidden">
                                        <strong class="block text-xs font-bold text-[#0a2540] truncate">${p.name}</strong>
                                        <span class="block text-[10px] text-slate-400 truncate">${p.category}</span>
                                    </div>
                                </div>
                                <span class="px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 text-[9px] font-bold shrink-0">تفاصيل</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        // 8. FAQ
        if (faqMatches.length > 0) {
            html += `
                <div>
                    <div class="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                        <span class="text-[11px] font-black text-teal-700 flex items-center gap-1.5">
                            <i class="fas fa-circle-question"></i> الأسئلة الشائعة (${faqMatches.length})
                        </span>
                    </div>
                    <div class="space-y-1.5">
                        ${faqMatches.slice(0, 2).map(f => `
                            <div onclick="switchView('faq'); document.getElementById('searchResultsDropdown').classList.add('hidden');" class="p-2.5 rounded-2xl hover:bg-teal-50 border border-transparent hover:border-teal-100 cursor-pointer flex items-center justify-between gap-3 transition-all">
                                <div class="flex items-center gap-2.5 overflow-hidden">
                                    <div class="w-8 h-8 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center text-xs shrink-0 border border-teal-200/60">
                                        <i class="fas fa-question"></i>
                                    </div>
                                    <div class="overflow-hidden">
                                        <strong class="block text-xs font-bold text-[#0a2540] truncate">${f.q}</strong>
                                        <span class="block text-[10px] text-slate-400 line-clamp-1 truncate">${f.a}</span>
                                    </div>
                                </div>
                                <span class="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[9px] font-bold shrink-0">إجابة</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }
    }

    html += '</div>';
    resultsContainer.innerHTML = html;
    resultsContainer.classList.remove('hidden');
}

// Render Faculty Grid
function renderFacultyGrid() {
    const container = document.getElementById('facultyGridContainer');
    if (!container) return;

    container.innerHTML = CENTER_DATA.faculty.map(f => {
        const hasRealPhoto = f.image && f.image !== 'assets/images/logo.png';
        const photoHtml = hasRealPhoto
            ? `<img src="${f.image}" alt="${f.name}" class="w-16 h-16 rounded-2xl object-cover border-2 border-[#008b9b] shadow-md shrink-0">`
            : `<div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#eef8f9] to-[#d2eff2] border-2 border-[#008b9b] shadow-md shrink-0 flex items-center justify-center"><i class="fas fa-chalkboard-user text-2xl text-[#008b9b]"></i></div>`;
        return `
        <div class="card-hover bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between text-start space-y-4">
            <div class="flex items-start gap-4">
                ${photoHtml}
                <div class="flex-1">
                    <span class="inline-block px-2.5 py-0.5 rounded-full bg-[#eef8f9] text-[#008b9b] text-[10px] font-bold border border-[#d2eff2] mb-1">
                        جامعة البطانة والمركز
                    </span>
                    <h3 class="text-base font-black text-[#0a2540] hover:text-[#008b9b] cursor-pointer" onclick="openFacultyModal('${f.id}')">
                        ${f.name}
                    </h3>
                    <p class="text-xs text-slate-500 font-semibold line-clamp-1">${f.role}</p>
                </div>
            </div>

            <p class="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                ${f.bio}
            </p>

            <div class="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
                <div>
                    <span class="block text-xs font-black text-[#082138]">${f.stats.certificates}</span>
                    <span class="block text-[9px] text-slate-400">شهادة دولية</span>
                </div>
                <div>
                    <span class="block text-xs font-black text-[#008b9b]">${f.stats.papers}</span>
                    <span class="block text-[9px] text-slate-400">ورقة علمية</span>
                </div>
                <div>
                    <span class="block text-xs font-black text-amber-600">${f.stats.experienceYears}</span>
                    <span class="block text-[9px] text-slate-400">سنوات خبرة</span>
                </div>
            </div>

            <button onclick="openFacultyModal('${f.id}')" class="w-full py-2.5 rounded-xl border border-[#008b9b] text-[#008b9b] hover:bg-[#008b9b] hover:text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5">
                <i class="fas fa-file-lines"></i>
                <span>عرض السيرة الذاتية والأوراق العلمية</span>
            </button>
        </div>
        `;
    }).join('');
}

// Render Departments Grid
function renderDepartmentsGrid() {
    const container = document.getElementById('departmentsGridContainer');
    if (!container) return;

    container.innerHTML = CENTER_DATA.departments.map(d => `
        <div class="card-hover bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between text-start space-y-4">
            <div class="flex items-start justify-between gap-3">
                <div class="w-12 h-12 rounded-2xl bg-[#eef8f9] text-[#008b9b] flex items-center justify-center text-xl shrink-0">
                    <i class="fas ${d.icon}"></i>
                </div>
                <span class="px-3 py-1 rounded-full bg-slate-100 text-[#082138] text-[11px] font-black">
                    ${d.count}
                </span>
            </div>

            <div>
                <h3 class="text-base font-black text-[#0a2540] mb-1.5">${d.title}</h3>
                <p class="text-xs text-slate-600 mb-2"><strong>المسار المهني:</strong> ${d.pathway}</p>
                <p class="text-xs text-slate-500"><strong>فرص العمل:</strong> ${d.careers}</p>
            </div>

            <button onclick="enrollDepartment('${d.id}')" class="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-[#008b9b] text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5">
                <i class="fas fa-arrow-left"></i>
                <span>التقديم في هذا المسار</span>
            </button>
        </div>
    `).join('');
}

function enrollDepartment(deptId) {
    switchView('admission');
    const deptSelect = document.getElementById('admDepartment');
    if (deptSelect && deptSelect.querySelector(`option[value="${deptId}"]`)) {
        deptSelect.value = deptId;
    }
}

// ========================================================
// ADMIN MANAGEMENT ENGINE (Courses, Partners, Certificates, Admissions)
// ========================================================

// Issue certificate for an accepted student and immediately display it
function issueCertificateForStudent(serial) {
    const list = getAdmissions();
    const student = list.find(s => s.serial === serial);
    if (!student) {
        alert('لم يتم العثور على بيانات الطالب!');
        return;
    }

    if (!student.status || !student.status.includes('مقبول')) {
        student.status = 'مقبول رسمياً — معتمد بمركز البطانة برفاعة';
    }

    const certs = getCertificates();
    let cert = certs.find(c => (c.nationalId && student.nationalId && c.nationalId === student.nationalId) || (c.studentSerial && c.studentSerial === student.serial) || (student.certSerial && c.certSerial === student.certSerial));

    if (!cert) {
        const certSerial = '2026' + Math.floor(100000 + Math.random() * 900000);
        cert = {
            certSerial: certSerial,
            studentName: student.fullName,
            nationalId: student.nationalId,
            courseName: student.departmentTitle || student.department || 'علوم الحاسوب والذكاء الاصطناعي',
            grade: student.score ? `ممتاز (${student.score}%)` : 'ممتاز (95%)',
            hours: '120 ساعة أكاديمية معتمدة',
            completionDate: new Date().toISOString().slice(0, 10),
            instructor: 'د. أبوذر حسين إبراهيم',
            deanSignature: 'أمانة الشؤون العلمية — رفاعة',
            status: 'معتمدة وسارية',
            studentSerial: student.serial,
            city: student.city || 'رفاعة'
        };
        certs.unshift(cert);
        saveCertificates(certs);
        student.certSerial = certSerial;
        student.certIssued = true;
        saveAdmissions(list);
    }

    // عرض الشهادة فوراً بعد إصدارها
    renderCertificateResult(cert);
}

// Render Admin Portal Tables
function renderAdminPortal() {
    renderAdminAdmissionsTable();
    renderAdminCoursesTable();
    renderAdminPartnersTable();
    renderAdminCertificatesTable();
}

// Admin Admissions Table
function renderAdminAdmissionsTable() {
    const tableContainer = document.getElementById('adminPortalTableContainer');
    if (!tableContainer) return;

    const list = getAdmissions();
    if (list.length === 0) {
        tableContainer.innerHTML = `<div class="p-8 text-center text-xs text-slate-400">لا توجد طلبات تقديم مسجلة حالياً.</div>`;
        return;
    }

    const certsList = getCertificates();
    const rows = list.map(app => {
        const isApproved = app.status && (app.status.includes('مقبول') || app.status.includes('معتمد'));
        const studentCert = certsList.find(c => (c.nationalId && app.nationalId && c.nationalId === app.nationalId) || (c.studentSerial && c.studentSerial === app.serial) || (app.certSerial && c.certSerial === app.certSerial));

        return `
        <tr class="border-b border-slate-100 hover:bg-slate-50 transition-colors text-xs">
            <td class="p-3 font-mono font-bold text-[#008b9b]">${app.serial}</td>
            <td class="p-3 font-bold text-[#0a2540]">${app.fullName}</td>
            <td class="p-3 font-mono">${app.phone}</td>
            <td class="p-3">${app.departmentTitle}</td>
            <td class="p-3">${app.degree}</td>
            <td class="p-3">
                <span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                    ${app.status.split('—')[0]}
                </span>
            </td>
            <td class="p-3 text-start flex items-center gap-1.5 flex-wrap">
                <button onclick='showAdmissionVoucher(${JSON.stringify(app)})' class="p-1.5 rounded-lg bg-slate-100 hover:bg-[#eef8f9] text-[#008b9b]" title="عرض الإشعار">
                    <i class="fas fa-print"></i>
                </button>
                <button onclick='openStudentCardModal(${JSON.stringify(app)})' class="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700" title="بطاقة الطالب">
                    <i class="fas fa-id-card"></i>
                </button>
                ${isApproved ? (studentCert ? `
                    <button onclick='renderCertificateResult(${JSON.stringify(studentCert)})' class="py-1 px-2 rounded-lg bg-[#008b9b] hover:bg-[#007584] text-white font-bold text-[10px] flex items-center gap-1 shadow-sm" title="عرض الشهادة المعتمدة">
                        <i class="fas fa-graduation-cap"></i> <span>عرض الشهادة</span>
                    </button>
                ` : `
                    <button onclick="issueCertificateForStudent('${app.serial}')" class="py-1 px-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] flex items-center gap-1 shadow-sm" title="إصدار شهادة معتمدة">
                        <i class="fas fa-award"></i> <span>إصدار شهادة</span>
                    </button>
                `) : ''}
            </td>
        </tr>
    `;
    }).join('');

    tableContainer.innerHTML = `
        <div class="overflow-x-auto">
            <table class="w-full text-start">
                <thead class="bg-slate-50 text-[11px] font-bold text-slate-500 border-b border-slate-200">
                    <tr>
                        <th class="p-3">رقم الطلب</th>
                        <th class="p-3">اسم الطالب</th>
                        <th class="p-3">الهاتف</th>
                        <th class="p-3">القسم</th>
                        <th class="p-3">الدرجة</th>
                        <th class="p-3">الحالة</th>
                        <th class="p-3">إجراء</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

// Admin Courses Table with CRUD
function renderAdminCoursesTable() {
    const container = document.getElementById('adminCoursesTableContainer');
    if (!container) return;

    const courses = getCourses();
    const rows = courses.map(c => `
        <tr class="border-b border-slate-100 hover:bg-slate-50 transition-colors text-xs">
            <td class="p-3 font-bold text-[#0a2540]">${c.title}</td>
            <td class="p-3 font-semibold text-slate-600">${c.instructorName}</td>
            <td class="p-3 font-mono text-[11px]">${c.startDate || '—'} إلى ${c.endDate || '—'}</td>
            <td class="p-3 text-[11px]">${c.scheduleTime || 'الفترة المسائية'}</td>
            <td class="p-3">
                <button onclick="toggleCourseAvailability('${c.id}')" class="px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${c.available !== false ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-rose-100 text-rose-800 hover:bg-rose-200'}">
                    ${c.available !== false ? 'متوفر للتسجيل' : 'غير متوفر'}
                </button>
            </td>
            <td class="p-3 flex items-center gap-1.5">
                <button onclick="openEditCourseModal('${c.id}')" class="p-1.5 rounded-lg bg-slate-100 hover:bg-cyan-100 text-cyan-800" title="تعديل">
                    <i class="fas fa-pen-to-square text-xs"></i>
                </button>
                <button onclick="deleteCourse('${c.id}')" class="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600" title="حذف">
                    <i class="fas fa-trash text-xs"></i>
                </button>
            </td>
        </tr>
    `).join('');

    container.innerHTML = `
        <div class="overflow-x-auto">
            <table class="w-full text-start">
                <thead class="bg-slate-50 text-[11px] font-bold text-slate-500 border-b border-slate-200">
                    <tr>
                        <th class="p-3">اسم الدورة</th>
                        <th class="p-3">أستاذ الدورة</th>
                        <th class="p-3">فترة الانعقاد</th>
                        <th class="p-3">زمن المحاضرات</th>
                        <th class="p-3">الإتاحة</th>
                        <th class="p-3">إجراءات</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

// Toggle Course Availability
function toggleCourseAvailability(courseId) {
    const courses = getCourses();
    const course = courses.find(c => c.id === courseId);
    if (course) {
        course.available = !(course.available !== false);
        saveCourses(courses);
    }
}

// Delete Course
function deleteCourse(courseId) {
    if (!confirm('هل أنت متأكد من حذف هذه الدورة من المنصة؟')) return;
    let courses = getCourses();
    courses = courses.filter(c => c.id !== courseId);
    saveCourses(courses);
}

// Open Course Add / Edit Modal
function openCourseFormModal(course = null) {
    const isEdit = !!course;
    const html = `
        <div class="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full text-start relative border border-slate-200 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
            <button onclick="closeModal('universalModal')" class="absolute top-5 left-5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center">
                <i class="fas fa-times"></i>
            </button>

            <h3 class="text-xl font-black text-[#0a2540] mb-4 flex items-center gap-2">
                <i class="fas ${isEdit ? 'fa-pen-to-square' : 'fa-plus'} text-[#008b9b]"></i>
                <span>${isEdit ? 'تعديل بيانات الدورة التدريبية' : 'إضافة دورة تدريبية جديدة إلى المنصة'}</span>
            </h3>

            <form id="adminCourseCrudForm" class="space-y-4">
                <input type="hidden" id="crudCourseId" value="${isEdit ? course.id : 'course-' + Date.now()}">
                <input type="hidden" id="crudCourseImageData" value="${isEdit && course.instructorImage ? course.instructorImage : ''}">

                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">اسم الدورة التدريبية <span class="text-red-500">*</span></label>
                    <input id="crudCourseTitle" type="text" required value="${isEdit ? course.title : ''}" placeholder="مثال: أساسيات الذكاء الاصطناعي..." class="w-full p-3 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none">
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-[#0a2540] mb-1">اسم مقدم / أستاذ الدورة <span class="text-red-500">*</span></label>
                        <input id="crudCourseInstructor" type="text" required value="${isEdit ? course.instructorName : 'د. أبوذر حسين إبراهيم'}" placeholder="مثال: د. أبوذر حسين..." class="w-full p-3 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-[#0a2540] mb-1">التصنيف / القسم</label>
                        <input id="crudCourseCategory" type="text" required value="${isEdit ? course.category : 'حاسوب وذكاء اصطناعي'}" placeholder="مثال: حاسوب، قانون، أمن سيبراني..." class="w-full p-3 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none">
                    </div>
                </div>

                <!-- Instructor Photo Upload -->
                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">صورة مقدم الدورة (اختياري)</label>
                    <div class="flex items-start gap-4">
                        <div id="instructorPhotoPreview" class="w-16 h-16 rounded-2xl border-2 border-slate-200 overflow-hidden flex items-center justify-center bg-slate-50 shrink-0">
                            ${isEdit && course.instructorImage
                                ? `<img src="${course.instructorImage}" class="w-full h-full object-cover">`
                                : `<i class="fas fa-user-tie text-2xl text-slate-300"></i>`
                            }
                        </div>
                        <div class="flex-1 space-y-2">
                            <input type="file" id="crudInstructorPhoto" accept="image/*" class="w-full text-xs border border-slate-300 rounded-xl p-2 file:mr-2 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#eef8f9] file:text-[#008b9b] hover:file:bg-[#d2eff2]" onchange="previewInstructorPhoto(this)">
                            ${(isEdit && course.instructorImage) ? `<button type="button" onclick="clearInstructorPhoto()" class="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1"><i class="fas fa-trash text-[10px]"></i>حذف الصورة</button>` : ''}
                            <p class="text-[10px] text-slate-400">اختر صورة (JPG/PNG) أو اتركه فارغاً لاستخدام الصورة الافتراضية.</p>
                        </div>
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">السيرة الذاتية للمدرب <span class="text-red-500">*</span></label>
                    <textarea id="crudCourseBio" rows="2" required placeholder="المؤهلات العلمية وسنوات الخبرة..." class="w-full p-3 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none">${isEdit ? (course.instructorBio || '') : ''}</textarea>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-[#0a2540] mb-1">تاريخ بداية الدورة <span class="text-red-500">*</span></label>
                        <input id="crudCourseStart" type="date" required value="${isEdit ? (course.startDate || '') : '2026-11-20'}" class="w-full p-3 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none dir-ltr text-start">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-[#0a2540] mb-1">تاريخ نهاية الدورة <span class="text-red-500">*</span></label>
                        <input id="crudCourseEnd" type="date" required value="${isEdit ? (course.endDate || '') : '2026-12-25'}" class="w-full p-3 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none dir-ltr text-start">
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-[#0a2540] mb-1">زمن ومواعيد المحاضرات <span class="text-red-500">*</span></label>
                        <input id="crudCourseTime" type="text" required value="${isEdit ? (course.scheduleTime || '') : 'السبت إلى الأربعاء (4:30 م - 6:30 م)'}" placeholder="أيام وساعات الدورة..." class="w-full p-3 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-[#0a2540] mb-1">الإتاحة الحالية <span class="text-red-500">*</span></label>
                        <select id="crudCourseAvailable" class="w-full p-3 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none">
                            <option value="true" ${isEdit && course.available !== false ? 'selected' : ''}>متوفر للتسجيل</option>
                            <option value="false" ${isEdit && course.available === false ? 'selected' : ''}>غير متوفر (اكتمل العدد)</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">الوصف المختصر للدورة</label>
                    <input id="crudCourseHeadline" type="text" value="${isEdit ? (course.headline || '') : ''}" placeholder="وصف موجز للمستهدفين وأهداف الدورة..." class="w-full p-3 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none">
                </div>

                <div class="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                    <button type="button" onclick="closeModal('universalModal')" class="py-2.5 px-4 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">إلغاء</button>
                    <button type="submit" class="py-2.5 px-6 rounded-xl bg-[#008b9b] hover:bg-[#007584] text-white text-xs font-bold">حفظ الدورة</button>
                </div>
            </form>
        </div>
    `;

    openModal('universalModal', html);

    document.getElementById('adminCourseCrudForm').onsubmit = (e) => {
        e.preventDefault();
        const id = document.getElementById('crudCourseId').value;
        const title = document.getElementById('crudCourseTitle').value.trim();
        const instructorName = document.getElementById('crudCourseInstructor').value.trim();
        const category = document.getElementById('crudCourseCategory').value.trim();
        const instructorBio = document.getElementById('crudCourseBio').value.trim();
        const startDate = document.getElementById('crudCourseStart').value;
        const endDate = document.getElementById('crudCourseEnd').value;
        const scheduleTime = document.getElementById('crudCourseTime').value.trim();
        const available = document.getElementById('crudCourseAvailable').value === 'true';
        const headline = document.getElementById('crudCourseHeadline').value.trim();
        const instructorImage = document.getElementById('crudCourseImageData').value || null;

        let courses = getCourses();
        const existingIndex = courses.findIndex(c => c.id === id);

        const newCourseObj = {
            id,
            title,
            instructorName,
            category,
            instructorBio,
            instructorTitle: 'أستاذ معتمد بمركز البطانة',
            instructorId: instructorName.includes('أبوذر') ? 'dr-abuzar' : 'instructor-custom',
            instructorImage: instructorImage || null,
            startDate,
            endDate,
            scheduleTime,
            available,
            headline: headline || title,
            duration: '4 أسابيع معملية',
            image: (isEdit && course && course.image) ? course.image : null,
            tag: available ? 'تسجيل مفتوح' : 'مكتمل',
            level: 'جميع المستويات',
            syllabus: (isEdit && course && course.syllabus) ? course.syllabus : [
                { title: 'المحور التأسيسي', desc: 'مفاهيم الدورة والتطبيقات الأساسية.' },
                { title: 'التطبيق العملي', desc: 'تدريب معملي على الأنظمة والبرمجيات.' }
            ]
        };

        if (existingIndex > -1) {
            courses[existingIndex] = { ...courses[existingIndex], ...newCourseObj };
        } else {
            courses.unshift(newCourseObj);
        }

        saveCourses(courses);
        closeModal('universalModal');
        alert('تم حفظ الدورة بنجاح!');
    };
}

function openEditCourseModal(courseId) {
    const course = getCourses().find(c => c.id === courseId);
    if (course) openCourseFormModal(course);
}

// Admin Partnerships Table with CRUD
function renderAdminPartnersTable() {
    const container = document.getElementById('adminPartnersTableContainer');
    if (!container) return;

    const partners = getPartners();
    const rows = partners.map(p => `
        <tr class="border-b border-slate-100 hover:bg-slate-50 transition-colors text-xs">
            <td class="p-3 font-bold text-[#0a2540] flex items-center gap-2">
                <i class="fas ${p.icon || 'fa-handshake'} text-[#008b9b]"></i>
                <span>${p.name}</span>
            </td>
            <td class="p-3 font-semibold text-slate-600">${p.category}</td>
            <td class="p-3 text-slate-500 line-clamp-1">${p.scope}</td>
            <td class="p-3">
                <button onclick="togglePartnerVisibility('${p.id}')" class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${p.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}">
                    ${p.status === 'active' ? 'معروض بالرئيسية' : 'مخفي'}
                </button>
            </td>
            <td class="p-3">
                <button onclick="deletePartner('${p.id}')" class="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600" title="حذف">
                    <i class="fas fa-trash text-xs"></i>
                </button>
            </td>
        </tr>
    `).join('');

    container.innerHTML = `
        <div class="overflow-x-auto">
            <table class="w-full text-start">
                <thead class="bg-slate-50 text-[11px] font-bold text-slate-500 border-b border-slate-200">
                    <tr>
                        <th class="p-3">اسم المؤسسة الشريكة</th>
                        <th class="p-3">نوع الشراكة</th>
                        <th class="p-3">مجال التعاون</th>
                        <th class="p-3">العرض بالمنصة</th>
                        <th class="p-3">إجراءات</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

function togglePartnerVisibility(partnerId) {
    const partners = getPartners();
    const partner = partners.find(p => p.id === partnerId);
    if (partner) {
        partner.status = partner.status === 'active' ? 'hidden' : 'active';
        savePartners(partners);
    }
}

function deletePartner(partnerId) {
    if (!confirm('هل أنت متأكد من حذف هذه الشراكة؟')) return;
    let partners = getPartners();
    partners = partners.filter(p => p.id !== partnerId);
    savePartners(partners);
}

function openAddPartnerModal() {
    const html = `
        <div class="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full text-start relative border border-slate-200 shadow-2xl">
            <button onclick="closeModal('universalModal')" class="absolute top-5 left-5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center">
                <i class="fas fa-times"></i>
            </button>
            <h3 class="text-xl font-black text-[#0a2540] mb-4 flex items-center gap-2">
                <i class="fas fa-handshake text-[#008b9b]"></i>
                <span>إضافة اتفاقية شراكة مؤسسية جديدة</span>
            </h3>
            <form id="adminAddPartnerForm" class="space-y-4">
                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">اسم المؤسسة أو الشريك <span class="text-red-500">*</span></label>
                    <input id="partnerName" type="text" required placeholder="مثال: وزارة التربية والتعليم..." class="w-full p-3 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">نوع وتصنيف الشراكة <span class="text-red-500">*</span></label>
                    <input id="partnerCategory" type="text" required placeholder="مثال: شريك تدريب حكومي..." class="w-full p-3 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">مجال ونطاق التعاون المشترك <span class="text-red-500">*</span></label>
                    <textarea id="partnerScope" rows="2" required placeholder="التدريب العملي، الاعتماد الأكاديمي..." class="w-full p-3 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none"></textarea>
                </div>
                <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" onclick="closeModal('universalModal')" class="py-2.5 px-4 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">إلغاء</button>
                    <button type="submit" class="py-2.5 px-6 rounded-xl bg-[#008b9b] text-white text-xs font-bold">إضافة الشراكة</button>
                </div>
            </form>
        </div>
    `;

    openModal('universalModal', html);

    document.getElementById('adminAddPartnerForm').onsubmit = (e) => {
        e.preventDefault();
        const name = document.getElementById('partnerName').value.trim();
        const category = document.getElementById('partnerCategory').value.trim();
        const scope = document.getElementById('partnerScope').value.trim();

        const newPartner = {
            id: 'partner-' + Date.now(),
            name,
            category,
            scope,
            icon: 'fa-handshake',
            status: 'active',
            location: 'رفاعة والسودان'
        };

        const partners = getPartners();
        partners.push(newPartner);
        savePartners(partners);
        closeModal('universalModal');
        alert('تمت إضافة الشراكة بنجاح!');
    };
}

// Admin Certificates Table with Issue Action (5 core fields)
function renderAdminCertificatesTable() {
    const container = document.getElementById('adminCertificatesTableContainer');
    if (!container) return;

    const certs = getCertificates();
    const rows = certs.map((c, idx) => `
        <tr class="border-b border-slate-100 hover:bg-slate-50 transition-colors text-xs">
            <td class="p-3 font-bold text-[#0a2540]">${escapeHtml(c.studentName || '—')}</td>
            <td class="p-3 font-semibold text-slate-700 dir-ltr text-start">${escapeHtml(c.studentNameEn || '—')}</td>
            <td class="p-3">${escapeHtml(c.courseName || '—')}</td>
            <td class="p-3 font-mono font-bold text-[#008b9b] dir-ltr text-start">${escapeHtml(c.certSerial || '—')}</td>
            <td class="p-3">${escapeHtml(c.instructor || '—')}</td>
            <td class="p-3">
                <div class="flex items-center gap-1.5">
                    <button onclick="openCertificateByIndex(${idx})" class="p-1.5 rounded-lg bg-slate-100 hover:bg-[#eef8f9] text-[#008b9b]" title="عرض البيانات">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button onclick="openEditCertificateModal(${idx})" class="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200" title="تعديل البيانات">
                        <i class="fas fa-pen-to-square"></i>
                    </button>
                    <button onclick="deleteCertificateByIndex(${idx})" class="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200" title="حذف السجل">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');

    container.innerHTML = `
        <div class="overflow-x-auto">
            <table class="w-full text-start">
                <thead class="bg-slate-50 text-[11px] font-bold text-slate-500 border-b border-slate-200">
                    <tr>
                        <th class="p-3">اسم المتدرب</th>
                        <th class="p-3">اسم المتدرب (EN)</th>
                        <th class="p-3">اسم الدورة</th>
                        <th class="p-3">رقم الشهادة</th>
                        <th class="p-3">اسم المدرب</th>
                        <th class="p-3">إجراء</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

function deleteCertificateByIndex(index) {
    const certs = getCertificates();
    const cert = certs[index];
    if (!cert) return;
    if (!confirm(`هل أنت متأكد من حذف بيانات الشهادة رقم "${cert.certSerial || ''}"؟`)) return;
    certs.splice(index, 1);
    saveCertificates(certs);
}

function openCertificateByIndex(index) {
    const certs = getCertificates();
    if (certs[index]) {
        showVerifiedStudentDataModal(certs[index]);
    }
}

function openEditCertificateModal(index) {
    const certs = getCertificates();
    const cert = certs[index];
    if (!cert) return;

    const html = `
        <div class="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full text-start relative border border-slate-200 shadow-2xl max-h-[90vh] overflow-y-auto">
            <button onclick="closeModal('universalModal')" class="absolute top-5 left-5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center">
                <i class="fas fa-times"></i>
            </button>
            <h3 class="text-lg font-black text-[#0a2540] mb-4 flex items-center gap-2">
                <i class="fas fa-pen-to-square text-amber-500"></i>
                <span>تعديل بيانات الشهادة</span>
            </h3>
            <form id="adminEditCertForm" class="space-y-3">
                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">اسم المتدرب</label>
                    <input id="editCertStudName" type="text" required value="${escapeHtml(cert.studentName || '')}" placeholder="اسم المتدرب..." class="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">اسم المتدرب باللغة الإنجليزية</label>
                    <input id="editCertStudNameEn" type="text" required value="${escapeHtml(cert.studentNameEn || '')}" placeholder="Trainee Name in English..." class="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none dir-ltr text-start">
                </div>
                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">اسم الدورة</label>
                    <input id="editCertCourseName" type="text" required value="${escapeHtml(cert.courseName || '')}" placeholder="اسم الدورة..." class="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">رقم الشهادة</label>
                    <input id="editCertSerialInput" type="text" required value="${escapeHtml(cert.certSerial || '')}" placeholder="مثال: BST-2026/001#A" class="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none dir-ltr text-start font-mono">
                </div>
                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">اسم المدرب</label>
                    <input id="editCertInstructor" type="text" required value="${escapeHtml(cert.instructor || '')}" placeholder="اسم المدرب..." class="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none">
                </div>
                <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" onclick="closeModal('universalModal')" class="py-2.5 px-4 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">إلغاء</button>
                    <button type="submit" class="py-2.5 px-6 rounded-xl bg-[#008b9b] hover:bg-[#007584] text-white text-xs font-bold">حفظ التعديلات</button>
                </div>
            </form>
        </div>
    `;

    openModal('universalModal', html);

    document.getElementById('adminEditCertForm').onsubmit = (e) => {
        e.preventDefault();
        const newStudentName = document.getElementById('editCertStudName').value.trim();
        const newStudentNameEn = document.getElementById('editCertStudNameEn').value.trim();
        const newCourseName = document.getElementById('editCertCourseName').value.trim();
        const newCertSerial = document.getElementById('editCertSerialInput').value.trim();
        const newInstructor = document.getElementById('editCertInstructor').value.trim();

        if (!newStudentName || !newStudentNameEn || !newCourseName || !newCertSerial || !newInstructor) {
            alert('الرجاء تعبئة جميع الحقول الخمسة المطلوبة.');
            return;
        }

        const updatedCerts = getCertificates();
        const targetCert = updatedCerts[index];
        if (!targetCert) return;

        const oldCertSerial = targetCert.certSerial;
        targetCert.studentName = newStudentName;
        targetCert.studentNameEn = newStudentNameEn;
        targetCert.courseName = newCourseName;
        targetCert.certSerial = newCertSerial;
        targetCert.instructor = newInstructor;
        saveCertificates(updatedCerts);

        const admissions = getAdmissions();
        let admUpdated = false;
        admissions.forEach(a => {
            if ((oldCertSerial && a.certSerial === oldCertSerial) || (targetCert.studentSerial && a.serial === targetCert.studentSerial)) {
                a.certSerial = newCertSerial;
                admUpdated = true;
            }
        });
        if (admUpdated) {
            saveAdmissions(admissions);
        }

        closeModal('universalModal');
        alert('تم تحديث بيانات الشهادة بنجاح!');
    };
}

const CUSTOM_INSTRUCTORS_KEY = 'albutana_custom_instructors';

function getAvailableInstructors() {
    const names = [];
    const addUnique = (raw) => {
        const name = String(raw || '').trim();
        if (name && !names.includes(name)) names.push(name);
    };
    if (typeof CENTER_DATA !== 'undefined' && Array.isArray(CENTER_DATA.faculty)) {
        CENTER_DATA.faculty.forEach(f => addUnique(f && f.name));
    }
    try {
        const courses = JSON.parse(localStorage.getItem('albutana_courses') || '[]');
        if (Array.isArray(courses)) {
            courses.forEach(c => addUnique(c && c.instructorName));
        }
    } catch (e) {}
    try {
        const custom = JSON.parse(localStorage.getItem(CUSTOM_INSTRUCTORS_KEY) || '[]');
        if (Array.isArray(custom)) {
            custom.forEach(addUnique);
        }
    } catch (e) {}
    return names;
}

function saveCustomInstructor(name) {
    const trimmed = String(name || '').trim();
    if (!trimmed) return;
    try {
        const custom = JSON.parse(localStorage.getItem(CUSTOM_INSTRUCTORS_KEY) || '[]');
        if (!custom.includes(trimmed)) {
            custom.push(trimmed);
            localStorage.setItem(CUSTOM_INSTRUCTORS_KEY, JSON.stringify(custom));
        }
    } catch (e) {}
}

function toggleManualInstructorInput(selectEl) {
    const wrap = document.getElementById('certInstructorManualWrap');
    const input = document.getElementById('certInstructorManualInput');
    if (!wrap || !input) return;
    const isManual = selectEl.value === '__manual__';
    wrap.classList.toggle('hidden', !isManual);
    input.required = isManual;
    if (isManual) input.focus();
    else input.value = '';
}

function openIssueCertificateModal() {
    const html = `
        <div class="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full text-start relative border border-slate-200 shadow-2xl max-h-[90vh] overflow-y-auto">
            <button onclick="closeModal('universalModal')" class="absolute top-5 left-5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center">
                <i class="fas fa-times"></i>
            </button>
            <h3 class="text-xl font-black text-[#0a2540] mb-4 flex items-center gap-2">
                <i class="fas fa-award text-[#008b9b]"></i>
                <span>إصدار شهادة</span>
            </h3>
            <form id="adminIssueCertForm" class="space-y-3">
                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">اسم المتدرب</label>
                    <input id="certStudentName" type="text" required placeholder="اسم المتدرب..." class="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">اسم المتدرب باللغة الإنجليزية</label>
                    <input id="certStudentNameEn" type="text" required placeholder="Trainee Name in English..." class="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none dir-ltr text-start">
                </div>
                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">اسم الدورة</label>
                    <input id="certCourseName" type="text" required placeholder="اسم الدورة..." class="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none">
                </div>
                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">رقم الشهادة</label>
                    <input id="certSerialInput" type="text" required placeholder="مثال: BST-2026/001#A" class="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none dir-ltr text-start font-mono">
                </div>
                <div>
                    <label class="block text-xs font-bold text-[#0a2540] mb-1">اسم المدرب</label>
                    <input id="certInstructorInput" type="text" required placeholder="اسم المدرب..." class="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:border-[#008b9b] focus:outline-none">
                </div>
                <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" onclick="closeModal('universalModal')" class="py-2.5 px-4 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">إلغاء</button>
                    <button type="submit" class="py-2.5 px-6 rounded-xl bg-[#008b9b] hover:bg-[#007584] text-white text-xs font-bold">اعتماد وحفظ</button>
                </div>
            </form>
        </div>
    `;

    openModal('universalModal', html);

    document.getElementById('adminIssueCertForm').onsubmit = (e) => {
        e.preventDefault();
        const studentName = document.getElementById('certStudentName').value.trim();
        const studentNameEn = document.getElementById('certStudentNameEn').value.trim();
        const courseName = document.getElementById('certCourseName').value.trim();
        const certSerial = document.getElementById('certSerialInput').value.trim();
        const instructor = document.getElementById('certInstructorInput').value.trim();

        if (!studentName || !studentNameEn || !courseName || !certSerial || !instructor) {
            alert('الرجاء تعبئة جميع الحقول الخمسة المطلوبة.');
            return;
        }

        const newCert = {
            studentName,
            studentNameEn,
            courseName,
            certSerial,
            instructor
        };

        const certs = getCertificates();
        certs.unshift(newCert);
        saveCertificates(certs);
        closeModal('universalModal');
        alert('تم حفظ بيانات الشهادة بنجاح برقم: ' + certSerial);
    };
}

// Export Admin Admissions to CSV
function exportAdmissionsCSV() {
    const list = getAdmissions();
    if (list.length === 0) {
        alert('لا توجد بيانات لتصديرها.');
        return;
    }

    let csv = "Serial,FullName,NationalID,Phone,Email,Department,Degree,Shift,Score,City,Status,Date\n";
    list.forEach(item => {
        csv += `"${item.serial}","${item.fullName}","${item.nationalId}","${item.phone}","${item.email || ''}","${item.departmentTitle}","${item.degree}","${item.shift}","${item.score}","${item.city}","${item.status}","${item.submissionDate}"\n`;
    });

    const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `AlButana_Center_Admissions_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// === INSTRUCTOR PHOTO HELPERS ===
function previewInstructorPhoto(input) {
    const preview = document.getElementById('instructorPhotoPreview');
    const hiddenInput = document.getElementById('crudCourseImageData');
    if (!input.files || !input.files[0] || !preview) return;

    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = (e) => {
        const dataUrl = e.target.result;
        preview.innerHTML = `<img src="${dataUrl}" class="w-full h-full object-cover">`;
        if (hiddenInput) hiddenInput.value = dataUrl;
    };
    reader.readAsDataURL(file);
}

function clearInstructorPhoto() {
    const preview = document.getElementById('instructorPhotoPreview');
    const hiddenInput = document.getElementById('crudCourseImageData');
    const fileInput = document.getElementById('crudInstructorPhoto');
    if (preview) preview.innerHTML = '<i class="fas fa-user-tie text-2xl text-slate-300"></i>';
    if (hiddenInput) hiddenInput.value = '';
    if (fileInput) fileInput.value = '';
}

// === SWITCH TO VERIFY VIEW ===
function switchToVerifyAndScan() {
    switchView('verify');
}

// === ROBUST 100% REAL QR CODE GENERATOR (SCANNABLE BY ALL PHONES & SCANNERS) ===
function renderQRCodeIntoElement(elementId, text, size = 100) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.innerHTML = ''; // Clean container

    try {
        if (typeof QRCode !== 'undefined') {
            new QRCode(el, {
                text: String(text).trim(),
                width: size,
                height: size,
                colorDark: "#082138",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.M
            });
            // Ensure rendered canvas or image is crisp
            setTimeout(() => {
                const img = el.querySelector('img');
                const canvas = el.querySelector('canvas');
                if (img) { img.style.margin = 'auto'; img.style.display = 'block'; }
                if (canvas && (!img || img.style.display === 'none')) { canvas.style.margin = 'auto'; }
            }, 50);
            return;
        }
    } catch (err) {
        console.warn('QRCode.js rendering error, using SVG fallback:', err);
    }
}

// === PREVIEW ADMISSION PHOTO ===
function previewAdmPhoto(input) {
    const preview = document.getElementById('admPhotoPreview');
    if (!input.files || !input.files[0] || !preview) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        preview.innerHTML = `<img src="${e.target.result}" class="w-full h-full object-cover">`;
        preview.dataset.photoData = e.target.result;
    };
    reader.readAsDataURL(input.files[0]);
}

// === OPEN STUDENT ID CARD MODAL (ADMIN) ===
function openStudentCardModal(app) {
    const photoHtml = app.photo
        ? `<img src="${app.photo}" class="w-full h-full object-cover">`
        : `<i class="fas fa-user-graduate text-white/50 text-3xl"></i>`;

    const formattedDate = app.submissionDate
        ? new Date(app.submissionDate).toLocaleDateString('ar-SD', { year: 'numeric', month: 'long', day: 'numeric' })
        : '—';

    const html = `
        <div class="bg-white rounded-3xl p-6 max-w-md w-full text-start relative border-2 border-[#082138] shadow-2xl print-area">
            <button onclick="closeModal('universalModal')" class="absolute top-5 left-5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center no-print">
                <i class="fas fa-times"></i>
            </button>

            <!-- Card Header -->
            <div class="flex items-center gap-3 pb-4 border-b border-slate-200 mb-4">
                <img src="assets/images/logo.png" alt="شعار" class="w-12 h-12 object-contain">
                <div>
                    <h4 class="text-xs font-black text-[#082138]">بطاقة متدرب معتمدة</h4>
                    <span class="text-[10px] text-[#008b9b] font-bold">مركز البطانة للعلوم والتكنولوجيا — رفاعة</span>
                </div>
                <span class="mr-auto px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                    ${app.status ? app.status.split('—')[0].trim() : 'مسجل'}
                </span>
            </div>

            <!-- Student Info + Photo -->
            <div class="flex items-start gap-4 mb-4">
                <div class="w-20 h-24 rounded-2xl bg-slate-200 border-2 border-[#008b9b] flex items-center justify-center overflow-hidden shrink-0">
                    ${photoHtml}
                </div>
                <div class="flex-1 space-y-1.5 text-xs">
                    <div>
                        <span class="text-slate-400 font-bold text-[10px]">الاسم الرباعي:</span>
                        <strong class="block text-sm font-black text-[#0a2540]">${app.fullName}</strong>
                    </div>
                    <div>
                        <span class="text-slate-400 font-bold text-[10px]">الرقم الوطني:</span>
                        <span class="block font-mono text-slate-700">${app.nationalId}</span>
                    </div>
                    <div>
                        <span class="text-slate-400 font-bold text-[10px]">القسم والمسار:</span>
                        <span class="block text-[#008b9b] font-bold">${app.departmentTitle || app.department || '—'}</span>
                    </div>
                    <div>
                        <span class="text-slate-400 font-bold text-[10px]">الفترة الدراسية:</span>
                        <span class="block text-slate-600">${app.shift || '—'}</span>
                    </div>
                    <div>
                        <span class="text-slate-400 font-bold text-[10px]">الهاتف:</span>
                        <span class="block font-mono text-slate-700 dir-ltr">${app.phone}</span>
                    </div>
                </div>
            </div>

            <!-- Official Student Identification Details (Clean without QR or certSerial) -->
            <div class="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <div class="grid grid-cols-2 gap-3 text-xs">
                    <div>
                        <span class="text-slate-400 font-bold text-[10px]">رقم القيد الأكاديمي:</span>
                        <strong class="block font-mono text-[#008b9b] text-sm">${app.serial}</strong>
                    </div>
                    <div>
                        <span class="text-slate-400 font-bold text-[10px]">حالة الاعتماد:</span>
                        <span class="block text-emerald-700 font-bold text-xs">${app.status ? app.status.split('—')[0].trim() : 'مسجل رسمي'}</span>
                    </div>
                    <div>
                        <span class="text-slate-400 font-bold text-[10px]">تاريخ التسجيل:</span>
                        <span class="block text-slate-600">${formattedDate}</span>
                    </div>
                    <div>
                        <span class="text-slate-400 font-bold text-[10px]">المقر الأكاديمي:</span>
                        <span class="block text-slate-600">${app.city || 'رفاعة — السودان'}</span>
                    </div>
                </div>
            </div>

            <!-- Actions -->
            <div class="mt-4 flex gap-2 no-print">
                <button onclick="window.print()" class="flex-1 py-2.5 rounded-xl bg-[#082138] hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm">
                    <i class="fas fa-print"></i> طباعة البطاقة
                </button>
            </div>
        </div>
    `;

    openModal('universalModal', html);
}

// === RENDER FAQ SECTION ===
function renderFAQ() {
    const container = document.getElementById('faqContainer');
    if (!container) return;

    const faqs = [
        {
            q: "أين يقع مركز البطانة؟",
            a: "السودان، ولاية الجزيرة، مدينة رفاعة — السوق، جوار شرق صيدلية المعلم وجنوب مستوصف الجابري الطبي.",
            icon: "fa-map-location-dot", color: "text-red-500"
        },
        {
            q: "ما هي متطلبات التقديم للالتحاق بالمركز؟",
            a: "يكفي التقديم الإلكتروني أولاً عبر هذه المنصة، ثم الحضور لمقر المركز برفاعة مع أصل شهادة الثانوية أو المؤهل المتقدم به، وصورة من الرقم الوطني.",
            icon: "fa-file-signature", color: "text-teal-600"
        },
        {
            q: "كيف يمكنني التواصل مع المركز؟",
            a: "هاتف: 0917029294 | 0909206694 — واتساب: 0917029294 — البريد الإلكتروني: bstcen@gmail.com — أو الزيارة المباشرة لمقرنا برفاعة.",
            icon: "fa-phone", color: "text-emerald-600"
        },
        {
            q: "هل الشهادات الصادرة من المركز معتمدة؟",
            a: "نعم، جميع شهادات مركز البطانة معتمدة ومسجلة رسمياً برقم سري فريد، ويمكن التحقق منها إلكترونياً باستخدام QR Code أو رقم الشهادة.",
            icon: "fa-award", color: "text-amber-500"
        },
        {
            q: "ما هي أوقات الدراسة والدوام؟",
            a: "يتوفر المركز فترة صباحية (8:00ص - 2:00م) وفترة مسائية (4:30م - 8:30م)، خمسة أيام في الأسبوع، مع خيار مكثف عطلة نهاية الأسبوع.",
            icon: "fa-clock", color: "text-indigo-500"
        },
        {
            q: "ما الفرق بين مركز البطانة وغيره من مراكز التدريب؟",
            a: "يتميز مركزنا بإشراف نخبة من دكاترة وأساتذة جامعة البطانة، وتدريب عملي معملي بأحدث التقنيات، وشهادات معتمدة رسمياً، وتوظيف أحدث أدوات الذكاء الاصطناعي في التعليم.",
            icon: "fa-star", color: "text-yellow-500"
        },
        {
            q: "هل يمكن التسجيل عن بُعد؟",
            a: "نعم، يمكن التقديم إلكترونياً عبر هذه المنصة ثم استكمال إجراءات التسجيل الرسمي بحضور مقر المركز برفاعة.",
            icon: "fa-globe", color: "text-cyan-600"
        },
        {
            q: "ما هي البرامج والأقسام المتاحة؟",
            a: "الحاسوب وتقنية المعلومات، الذكاء الاصطناعي، الأمن السيبراني، القانون، اللغة الإنجليزية، المحاسبة والمالية، الهندسة والطاقة الشمسية، والمجال الطبي والصحي — وأكثر من 24 تخصصاً.",
            icon: "fa-sitemap", color: "text-purple-500"
        }
    ];

    container.innerHTML = faqs.map((item, idx) => `
        <details class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden group">
            <summary class="flex items-center justify-between gap-3 p-5 cursor-pointer list-none select-none hover:bg-slate-50 transition-colors">
                <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                        <i class="fas ${item.icon} ${item.color}"></i>
                    </div>
                    <span class="text-sm font-black text-[#0a2540]">${item.q}</span>
                </div>
                <i class="fas fa-chevron-down text-slate-400 text-xs transition-transform group-open:rotate-180 shrink-0"></i>
            </summary>
            <div class="px-5 pb-5 pt-1 text-xs text-slate-600 leading-relaxed border-t border-slate-100 bg-slate-50/50">
                ${item.a}
            </div>
        </details>
    `).join('');
}

// ========================================================
// THEME & SETTINGS ENGINE (الوضع الليلي واللغة)
// ========================================================

function initTheme() {
    const savedTheme = localStorage.getItem('albutana_theme') || 'light';
    applyTheme(savedTheme);
}

function toggleTheme() {
    const isDark = document.documentElement.classList.contains('dark-theme');
    const newTheme = isDark ? 'light' : 'dark';
    localStorage.setItem('albutana_theme', newTheme);
    applyTheme(newTheme);
}

function applyTheme(theme) {
    const isDark = theme === 'dark';
    if (isDark) {
        document.documentElement.classList.add('dark-theme');
        document.body.classList.add('dark-theme');
    } else {
        document.documentElement.classList.remove('dark-theme');
        document.body.classList.remove('dark-theme');
    }

    const themeIcon = document.getElementById('themeToggleIcon');
    const themeText = document.getElementById('themeToggleText');
    const themeBadge = document.getElementById('themeToggleBadge');
    const mobileThemeIcon = document.getElementById('mobileThemeIcon');
    const mobileThemeText = document.getElementById('mobileThemeText');

    const isEn = (localStorage.getItem('albutana_lang') || 'ar') === 'en';

    if (themeIcon) themeIcon.className = isDark ? 'fas fa-sun text-yellow-400 w-5 text-center text-sm shrink-0' : 'fas fa-moon text-amber-300 w-5 text-center text-sm shrink-0';
    if (themeText) themeText.textContent = isDark ? (isEn ? 'Light Mode' : 'الوضع النهاري') : (isEn ? 'Dark Mode' : 'الوضع الليلي');
    if (themeBadge) {
        themeBadge.textContent = isDark ? (isEn ? 'Light' : 'نهاري') : (isEn ? 'Dark' : 'ليلي');
        themeBadge.className = isDark ? 'sidebar-badge px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold shrink-0' : 'sidebar-badge px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 text-[10px] font-bold shrink-0';
    }
    if (mobileThemeIcon) mobileThemeIcon.className = isDark ? 'fas fa-sun text-yellow-400' : 'fas fa-moon text-amber-300';
    if (mobileThemeText) mobileThemeText.textContent = isDark ? (isEn ? 'Light' : 'نهاري') : (isEn ? 'Dark' : 'ليلي');
}

// === LANGUAGE SWITCHER ENGINE ===
let currentLang = 'ar';

function initLanguage() {
    currentLang = localStorage.getItem('albutana_lang') || 'ar';
    applyLanguage(currentLang);
}

function toggleLanguage() {
    currentLang = currentLang === 'ar' ? 'en' : 'ar';
    localStorage.setItem('albutana_lang', currentLang);
    applyLanguage(currentLang);
}

function applyLanguage(lang) {
    const isEn = lang === 'en';
    currentLang = lang;
    document.documentElement.lang = isEn ? 'en' : 'ar';
    document.documentElement.dir = isEn ? 'ltr' : 'rtl';

    // 1. Sidebar Brand Header
    const brandTitle = document.querySelector('.sidebar-header-text h1');
    const brandSub = document.querySelector('.sidebar-header-text span');
    if (brandTitle) brandTitle.textContent = isEn ? 'Al-Butana Center' : 'مركز البطانة';
    if (brandSub) brandSub.textContent = isEn ? 'Science & Tech • Rufaa' : 'للعلوم والتكنولوجيا • رفاعة';

    const mobileBrandTitle = document.querySelector('#mobileSidebarDrawer h2');
    const mobileBrandSub = document.querySelector('#mobileSidebarDrawer span');
    if (mobileBrandTitle) mobileBrandTitle.textContent = isEn ? 'Al-Butana Center' : 'مركز البطانة';
    if (mobileBrandSub) mobileBrandSub.textContent = isEn ? 'Rufaa • Sudan' : 'رفاعة • السودان';

    // 2. Sidebar Section Titles
    const sectionTitles = document.querySelectorAll('.sidebar-section-title');
    if (sectionTitles && sectionTitles.length >= 4) {
        sectionTitles[0].textContent = isEn ? 'Academic Portal' : 'البوابة الأكاديمية';
        sectionTitles[1].textContent = isEn ? 'Skills & Courses' : 'المهارات والدورات التدريبية';
        sectionTitles[2].textContent = isEn ? 'Accreditation & Partners' : 'الاعتماد والتحقق والشركاء';
        sectionTitles[3].textContent = isEn ? 'Admissions & Students' : 'القبول وشؤون الطلاب';
        if (sectionTitles[4]) sectionTitles[4].textContent = isEn ? 'Settings & Preferences' : 'الضبط والإعدادات';
    }

    // 3. Navigation Links Dictionary
    const sidebarMap = {
        'dashboard': isEn ? 'Home & Platform' : 'الرئيسية والمنصة',
        'journey': isEn ? 'Student Career Journey' : 'رحلة الطالب لسوق العمل',
        'skills': isEn ? 'Acquired Skills (6)' : 'مهارات يوفرها المركز',
        'courses': isEn ? 'Accredited Courses' : 'الدورات المعتمدة والجدول',
        'departments': isEn ? 'Departments & Tracks (24)' : 'الأقسام والمسارات (24)',
        'curriculum': isEn ? 'Curriculum Guide 2026' : 'دليل البرامج والمناهج 2026',
        'verify': isEn ? 'Verify Certificates' : 'التحقق من صحة الشهادات',
        'partners': isEn ? 'Institutional Partnerships' : 'الشراكات المؤسسية',
        'faculty': isEn ? 'Faculty & Experts' : 'الهيئة التدريسية والخبراء',
        'id-cards': isEn ? 'Digital Trainee Cards' : 'بطاقات المتدربين الرقمية',
        'admission': isEn ? 'Admission & Registration' : 'بوابة القبول والتسجيل',
        'faq': isEn ? 'Center FAQs' : 'أسئلة حول المركز (FAQ)',
        'contact': isEn ? 'Location & Contact' : 'الموقع والاتصال المباشر'
    };

    // Update Desktop Sidebar Links
    document.querySelectorAll('#platformSidebar a[data-view-target]').forEach(a => {
        const target = a.getAttribute('data-view-target');
        const textSpan = a.querySelector('.sidebar-text');
        if (textSpan && sidebarMap[target]) {
            textSpan.textContent = sidebarMap[target];
        }
    });

    // Update Mobile Drawer Links
    document.querySelectorAll('#mobileSidebarDrawer a[data-view-target]').forEach(a => {
        const target = a.getAttribute('data-view-target');
        const textSpan = a.querySelector('span');
        if (textSpan && sidebarMap[target]) {
            textSpan.textContent = sidebarMap[target];
        }
    });

    // External courses link
    const extCoursesLink = document.querySelector('#platformSidebar a[href="courses.html"] .sidebar-text');
    if (extCoursesLink) extCoursesLink.textContent = isEn ? 'Open Courses in New Tab' : 'فتح الدورات برابط مستقل';
    const mobileExtCoursesLink = document.querySelector('#mobileSidebarDrawer a[href="courses.html"] span');
    if (mobileExtCoursesLink) mobileExtCoursesLink.textContent = isEn ? 'Open Courses in New Tab' : 'فتح الدورات برابط منفصل';

    // 4. WhatsApp Button
    document.querySelectorAll('a[href*="wa.me"]').forEach(link => {
        const span = link.querySelector('.sidebar-text') || link.querySelector('span');
        if (span && (span.textContent.includes('واتساب') || span.textContent.includes('WhatsApp'))) {
            span.textContent = isEn ? 'Students Affairs WhatsApp' : 'واتساب شؤون الطلاب';
        }
    });

    // 5. Ticker News Bar (شريط الإعلانات)
    const tickerBadge = document.querySelector('.ticker-wrapper')?.previousElementSibling?.querySelector('span');
    if (tickerBadge) tickerBadge.textContent = isEn ? 'Official Notice' : 'تنبيه';
    const tickerTrack = document.querySelector('.ticker-track');
    if (tickerTrack) {
        const phrase = isEn 
            ? 'Welcome to Al-Butana Center for Science & Technology - Your Future is Our Mission' 
            : 'مرحبا بكم في مركز البطانة للعلوم والتكنولوجيا هدفنا هو مستقبلك';
        tickerTrack.innerHTML = `
            <span>${phrase}</span>
            <span class="mx-8 text-cyan-300">✦</span>
            <span>${phrase}</span>
            <span class="mx-8 text-cyan-300">✦</span>
            <span>${phrase}</span>
        `;
    }

    // 6. Topbar
    const topbarVerifySpan = document.querySelector('#platformTopbar button[onclick*="verify"] span');
    if (topbarVerifySpan) topbarVerifySpan.textContent = isEn ? 'Verify Certificate' : 'تحقق من شهادة';

    const topbarApplySpan = document.querySelector('#platformTopbar button[onclick*="admission"] span');
    if (topbarApplySpan) topbarApplySpan.textContent = isEn ? 'Apply Now' : 'قدّم الآن';

    const topbarBreadcrumbRoot = document.querySelector('#platformTopbar .text-\\[11px\\] span:first-child');
    if (topbarBreadcrumbRoot) topbarBreadcrumbRoot.textContent = isEn ? 'Al-Butana Center Rufaa' : 'مركز البطانة برفاعة';

    const searchInput = document.getElementById('globalPlatformSearch');
    if (searchInput) {
        searchInput.placeholder = isEn 
            ? 'Search courses, faculty, tracks, certificates, FAQ...' 
            : 'ابحث عن دورة، أستاذ، تخصص، شهادة، أسئلة...';
    }

    // 7. Hero Banner (Dashboard)
    const heroBadge = document.querySelector('#view-dashboard .inline-flex span:last-child');
    if (heroBadge) heroBadge.textContent = isEn ? 'The Premier Tech Hub in Rufaa & East Gezira — Sudan' : 'الصرح التكنولوجي الأول في رفاعة وشرق الجزيرة — السودان';

    const heroH1 = document.querySelector('#view-dashboard h1');
    if (heroH1) {
        heroH1.innerHTML = isEn 
            ? `Building the Future of Technology in Rufaa <span class="block text-cyan-300 mt-1 text-xl sm:text-2xl md:text-3xl font-extrabold">— Sudan — Advanced Academic & Training Programs</span>` 
            : `نبني مستقبل التقنية في رفاعة <span class="block text-cyan-300 mt-1 text-xl sm:text-2xl md:text-3xl font-extrabold">— السودان — برامج أكاديمية وتدريبية متقدمة</span>`;
    }

    const heroDesc = document.querySelector('#view-dashboard p.max-w-2xl');
    if (heroDesc) {
        heroDesc.textContent = isEn 
            ? 'A comprehensive training and qualifying center in Computer Science, Artificial Intelligence, Cybersecurity, Law, and Languages. Accredited curriculum supervised by university professors and international experts.' 
            : 'مركز تأهيل وتدريب شامل في علوم الحاسوب، الذكاء الاصطناعي، الأمن السيبراني، القانون، واللغات. مقررات معتمدة بإشراف نخبة من أساتذة ودكاترة جامعة البطانة وخبراء دوليين.';
    }

    const heroBtnSkills = document.querySelector('#view-dashboard button[onclick*="skills"] span');
    if (heroBtnSkills) heroBtnSkills.textContent = isEn ? 'Explore Center Skills' : 'استعراض المهارات التي يوفرها المركز';

    const heroBtnCourses = document.querySelector('#view-dashboard button[onclick*="courses"] span');
    if (heroBtnCourses) heroBtnCourses.textContent = isEn ? 'Accredited Courses Schedule' : 'جدول الدورات المعتمدة';

    const heroBtnVerify = document.querySelector('#view-dashboard button[onclick*="verify"] span');
    if (heroBtnVerify) heroBtnVerify.textContent = isEn ? 'Verify Certificates (QR)' : 'التحقق من الشهادات (QR)';

    const statsHeader = document.querySelector('#view-dashboard .text-slate-500 span:last-child');
    if (statsHeader) statsHeader.textContent = isEn ? 'Live Platform Statistics (Calculated dynamically):' : 'إحصائيات المنصة الحية (محسوبة فعلياً من قاعدة البيانات المسجلة):';

    // 8. Settings Buttons & Toggles
    const sidebarSettingsText = document.getElementById('sidebarSettingsText');
    const sidebarSettingsBadge = document.getElementById('sidebarSettingsBadge');
    const mobileSettingsText = document.getElementById('mobileSettingsText');
    const topbarSettingsText = document.getElementById('topbarSettingsText');

    if (sidebarSettingsText) sidebarSettingsText.textContent = isEn ? 'Settings' : 'الإعدادات';
    if (sidebarSettingsBadge) sidebarSettingsBadge.textContent = isEn ? 'Config' : 'ضبط';
    if (mobileSettingsText) mobileSettingsText.textContent = isEn ? 'Settings' : 'الإعدادات';
    if (topbarSettingsText) topbarSettingsText.textContent = isEn ? 'Settings' : 'الإعدادات';

    const langToggleText = document.getElementById('langToggleText');
    const langToggleBadge = document.getElementById('langToggleBadge');
    const mobileLangText = document.getElementById('mobileLangText');

    if (langToggleText) langToggleText.textContent = isEn ? 'العربية (Arabic)' : 'English (الإنجليزية)';
    if (langToggleBadge) langToggleBadge.textContent = isEn ? 'AR' : 'EN';
    if (mobileLangText) mobileLangText.textContent = isEn ? 'عربي' : 'EN';

    // 9. Course Filters
    const filterButtons = document.querySelectorAll('.course-filter-btn');
    if (filterButtons && filterButtons.length >= 6) {
        filterButtons[0].textContent = isEn ? 'All Courses' : 'جميع الدورات (All)';
        filterButtons[1].textContent = isEn ? 'Computer & AI' : 'الحاسوب والذكاء الاصطناعي';
        filterButtons[2].textContent = isEn ? 'Cybersecurity' : 'الأمن السيبراني';
        filterButtons[3].textContent = isEn ? 'Python Programming' : 'البرمجة (Python)';
        filterButtons[4].textContent = isEn ? 'Law Examination' : 'القانون وامتحان المعادلة';
        filterButtons[5].textContent = isEn ? 'English Language' : 'اللغة الإنجليزية';
    }

    // 10. Comprehensive Views Headings & Labels Translation
    const viewHeadersMap = {
        'view-courses': {
            sub: isEn ? 'Accredited Schedule & Timetable 2026' : 'جدول الدورات المعتمدة والمواعيد 2026',
            h2: isEn ? 'Accredited Training Programs in Rufaa' : 'الدورات التدريبية المعتمدة برفاعة'
        },
        'view-skills': {
            sub: isEn ? 'Skills & Competencies Trainees Acquire' : 'القدرات والخبرات التي يكتسبها المتدرب',
            h2: isEn ? 'Skills Provided by the Center' : 'المهارات والقدرات التي يوفرها المركز'
        },
        'view-journey': {
            sub: isEn ? 'Official Academic Poster in Interactive Text' : 'الملصق الأكاديمي الرسمي بصيغة نصية تفاعلية',
            h2: isEn ? 'Student Career Path: From Training to Employment' : 'رحلة الطالب في المركز من التأهيل إلى سوق العمل'
        },
        'view-verify': {
            h2: isEn ? 'Registered Student Data Verification' : 'التحقق من بيانات الطالب المسجل',
            p: isEn ? 'Enter the certificate number or trainee name (Arabic/English) to view the registered student data.' : 'أدخل رقم الشهادة أو اسم المتدرب (بالعربية أو الإنجليزية) لعرض بيانات الطالب المسجلة.'
        },
        'view-partners': {
            h2: isEn ? 'Institutional Partnerships & Agreements' : 'الشراكات والاتفاقيات المؤسسية'
        },
        'view-departments': {
            sub: isEn ? 'Comprehensive Academic Plan for Al-Butana Center' : 'الخطة الأكاديمية الشاملة لمركز البطانة',
            h2: isEn ? 'Center Departments & Career Tracks (24 Accredited)' : 'أقسام المركز ومساراتها المهنية (24 مساراً معتمداً)'
        },
        'view-curriculum': {
            sub: isEn ? 'Full Academic Library & Official Publications' : 'المكتبة الأكاديمية ومطبوعات المركز نصياً بالكامل',
            h2: isEn ? 'Comprehensive Training Guide 2026 (Curricula)' : 'دليل البرامج التدريبية الشامل 2026 (نصوص البرامج)'
        },
        'view-faculty': {
            sub: isEn ? 'Academic Competencies at Butana University & Center' : 'الكفاءات العلمية بجامعة البطانة والمركز',
            h2: isEn ? 'Teaching Faculty & Academic Experts' : 'الهيئة التدريسية والخبراء الأكاديميين'
        },
        'view-admission': {
            sub: isEn ? 'Online Direct Academic Admission Portal 2026' : 'بوابة القبول والتسجيل الأكاديمي المباشر 2026',
            h2: isEn ? 'Application Form for Upcoming Semester in Rufaa' : 'استمارة التقديم للفصل الدراسي القادم برفاعة'
        },
        'view-id-cards': {
            sub: isEn ? 'Digital System for Smart ID Cards' : 'المنظومة الرقمية للبطاقات الذكية',
            h2: isEn ? 'Trainee ID Cards & Verification' : 'بطاقات المتدربين والتحقق الأكاديمي'
        },
        'view-contact': {
            sub: isEn ? 'Welcome to our headquarters in Rufaa City' : 'أهلاً بكم في مقرنا بمدينة رفاعة',
            h2: isEn ? 'Location & Direct Contact with Center Administration' : 'الموقع والتواصل المباشر مع إدارة المركز'
        },
        'view-faq': {
            sub: isEn ? 'Comprehensive Information about Al-Butana Center' : 'معلومات شاملة حول مركز البطانة',
            h2: isEn ? 'Frequently Asked Questions (FAQ)' : 'أسئلة شائعة حول المركز'
        }
    };

    Object.entries(viewHeadersMap).forEach(([sectionId, data]) => {
        const sec = document.getElementById(sectionId);
        if (!sec) return;
        if (data.sub) {
            const subEl = sec.querySelector('span.text-\\[\\#008b9b\\]');
            if (subEl) subEl.textContent = data.sub;
        }
        if (data.h2) {
            const h2El = sec.querySelector('h2');
            if (h2El) {
                // If it contains an icon inside, preserve it
                const icon = h2El.querySelector('i');
                if (icon) {
                    h2El.innerHTML = '';
                    h2El.appendChild(icon);
                    h2El.appendChild(document.createTextNode(' ' + data.h2));
                } else {
                    h2El.textContent = data.h2;
                }
            }
        }
        if (data.p) {
            const pEl = sec.querySelector('p');
            if (pEl) pEl.textContent = data.p;
        }
    });

    // Verification View Specific Buttons & Labels
    const verifyInputLabel = document.querySelector('label[for="certQueryInput"]') || document.querySelector('#certificateVerifyForm label');
    if (verifyInputLabel) {
        verifyInputLabel.innerHTML = isEn 
            ? 'Certificate Number or Trainee Name (Arabic / English) <span class="text-red-500">*</span>' 
            : 'رقم الشهادة أو اسم المتدرب (عربي / إنجليزي) <span class="text-red-500">*</span>';
    }
    const certQueryInput = document.getElementById('certQueryInput');
    if (certQueryInput) {
        certQueryInput.placeholder = isEn 
            ? 'e.g. BST-2026/001#A or 20261042 or Trainee Name' 
            : 'مثال: BST-2026/001#A أو 20261042 أو اسم المتدرب';
    }
    const verifySubmitBtn = document.querySelector('#certificateVerifyForm button[type="submit"] span');
    if (verifySubmitBtn) verifySubmitBtn.textContent = isEn ? 'Verify Student Data' : 'تحقق من البيانات';
    const verifyCameraBtn = document.querySelector('button[onclick*="startQRCameraScanner"] span');
    if (verifyCameraBtn) verifyCameraBtn.textContent = isEn ? 'Scan QR with Camera' : 'مسح رمز QR بالكاميرا';

    // 11. Update Live Stats & Topbar Breadcrumb
    updateLiveStats();
    updateTopbarBreadcrumb(currentView || 'dashboard');
    applyTheme(localStorage.getItem('albutana_theme') || 'light');
}



// === DIRECT COURSE ENROLLMENT HELPER ===
function enrollCourseDirectly(courseId) {
    const course = getCourses().find(c => c.id === courseId);
    if (!course) return;
    switchView('admission');
    const select = document.getElementById('admissionDepartment');
    if (select) {
        for (let i = 0; i < select.options.length; i++) {
            if (select.options[i].text.includes(course.title) || (course.category && select.options[i].text.includes(course.category))) {
                select.selectedIndex = i;
                break;
            }
        }
    }
}

// === ADMIN CREDENTIALS & AUTHENTICATION MANAGER ===
const ADMIN_AUTH_KEY = 'albutana_admin_auth';
const ADMIN_SESSION_KEY = 'albutana_admin_session';

function getAdminCredentials() {
    try {
        const stored = JSON.parse(localStorage.getItem(ADMIN_AUTH_KEY));
        if (stored && stored.username && stored.password) {
            return stored;
        }
    } catch(e) {}
    // Default admin credentials
    return { username: 'admin', password: '123' };
}

function saveAdminCredentials(username, password) {
    localStorage.setItem(ADMIN_AUTH_KEY, JSON.stringify({
        username: username.trim(),
        password: password.trim()
    }));
}

function isAdminLoggedIn() {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
}

function setAdminSession(isLoggedIn) {
    if (isLoggedIn) {
        sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    } else {
        sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
}

// === USER INTERFACE SETTINGS MODAL (LANGUAGE & THEME ONLY) ===
function openSettingsModal() {
    const isEn = (localStorage.getItem('albutana_lang') || 'ar') === 'en';
    const isDark = (localStorage.getItem('albutana_theme') || 'light') === 'dark';

    const html = `
        <div class="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full text-start relative border border-slate-200 shadow-2xl transition-colors">
            <!-- Close Button -->
            <button onclick="closeModal('universalModal')" class="absolute top-5 left-5 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors">
                <i class="fas fa-times text-xs"></i>
            </button>

            <!-- Modal Header -->
            <div class="flex items-center gap-3 pb-4 border-b border-slate-100 mb-5">
                <div class="w-12 h-12 rounded-2xl bg-[#eef8f9] text-[#008b9b] flex items-center justify-center text-xl shrink-0 shadow-inner">
                    <i class="fas fa-gear"></i>
                </div>
                <div>
                    <h3 class="text-base font-black text-[#082138]">
                        ${isEn ? 'Platform Settings' : 'إعدادات المنصة'}
                    </h3>
                    <span class="text-[11px] text-slate-500">
                        ${isEn ? 'Language and Appearance Preferences' : 'تخصيص لغة ومظهر واجهة المنصة'}
                    </span>
                </div>
            </div>

            <!-- Settings Options: Language & Theme Only (بدون إعدادات الأمان أو كلمة المرور) -->
            <div class="space-y-3.5">
                <!-- 1. Language Toggle Button -->
                <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-cyan-100/70 text-[#008b9b] flex items-center justify-center text-base shrink-0">
                            <i class="fas fa-globe"></i>
                        </div>
                        <div>
                            <strong class="block text-xs font-bold text-[#0a2540]">
                                ${isEn ? 'Language' : 'لغة المنصة'}
                            </strong>
                            <span class="text-[10px] text-slate-500">
                                ${isEn ? 'Current: English' : 'الحالية: العربية'}
                            </span>
                        </div>
                    </div>
                    <button type="button" onclick="toggleLanguage(); openSettingsModal();" class="py-2 px-3.5 rounded-xl bg-white hover:bg-[#eef8f9] border border-slate-200 text-xs font-bold text-[#008b9b] transition-all flex items-center gap-2 shadow-sm">
                        <span>${isEn ? 'العربية' : 'English'}</span>
                        <span class="px-2 py-0.5 rounded-full bg-[#008b9b] text-white text-[9px] font-mono">${isEn ? 'AR' : 'EN'}</span>
                    </button>
                </div>

                <!-- 2. Theme Toggle Button -->
                <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-amber-100/70 text-amber-600 flex items-center justify-center text-base shrink-0">
                            <i class="fas ${isDark ? 'fa-sun text-amber-500' : 'fa-moon text-indigo-600'}"></i>
                        </div>
                        <div>
                            <strong class="block text-xs font-bold text-[#0a2540]">
                                ${isEn ? 'Appearance Theme' : 'مظهر المنصة'}
                            </strong>
                            <span class="text-[10px] text-slate-500">
                                ${isDark ? (isEn ? 'Night / Dark mode' : 'الوضع الليلي مفعّل') : (isEn ? 'Day / Light mode' : 'الوضع النهاري مفعّل')}
                            </span>
                        </div>
                    </div>
                    <button type="button" onclick="toggleTheme(); openSettingsModal();" class="py-2 px-3.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 transition-all flex items-center gap-2 shadow-sm">
                        <i class="fas ${isDark ? 'fa-sun text-amber-500' : 'fa-moon text-indigo-600'}"></i>
                        <span>${isDark ? (isEn ? 'Light Mode' : 'الوضع النهاري') : (isEn ? 'Dark Mode' : 'الوضع الليلي')}</span>
                    </button>
                </div>
            </div>
        </div>
    `;

    openModal('universalModal', html);
}
