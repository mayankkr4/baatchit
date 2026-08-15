const socket = io();
socket.on("connect", () => {
    console.log("✅ Socket connected:", socket.id);

    const savedUsername =
        sessionStorage.getItem("chatUsername");

    const savedAccessCode =
        sessionStorage.getItem("chatAccessCode");

    if (savedUsername && savedAccessCode) {

        console.log("🔄 Rejoining room...");

        socket.emit("join", {
            username: savedUsername,
            accessCode: savedAccessCode,
            silent: true
        });
    }
});

socket.on("disconnect", (reason) => {
    console.log("⚠️ Socket disconnected:", reason);
});

socket.on("connect_error", (error) => {
    console.error("❌ Socket connection error:", error.message);

    // Don't show an error toast immediately.
    // Socket.IO will automatically reconnect.
});
/* =====================================================
   DOM
===================================================== */

const joinOverlay = document.getElementById("join-overlay");
const app = document.getElementById("app");

const usernameInput = document.getElementById("username-input");
const accessCodeInput =
    document.getElementById("access-code-input");
const joinBtn = document.getElementById("join-btn");
const createRoomBtn =
    document.getElementById("create-room-btn");

const messagesContainer =
    document.getElementById("messages-container");

const messagesInner =
    document.getElementById("messages-inner");

const messageInput =
    document.getElementById("message-input");

const sendBtn =
    document.getElementById("send-btn");

const emojiBtn =
    document.getElementById("emoji-btn");

const emojiPicker =
    document.getElementById("emoji-picker");

const membersBtn =
    document.getElementById("members-btn");

const membersPanel =
    document.getElementById("members-panel");

const closeMembersBtn =
    document.getElementById("close-members-btn");

const membersList =
    document.getElementById("members-list");

const logoutBtn =
    document.getElementById("logout-btn");
    
    const clearChatBtn =
    document.getElementById("clear-chat-btn");

const headerEmoji =
    document.getElementById("header-emoji");

const headerRoomName =
    document.getElementById("header-room-name");

const headerRoomDesc =
    document.getElementById("header-room-desc");

const onlineCount =
    document.getElementById("online-count");

const membersCount =
    document.getElementById("members-count");

const typingBar =
    document.getElementById("typing-bar");

const typingText =
    document.getElementById("typing-text");

const toastContainer =
    document.getElementById("toast-container");


/* =====================================================
   STATE
===================================================== */

let username = sessionStorage.getItem("chatUsername") || "";
let currentRoom = sessionStorage.getItem("chatRoom") || "";
let currentAccessCode = sessionStorage.getItem("chatAccessCode") || "";
let typingTimer = null;

/* =====================================================
   EMOJIS
===================================================== */

