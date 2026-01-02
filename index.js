let db;
const DB_NAME = 'DemoDatabase-PWA';
const DB_VERSION = 2;

function initDB() {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
        console.error('Database failed to open');
    };

    request.onsuccess = () => {
        db = request.result;
        console.log('Database opened successfully');
        loadTodos();
        loadUsers();
        loadDraft();
        loadFiles();
        startAutoSave();
    };

    request.onupgradeneeded = (e) => {
        db = e.target.result;

        // Create Todos store
        if (!db.objectStoreNames.contains('todos')) {
            const todoStore = db.createObjectStore('todos', { keyPath: 'id', autoIncrement: true });
            todoStore.createIndex('priority', 'priority', { unique: false });
        }

        // Create Users store
        if (!db.objectStoreNames.contains('users')) {
            const userStore = db.createObjectStore('users', { keyPath: 'id', autoIncrement: true });
            userStore.createIndex('email', 'email', { unique: true });
            userStore.createIndex('city', 'city', { unique: false });
        }

        // Create Drafts store
        if (!db.objectStoreNames.contains('drafts')) {
            db.createObjectStore('drafts', { keyPath: 'formId' });
        }

        // Create Files store (New in Version 2)
        if (!db.objectStoreNames.contains('files')) {
            const fileStore = db.createObjectStore('files', { keyPath: 'id', autoIncrement: true });
            fileStore.createIndex('type', 'type', { unique: false });
        }
    };
}

// Demo 1: Todo Functions
function addTodo() {
    const text = document.getElementById('todoText').value;
    const priority = document.getElementById('todoPriority').value;

    if (!text.trim()) {
        alert('Please enter a todo task');
        return;
    }

    const transaction = db.transaction(['todos'], 'readwrite');
    const store = transaction.objectStore('todos');

    const todo = {
        text: text,
        priority: priority,
        completed: false,
        createdAt: new Date().toISOString()
    };

    const request = store.add(todo);

    request.onsuccess = () => {
        document.getElementById('todoText').value = '';
        loadTodos();
        showMessage('todoOutput', 'Todo added successfully!', 'success');
    };

    request.onerror = () => {
        showMessage('todoOutput', 'Error adding todo', 'error');
    };
}

function loadTodos() {
    const transaction = db.transaction(['todos'], 'readonly');
    const store = transaction.objectStore('todos');
    const request = store.getAll();

    request.onsuccess = () => {
        const todos = request.result;
        const output = document.getElementById('todoOutput');

        if (todos.length === 0) {
            output.innerHTML = '<p style="color: #999;">No todos yet. Add one above!</p>';
            return;
        }

        output.innerHTML = todos.map(todo => `
                    <div class="item">
                        <div>
                            <strong>${todo.text}</strong><br>
                            <small>Priority: ${todo.priority} | ${new Date(todo.createdAt).toLocaleString()}</small>
                        </div>
                        <button onclick="deleteTodo(${todo.id})">Delete</button>
                    </div>
                `).join('');
    };
}

function deleteTodo(id) {
    const transaction = db.transaction(['todos'], 'readwrite');
    const store = transaction.objectStore('todos');
    const request = store.delete(id);

    request.onsuccess = () => {
        loadTodos();
    };
}

function clearTodos() {
    const transaction = db.transaction(['todos'], 'readwrite');
    const store = transaction.objectStore('todos');
    const request = store.clear();

    request.onsuccess = () => {
        loadTodos();
        showMessage('todoOutput', 'All todos cleared!', 'success');
    };
}

// Demo 2: User Functions
function addUser() {
    const name = document.getElementById('userName').value;
    const email = document.getElementById('userEmail').value;
    const age = parseInt(document.getElementById('userAge').value);
    const city = document.getElementById('userCity').value;

    if (!name || !email || !age || !city) {
        alert('Please fill all fields');
        return;
    }

    const transaction = db.transaction(['users'], 'readwrite');
    const store = transaction.objectStore('users');

    const user = { name, email, age, city, createdAt: new Date().toISOString() };

    const request = store.add(user);

    request.onsuccess = () => {
        document.getElementById('userName').value = '';
        document.getElementById('userEmail').value = '';
        document.getElementById('userAge').value = '';
        document.getElementById('userCity').value = '';
        loadUsers();
        showMessage('userOutput', 'User added successfully!', 'success');
    };

    request.onerror = () => {
        showMessage('userOutput', 'Error: Email already exists!', 'error');
    };
}

function loadUsers() {
    const transaction = db.transaction(['users'], 'readonly');
    const store = transaction.objectStore('users');
    const request = store.getAll();

    request.onsuccess = () => {
        const users = request.result;
        const output = document.getElementById('userOutput');

        if (users.length === 0) {
            output.innerHTML = '<p style="color: #999;">No users yet. Add one above!</p>';
            return;
        }

        output.innerHTML = users.map(user => `
                    <div class="item">
                        <div>
                            <strong>${user.name}</strong> (${user.age} years)<br>
                            <small>📧 ${user.email} | 📍 ${user.city}</small>
                        </div>
                        <button onclick="deleteUser(${user.id})">Delete</button>
                    </div>
                `).join('');
    };
}

