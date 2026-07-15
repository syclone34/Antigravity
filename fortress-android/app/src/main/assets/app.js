/**
 * Fortress Main Controller
 * Handles UI interactions, state, storage sync, and auto-lock.
 */

// Application State
let STATE = {
    masterPassword: null,
    vault: [], // In-memory decrypted credentials
    salt: null,
    activeTab: 'vault',
    activeCategory: 'all',
    searchQuery: '',
    autoLockTimer: null,
    autoLockDelay: 5 * 60 * 1000 // 5 minutes in milliseconds
};

// DOM Elements
const elAuthView = document.getElementById('auth-view');
const elDashboardView = document.getElementById('dashboard-view');
const elSetupCard = document.getElementById('setup-card');
const elLoginCard = document.getElementById('login-card');
const elSetupForm = document.getElementById('setup-form');
const elLoginForm = document.getElementById('login-form');
const elSetupPwd = document.getElementById('setup-pwd');
const elSetupPwdConfirm = document.getElementById('setup-pwd-confirm');
const elLoginPwd = document.getElementById('login-pwd');
const elResetVaultLink = document.getElementById('reset-vault-link');

const elPanelVault = document.getElementById('panel-vault');
const elPanelGenerator = document.getElementById('panel-generator');
const elVaultGrid = document.getElementById('vault-grid');
const elEmptyState = document.getElementById('empty-state');
const elSearchVault = document.getElementById('search-vault');

const elBtnAddCredential = document.getElementById('btn-add-credential');
const elBtnLock = document.getElementById('btn-lock');
const elBtnShowSettings = document.getElementById('btn-show-settings');

// Modals
const elModalCredential = document.getElementById('modal-credential');
const elCredentialForm = document.getElementById('credential-form');
const elCredentialModalTitle = document.getElementById('credential-modal-title');
const elCredentialId = document.getElementById('credential-id');
const elCredTitle = document.getElementById('cred-title');
const elCredUrl = document.getElementById('cred-url');
const elCredUsername = document.getElementById('cred-username');
const elCredPassword = document.getElementById('cred-password');
const elCredCategory = document.getElementById('cred-category');
const elBtnModalGenerate = document.getElementById('btn-modal-generate');
const elBtnCancelCredentialModal = document.getElementById('btn-cancel-credential-modal');
const elBtnCloseCredentialModal = document.getElementById('btn-close-credential-modal');

// Settings Modal
const elModalSettings = document.getElementById('modal-settings');
const elBtnCloseSettingsModal = document.getElementById('btn-close-settings-modal');
const elBtnExportVault = document.getElementById('btn-export-vault');
const elBtnTriggerImport = document.getElementById('btn-trigger-import');
const elImportFile = document.getElementById('import-file');
const elBtnTriggerChangeMaster = document.getElementById('btn-trigger-change-master');

// Change Master Password Modal
const elModalChangeMaster = document.getElementById('modal-change-master');
const elChangeMasterForm = document.getElementById('change-master-form');
const elCurrentMasterPwd = document.getElementById('current-master-pwd');
const elNewMasterPwd = document.getElementById('new-master-pwd');
const elNewMasterPwdConfirm = document.getElementById('new-master-pwd-confirm');
const elBtnCancelChangeMaster = document.getElementById('btn-cancel-change-master');
const elBtnCloseChangeMasterModal = document.getElementById('btn-close-change-master-modal');

// Generator Panel Elements
const elGenResult = document.getElementById('gen-result');
const elBtnGenRefresh = document.getElementById('btn-gen-refresh');
const elBtnGenCopy = document.getElementById('btn-gen-copy');
const elLengthSlider = document.getElementById('length-slider');
const elLengthVal = document.getElementById('length-val');
const elGenOptUppercase = document.getElementById('gen-opt-uppercase');
const elGenOptLowercase = document.getElementById('gen-opt-lowercase');
const elGenOptNumbers = document.getElementById('gen-opt-numbers');
const elGenOptSymbols = document.getElementById('gen-opt-symbols');
const elGenStrengthBar = document.getElementById('gen-strength-bar');

const elToast = document.getElementById('toast');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    // Detect if running inside a browser extension environment
    if (window.chrome && chrome.runtime && chrome.runtime.id) {
        document.body.classList.add('extension-popup');
    }
    checkVaultInitialization();
    setupEventListeners();
    setupActivityListeners();
    generatePasswordOnPage();
});