const emojis = [
    // 😀 Faces
    "😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣",
    "😊", "😇", "🙂", "🙃", "😉", "😌", "😍", "🥰",
    "😘", "😗", "😙", "😚", "😋", "😛", "😝", "😜",
    "🤪", "🤨", "🧐", "🤓", "😎", "🤩", "🥳", "😏",
    "😒", "😞", "😔", "😟", "😕", "🙁", "☹️", "😣",
    "😖", "😫", "😩", "🥺", "😢", "😭", "😤", "😠",
    "😡", "🤬", "🤯", "😳", "🥵", "🥶", "😱", "😨",
    "😰", "😥", "😓", "🤗", "🤔", "🫡", "🤭", "🤫",
    "🤥", "😶", "😐", "😑", "😬", "🙄", "😯", "😦",
    "😧", "😮", "😲", "🥱", "😴", "🤤", "😪", "😵",
    "🤐", "🥴", "🤢", "🤮", "🤧", "😷",

    // ❤️ Hearts & Love
    "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍",
    "🤎", "💔", "❣️", "💕", "💞", "💓", "💗", "💖",
    "💘", "💝", "💟", "❤️‍🔥",

    // 👍 Gestures
    "👍", "👎", "👏", "🙌", "👐", "🤲", "🤝", "🙏",
    "👌", "✌️", "🤞", "🤟", "🤘", "🤙", "👋", "🤚",
    "🖐️", "✋", "🫶", "💪", "👊", "✊", "☝️", "👇",
    "👆", "👉", "👈",

    // 🔥 Fun & Reactions
    "🔥", "💯", "🎉", "🎊", "✨", "⭐", "🌟", "💥",
    "⚡", "💫", "💦", "💨", "🎯", "🏆", "🥇", "🥳",

    // 😂 Funny
    "🤣", "😂", "😹", "🙈", "🙉", "🙊", "💀", "👻",
    "👽", "🤖", "💩", "🤡",

    // 💻 Technology
    "💻", "🖥️", "📱", "⌨️", "🖱️", "💾", "💿",
    "📡", "🔋", "🔌", "⚙️", "🔧", "🔒", "🔑",

    // 🎮 Entertainment
    "🎮", "🕹️", "🎲", "🎯", "🎵", "🎶", "🎧", "🎤",
    "🎬", "🍿", "📺", "🎸", "🥁",

    // 🍕 Food
    "🍕", "🍔", "🍟", "🌭", "🌮", "🌯", "🍿", "🍩",
    "🍪", "🍫", "🍭", "🍰", "🎂", "🍎", "🍉", "🍓",
    "☕", "🧋", "🥤", "🍺",

    // 🐶 Animals
    "🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼",
    "🐨", "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🙈",
    "🐔", "🐧", "🐦", "🦄", "🐝", "🦋", "🐢", "🐬",

    // 🌍 Nature
    "🌸", "🌺", "🌻", "🌹", "🌷", "🌱", "🌿", "🍀",
    "🌈", "☀️", "🌙", "⭐", "🌍", "🌊", "❄️", "☁️",

    // 🚀 Objects
    "🚀", "✈️", "🚗", "🏎️", "🚲", "🏠", "🎁", "🎈",
    "📚", "📝", "💡", "📸", "🔔", "📌", "✅", "❌",

    // 🙏 Special
    "💜", "💙", "💚", "💛", "🩷", "🩵", "🤍", "🖤",
    "⭐", "🌟", "💎", "👑", "🫶", "🙏", "☮️", "☯️"
];


/* =====================================================
   UTILS
===================================================== */

function escapeHtml(value) {

    const div = document.createElement("div");

    div.textContent = value ?? "";

    return div.innerHTML;
}


function formatTime(timestamp) {

    if (!timestamp) {
        return "";
    }

    const date = new Date(timestamp);

    if (isNaN(date.getTime())) {
        return "";
    }

    return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });
}


function showToast(message, type = "success") {

    if (!toastContainer) {
        alert(message);
        return;
    }

    const toast =
        document.createElement("div");

    toast.className =
        `toast ${type}`;

    toast.textContent =
        message;

    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}


function scrollToBottom() {

    if (!messagesContainer) {
        return;
    }

    requestAnimationFrame(() => {

        messagesContainer.scrollTop =
            messagesContainer.scrollHeight;

    });
}


/* =====================================================
   ROOM HEADER
===================================================== */

function updateRoomHeader() {

    if (headerEmoji) {
        headerEmoji.textContent = "💬";
    }

    if (headerRoomName) {
        headerRoomName.textContent = "General";
    }

    if (headerRoomDesc) {
        headerRoomDesc.textContent =
            "General discussions";
    }
}


/* =====================================================
   EMOJI PICKER
===================================================== */

function renderEmojiPicker() {

    if (!emojiPicker) {
        console.error("❌ emoji-picker NOT FOUND");
        return;
    }

    emojiPicker.innerHTML = "";

    const grid =
        document.createElement("div");

    grid.className =
        "emoji-grid";

    emojis.forEach(function (emoji) {

        const button =
            document.createElement("button");

        button.type = "button";

        button.className =
            "emoji-item";

        button.textContent =
            emoji;

        grid.appendChild(button);

    });

    emojiPicker.appendChild(grid);

    console.log(
        "✅ Emoji picker rendered:",
        emojis.length
    );
}