function searchByEmail() {
    const email = document.getElementById('searchEmail').value.trim();

    if (!email) {
        loadUsers();
        return;
    }

    const transaction = db.transaction(['users'], 'readonly');
    const store = transaction.objectStore('users');
    const index = store.index('email');
    const request = index.get(email);

    request.onsuccess = () => {
        const user = request.result;
        const output = document.getElementById('userOutput');

        if (!user) {
            output.innerHTML = '<p style="color: #999;">No user found with that email</p>';
            return;
        }

        output.innerHTML = `
                    <div class="item">
                        <div>
                            <strong>${user.name}</strong> (${user.age} years)<br>
                            <small>📧 ${user.email} | 📍 ${user.city}</small>
                        </div>
                        <button onclick="deleteUser(${user.id})">Delete</button>
                    </div>
                `;
    };
}

function deleteUser(id) {
    const transaction = db.transaction(['users'], 'readwrite');
    const store = transaction.objectStore('users');
    const request = store.delete(id);

    request.onsuccess = () => {
        loadUsers();
    };
}

function clearUsers() {
    const transaction = db.transaction(['users'], 'readwrite');
    const store = transaction.objectStore('users');
    const request = store.clear();

    request.onsuccess = () => {
        loadUsers();
        showMessage('userOutput', 'All users cleared!', 'success');
    };
}

// Demo 3: Form Draft Functions
let autoSaveInterval;

function startAutoSave() {
    autoSaveInterval = setInterval(() => {
        const name = document.getElementById('formName').value;
        const email = document.getElementById('formEmail').value;
        const message = document.getElementById('formMessage').value;

        if (name || email || message) {
            saveDraft(true);
        }
    }, 2000);
}

function saveDraft(isAuto = false) {
    const transaction = db.transaction(['drafts'], 'readwrite');
    const store = transaction.objectStore('drafts');

    const draft = {
        formId: 'applicationForm',
        name: document.getElementById('formName').value,
        email: document.getElementById('formEmail').value,
        message: document.getElementById('formMessage').value,
        savedAt: new Date().toISOString()
    };

    const request = store.put(draft);

    request.onsuccess = () => {
        if (!isAuto) {
            showMessage('draftOutput', 'Draft saved successfully!', 'success');
        }
        loadDraft();
    };
}

function loadDraft() {
    const transaction = db.transaction(['drafts'], 'readonly');
    const store = transaction.objectStore('drafts');
    const request = store.get('applicationForm');

    request.onsuccess = () => {
        const draft = request.result;
        const output = document.getElementById('draftOutput');

        if (!draft) {
            output.innerHTML = '<p style="color: #999;">No saved draft</p>';
            return;
        }

        document.getElementById('formName').value = draft.name || '';
        document.getElementById('formEmail').value = draft.email || '';
        document.getElementById('formMessage').value = draft.message || '';

        output.innerHTML = `
                    <div style="background: #d4edda; padding: 10px; border-radius: 5px;">
                        <strong>✅ Draft loaded!</strong><br>
                        <small>Last saved: ${new Date(draft.savedAt).toLocaleString()}</small>
                    </div>
                `;
    };
}

function clearDraft() {
    const transaction = db.transaction(['drafts'], 'readwrite');
    const store = transaction.objectStore('drafts');
    const request = store.delete('applicationForm');

    request.onsuccess = () => {
        document.getElementById('formName').value = '';
        document.getElementById('formEmail').value = '';
        document.getElementById('formMessage').value = '';
        showMessage('draftOutput', 'Draft cleared!', 'success');
    };
}

// Demo 4: File Upload Functions
function saveFile() {
    const input = document.getElementById('fileInput');
    const file = input.files[0];

    if (!file) {
        alert('Please select a file first');
        return;
    }

    // Read file content
    const reader = new FileReader();

    reader.onload = (e) => {
        const fileData = {
            name: file.name,
            type: file.type,
            size: file.size,
            data: file, // Store the Blob directly
            uploadedAt: new Date().toISOString()
        };

        const transaction = db.transaction(['files'], 'readwrite');
        const store = transaction.objectStore('files');
        const request = store.add(fileData);

        request.onsuccess = () => {
            input.value = ''; // Clear input
            loadFiles();
            showMessage('fileOutputMsg', 'File uploaded successfully!', 'success');
        };

        request.onerror = () => {
            showMessage('fileOutputMsg', 'Error uploading file', 'error');
        };
    };

    reader.readAsArrayBuffer(file);
}

