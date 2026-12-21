/**
 * مركز البطانة للعلوم والتكنولوجيا | رفاعة • السودان
 * Unified Cross-Device Cloud & GitHub Pages Database Sync Engine
 * يعمل مع GitHub Pages بدون أي ملفات Netlify:
 *  - القراءة الموحدة لجميع الأجهزة من ملف data/database.json أو GitHub API / Raw / Gist / Firebase
 *  - الكتابة التلقائية من لوحة التحكم إلى GitHub أو Gist أو Firebase (مع حفظ التوكن محلياً فقط عند الأدمن)
 *  - تصدير واستيراد ملف database.json بضغطة زر كخيار يدوي سريع
 */
(function (window) {
    'use strict';

    const KEYS = {
        certificates: 'albutana_certificates',
        courses: 'albutana_courses',
        partners: 'albutana_partners',
        admissions: 'albutana_admissions',
        partnerRequests: 'albutana_partner_requests',
        customInstructors: 'albutana_custom_instructors'
    };

    const META = {
        updatedAt: 'albutana_db_updated_at',
        syncedAt: 'albutana_db_synced_at',
        dirty: 'albutana_db_dirty',
        configOverride: 'albutana_sync_config',
        githubToken: 'albutana_github_token'
    };

    const DEFAULT_CONFIG = {
        mode: 'github', // 'github' | 'gist' | 'firebase'
        owner: '',
        repo: '',
        branch: 'main',
        dataPath: 'data/database.json',
        gistId: '',
        gistFileName: 'butana-database.json',
        firebaseUrl: ''
    };

    let cachedConfig = null;
    let pushTimer = null;
    let activePullPromise = null;
    let isPushing = false;
    let statusState = {
        kind: 'idle', // 'idle' | 'syncing' | 'synced' | 'local' | 'error'
        message: 'جاهز للمزامنة'
    };

    function safeJsonParse(raw, fallback) {
        try {
            const parsed = JSON.parse(raw);
            return parsed ?? fallback;
        } catch (e) {
            return fallback;
        }
    }

    function readLocalArray(key) {
        const val = safeJsonParse(localStorage.getItem(key), []);
        return Array.isArray(val) ? val : [];
    }

    function writeLocalArray(key, arr) {
        localStorage.setItem(key, JSON.stringify(Array.isArray(arr) ? arr : []));
    }

    function isHttpProtocol() {
        return window.location.protocol === 'http:' || window.location.protocol === 'https:';
    }

    function getBasePath() {
        try {
            return window.location.pathname.replace(/[^/]*$/, '');
        } catch (e) {
            return '/';
        }
    }

    function getUnifiedVerifyUrl() {
        try {
            if (isHttpProtocol()) {
                return `${window.location.origin}${getBasePath()}index.html#verify`;
            }
        } catch (e) {}
        return 'index.html#verify';
    }

    function detectGitHubFromLocation() {
        try {
            const host = (window.location.hostname || '').toLowerCase();
            if (!host.endsWith('.github.io')) return { owner: '', repo: '' };
            const owner = host.replace(/\.github\.io$/, '');
            const parts = (window.location.pathname || '/').split('/').filter(Boolean);
            const first = parts[0] || '';
            const isHtmlFile = /\.(html?|php)$/i.test(first);
            const repo = (!first || isHtmlFile) ? `${owner}.github.io` : first;
            return { owner, repo };
        } catch (e) {
            return { owner: '', repo: '' };
        }
    }

    function normalizeFirebaseBase(url) {
        return String(url || '').trim().replace(/\/+$/, '').replace(/\.json$/i, '');
    }

    function sanitizePublicConfig(cfg) {
        return {
            mode: ['github', 'gist', 'firebase'].includes(cfg.mode) ? cfg.mode : 'github',
            owner: String(cfg.owner || '').trim(),
            repo: String(cfg.repo || '').trim(),
            branch: String(cfg.branch || 'main').trim() || 'main',
            dataPath: String(cfg.dataPath || 'data/database.json').trim().replace(/^\/+/, '') || 'data/database.json',
            gistId: String(cfg.gistId || '').trim(),
            gistFileName: String(cfg.gistFileName || 'butana-database.json').trim() || 'butana-database.json',
            firebaseUrl: normalizeFirebaseBase(cfg.firebaseUrl)
        };
    }

    function getToken() {
        return (localStorage.getItem(META.githubToken) || '').trim();
    }

    function setToken(token) {
        const clean = String(token || '').trim();
        if (clean) localStorage.setItem(META.githubToken, clean);
        else localStorage.removeItem(META.githubToken);
    }

    function getConfigSync() {
        const override = safeJsonParse(localStorage.getItem(META.configOverride), {});
        const base = Object.assign({}, DEFAULT_CONFIG, cachedConfig || {}, override || {});
        const clean = sanitizePublicConfig(base);
        if (!clean.owner || !clean.repo) {
            const detected = detectGitHubFromLocation();
            if (!clean.owner && detected.owner) clean.owner = detected.owner;
            if (!clean.repo && detected.repo) clean.repo = detected.repo;
        }
        return clean;
    }

    async function loadConfig(force = false) {
        if (cachedConfig && !force) return getConfigSync();
        if (isHttpProtocol()) {
            try {
                const res = await fetch(`${getBasePath()}data/sync-config.json?t=${Date.now()}`, {
                    cache: 'no-store'
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data && typeof data === 'object') {
                        cachedConfig = sanitizePublicConfig(data);
                    }
                }
            } catch (e) {
                // Silent fallback if sync-config.json is unavailable
            }
        }
        return getConfigSync();
    }

    function saveConfigOverride(partial) {
        const current = getConfigSync();
        const merged = sanitizePublicConfig(Object.assign({}, current, partial || {}));
        localStorage.setItem(META.configOverride, JSON.stringify(merged));
        cachedConfig = merged;
        return merged;
    }

    function canAutoPush() {
        const cfg = getConfigSync();
        const token = getToken();
        if (cfg.mode === 'firebase') return Boolean(cfg.firebaseUrl);
        if (cfg.mode === 'gist') return Boolean(cfg.gistId && token);
        return Boolean(cfg.owner && cfg.repo && token);
    }

    function setStatus(kind, message) {
        statusState = { kind, message };
        window.dispatchEvent(new CustomEvent('butana:sync-status', { detail: statusState }));
    }

    function getStatus() {
        return statusState;
    }

    function isDirty() {
        return localStorage.getItem(META.dirty) === 'true';
    }

    function markDirty() {
        const now = new Date().toISOString();
        localStorage.setItem(META.updatedAt, now);
        localStorage.setItem(META.dirty, 'true');
        if (canAutoPush()) {
            setStatus('syncing', 'تغييرات معلّقة للمزامنة...');
        } else {
            setStatus('local', 'محفوظ محلياً (اضغط لإعداد المزامنة)');
        }
    }

    function normalizeRemotePayload(payload) {
        if (!payload || typeof payload !== 'object') return null;
        return {
            version: payload.version || 3,
            updatedAt: payload.updatedAt || '',
            certificates: Array.isArray(payload.certificates) ? payload.certificates : null,
            courses: Array.isArray(payload.courses) ? payload.courses : null,
            partners: Array.isArray(payload.partners) ? payload.partners : null,
            admissions: Array.isArray(payload.admissions) ? payload.admissions : null,
            partnerRequests: Array.isArray(payload.partnerRequests) ? payload.partnerRequests : null,
            customInstructors: Array.isArray(payload.customInstructors) ? payload.customInstructors : null
        };
    }

    function mergeByKey(remoteList, localList, keyFn) {
        const map = new Map();
        const out = [];
        const add = (item) => {
            if (!item || typeof item !== 'object') return;
            const k = keyFn(item);
            if (k && map.has(k)) return;
            if (k) map.set(k, true);
            out.push(item);
        };
        (remoteList || []).forEach(add);
        (localList || []).forEach(add);
        return out;
    }

    function buildSnapshot() {
        return {
            version: 3,
            updatedAt: localStorage.getItem(META.updatedAt) || new Date().toISOString(),
            certificates: readLocalArray(KEYS.certificates),
            courses: readLocalArray(KEYS.courses),
            partners: readLocalArray(KEYS.partners),
            admissions: readLocalArray(KEYS.admissions),
            partnerRequests: readLocalArray(KEYS.partnerRequests),
            customInstructors: readLocalArray(KEYS.customInstructors)
        };
    }

    function applyRemoteSnapshot(remote, options) {
        const opts = options || {};
        const isAdmin = Boolean(opts.isAdmin);
        const force = Boolean(opts.force);

        if (!remote) return false;

        if (!isAdmin) {
            // Visitor mode: remote published database is always the single source of truth
            if (remote.certificates) writeLocalArray(KEYS.certificates, remote.certificates);
            if (remote.courses) writeLocalArray(KEYS.courses, remote.courses);
            if (remote.partners) writeLocalArray(KEYS.partners, remote.partners);
            if (remote.customInstructors) writeLocalArray(KEYS.customInstructors, remote.customInstructors);
            if (remote.admissions) {
                const mergedAdm = mergeByKey(
                    remote.admissions,
                    readLocalArray(KEYS.admissions),
                    a => a.serial || a.nationalId || ''
                );
                writeLocalArray(KEYS.admissions, mergedAdm);
            }
            if (remote.partnerRequests) {
                const mergedReq = mergeByKey(
                    remote.partnerRequests,
                    readLocalArray(KEYS.partnerRequests),
                    r => r.id || ''
                );
                writeLocalArray(KEYS.partnerRequests, mergedReq);
            }
        } else {
            const localDirty = isDirty();
            const localTime = Date.parse(localStorage.getItem(META.updatedAt) || '') || 0;
            const remoteTime = Date.parse(remote.updatedAt || '') || 0;

            if (!force && localDirty && localTime >= remoteTime) {
                setStatus('local', 'لديك تعديلات محلية لم تُرفع بعد');
                return false;
            }

            if (remote.certificates) writeLocalArray(KEYS.certificates, remote.certificates);
            if (remote.courses) writeLocalArray(KEYS.courses, remote.courses);
            if (remote.partners) writeLocalArray(KEYS.partners, remote.partners);
            if (remote.admissions) writeLocalArray(KEYS.admissions, remote.admissions);
            if (remote.partnerRequests) writeLocalArray(KEYS.partnerRequests, remote.partnerRequests);
            if (remote.customInstructors) writeLocalArray(KEYS.customInstructors, remote.customInstructors);
            localStorage.setItem(META.dirty, 'false');
        }

        if (remote.updatedAt) {
            localStorage.setItem(META.updatedAt, remote.updatedAt);
            localStorage.setItem(META.syncedAt, remote.updatedAt);
        } else {
            localStorage.setItem(META.syncedAt, new Date().toISOString());
        }

        return true;
    }

    async function fetchJsonNoStore(url, headers) {
        const res = await fetch(url, {
            method: 'GET',
            cache: 'no-store',
            headers: headers || {}
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    }

    async function fetchRemoteDatabase(cfg) {
        const ts = Date.now();
        const token = getToken();

        // 1. Firebase Realtime Database
        if (cfg.mode === 'firebase' && cfg.firebaseUrl) {
            try {
                const data = await fetchJsonNoStore(`${cfg.firebaseUrl}/butana_db.json?t=${ts}`);
                const norm = normalizeRemotePayload(data);
                if (norm) return { data: norm, source: 'Firebase' };
            } catch (e) {}
        }

        // 2. GitHub Gist (instant 1-second sync)
        if (cfg.mode === 'gist' && cfg.gistId) {
            try {
                const headers = { 'Accept': 'application/vnd.github+json' };
                if (token) headers['Authorization'] = `Bearer ${token}`;
                const gist = await fetchJsonNoStore(`https://api.github.com/gists/${encodeURIComponent(cfg.gistId)}?t=${ts}`, headers);
                const files = (gist && gist.files) || {};
                const fileObj = files[cfg.gistFileName] || Object.values(files)[0];
                if (fileObj) {
                    let rawText = fileObj.content;
                    if (fileObj.truncated && fileObj.raw_url) {
                        const rawRes = await fetch(`${fileObj.raw_url}?t=${ts}`, { cache: 'no-store' });
                        if (rawRes.ok) rawText = await rawRes.text();
                    }
                    if (rawText) {
                        const norm = normalizeRemotePayload(JSON.parse(rawText));
                        if (norm) return { data: norm, source: 'GitHub Gist' };
                    }
                }
            } catch (e) {}
        }

        // 3. GitHub Repository Contents API (instant 0s freshness for commits)
        if (cfg.mode === 'github' && cfg.owner && cfg.repo) {
            try {
                const encodedPath = cfg.dataPath.split('/').map(encodeURIComponent).join('/');
                const headers = { 'Accept': 'application/vnd.github.raw+json' };
                if (token) headers['Authorization'] = `Bearer ${token}`;
                const apiUrl = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${encodedPath}?ref=${encodeURIComponent(cfg.branch)}&t=${ts}`;
                const res = await fetch(apiUrl, { method: 'GET', cache: 'no-store', headers });
                if (res.ok) {
                    const data = await res.json();
                    const norm = normalizeRemotePayload(data);
                    if (norm) return { data: norm, source: 'GitHub API' };
                }
            } catch (e) {}

            // Fallback: raw.githubusercontent.com
            try {
                const encodedPath = cfg.dataPath.split('/').map(encodeURIComponent).join('/');
                const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/${encodeURIComponent(cfg.branch)}/${encodedPath}?t=${ts}`;
                const data = await fetchJsonNoStore(rawUrl);
                const norm = normalizeRemotePayload(data);
                if (norm) return { data: norm, source: 'GitHub Raw' };
            } catch (e) {}
        }

        // 4. Always fallback to local static database.json hosted right on GitHub Pages
        if (isHttpProtocol()) {
            try {
                const data = await fetchJsonNoStore(`${getBasePath()}data/database.json?t=${ts}`);
                const norm = normalizeRemotePayload(data);
                if (norm) return { data: norm, source: 'ملف قاعدة البيانات (GitHub Pages)' };
            } catch (e) {}
        }

        return null;
    }

    async function pull(options) {
        const opts = options || {};
        if (activePullPromise && !opts.force) return activePullPromise;

        activePullPromise = (async () => {
            try {
                const cfg = await loadConfig(Boolean(opts.force));
                if (!opts.silent) setStatus('syncing', 'جارٍ تحديث البيانات من السيرفر...');

                const remote = await fetchRemoteDatabase(cfg);
                if (remote && remote.data) {
                    const applied = applyRemoteSnapshot(remote.data, opts);
                    if (applied) {
                        const certCount = (remote.data.certificates || []).length;
                        setStatus('synced', `متزامن (${remote.source}) — ${certCount} شهادة`);
                        window.dispatchEvent(new CustomEvent('butana:db-synced', {
                            detail: { source: remote.source, updatedAt: remote.data.updatedAt, certCount }
                        }));
                        return { ok: true, applied: true, source: remote.source, data: remote.data };
                    }
                    return { ok: true, applied: false, source: remote.source, data: remote.data };
                }

                if (canAutoPush()) {
                    setStatus('local', 'لا توجد نسخة سحابية بعد — اضغط رفع');
                } else {
                    setStatus('local', 'وضع محلي (أضف إعداد المزامنة)');
                }
                return { ok: false, applied: false, reason: 'no_remote' };
            } catch (e) {
                setStatus('error', 'تعذر الاتصال بالسيرفر (يعمل محلياً)');
                return { ok: false, applied: false, error: e.message || String(e) };
            } finally {
                activePullPromise = null;
            }
        })();

        return activePullPromise;
    }

    function utf8ToBase64(str) {
        const bytes = new TextEncoder().encode(str);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
    }

    async function push(options) {
        const opts = options || {};
        if (isPushing) return { ok: false, reason: 'busy' };
        isPushing = true;

        try {
            const cfg = await loadConfig();
            const token = getToken();
            const snapshot = buildSnapshot();
            snapshot.updatedAt = new Date().toISOString();
            localStorage.setItem(META.updatedAt, snapshot.updatedAt);

            const jsonStr = JSON.stringify(snapshot, null, 2);

            if (!opts.silent) setStatus('syncing', 'جارٍ حفظ البيانات على السيرفر...');

            // 1. Firebase Realtime Database
            if (cfg.mode === 'firebase') {
                if (!cfg.firebaseUrl) throw new Error('يرجى إدخال رابط Firebase Realtime Database أولاً.');
                const res = await fetch(`${cfg.firebaseUrl}/butana_db.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: jsonStr
                });
                if (!res.ok) throw new Error(`فشل الحفظ في Firebase (رمز ${res.status})`);
                localStorage.setItem(META.dirty, 'false');
                localStorage.setItem(META.syncedAt, snapshot.updatedAt);
                setStatus('synced', `تم الحفظ في Firebase ✓ (${snapshot.certificates.length} شهادة)`);
                return { ok: true, source: 'Firebase', updatedAt: snapshot.updatedAt };
            }

            // 2. GitHub Gist
            if (cfg.mode === 'gist') {
                if (!cfg.gistId || !token) throw new Error('يرجى إدخال Gist ID و GitHub Token أولاً.');
                const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(cfg.gistId)}`, {
                    method: 'PATCH',
                    headers: {
                        'Accept': 'application/vnd.github+json',
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        description: 'Al-Butana Center Unified Database',
                        files: {
                            [cfg.gistFileName]: { content: jsonStr }
                        }
                    })
                });
                if (!res.ok) {
                    const errText = await res.text().catch(() => '');
                    throw new Error(`فشل الحفظ في Gist (${res.status}) ${errText.slice(0, 120)}`);
                }
                localStorage.setItem(META.dirty, 'false');
                localStorage.setItem(META.syncedAt, snapshot.updatedAt);
                setStatus('synced', `متزامن فوراً مع Gist ✓ (${snapshot.certificates.length} شهادة)`);
                return { ok: true, source: 'GitHub Gist', updatedAt: snapshot.updatedAt };
            }

            // 3. GitHub Repository Contents API
            if (!cfg.owner || !cfg.repo) {
                throw new Error('يرجى تحديد اسم المستخدم واسم المستودع على GitHub.');
            }
            if (!token) {
                throw new Error('يرجى إدخال GitHub Token (Personal Access Token) للحفظ التلقائي.');
            }

            const encodedPath = cfg.dataPath.split('/').map(encodeURIComponent).join('/');
            const baseApiUrl = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${encodedPath}`;
            const headers = {
                'Accept': 'application/vnd.github+json',
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            };

            let currentSha = undefined;
            const getRes = await fetch(`${baseApiUrl}?ref=${encodeURIComponent(cfg.branch)}&t=${Date.now()}`, {
                method: 'GET',
                cache: 'no-store',
                headers
            });
            if (getRes.ok) {
                const fileMeta = await getRes.json();
                if (fileMeta && fileMeta.sha) currentSha = fileMeta.sha;
            } else if (getRes.status !== 404) {
                const errText = await getRes.text().catch(() => '');
                throw new Error(`تعذر قراءة الملف من GitHub (${getRes.status}) ${errText.slice(0, 120)}`);
            }

            const body = {
                message: `Update Al-Butana Center DB (${snapshot.certificates.length} certs) - ${snapshot.updatedAt}`,
                content: utf8ToBase64(jsonStr),
                branch: cfg.branch
            };
            if (currentSha) body.sha = currentSha;

            const putRes = await fetch(baseApiUrl, {
                method: 'PUT',
                headers,
                body: JSON.stringify(body)
            });

            if (!putRes.ok) {
                const errText = await putRes.text().catch(() => '');
                throw new Error(`فشل الحفظ في GitHub (${putRes.status}) ${errText.slice(0, 120)}`);
            }

            localStorage.setItem(META.dirty, 'false');
            localStorage.setItem(META.syncedAt, snapshot.updatedAt);
            setStatus('synced', `متزامن مع GitHub ✓ (${snapshot.certificates.length} شهادة)`);
            return { ok: true, source: 'GitHub', updatedAt: snapshot.updatedAt };
        } catch (e) {
            localStorage.setItem(META.dirty, 'true');
            setStatus('error', e.message || 'تعذر الرفع إلى السيرفر');
            return { ok: false, error: e.message || String(e) };
        } finally {
            isPushing = false;
        }
    }

    function schedulePush() {
        markDirty();
        if (!canAutoPush()) return;
        if (pushTimer) clearTimeout(pushTimer);
        pushTimer = setTimeout(() => {
            push({ silent: false });
        }, 700);
    }

    async function pushPublicRecord(kind, record) {
        const cfg = await loadConfig();
        if (cfg.mode !== 'firebase' || !cfg.firebaseUrl || !record) return false;
        try {
            const path = kind === 'admissions' ? 'admissions' : 'partnerRequests';
            const remote = await fetchJsonNoStore(`${cfg.firebaseUrl}/butana_db/${path}.json?t=${Date.now()}`).catch(() => []);
            const arr = Array.isArray(remote) ? remote : [];
            arr.unshift(record);
            const res = await fetch(`${cfg.firebaseUrl}/butana_db/${path}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(arr)
            });
            return res.ok;
        } catch (e) {
            return false;
        }
    }

    function triggerDownload(filename, content) {
        const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    }

    function exportDatabaseFile() {
        const snapshot = buildSnapshot();
        snapshot.updatedAt = new Date().toISOString();
        triggerDownload('database.json', JSON.stringify(snapshot, null, 2));
    }

    function exportSyncConfigFile() {
        // Export ONLY non-secret public settings (never includes GitHub Token!)
        const cfg = sanitizePublicConfig(getConfigSync());
        triggerDownload('sync-config.json', JSON.stringify(cfg, null, 2));
    }

    function importDatabaseFile(file) {
        return new Promise((resolve, reject) => {
            if (!file) return reject(new Error('لم يتم اختيار ملف.'));
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const parsed = JSON.parse(e.target.result);
                    const norm = normalizeRemotePayload(parsed);
                    if (!norm) throw new Error('صيغة الملف غير صالحة.');
                    applyRemoteSnapshot(norm, { isAdmin: true, force: true });
                    markDirty();
                    window.dispatchEvent(new CustomEvent('butana:db-synced', {
                        detail: { source: 'ملف مستورد', updatedAt: new Date().toISOString(), certCount: (norm.certificates || []).length }
                    }));
                    resolve(norm);
                } catch (err) {
                    reject(err);
                }
            };
            reader.onerror = () => reject(new Error('تعذر قراءة الملف.'));
            reader.readAsText(file, 'utf-8');
        });
    }

    window.ButanaCloudSync = {
        KEYS,
        META,
        loadConfig,
        getConfigSync,
        saveConfigOverride,
        getToken,
        setToken,
        canAutoPush,
        getStatus,
        isDirty,
        markDirty,
        pull,
        push,
        schedulePush,
        pushPublicRecord,
        buildSnapshot,
        exportDatabaseFile,
        exportSyncConfigFile,
        importDatabaseFile,
        getUnifiedVerifyUrl
    };
})(window);