/* =====================================================
   ⭐ EMOJI BUTTON
===================================================== */

if (emojiBtn && emojiPicker && messageInput) {

    /* OPEN / CLOSE PICKER */

    emojiBtn.addEventListener(
        "click",
        function (event) {

            event.preventDefault();
            event.stopPropagation();

            console.log(
                "😀 Emoji button clicked"
            );

            emojiPicker.classList.toggle(
                "open"
            );

        }
    );


    /* SELECT EMOJI */

    emojiPicker.addEventListener(
        "click",
        function (event) {

            event.preventDefault();
            event.stopPropagation();

            const button =
                event.target.closest(
                    ".emoji-item"
                );

            if (!button) {
                return;
            }


            const emoji =
                button.textContent.trim();


            if (!emoji) {
                return;
            }


            /* Cursor position */

            const start =
                messageInput.selectionStart ??
                messageInput.value.length;

            const end =
                messageInput.selectionEnd ??
                messageInput.value.length;


            /* Current text */

            const text =
                messageInput.value;


            /* Insert emoji */

            messageInput.value =
                text.slice(0, start) +
                emoji +
                text.slice(end);


            /* Cursor after emoji */

            const cursor =
                start + emoji.length;


            messageInput.focus();

            messageInput.setSelectionRange(
                cursor,
                cursor
            );


            /* Resize textarea */

            messageInput.style.height =
                "auto";

            messageInput.style.height =
                Math.min(
                    messageInput.scrollHeight,
                    120
                ) + "px";


            /* Enable send */

            if (sendBtn) {

                sendBtn.disabled =
                    messageInput.value.trim().length === 0;

            }


            /* Close picker */

            emojiPicker.classList.remove(
                "open"
            );

        }
    );

}


/* =====================================================
   MESSAGES
===================================================== */

function clearMessages() {

    if (!messagesInner) {
        return;
    }

    messagesInner.innerHTML = "";
}


function renderSystemMessage(text) {

    if (!messagesInner) {
        return;
    }

    const element =
        document.createElement("div");

    element.className =
        "msg-system";

    element.innerHTML = `
        <span class="msg-system-text">
            ${escapeHtml(text)}
        </span>
    `;

    messagesInner.appendChild(element);

    scrollToBottom();
}


function renderMessage(message) {

    if (!message || !messagesInner) {
        return;
    }


    /* SYSTEM MESSAGE */

    if (message.type === "system") {

        renderSystemMessage(
            message.text
        );

        return;
    }


    const id =
    String(
        message._id ||
        message.id ||
        `${Date.now()}-${Math.random()}`
    );

    /* Prevent duplicate */

    if (
        document.querySelector(
            `[data-message-id="${CSS.escape(id)}"]`
        )
    ) {
        return;
    }


    const messageUsername =
        message.username ||
        "User";


    const messageText =
        message.text ||
        "";


    const isOwn =
        message.senderId === socket.id ||
        messageUsername === username;


    const row =
        document.createElement("div");


    row.className =
        `msg-row ${isOwn ? "own" : "other"}`;


    row.dataset.messageId =
        id;



    const deleteButton =
        isOwn
            ? `
                <button
                    type="button"
                    class="delete-message-btn"
                    data-message-id="${escapeHtml(id)}"
                    title="Delete message"
                >
                    <i class="fa-solid fa-trash"></i>
                </button>
            `
            : "";


    row.innerHTML = `

        <div class="msg-content">

            <div class="msg-header">

                <span class="msg-username">
                    ${escapeHtml(messageUsername)}
                </span>

                <span class="msg-time">
                    ${formatTime(message.timestamp)}
                </span>

            </div>

            <div class="message-wrapper">

                <div class="msg-bubble ${isOwn ? "own" : "other"}">
                    ${escapeHtml(messageText)}
                </div>

                ${deleteButton}

            </div>

        </div>
    `;


    messagesInner.appendChild(row);

    scrollToBottom();
}


/* =====================================================
   MEMBERS
===================================================== */