// Check if vault exists
function checkVaultInitialization() {
    const storedVault = localStorage.getItem('fortress_vault');
    if (storedVault) {
        try {
            const data = JSON.parse(storedVault);
            STATE.salt = data.salt;
            elSetupCard.classList.add('hidden');
            elLoginCard.classList.remove('hidden');
        } catch (e) {
            showToast('Vault storage corrupted. Resetting may be necessary.', true);
            elSetupCard.classList.remove('hidden');
            elLoginCard.classList.add('hidden');
        }
    } else {
        elSetupCard.classList.remove('hidden');
        elLoginCard.classList.add('hidden');
    }
}

// Setup Event Listeners
function setupEventListeners() {
    // Auth Toggles & Eye buttons
    document.querySelectorAll('.toggle-pwd').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const targetId = btn.getAttribute('data-target');
            const targetInput = document.getElementById(targetId);
            if (targetInput.type === 'password') {
                targetInput.type = 'text';
                btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;
            } else {
                targetInput.type = 'password';
                btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
            }
        });
    });

    // Forms
    elSetupForm.addEventListener('submit', handleSetup);
    elLoginForm.addEventListener('submit', handleLogin);
    elResetVaultLink.addEventListener('click', handleResetVault);

    // Sidebar navigation
    document.querySelectorAll('[data-tab]').forEach(item => {
        item.addEventListener('click', () => {
            document.querySelectorAll('[data-tab]').forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            switchTab(item.getAttribute('data-tab'));
        });
    });

    document.querySelectorAll('[data-category]').forEach(item => {
        item.addEventListener('click', () => {
            document.querySelectorAll('[data-category]').forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            STATE.activeCategory = item.getAttribute('data-category');
            renderVault();
        });
    });

    // Search
    elSearchVault.addEventListener('input', (e) => {
        STATE.searchQuery = e.target.value.toLowerCase();
        renderVault();
    });

    // Lock & Settings header buttons
    elBtnLock.addEventListener('click', lockVault);
    elBtnShowSettings.addEventListener('click', () => showModal(elModalSettings));
    elBtnCloseSettingsModal.addEventListener('click', () => hideModal(elModalSettings));

    // Add Credential actions
    elBtnAddCredential.addEventListener('click', () => {
        elCredentialId.value = '';
        elCredentialForm.reset();
        elCredentialModalTitle.innerText = 'Add New Password';
        showModal(elModalCredential);
    });
    
    elBtnCloseCredentialModal.addEventListener('click', () => hideModal(elModalCredential));
    elBtnCancelCredentialModal.addEventListener('click', () => hideModal(elModalCredential));
    elCredentialForm.addEventListener('submit', handleSaveCredential);
    elBtnModalGenerate.addEventListener('click', () => {
        const pass = generateSecurePassword(16, { uppercase: true, lowercase: true, numbers: true, symbols: true });
        elCredPassword.value = pass;
        showToast('Generated strong password!');
    });

    // Backup & Import/Export
    elBtnExportVault.addEventListener('click', handleExport);
    elBtnTriggerImport.addEventListener('click', () => elImportFile.click());
    elImportFile.addEventListener('change', handleImport);

    // Change Master Password actions
    elBtnTriggerChangeMaster.addEventListener('click', () => {
        hideModal(elModalSettings);
        elChangeMasterForm.reset();
        showModal(elModalChangeMaster);
    });
    elBtnCloseChangeMasterModal.addEventListener('click', () => hideModal(elModalChangeMaster));
    elBtnCancelChangeMaster.addEventListener('click', () => hideModal(elModalChangeMaster));
    elChangeMasterForm.addEventListener('submit', handleChangeMasterPassword);

    // Password Generator Panel actions
    elLengthSlider.addEventListener('input', (e) => {
        elLengthVal.innerText = e.target.value;
        generatePasswordOnPage();
    });
    [elGenOptUppercase, elGenOptLowercase, elGenOptNumbers, elGenOptSymbols].forEach(checkbox => {
        checkbox.addEventListener('change', generatePasswordOnPage);
    });
    elBtnGenRefresh.addEventListener('click', generatePasswordOnPage);
    elBtnGenCopy.addEventListener('click', () => {
        copyToClipboard(elGenResult.innerText, 'Password');
    });
}

// Inactivity Auto-Lock
function setupActivityListeners() {
    const resetTimer = () => {
        if (STATE.masterPassword) {
            clearTimeout(STATE.autoLockTimer);
            STATE.autoLockTimer = setTimeout(lockVault, STATE.autoLockDelay);
        }
    };

    ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'].forEach(eventName => {
        document.addEventListener(eventName, resetTimer, true);
    });
}