function loadFiles() {
    const transaction = db.transaction(['files'], 'readonly');
    const store = transaction.objectStore('files');
    const request = store.getAll();

    request.onsuccess = () => {
        const files = request.result;
        const output = document.getElementById('fileOutput');

        if (files.length === 0) {
            output.innerHTML = '<p style="grid-column: 1/-1; color: #999;">No files uploaded yet.</p>';
            return;
        }

        output.innerHTML = files.map(file => {
            // Create object URL for preview
            const blob = new Blob([file.data], { type: file.type });
            const url = URL.createObjectURL(blob);

            const isImage = file.type.startsWith('image/');
            const preview = isImage
                ? `<img src="${url}" style="width: 100%; height: 100px; object-fit: cover; border-radius: 5px; margin-bottom: 5px;">`
                : `<div style="width: 100%; height: 100px; display: flex; align-items: center; justify-content: center; background: #eee; border-radius: 5px; margin-bottom: 5px; font-size: 2em;">📄</div>`;

            return `
                <div class="file-card" style="background: #fff; padding: 10px; border-radius: 5px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); border: 1px solid #eee;">
                    ${preview}
                    <div style="font-size: 0.8em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"><strong>${file.name}</strong></div>
                    <div style="font-size: 0.7em; color: #666;">${(file.size / 1024).toFixed(1)} KB</div>
                    <button onclick="deleteFile(${file.id})" style="width: 100%; margin-top: 5px; background: #dc3545; padding: 5px;">Delete</button>
                    <a href="${url}" download="${file.name}" style="display: block; text-align: center; font-size: 0.8em; margin-top: 5px; color: #667eea; text-decoration: none;">Download</a>
                </div>
            `;
        }).join('');
    };
}

function deleteFile(id) {
    const transaction = db.transaction(['files'], 'readwrite');
    const store = transaction.objectStore('files');
    const request = store.delete(id);

    request.onsuccess = () => {
        loadFiles();
    };
}

function clearFiles() {
    const transaction = db.transaction(['files'], 'readwrite');
    const store = transaction.objectStore('files');
    const request = store.clear();

    request.onsuccess = () => {
        loadFiles();
        showMessage('fileOutputMsg', 'All files cleared!', 'success');
    };
}

// Helper function
function showMessage(outputId, message, type) {
    const output = document.getElementById(outputId);
    const color = type === 'success' ? '#28a745' : '#dc3545';
    const tempMsg = document.createElement('div');
    tempMsg.style.cssText = `background: ${color}; color: white; padding: 10px; border-radius: 5px; margin-bottom: 10px;`;
    tempMsg.textContent = message;
    output.insertBefore(tempMsg, output.firstChild);

    setTimeout(() => tempMsg.remove(), 3000);
}

// Check Storage Quota Function
async function checkStorageQuota() {
    const output = document.getElementById('quotaOutput');

    if (!navigator.storage || !navigator.storage.estimate) {
        output.innerHTML = '<p style="color: #dc3545;">❌ Storage API tidak tersedia di browser ini</p>';
        return;
    }

    try {
        const estimate = await navigator.storage.estimate();
        const usage = estimate.usage || 0;
        const quota = estimate.quota || 0;

        const usageMB = (usage / 1024 / 1024).toFixed(2);
        const quotaMB = (quota / 1024 / 1024).toFixed(2);
        const quotaGB = (quota / 1024 / 1024 / 1024).toFixed(2);
        const percentage = ((usage / quota) * 100).toFixed(2);

        // Check for persistent storage
        let persistentStatus = 'Unknown';
        if (navigator.storage && navigator.storage.persisted) {
            const isPersisted = await navigator.storage.persisted();
            persistentStatus = isPersisted ? '✅ Granted' : '⚠️ Not Granted';
        }

        output.innerHTML = `
                    <div style="background: #d4edda; padding: 15px; border-radius: 5px; margin-bottom: 10px;">
                        <h4 style="margin-bottom: 10px; color: #155724;">📊 Storage Information</h4>
                        <p><strong>Total Quota:</strong> ${quotaMB} MB (${quotaGB} GB)</p>
                        <p><strong>Currently Used:</strong> ${usageMB} MB (${percentage}%)</p>
                        <p><strong>Available:</strong> ${((quota - usage) / 1024 / 1024).toFixed(2)} MB</p>
                        <p><strong>Persistent Storage:</strong> ${persistentStatus}</p>
                    </div>
                    <div style="background: #fff3cd; padding: 15px; border-radius: 5px;">
                        <p><strong>💡 Browser Info:</strong></p>
                        <p style="font-size: 0.9em;">
                            Anda menggunakan: ${navigator.userAgent.includes('Chrome') ? 'Chrome/Chromium-based' :
                navigator.userAgent.includes('Firefox') ? 'Firefox' :
                    navigator.userAgent.includes('Safari') ? 'Safari' : 'Unknown Browser'}
                        </p>
                    </div>
                `;

        // Add request persistent storage button if not granted
        if (navigator.storage && navigator.storage.persist && persistentStatus === '⚠️ Not Granted') {
            const persistBtn = document.createElement('button');
            persistBtn.textContent = 'Request Persistent Storage';
            persistBtn.style.cssText = 'margin-top: 10px; width: 100%;';
            persistBtn.onclick = async () => {
                const granted = await navigator.storage.persist();
                if (granted) {
                    alert('✅ Persistent storage granted!');
                    checkStorageQuota();
                } else {
                    alert('❌ Persistent storage denied');
                }
            };
            output.appendChild(persistBtn);
        }
    } catch (error) {
        output.innerHTML = `<p style="color: #dc3545;">Error: ${error.message}</p>`;
    }
}

// Initialize on load
window.onload = initDB;