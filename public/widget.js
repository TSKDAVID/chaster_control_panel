(function () {
  "use strict";

  var scriptTag = document.currentScript;
  var companyId = scriptTag ? scriptTag.getAttribute("data-company-id") : null;
  if (!companyId) {
    console.error("Chaster Widget: data-company-id attribute is required.");
    return;
  }

  var BASE_URL = scriptTag.src.replace(/\/widget\.js(\?.*)?$/, "");
  var API_INIT = BASE_URL + "/api/widget/init";
  var API_MESSAGES = BASE_URL + "/api/widget/messages";
  var STORAGE_KEY = "chaster_widget_" + companyId;
  var POLL_INTERVAL = 3000;

  var state = {
    open: false,
    initialized: false,
    conversationId: null,
    customerId: null,
    customerName: "",
    customerEmail: "",
    messages: [],
    pollTimer: null,
  };

  function loadSession() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        var data = JSON.parse(saved);
        state.conversationId = data.conversationId || null;
        state.customerId = data.customerId || null;
        state.customerName = data.customerName || "";
        state.customerEmail = data.customerEmail || "";
        state.initialized = !!(state.conversationId && state.customerId);
      }
    } catch (e) {}
  }

  function saveSession() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          conversationId: state.conversationId,
          customerId: state.customerId,
          customerName: state.customerName,
          customerEmail: state.customerEmail,
        })
      );
    } catch (e) {}
  }

  // ---- DOM setup ----
  var host = document.createElement("div");
  host.id = "chaster-widget-host";
  host.style.cssText = "position:fixed;bottom:0;right:0;z-index:2147483647;";
  document.body.appendChild(host);

  var shadow = host.attachShadow({ mode: "open" });

  var style = document.createElement("style");
  style.textContent = [
    "*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }",
    ".cw-bubble { position: fixed; bottom: 20px; right: 20px; width: 56px; height: 56px; border-radius: 50%; background: #4f46e5; color: #fff; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(79,70,229,0.4); transition: transform 0.2s, box-shadow 0.2s; }",
    ".cw-bubble:hover { transform: scale(1.08); box-shadow: 0 6px 20px rgba(79,70,229,0.5); }",
    ".cw-bubble svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }",
    ".cw-window { position: fixed; bottom: 88px; right: 20px; width: 350px; height: 500px; background: #fff; border-radius: 12px; box-shadow: 0 8px 30px rgba(0,0,0,0.12); display: none; flex-direction: column; overflow: hidden; border: 1px solid #e2e8f0; }",
    ".cw-window.open { display: flex; }",
    ".cw-header { background: #4f46e5; color: #fff; padding: 14px 16px; display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; }",
    ".cw-header-title { font-size: 15px; font-weight: 600; }",
    ".cw-close { background: none; border: none; color: #fff; cursor: pointer; padding: 4px; display: flex; align-items: center; justify-content: center; border-radius: 4px; }",
    ".cw-close:hover { background: rgba(255,255,255,0.2); }",
    ".cw-close svg { width: 18px; height: 18px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }",
    ".cw-body { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 8px; background: #f8fafc; }",
    ".cw-form { padding: 24px 16px; display: flex; flex-direction: column; gap: 12px; flex: 1; justify-content: center; background: #fff; }",
    ".cw-form label { font-size: 13px; font-weight: 500; color: #334155; }",
    ".cw-form input { width: 100%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; outline: none; transition: border-color 0.15s; }",
    ".cw-form input:focus { border-color: #4f46e5; box-shadow: 0 0 0 3px rgba(79,70,229,0.1); }",
    ".cw-form button { background: #4f46e5; color: #fff; border: none; padding: 10px; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; transition: background 0.15s; }",
    ".cw-form button:hover { background: #4338ca; }",
    ".cw-form-title { font-size: 16px; font-weight: 600; color: #1e293b; text-align: center; margin-bottom: 4px; }",
    ".cw-form-sub { font-size: 13px; color: #64748b; text-align: center; margin-bottom: 8px; }",
    ".cw-msg { max-width: 80%; padding: 8px 12px; border-radius: 12px; font-size: 14px; line-height: 1.45; word-wrap: break-word; }",
    ".cw-msg-customer { align-self: flex-end; background: #4f46e5; color: #fff; border-bottom-right-radius: 4px; }",
    ".cw-msg-staff { align-self: flex-start; background: #f1f5f9; color: #1e293b; border-bottom-left-radius: 4px; }",
    ".cw-footer { padding: 12px; border-top: 1px solid #e2e8f0; background: #fff; display: flex; gap: 8px; flex-shrink: 0; }",
    ".cw-footer input { flex: 1; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; outline: none; }",
    ".cw-footer input:focus { border-color: #4f46e5; }",
    ".cw-footer button { background: #4f46e5; color: #fff; border: none; padding: 8px 12px; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.15s; }",
    ".cw-footer button:hover { background: #4338ca; }",
    ".cw-footer button svg { width: 18px; height: 18px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }",
    ".cw-empty { text-align: center; color: #94a3b8; font-size: 13px; margin: auto; }",
    ".cw-error { color: #ef4444; font-size: 13px; text-align: center; }",
  ].join("\n");
  shadow.appendChild(style);

  var chatIconSVG =
    '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';
  var closeIconSVG =
    '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
  var sendIconSVG =
    '<svg viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>';

  // ---- Persistent DOM elements ----
  var bubble = document.createElement("button");
  bubble.className = "cw-bubble";
  bubble.innerHTML = chatIconSVG;
  shadow.appendChild(bubble);

  var win = document.createElement("div");
  win.className = "cw-window";
  shadow.appendChild(win);

  // Header (always present)
  var header = document.createElement("div");
  header.className = "cw-header";
  var titleEl = document.createElement("span");
  titleEl.className = "cw-header-title";
  titleEl.textContent = "Chat with us";
  header.appendChild(titleEl);
  var closeBtn = document.createElement("button");
  closeBtn.className = "cw-close";
  closeBtn.innerHTML = closeIconSVG;
  header.appendChild(closeBtn);
  win.appendChild(header);

  // Content area (form or messages — swapped on init)
  var contentArea = document.createElement("div");
  contentArea.style.cssText = "display:flex;flex-direction:column;flex:1;overflow:hidden;";
  win.appendChild(contentArea);

  // Message body (persistent, only innerHTML updated)
  var msgBody = document.createElement("div");
  msgBody.className = "cw-body";

  // Footer with input (persistent, never destroyed)
  var footer = document.createElement("div");
  footer.className = "cw-footer";
  var msgInput = document.createElement("input");
  msgInput.type = "text";
  msgInput.placeholder = "Type a message...";
  footer.appendChild(msgInput);
  var sendBtn = document.createElement("button");
  sendBtn.innerHTML = sendIconSVG;
  footer.appendChild(sendBtn);

  // ---- Event handlers ----
  bubble.onclick = function () {
    state.open = !state.open;
    win.className = "cw-window" + (state.open ? " open" : "");
    if (state.open && state.initialized) {
      showChatView();
      fetchMessages();
      startPolling();
    } else if (!state.open) {
      stopPolling();
    }
  };

  closeBtn.onclick = function () {
    state.open = false;
    win.className = "cw-window";
    stopPolling();
  };

  sendBtn.onclick = function () {
    sendMessage();
  };

  msgInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      sendMessage();
    }
  });

  // ---- Views ----
  function showFormView() {
    contentArea.innerHTML = "";

    var form = document.createElement("div");
    form.className = "cw-form";

    var t = document.createElement("div");
    t.className = "cw-form-title";
    t.textContent = "Welcome!";
    form.appendChild(t);

    var sub = document.createElement("div");
    sub.className = "cw-form-sub";
    sub.textContent = "Enter your details to start chatting.";
    form.appendChild(sub);

    var nameLabel = document.createElement("label");
    nameLabel.textContent = "Name";
    form.appendChild(nameLabel);
    var nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.placeholder = "Your name";
    nameInput.value = state.customerName;
    form.appendChild(nameInput);

    var emailLabel = document.createElement("label");
    emailLabel.textContent = "Email";
    form.appendChild(emailLabel);
    var emailInput = document.createElement("input");
    emailInput.type = "email";
    emailInput.placeholder = "you@example.com";
    emailInput.value = state.customerEmail;
    form.appendChild(emailInput);

    var errDiv = document.createElement("div");
    errDiv.className = "cw-error";
    errDiv.style.display = "none";
    form.appendChild(errDiv);

    var btn = document.createElement("button");
    btn.textContent = "Start Chat";
    btn.onclick = function () {
      var name = nameInput.value.trim();
      var email = emailInput.value.trim();
      if (!name || !email) {
        errDiv.textContent = "Please fill in both fields.";
        errDiv.style.display = "block";
        return;
      }
      btn.disabled = true;
      btn.textContent = "Connecting...";
      errDiv.style.display = "none";

      fetch(API_INIT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_id: companyId,
          customer_name: name,
          customer_email: email,
        }),
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data.error) {
            errDiv.textContent = data.error;
            errDiv.style.display = "block";
            btn.disabled = false;
            btn.textContent = "Start Chat";
            return;
          }
          state.conversationId = data.conversation_id;
          state.customerId = data.customer_id;
          state.customerName = name;
          state.customerEmail = email;
          state.initialized = true;
          saveSession();
          showChatView();
          fetchMessages();
          startPolling();
        })
        .catch(function () {
          errDiv.textContent = "Connection failed. Please try again.";
          errDiv.style.display = "block";
          btn.disabled = false;
          btn.textContent = "Start Chat";
        });
    };
    form.appendChild(btn);
    contentArea.appendChild(form);
  }

  function showChatView() {
    contentArea.innerHTML = "";
    contentArea.appendChild(msgBody);
    contentArea.appendChild(footer);
    updateMessages();
    msgInput.focus();
  }

  // Only updates the message list — does NOT touch the input
  function updateMessages() {
    msgBody.innerHTML = "";
    if (state.messages.length === 0) {
      var empty = document.createElement("div");
      empty.className = "cw-empty";
      empty.textContent = "No messages yet. Say hello!";
      msgBody.appendChild(empty);
    } else {
      state.messages.forEach(function (msg) {
        var div = document.createElement("div");
        var isCustomer = msg.sender_type === "customer";
        div.className = "cw-msg " + (isCustomer ? "cw-msg-customer" : "cw-msg-staff");
        div.textContent = msg.content;
        msgBody.appendChild(div);
      });
    }
    setTimeout(function () {
      msgBody.scrollTop = msgBody.scrollHeight;
    }, 0);
  }

  function sendMessage() {
    var content = msgInput.value.trim();
    if (!content) return;
    msgInput.value = "";

    state.messages.push({
      id: "temp-" + Date.now(),
      content: content,
      sender_type: "customer",
      created_at: new Date().toISOString(),
    });
    updateMessages();
    msgInput.focus();

    fetch(API_MESSAGES, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversation_id: state.conversationId,
        customer_id: state.customerId,
        content: content,
      }),
    }).catch(function () {});
  }

  function fetchMessages() {
    if (!state.conversationId) return;

    fetch(API_MESSAGES + "?conversation_id=" + encodeURIComponent(state.conversationId))
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (data.messages) {
          state.messages = data.messages;
          if (state.open && state.initialized) {
            updateMessages();
          }
        }
      })
      .catch(function () {});
  }

  function startPolling() {
    stopPolling();
    state.pollTimer = setInterval(fetchMessages, POLL_INTERVAL);
  }

  function stopPolling() {
    if (state.pollTimer) {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
  }

  // ---- Init ----
  loadSession();
  if (state.initialized) {
    showChatView();
  } else {
    showFormView();
  }
})();
