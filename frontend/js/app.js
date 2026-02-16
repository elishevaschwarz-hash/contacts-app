const CONFIG = {
    API_BASE_URL: (window.location.hostname === 'localhost' || window.location.protocol === 'file:')
        ? 'http://localhost:5000/api'
        : '/api'
};

// --- State ---
let contacts = [];
let currentSort = { field: 'last_name', order: 'asc' };
let deleteTargetId = null;

// --- DOM Elements ---
const searchInput = document.getElementById('search-input');
const contactsTable = document.getElementById('contacts-table');
const contactsBody = document.getElementById('contacts-body');
const loadingEl = document.getElementById('loading');
const emptyState = document.getElementById('empty-state');
const addBtn = document.getElementById('add-contact-btn');

const contactModal = document.getElementById('contact-modal');
const contactForm = document.getElementById('contact-form');
const modalTitle = document.getElementById('modal-title');
const contactIdInput = document.getElementById('contact-id');

const deleteModal = document.getElementById('delete-modal');
const deleteMessage = document.getElementById('delete-message');
const confirmDeleteBtn = document.getElementById('confirm-delete-btn');

const toastContainer = document.getElementById('toast-container');

// --- API ---
async function api(endpoint, options = {}) {
    const url = `${CONFIG.API_BASE_URL}${endpoint}`;
    const config = {
        headers: { 'Content-Type': 'application/json' },
        ...options,
    };
    const res = await fetch(url, config);
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
}

async function fetchContacts(search = '') {
    const params = new URLSearchParams({
        sort_by: currentSort.field,
        sort_order: currentSort.order,
    });
    if (search) params.set('search', search);
    return api(`/contacts?${params}`);
}

// --- UI Rendering ---
function renderContacts(list) {
    contacts = list;

    if (list.length === 0) {
        contactsTable.hidden = true;
        emptyState.hidden = false;
        return;
    }

    contactsTable.hidden = false;
    emptyState.hidden = true;

    contactsBody.innerHTML = list.map(c => `
        <tr data-id="${c.id}">
            <td>${esc(c.last_name)}</td>
            <td>${esc(c.first_name)}</td>
            <td>${esc(c.email || '')}</td>
            <td>${esc(c.phone || '')}</td>
            <td>${esc(c.company || '')}</td>
            <td class="actions-cell" onclick="event.stopPropagation()">
                <button class="btn-icon" onclick="openEdit(${c.id})" title="Edit">&#9998;</button>
                <button class="btn-icon delete" onclick="openDelete(${c.id}, '${esc(c.first_name)} ${esc(c.last_name)}')" title="Delete">&#128465;</button>
            </td>
        </tr>
    `).join('');
}

function esc(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
}

function setLoading(on) {
    loadingEl.hidden = !on;
    if (on) {
        contactsTable.hidden = true;
        emptyState.hidden = true;
    }
}

// --- Modal ---
function openModal() {
    contactModal.classList.add('active');
}

function closeModal() {
    contactModal.classList.remove('active');
    contactForm.reset();
    contactIdInput.value = '';
}

function openAdd() {
    modalTitle.textContent = 'Add Contact';
    document.getElementById('save-btn').textContent = 'Save';
    contactForm.reset();
    contactIdInput.value = '';
    openModal();
}

function openEdit(id) {
    const c = contacts.find(x => x.id === id);
    if (!c) return;

    modalTitle.textContent = 'Edit Contact';
    document.getElementById('save-btn').textContent = 'Update';
    contactIdInput.value = c.id;
    document.getElementById('first-name').value = c.first_name;
    document.getElementById('last-name').value = c.last_name;
    document.getElementById('email').value = c.email || '';
    document.getElementById('phone').value = c.phone || '';
    document.getElementById('company').value = c.company || '';
    document.getElementById('notes').value = c.notes || '';
    openModal();
}

function openDelete(id, name) {
    deleteTargetId = id;
    deleteMessage.textContent = `Are you sure you want to delete ${name}?`;
    deleteModal.classList.add('active');
}

function closeDelete() {
    deleteModal.classList.remove('active');
    deleteTargetId = null;
}

// --- Toast ---
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// --- Debounce ---
function debounce(fn, ms) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), ms);
    };
}

// --- Load & Refresh ---
async function loadContacts(search = '') {
    setLoading(true);
    try {
        const data = await fetchContacts(search);
        renderContacts(data.contacts);
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        setLoading(false);
    }
}

// --- Event Listeners ---
addBtn.addEventListener('click', openAdd);

searchInput.addEventListener('input', debounce(() => {
    loadContacts(searchInput.value.trim());
}, 300));

// Sort by clicking table headers
document.querySelectorAll('th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
        const field = th.dataset.sort;
        if (currentSort.field === field) {
            currentSort.order = currentSort.order === 'asc' ? 'desc' : 'asc';
        } else {
            currentSort.field = field;
            currentSort.order = 'asc';
        }
        loadContacts(searchInput.value.trim());
    });
});

// Click row to edit
contactsBody.addEventListener('click', (e) => {
    const row = e.target.closest('tr[data-id]');
    if (row && !e.target.closest('.actions-cell')) {
        openEdit(Number(row.dataset.id));
    }
});

// Close modals
document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', () => {
        closeModal();
        closeDelete();
    });
});

document.querySelectorAll('.modal-backdrop').forEach(bd => {
    bd.addEventListener('click', () => {
        closeModal();
        closeDelete();
    });
});

// Form submit (create/update)
contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const body = {
        first_name: document.getElementById('first-name').value.trim(),
        last_name: document.getElementById('last-name').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        company: document.getElementById('company').value.trim(),
        notes: document.getElementById('notes').value.trim(),
    };

    const id = contactIdInput.value;

    try {
        if (id) {
            await api(`/contacts/${id}`, { method: 'PUT', body: JSON.stringify(body) });
            showToast('Contact updated');
        } else {
            await api('/contacts', { method: 'POST', body: JSON.stringify(body) });
            showToast('Contact created');
        }
        closeModal();
        loadContacts(searchInput.value.trim());
    } catch (err) {
        showToast(err.message, 'error');
    }
});

// Delete confirm
confirmDeleteBtn.addEventListener('click', async () => {
    if (!deleteTargetId) return;
    try {
        await api(`/contacts/${deleteTargetId}`, { method: 'DELETE' });
        showToast('Contact deleted');
        closeDelete();
        loadContacts(searchInput.value.trim());
    } catch (err) {
        showToast(err.message, 'error');
    }
});

// --- Init ---
loadContacts();