function updateMembers(members) {

    if (!Array.isArray(members)) {
        members = [];
    }


    if (membersList) {
        membersList.innerHTML = "";
    }


    if (onlineCount) {
        onlineCount.textContent =
            members.length;
    }


    if (membersCount) {

        membersCount.textContent =
            `${members.length} ${
                members.length === 1
                    ? "person"
                    : "people"
            } online`;
    }


    if (members.length === 0) {

        if (membersList) {

            membersList.innerHTML = `
                <li class="members-empty">
                    No one is online
                </li>
            `;

        }

        return;
    }


    members.forEach(member => {

        const name =
            typeof member === "string"
                ? member
                : member.username || "User";


        const item =
            document.createElement("li");


        item.className =
            "member-item";


        item.innerHTML = `

            <div class="member-avatar">
                ${escapeHtml(
                    name.charAt(0).toUpperCase()
                )}
            </div>

            <span class="member-name">
                ${escapeHtml(name)}
            </span>

            ${
                name === username
                    ? `<span class="member-you">You</span>`
                    : ""
            }

        `;


        membersList.appendChild(item);

    });
}



/* =====================================================
   JOIN CHAT
===================================================== */

function joinChat() {

    const name = usernameInput
        ? usernameInput.value.trim()
        : "";

    const accessCode = accessCodeInput
        ? accessCodeInput.value.trim().toUpperCase()
        : "";

    if (!name) {
        showToast("Please enter your name.", "error");
        usernameInput?.focus();
        return;
    }

    if (!accessCode) {
        showToast("Please enter the room code.", "error");
        accessCodeInput?.focus();
        return;
    }

    username = name.substring(0, 24);
    currentAccessCode = accessCode;

    console.log("JOIN BUTTON WORKING");
    console.log("Username:", username);
    console.log("Room Code:", accessCode);
    console.log("Socket connected:", socket.connected);

    if (!socket.connected) {
        showToast(
            "Connecting to server, please try again.",
            "error"
        );

        socket.connect();
        return;
    }

    socket.emit("join", {
        username: username,
        accessCode: accessCode
    });

    console.log("JOIN REQUEST SENT");
}
/* =====================================================
   JOIN BUTTON
===================================================== */

if (joinBtn) {

    joinBtn.addEventListener(
        "click",
        function (event) {

            event.preventDefault();

            event.stopPropagation();

            joinChat();

        }
    );

} else {

    console.error(
        "❌ join-btn NOT FOUND"
    );

}
/* =====================================================
   CREATE ROOM
===================================================== */

if (createRoomBtn) {

    createRoomBtn.addEventListener(
        "click",
        async function () {

            const name = usernameInput
                ? usernameInput.value.trim()
                : "";

            if (!name) {
                showToast(
                    "Please enter your name first.",
                    "error"
                );

                usernameInput?.focus();
                return;
            }

            try {

                const token = localStorage.getItem("token");

if (!token) {
    showToast("Please login first.", "error");
    return;
}

const response = await fetch(
    "/api/rooms/create",
    {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
            name: "Chat Room",
            maxUsers: 50
        })
    }
);

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(
                        data.message ||
                        "Unable to create room"
                    );
                }

                const code = data.room.accessCode;

                if (accessCodeInput) {
                    accessCodeInput.value = code;
                }

                showToast(
                    `Room created! Code: ${code}`,
                    "success"
                );

                console.log(
                    "✅ ROOM CREATED:",
                    code
                );

            } catch (error) {

                console.error(
                    "❌ CREATE ROOM ERROR:",
                    error
                );

                showToast(
                    error.message ||
                    "Unable to create room",
                    "error"
                );

            } finally {

                createRoomBtn.disabled = false;

            }
        }
    );

}


/* =====================================================
   ENTER KEY - JOIN
===================================================== */

if (usernameInput) {

    usernameInput.addEventListener(
        "keydown",
        function (event) {

            if (event.key === "Enter") {

                event.preventDefault();

                joinChat();

            }

        }
    );

}