// Show/Hide Modals with animation support
function showModal(modal) {
    modal.classList.add('active');
}

function hideModal(modal) {
    modal.classList.remove('active');
}

// Switch tabs inside dashboard
function switchTab(tabName) {
    STATE.activeTab = tabName;
    if (tabName === 'vault') {
        elPanelVault.classList.remove('hidden');
        elPanelGenerator.classList.add('hidden');
        document.getElementById('sidebar-categories').classList.remove('hidden');
    } else {
        elPanelVault.classList.add('hidden');
        elPanelGenerator.classList.remove('hidden');
        document.getElementById('sidebar-categories').classList.add('hidden');
        generatePasswordOnPage();
    }
}

// Setup new vault
async function handleSetup(e) {
    e.preventDefault();
    const password = elSetupPwd.value;
    const confirm = elSetupPwdConfirm.value;

    if (password !== confirm) {
        showToast('Passwords do not match!', true);
        return;
    }

    if (password.length < 8) {
        showToast('Password should be at least 8 characters long!', true);
        return;
    }

    try {
        const salt = generateSalt();
        STATE.salt = salt;
        STATE.masterPassword = password;
        
        // Encrypt an empty array as initial vault
        const encrypted = await encryptData(JSON.stringify([]), password, salt);
        
        localStorage.setItem('fortress_vault', JSON.stringify({
            cipherText: encrypted.cipherText,
            iv: encrypted.iv,
            salt: salt
        }));

        STATE.vault = [];
        showToast('Vault created and initialized!');
        enterDashboard();
    } catch (err) {
        showToast('Failed to initialize vault', true);
    }
}

// Login/Unlock vault
async function handleLogin(e) {
    e.preventDefault();
    const password = elLoginPwd.value;
    const storedVault = localStorage.getItem('fortress_vault');

    if (!storedVault) return;

    try {
        const data = JSON.parse(storedVault);
        const decryptedStr = await decryptData(data.cipherText, data.iv, password, data.salt);
        
        STATE.masterPassword = password;
        STATE.salt = data.salt;
        STATE.vault = JSON.parse(decryptedStr);
        
        elLoginPwd.value = '';
        showToast('Vault unlocked!');
        enterDashboard();
    } catch (err) {
        showToast('Incorrect master password!', true);
        elLoginPwd.classList.add('error');
        setTimeout(() => elLoginPwd.classList.remove('error'), 500);
    }
}

// Reset entire vault
function handleResetVault(e) {
    e.preventDefault();
    if (confirm('Are you absolutely sure you want to reset your vault? This will permanently delete ALL stored passwords. This action CANNOT be undone.')) {
        localStorage.removeItem('fortress_vault');
        STATE.masterPassword = null;
        STATE.vault = [];
        STATE.salt = null;
        checkVaultInitialization();
        showToast('Vault completely reset.');
    }
}

// Transition into dashboard view
function enterDashboard() {
    elAuthView.classList.add('hidden');
    elDashboardView.classList.remove('hidden');
    renderVault();
    // Start auto lock timer
    clearTimeout(STATE.autoLockTimer);
    STATE.autoLockTimer = setTimeout(lockVault, STATE.autoLockDelay);
}

// Lock the vault
function lockVault() {
    STATE.masterPassword = null;
    STATE.vault = [];
    clearTimeout(STATE.autoLockTimer);
    
    elDashboardView.classList.add('hidden');
    elAuthView.classList.remove('hidden');
    checkVaultInitialization();
    showToast('Vault locked.');
}

// Save encrypted state to localStorage
async function saveVaultToLocalStorage() {
    if (!STATE.masterPassword || !STATE.salt) return;
    try {
        const plainText = JSON.stringify(STATE.vault);
        const encrypted = await encryptData(plainText, STATE.masterPassword, STATE.salt);
        
        localStorage.setItem('fortress_vault', JSON.stringify({
            cipherText: encrypted.cipherText,
            iv: encrypted.iv,
            salt: STATE.salt
        }));
    } catch (e) {
        showToast('Failed to save vault securely!', true);
    }
}

// Render dynamic vault items
function renderVault() {
    elVaultGrid.innerHTML = '';
    
    const filtered = STATE.vault.filter(item => {
        const matchesCategory = STATE.activeCategory === 'all' || item.category === STATE.activeCategory;
        const matchesSearch = item.title.toLowerCase().includes(STATE.searchQuery) ||
                             item.username.toLowerCase().includes(STATE.searchQuery) ||
                             (item.url && item.url.toLowerCase().includes(STATE.searchQuery));
        return matchesCategory && matchesSearch;
    });

    if (filtered.length === 0) {
        elEmptyState.classList.remove('hidden');
    } else {
        elEmptyState.classList.add('hidden');
        filtered.forEach(item => {
            const card = createVaultCard(item);
            elVaultGrid.appendChild(card);
        });
    }
}

