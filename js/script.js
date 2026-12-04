 const SECRET_KEY = "PinkBlackSecret2026";
let messages = JSON.parse(localStorage.getItem('chatMessages')) || [];
let typingTimer1, typingTimer2;

window.onload = () => {
    renderMessages();
};

// 1. التشفير وفك التشفير الأوفلاين (XOR + Base64)
function encryptOffline(text) {
    let result = '';
    for (let i = 0; i < text.length; i++) {
        result += String.fromCharCode(text.charCodeAt(i) ^ SECRET_KEY.charCodeAt(i % SECRET_KEY.length));
    }
    return btoa(unescape(encodeURIComponent(result)));
}

function decryptOffline(cipherText) {
    let decoded = decodeURIComponent(escape(atob(cipherText)));
    let result = '';
    for (let i = 0; i < decoded.length; i++) {
        result += String.fromCharCode(decoded.charCodeAt(i) ^ SECRET_KEY.charCodeAt(i % SECRET_KEY.length));
    }
    return result;
}

// 2. إرسال الرسالة
function sendMessage(sender) {
    const inputId = sender === 1 ? 'user1-input' : 'user2-input';
    const inputField = document.getElementById(inputId);
    const originalText = inputField.value.trim();

    if (!originalText) return;

    document.getElementById(sender === 1 ? 'typing-2' : 'typing-1').style.display = 'none';
    document.getElementById(`emoji-${sender}`).style.display = 'none';

    const encryptedText = encryptOffline(originalText);
    const now = new Date();
    const timeString = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });

    messages.forEach(msg => {
        if (msg.sender !== sender) {
            msg.read = true;
        }
    });

    const newMsg = {
        id: Date.now(),
        sender: sender,
        cipher: encryptedText,
        time: timeString,
        read: false,
        deletedFor1: false,
        deletedFor2: false,
        deletedForEveryone: false
    };

    messages.push(newMsg);
    saveAndRender();
    inputField.value = '';
}

// 3. حفظ في LocalStorage ورسم الشات
function saveAndRender() {
    localStorage.setItem('chatMessages', JSON.stringify(messages));
    renderMessages();
}

function renderMessages() {
    const chat1 = document.getElementById('user1-chat');
    const chat2 = document.getElementById('user2-chat');
    const serverContent = document.getElementById('server-content');

    chat1.innerHTML = '';
    chat2.innerHTML = '';
    serverContent.innerHTML = '';

    messages.forEach(msg => {
        if (!msg.deletedForEveryone) {
            serverContent.innerHTML += `<div><span style="color:#fff;">[ENC]:</span> ${msg.cipher}</div><hr style="border-color:#222;">`;
        }

        if (!msg.deletedFor1) {
            chat1.appendChild(createMsgElement(msg, 1));
        }

        if (!msg.deletedFor2) {
            chat2.appendChild(createMsgElement(msg, 2));
        }
    });

    chat1.scrollTop = chat1.scrollHeight;
    chat2.scrollTop = chat2.scrollHeight;
    serverContent.scrollTop = serverContent.scrollHeight;
}

// 4. بناء شكل فقاعة الرسالة وأزرار المسح
function createMsgElement(msg, viewer) {
    const isSender = msg.sender === viewer;
    const div = document.createElement('div');
    div.className = `msg ${isSender ? 'sent' : 'received'}`;

    if (msg.deletedForEveryone) {
        div.innerHTML = `<span class="deleted-msg">🚫 تم حذف هذه الرسالة</span>`;
        return div;
    }

    const decryptedText = decryptOffline(msg.cipher);
    const ticksHTML = isSender ? `<span class="ticks ${msg.read ? 'read' : ''}">✓✓</span>` : '';
    
    let deleteButtons = `<button class="del-btn" onclick="deleteForMe(${msg.id}, ${viewer})">مسح عندي</button>`;
    if (isSender) {
        deleteButtons += `<button class="del-btn" onclick="deleteForEveryone(${msg.id})">للجميع</button>`;
    }

    div.innerHTML = `
        <div>${decryptedText}</div>
        <div class="msg-footer">
            <span>${msg.time} ${ticksHTML}</span>
            <div class="delete-actions">${deleteButtons}</div>
        </div>
    `;
    return div;
}

// 5. دوال المسح (عندي فقط / لدى الجميع)
function deleteForMe(id, viewer) {
    const msg = messages.find(m => m.id === id);
    if (msg) {
        if (viewer === 1) msg.deletedFor1 = true;
        if (viewer === 2) msg.deletedFor2 = true;
        saveAndRender();
    }
}

function deleteForEveryone(id) {
    const msg = messages.find(m => m.id === id);
    if (msg) {
        msg.deletedForEveryone = true;
        saveAndRender();
    }
}

function clearAllChat() {
    if (confirm("هل أنتِ متأكدة من مسح المحادثة بالكامل؟")) {
        messages = [];
        saveAndRender();
    }
}

// 6. مؤشر "تكتب الآن..." والإيموجي والـ Enter
function handleTyping(sender) {
    const targetIndicator = document.getElementById(sender === 1 ? 'typing-2' : 'typing-1');
    targetIndicator.style.display = 'inline-block';

    if (sender === 1) {
        clearTimeout(typingTimer1);
        typingTimer1 = setTimeout(() => { targetIndicator.style.display = 'none'; }, 1500);
    } else {
        clearTimeout(typingTimer2);
        typingTimer2 = setTimeout(() => { targetIndicator.style.display = 'none'; }, 1500);
    }
}

function handleEnter(event, sender) {
    if (event.key === 'Enter') {
        sendMessage(sender);
    }
}

function toggleEmoji(sender) {
    const picker = document.getElementById(`emoji-${sender}`);
    picker.style.display = picker.style.display === 'flex' ? 'none' : 'flex';
}

function addEmoji(sender, emoji) {
    const input = document.getElementById(`user${sender}-input`);
    input.value += emoji;
    input.focus();
}