/* =====================================================
   SEND MESSAGE
===================================================== */

function sendMessage() {

    if (!messageInput) {
        return;
    }


    const text =
        messageInput.value.trim();


    if (!text) {
        return;
    }


    if (!username) {

        showToast(
            "Please enter the chat first.",
            "error"
        );

        return;
    }


    socket.emit(
        "send_message",
        {
            text: text
        }
    );


    messageInput.value = "";

    messageInput.style.height =
        "auto";


    if (sendBtn) {
        sendBtn.disabled = true;
    }


    socket.emit(
        "stop_typing"
    );


    clearTimeout(
        typingTimer
    );
}


/* =====================================================
   SEND BUTTON
===================================================== */

if (sendBtn) {

    sendBtn.addEventListener(
        "click",
        function (event) {

            event.preventDefault();

            sendMessage();

        }
    );

}


/* =====================================================
   MESSAGE INPUT
===================================================== */

if (messageInput) {

    messageInput.addEventListener(
        "input",
        function () {

            const hasText =
                messageInput.value.trim().length > 0;


            if (sendBtn) {

                sendBtn.disabled =
                    !hasText;

            }


            messageInput.style.height =
                "auto";


            messageInput.style.height =
                Math.min(
                    messageInput.scrollHeight,
                    120
                ) + "px";


            if (username) {

                socket.emit(
                    "typing"
                );

            }


            clearTimeout(
                typingTimer
            );


            typingTimer =
                setTimeout(
                    function () {

                        socket.emit(
                            "stop_typing"
                        );

                    },
                    1000
                );

        }
    );


    messageInput.addEventListener(
        "keydown",
        function (event) {

            if (
                event.key === "Enter" &&
                !event.shiftKey
            ) {

                event.preventDefault();

                sendMessage();

            }

        }
    );

}


/* =====================================================
   MEMBERS
===================================================== */

if (membersBtn && membersPanel) {

    membersBtn.addEventListener(
        "click",
        function () {

            membersPanel.classList.toggle(
                "hidden"
            );

            socket.emit(
                "get_members"
            );

        }
    );

}


if (closeMembersBtn && membersPanel) {

    closeMembersBtn.addEventListener(
        "click",
        function () {

            membersPanel.classList.add(
                "hidden"
            );

        }
    );

}


/* =====================================================
   DELETE MESSAGE
===================================================== */

document.addEventListener(
    "click",
    function (event) {

        const button =
            event.target.closest(
                ".delete-message-btn"
            );


        if (!button) {
            return;
        }


        const messageId =
            button.dataset.messageId;


        if (!messageId) {
            return;
        }


        if (
            !confirm(
                "Delete this message?"
            )
        ) {
            return;
        }


        socket.emit(
            "delete-message",
            {
                messageId: messageId
            }
        );

    }
);


/* =====================================================
   MESSAGE DELETED
===================================================== */

socket.on(
    "message-deleted",
    function (data) {

        const messageId =
            typeof data === "string"
                ? data
                : data?.messageId;


        if (!messageId) {
            return;
        }


        const element =
            document.querySelector(
                `[data-message-id="${CSS.escape(
                    String(messageId)
                )}"]`
            );


        if (element) {

            element.remove();

            showToast(
                "Message deleted"
            );

        }

    }
);
/* =====================================================
   ROOM CLEARED
===================================================== */

socket.on(
  "room-cleared",
  function () {

      clearMessages();

      showToast(
          "Chat cleared successfully"
      );

  }
);

/* =====================================================
   SERVER MESSAGE
===================================================== */

