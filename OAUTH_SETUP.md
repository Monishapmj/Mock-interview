# Google OAuth Implementation Walkthrough

Google OAuth has been implemented using **Passport.js** on the backend and a standard redirect-based flow on the frontend. 

## 🛠️ Components Integrated

### Backend (`server/`)
- **Dependencies**: `passport`, `passport-google-oauth20`, `express-session`.
- **Config**: Passport strategy defined in `server/config/passport.js`.
- **Models**: Updated `User.js` to support `googleId` and made `password` optional for OAuth users.
- **Routes**: Added `/api/auth/google` (initiation) and `/api/auth/google/callback` in `server/routes/authRoutes.js`.
- **Session**: Enabled `express-session` and `passport` middleware in `server/index.js`.

### Frontend (`client/`)
- **Pages**:
    - `Login.jsx` & `Register.jsx`: Added "Sign in with Google" buttons.
    - `OAuthSuccess.jsx`: A high-performance landing page that captures the token and user data from the URL and saves it to `localStorage` and `AuthContext`.
- **Routes**: Registered `/oauth-success` in `App.jsx`.
- **Context**: Exposed `setUser` in `AuthContext.jsx` to handle incoming OAuth data.

---

## 🚦 Next Steps for the User

To make this functional, you MUST provide real credentials from the Google Cloud Console.

### 1. Create a Google Cloud Project
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project or select an existing one.
3. Search for **"APIs & Services"** > **"Credentials"**.

### 2. Configure OAuth Consent Screen
1. Click **"Configure Consent Screen"**.
2. Select **"External"** and fill in required app information (app name, email).
3. Add the scope `.../auth/userinfo.email` and `.../auth/userinfo.profile`.

### 3. Create OAuth Client ID
1. Go back to **"Credentials"** > **"Create Credentials"** > **"OAuth client ID"**.
2. Select **"Web application"** as the Application type.
3. Add **Authorized Javascript Origins**: `http://localhost:5173`.
4. Add **Authorized Redirect URIs**: `http://localhost:5000/api/auth/google/callback`.
5. Click **Create** and copy the **Client ID** and **Client Secret**.

### 4. Update Environment Variables (`server/.env`)
Replace the placeholders with your actual keys:

```env
GOOGLE_CLIENT_ID=your_actual_client_id_here
GOOGLE_CLIENT_SECRET=your_actual_client_secret_here
SESSION_SECRET=a_random_long_string_here
CLIENT_URL=http://localhost:5173
```

---

## 💡 How it works
1. User clicks **"Sign in with Google"**.
2. Frontend redirects the main window to `http://localhost:5000/api/auth/google`.
3. Backend (Passport) redirects to Google's auth page.
4. User logs in; Google redirects back to `http://localhost:5000/api/auth/google/callback`.
5. Backend verifies the user, finds/creates the user in MongoDB, generates a JWT, and redirects the user back to the frontend with data: `http://localhost:5173/oauth-success?data={...}`.
6. Frontend parses the data and logs the user in.