// Create Card HTML Component
function createVaultCard(item) {
    const card = document.createElement('div');
    card.className = 'vault-card';
    card.setAttribute('data-id', item.id);
    
    const categoryClass = `badge-${item.category}`;
    
    card.innerHTML = `
        <div class="card-top">
            <span class="card-badge ${categoryClass}">${item.category}</span>
            <div class="card-actions">
                <button class="card-btn btn-edit" title="Edit entry">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                </button>
                <button class="card-btn btn-delete" title="Delete entry">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                </button>
            </div>
        </div>
        <div>
            <div class="card-title">${escapeHTML(item.title)}</div>
            <div class="card-subtitle">${escapeHTML(item.username)}</div>
        </div>
        <div class="card-middle">
            <div class="card-password-row">
                <span class="masked-pwd" id="pwd-display-${item.id}">••••••••••••</span>
                <div style="display: flex; gap: 6px;">
                    <button class="card-btn btn-toggle-show" data-pwd-id="${item.id}" title="Show/Hide">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                    </button>
                    <button class="card-btn btn-copy" data-value="${escapeHTML(item.password)}" title="Copy password">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                    </button>
                </div>
            </div>
        </div>
        <div class="card-footer">
            <span>${item.url ? `<a href="${escapeHTML(item.url)}" target="_blank" rel="noopener" style="color: var(--accent-blue); text-decoration: none; max-width: 140px; display: inline-block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHTML(item.url.replace(/^https?:\/\//,''))}</a>` : ''}</span>
            <span>${new Date(item.updated).toLocaleDateString()}</span>
        </div>
    `;

    // Event binding inside card
    const toggleShowBtn = card.querySelector('.btn-toggle-show');
    const pwdDisplay = card.querySelector(`#pwd-display-${item.id}`);
    toggleShowBtn.addEventListener('click', () => {
        if (pwdDisplay.classList.contains('masked-pwd')) {
            pwdDisplay.classList.remove('masked-pwd');
            pwdDisplay.classList.add('revealed-pwd');
            pwdDisplay.innerText = item.password;
            toggleShowBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;
        } else {
            pwdDisplay.classList.remove('revealed-pwd');
            pwdDisplay.classList.add('masked-pwd');
            pwdDisplay.innerText = '••••••••••••';
            toggleShowBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
        }
    });

    card.querySelector('.btn-copy').addEventListener('click', () => {
        copyToClipboard(item.password, 'Password');
    });

    card.querySelector('.btn-delete').addEventListener('click', () => {
        if (confirm(`Are you sure you want to delete the entry for ${item.title}?`)) {
            STATE.vault = STATE.vault.filter(v => v.id !== item.id);
            saveVaultToLocalStorage();
            renderVault();
            showToast('Entry deleted');
        }
    });

    card.querySelector('.btn-edit').addEventListener('click', () => {
        elCredentialId.value = item.id;
        elCredTitle.value = item.title;
        elCredUrl.value = item.url || '';
        elCredUsername.value = item.username;
        elCredPassword.value = item.password;
        elCredCategory.value = item.category;
        elCredentialModalTitle.innerText = 'Edit Password';
        showModal(elModalCredential);
    });

    return card;
}

// Add or Edit save action
async function handleSaveCredential(e) {
    e.preventDefault();
    
    const id = elCredentialId.value;
    const credential = {
        id: id || Date.now().toString(),
        title: elCredTitle.value,
        url: elCredUrl.value,
        username: elCredUsername.value,
        password: elCredPassword.value,
        category: elCredCategory.value,
        updated: Date.now()
    };

    if (id) {
        // Edit existing
        const idx = STATE.vault.findIndex(item => item.id === id);
        if (idx !== -1) {
            STATE.vault[idx] = credential;
        }
    } else {
        // Add new
        STATE.vault.push(credential);
    }

    await saveVaultToLocalStorage();
    hideModal(elModalCredential);
    renderVault();
    showToast(id ? 'Entry updated' : 'Entry saved');
}