socket.on(
    "message",
    function (message) {

       
            
           
        

        renderMessage(
            message
        );

    }
);
socket.on("join-success", function (data) {

    

    currentRoom = data.roomId;
currentAccessCode = data.accessCode;

sessionStorage.setItem(
    "chatRoom",
    data.roomId
);

sessionStorage.setItem(
    "chatAccessCode",
    data.accessCode
);

sessionStorage.setItem(
    "chatUsername",
    username
);

    if (headerRoomName) {
        headerRoomName.textContent =
        username;
    }

    if (headerRoomDesc) {
        headerRoomDesc.textContent =
            `Room Code: ${data.accessCode}`;
    }

    if (joinOverlay) {
        joinOverlay.classList.remove("active");
    }

    if (app) {
        app.classList.remove("hidden");
    }

    showToast(
        `Joined ${data.roomName} successfully!`
    );

    

    if (messageInput) {
        messageInput.focus();
    }

});
socket.on("join-error", function (data) {

    console.error("❌ JOIN ERROR:", data);

    showToast(
        data?.message || "Unable to join room",
        "error"
    );

});


/* =====================================================
   MESSAGE HISTORY
===================================================== */

socket.on(
    "message_history",
    function (history) {

        
           
            
        


        clearMessages();


        if (!Array.isArray(history)) {
            return;
        }


        history.forEach(
            renderMessage
        );


        scrollToBottom();

    }
);


/* =====================================================
   MEMBERS FROM SERVER
===================================================== */

socket.on(
    "members",
    function (members) {

        
           
            
        

        updateMembers(
            members
        );

    }
);


socket.on(
    "online-count",
    function (count) {

        if (onlineCount) {

            onlineCount.textContent =
                count;

        }

    }
);


/* =====================================================
   TYPING
===================================================== */

socket.on(
    "user-typing",
    function (data) {

        if (!data) {
            return;
        }


        if (
            data.username === username
        ) {
            return;
        }


        if (typingText) {

            typingText.textContent =
                `${data.username} is typing...`;

        }


        if (typingBar) {

            typingBar.classList.add(
                "active"
            );

        }

    }
);


socket.on(
    "user-stop-typing",
    function () {

        if (typingBar) {

            typingBar.classList.remove(
                "active"
            );

        }

    }
);


/* =====================================================
   EXIT CHAT
===================================================== */

function exitChat() {

    if (
        !confirm(
            "Are you sure you want to exit?"
        )
    ) {
        return;
    }


    socket.emit(
        "leave-chat"
    );


    username = "";
    currentRoom = "";
currentAccessCode = "";

sessionStorage.removeItem("chatUsername");
sessionStorage.removeItem("chatRoom");
sessionStorage.removeItem("chatAccessCode");


    if (app) {

        app.classList.add(
            "hidden"
        );

    }


    if (joinOverlay) {

        joinOverlay.classList.add(
            "active"
        );

    }


    if (usernameInput) {

        usernameInput.value = "";

        usernameInput.focus();

    }


    if (messageInput) {

        messageInput.value = "";

        messageInput.style.height =
            "auto";

    }


    if (emojiPicker) {

        emojiPicker.classList.remove(
            "open"
        );

    }


    updateMembers([]);

    clearMessages();

}


if (logoutBtn) {

    logoutBtn.addEventListener(
        "click",
        exitChat
    );

}


/* =====================================================
   SOCKET CONNECTION
===================================================== */

socket.on("connect", function () {

    console.log("✅ SOCKET CONNECTED:", socket.id);

    const savedUsername =
        sessionStorage.getItem("chatUsername");

    const savedRoom =
        sessionStorage.getItem("chatRoom");

    const savedAccessCode =
        sessionStorage.getItem("chatAccessCode");

    if (savedUsername && savedRoom && savedAccessCode) {

        username = savedUsername;
        currentRoom = savedRoom;
        currentAccessCode = savedAccessCode;

        // Chat screen dikhao
        if (joinOverlay) {
            joinOverlay.classList.remove("active");
        }

        if (app) {
            app.classList.remove("hidden");
        }

        console.log("🔄 Rejoining room:", savedAccessCode);

        

    } else {

        // Session nahi hai → Join screen
        if (joinOverlay) {
            joinOverlay.classList.add("active");
        }

        if (app) {
            app.classList.add("hidden");
        }
    }

});

/* =====================================================
   INITIALIZE
===================================================== */

renderEmojiPicker();

updateRoomHeader();

