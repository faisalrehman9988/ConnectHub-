# ConnectHub

ConnectHub is a full-stack, real-time messaging application featuring a cross-platform mobile frontend and a secure API-driven backend.

---

## 📱 Frontend (React Native)
The user interface is built using **React Native**, delivering a native mobile experience for real-time chatting, user verification, and dashboard metrics.
*   **Authentication Hooks:** Interactive screens for `LoginPage.js`, `RegisterPage.js`, and `OTPVerifyPage.js`.
*   **Chat Infrastructure:** Dynamic screens handling individual real-time messaging (`ChatScreen.js`) and channel discussions (`GroupChatScreen.js`).

---

## ⚙️ Backend Architecture & Libraries
The server environment runs on **PHP** and **MySQL**, organized cleanly under custom API routes and event listeners.

### 🔌 Real-Time Communications
*   **WebSockets via Ratchet:** Uses the **Ratchet** PHP library (`websocket/chat.php`) to handle persistent socket connections and power low-latency message streaming.

### 🛡️ Verification & Security
*   **PHPMailer:** Integrated with the Brevo SMTP relay system to send formal security layout verification codes via email.
*   **Twilio Integration:** Utilized for reliable SMS-based telephone number identification and multi-factor security checking.

---

## 📦 Dependency Management
*   **Composer:** The primary backend dependency manager. It automatically structures external PHP dependencies.
*   **`/vendor` Directory:** Holds the downloaded project libraries (such as Ratchet and PHPMailer). *Note: This folder is excluded via `.gitignore` to keep the codebase clean.*

---

## 📂 Key Project Directories

*   `/frontend/src/` — React Native interface components, context states, and screen routing.
*   `/backend/api/` — Core endpoints handling endpoints like `register.php`, `send-otp.php`, and file uploads.
*   `/backend/websocket/` — Connection engines handling live WebSocket dispatches.