// Import JSON file backup
function handleImport(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            const data = JSON.parse(event.target.result);
            if (!data.cipherText || !data.iv || !data.salt) {
                showToast('Invalid backup file format.', true);
                return;
            }

            // Decrypt imported vault file with user's current password
            // Note: Backup is encrypted with the master password when exported.
            const decryptedStr = await decryptData(data.cipherText, data.iv, STATE.masterPassword, data.salt);
            const importedVault = JSON.parse(decryptedStr);

            if (Array.isArray(importedVault)) {
                // Merge strategies: overwrite matches by ID, add others
                importedVault.forEach(importedItem => {
                    const idx = STATE.vault.findIndex(item => item.id === importedItem.id);
                    if (idx !== -1) {
                        STATE.vault[idx] = importedItem;
                    } else {
                        STATE.vault.push(importedItem);
                    }
                });
                
                await saveVaultToLocalStorage();
                renderVault();
                hideModal(elModalSettings);
                showToast(`Vault imported: ${importedVault.length} entries loaded/merged.`);
            } else {
                showToast('Imported data is corrupted.', true);
            }
        } catch (err) {
            showToast('Decryption of import failed. Check if backup file is correct.', true);
        }
    };
    reader.readAsText(file);
    // Reset file input value
    elImportFile.value = '';
}

// Export encrypted backup JSON
async function handleExport() {
    try {
        const backupData = localStorage.getItem('fortress_vault');
        if (!backupData) {
            showToast('No vault data to export!', true);
            return;
        }

        const blob = new Blob([backupData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `fortress-backup-${new Date().toISOString().slice(0,10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Vault exported successfully!');
    } catch (e) {
        showToast('Export failed', true);
    }
}

// Change Master Password
async function handleChangeMasterPassword(e) {
    e.preventDefault();
    const currentPwd = elCurrentMasterPwd.value;
    const newPwd = elNewMasterPwd.value;
    const newPwdConfirm = elNewMasterPwdConfirm.value;

    if (currentPwd !== STATE.masterPassword) {
        showToast('Current password incorrect!', true);
        return;
    }

    if (newPwd !== newPwdConfirm) {
        showToast('New passwords do not match!', true);
        return;
    }

    if (newPwd.length < 8) {
        showToast('Password should be at least 8 characters long!', true);
        return;
    }

    try {
        // Update in-memory master password
        STATE.masterPassword = newPwd;
        
        // Generate new salt
        const newSalt = generateSalt();
        STATE.salt = newSalt;
        
        // Save current vault data re-encrypted
        await saveVaultToLocalStorage();
        
        hideModal(elModalChangeMaster);
        showToast('Master password successfully updated!');
    } catch (err) {
        showToast('Failed to update master password', true);
    }
}

// Password Strength Estimation
function getPasswordStrength(pwd) {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (pwd.length >= 12) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return score;
}

// Generate Password on Panel
function generatePasswordOnPage() {
    const length = parseInt(elLengthSlider.value);
    const options = {
        uppercase: elGenOptUppercase.checked,
        lowercase: elGenOptLowercase.checked,
        numbers: elGenOptNumbers.checked,
        symbols: elGenOptSymbols.checked
    };

    if (!options.uppercase && !options.lowercase && !options.numbers && !options.symbols) {
        elGenResult.innerText = 'Select at least one option';
        elGenStrengthBar.className = 'strength-bar';
        return;
    }

    const password = generateSecurePassword(length, options);
    elGenResult.innerText = password;
    
    // Strengths classification
    const score = getPasswordStrength(password);
    elGenStrengthBar.className = 'strength-bar';
    if (score <= 2) {
        elGenStrengthBar.classList.add('weak');
    } else if (score <= 4) {
        elGenStrengthBar.classList.add('medium');
    } else {
        elGenStrengthBar.classList.add('strong');
    }
}

// Utility: Copy to Clipboard
function copyToClipboard(text, fieldName) {
    if (!navigator.clipboard) {
        // Fallback for non-https contexts if running locally
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            document.execCommand('copy');
            showToast(`${fieldName} copied to clipboard!`);
        } catch (err) {
            showToast('Unable to copy', true);
        }
        document.body.removeChild(textArea);
        return;
    }

    navigator.clipboard.writeText(text).then(() => {
        showToast(`${fieldName} copied to clipboard!`);
    }).catch(err => {
        showToast('Unable to copy', true);
    });
}

// Utility: HTML Escaping
function escapeHTML(str) {
    if (!str) return '';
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

// Utility: Toast notifications
function showToast(message, isError = false) {
    elToast.innerText = message;
    elToast.className = isError ? 'show error' : 'show';
    setTimeout(() => {
        elToast.classList.remove('show');
    }, 3000);
}