updateMembers([]);

const savedUsername = sessionStorage.getItem("chatUsername");
const savedRoom = sessionStorage.getItem("chatRoom");
const savedAccessCode = sessionStorage.getItem("chatAccessCode");

if (savedUsername && savedRoom && savedAccessCode) {

    username = savedUsername;
    currentRoom = savedRoom;
    currentAccessCode = savedAccessCode;

    joinOverlay?.classList.remove("active");
    app?.classList.remove("hidden");

} else {

    joinOverlay?.classList.add("active");
    app?.classList.add("hidden");
}
/* =====================================================
   LANDING SLIDESHOW
===================================================== */

const slidePrev =
    document.getElementById("slide-prev");

const slideNext =
    document.getElementById("slide-next");

const sliderDots =
    document.querySelectorAll(".slider-dot");

let currentSlide = 0;


/*
 * Slide data
 */

const landingSlides = [

    {
        title: "BAATCHIT",
        description:
            "Enter your name and join the conversation. No registration required."
    },

    {
        title: "CONNECT",
        description:
            "Meet people, share ideas and stay connected in real-time."
    },

    {
        title: "CHAT FREELY",
        description:
            "Simple, fast and secure conversations without unnecessary complexity."
    }

];


function updateLandingSlide() {

    const slideTitle =
        document.querySelector(
            ".slide-content h2"
        );

    const slideDescription =
        document.querySelector(
            ".slide-description"
        );


    if (!slideTitle || !slideDescription) {
        return;
    }


    slideTitle.style.opacity = "0";
    slideDescription.style.opacity = "0";


    setTimeout(() => {

        slideTitle.textContent =
            landingSlides[currentSlide].title;

        slideDescription.textContent =
            landingSlides[currentSlide].description;


        slideTitle.style.opacity = "1";
        slideDescription.style.opacity = "1";

    }, 150);


    sliderDots.forEach(
        (dot, index) => {

            dot.classList.toggle(
                "active",
                index === currentSlide
            );

        }
    );

}


function nextLandingSlide() {

    currentSlide =
        (currentSlide + 1) %
        landingSlides.length;

    updateLandingSlide();

}


function previousLandingSlide() {

    currentSlide =
        (currentSlide - 1 +
        landingSlides.length) %
        landingSlides.length;

    updateLandingSlide();

}


/* NEXT */

if (slideNext) {

    slideNext.addEventListener(
        "click",
        nextLandingSlide
    );

}


/* PREVIOUS */

if (slidePrev) {

    slidePrev.addEventListener(
        "click",
        previousLandingSlide
    );

}


/* DOTS */

sliderDots.forEach(
    (dot, index) => {

        dot.addEventListener(
            "click",
            () => {

                currentSlide = index;

                updateLandingSlide();

            }
        );

    }
);


/* AUTO SLIDE */

setInterval(
    nextLandingSlide,
    5000
);
/* =====================================================
   CHAT BACKGROUND
===================================================== */

const backgroundBtn = document.getElementById("background-btn");
const backgroundMenu = document.getElementById("background-menu");
const closeBackgroundBtn = document.getElementById("close-background-btn");

const backgroundOptions = document.querySelectorAll(
    ".background-option[data-background]"
);

const backgroundUpload = document.getElementById("background-upload");
const resetBackgroundBtn = document.getElementById("reset-background-btn");



/* Open / Close menu */

if (backgroundBtn) {

    backgroundBtn.addEventListener("click", (event) => {

        event.stopPropagation();

        backgroundMenu.classList.toggle("open");

    });

}


/* Close button */

if (closeBackgroundBtn) {

    closeBackgroundBtn.addEventListener("click", () => {

        backgroundMenu.classList.remove("open");

    });

}


/* Select predefined background */

backgroundOptions.forEach((option) => {

    option.addEventListener("click", () => {

        const background =
            option.dataset.background;

        applyChatBackground(background);

        backgroundOptions.forEach((item) => {
            item.classList.remove("active");
        });

        option.classList.add("active");

        backgroundMenu.classList.remove("open");

    });

});


/* Apply background */

function applyChatBackground(background) {

    if (!messagesContainer) return;

    messagesContainer.classList.remove(
        "bg-default",
        "bg-lavender",
        "bg-soft",
        "bg-dark"
    );

    messagesContainer.style.backgroundImage = "";

    if (background === "default") {

        messagesContainer.classList.add("bg-default");

    }

    else if (background === "lavender") {

        messagesContainer.classList.add("bg-lavender");

    }

    else if (background === "soft") {

        messagesContainer.classList.add("bg-soft");

    }

    else if (background === "dark") {

        messagesContainer.classList.add("bg-dark");

    }

    localStorage.setItem(
        "baatchit-background",
        background
    );

}


/* Custom image */

if (backgroundUpload) {

    backgroundUpload.addEventListener("change", (event) => {

        const file = event.target.files[0];

        if (!file) return;


        if (!file.type.startsWith("image/")) {

            alert("Please select an image.");

            return;

        }


        const reader = new FileReader();


        reader.onload = function (e) {

            const imageUrl = e.target.result;

            messagesContainer.classList.remove(
                "bg-default",
                "bg-lavender",
                "bg-soft",
                "bg-dark"
            );

            messagesContainer.style.backgroundImage =
                `url("${imageUrl}")`;

            messagesContainer.style.backgroundSize =
                "cover";

            messagesContainer.style.backgroundPosition =
                "center";

            messagesContainer.style.backgroundRepeat =
                "no-repeat";


            localStorage.setItem(
                "baatchit-custom-background",
                imageUrl
            );

            localStorage.setItem(
                "baatchit-background",
                "custom"
            );


            backgroundOptions.forEach((item) => {
                item.classList.remove("active");
            });

            backgroundMenu.classList.remove("open");

        };


        reader.readAsDataURL(file);

    });

}


/* Reset */

if (resetBackgroundBtn) {

    resetBackgroundBtn.addEventListener("click", () => {

        messagesContainer.classList.remove(
            "bg-default",
            "bg-lavender",
            "bg-soft",
            "bg-dark"
        );

        messagesContainer.style.backgroundImage = "";

        localStorage.removeItem(
            "baatchit-background"
        );

        localStorage.removeItem(
            "baatchit-custom-background"
        );


        backgroundOptions.forEach((item) => {
            item.classList.remove("active");
        });

        const defaultOption =
            document.querySelector(
                '.background-option[data-background="default"]'
            );

        if (defaultOption) {
            defaultOption.classList.add("active");
        }

        backgroundMenu.classList.remove("open");

    });

}


/* Load saved background */

function loadChatBackground() {

    const savedBackground =
        localStorage.getItem(
            "baatchit-background"
        );


    if (savedBackground === "custom") {

        const customImage =
            localStorage.getItem(
                "baatchit-custom-background"
            );

        if (customImage) {

            messagesContainer.style.backgroundImage =
                `url("${customImage}")`;

            messagesContainer.style.backgroundSize =
                "cover";

            messagesContainer.style.backgroundPosition =
                "center";

            messagesContainer.style.backgroundRepeat =
                "no-repeat";

            return;

        }

    }


    if (
        savedBackground === "default" ||
        savedBackground === "lavender" ||
        savedBackground === "soft" ||
        savedBackground === "dark"
    ) {

        applyChatBackground(savedBackground);


        backgroundOptions.forEach((item) => {

            item.classList.remove("active");

        });


        const selected =
            document.querySelector(
                `.background-option[data-background="${savedBackground}"]`
            );

        if (selected) {
            selected.classList.add("active");
        }

    }

}


/* Load when page starts */

loadChatBackground();


/* Close menu when clicking outside */

document.addEventListener("click", (event) => {

    if (
        backgroundMenu &&
        backgroundMenu.classList.contains("open") &&
        !backgroundMenu.contains(event.target) &&
        event.target !== backgroundBtn
    ) {

        backgroundMenu.classList.remove("open");

    }

});