# Parent-Verified Leave Approval System

A full-stack web application for transparent leave management between students, parents, and teachers, built with the **Google Firebase ecosystem**.

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React + Vite |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore |
| Hosting | Firebase Hosting |

## ✨ Features

### 👨‍🎓 Student
- Submit leave requests with date range and reason
- View all leave request history with real-time status updates
- Track attendance percentage

### 👨‍👩‍👧 Parent
- View child's leave requests in real-time
- Approve or reject pending requests
- Receive notifications on final decisions

### 👩‍🏫 Teacher
- View all parent-approved requests
- See student attendance with low-attendance warnings (< 75%)
- Approve or reject with remarks
- View all students and their attendance

## 🔄 Leave Workflow

```
Student submits → Pending Parent Approval
        ↓
Parent approves → Pending Teacher Approval
        ↓
Teacher checks attendance & approves/rejects → Final Status
        ↓
Student & Parent notified
```

## 📁 Project Structure

```
Leaverequest/
├── client/                    # React Frontend
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── config/           # Firebase configuration
│   │   ├── context/          # Auth context
│   │   ├── lib/              # Firebase initialization
│   │   ├── pages/            # Page components
│   │   ├── services/         # Firestore API services
│   │   └── App.jsx           # Main app with routing
│   └── package.json
├── firestore.rules           # Security rules
├── firestore.indexes.json    # Database indexes
├── firebase.json             # Firebase config
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ installed
- Firebase account

### 1. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project
3. Enable **Authentication** → Sign-in method → Email/Password
4. Enable **Cloud Firestore** in production mode
5. Go to Project Settings → Your Apps → Add Web App
6. Copy the configuration

### 2. Configure Firebase

Update `client/src/config/firebase.config.js` with your Firebase credentials:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### 3. Deploy Firestore Rules

```bash
npm install -g firebase-tools
firebase login
firebase init  # Select Firestore
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
```

### 4. Install & Run

```bash
cd client
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

## 📝 Registration Order

For proper parent-student linking:
1. **Parent registers first** with their email
2. **Student registers** and enters parent's email to link accounts
3. **Teacher registers** separately

## 🚀 Deployment

### Build for Production

```bash
cd client
npm run build
```

### Deploy to Firebase Hosting

```bash
firebase deploy --only hosting
```

## 🔐 Security

- Firebase Authentication for secure login
- Firestore Security Rules for role-based access control
- Students can only see their own requests
- Parents can only see/approve their children's requests
- Teachers can approve any parent-approved request

## 📊 Database Schema

### Users Collection
```
users/{uid}
├── name: string
├── email: string
├── role: 'student' | 'parent' | 'teacher'
├── rollNumber?: string (student only)
├── department?: string (student only)
├── parentId?: string (student only)
├── totalClasses?: number
├── attendedClasses?: number
└── createdAt: timestamp
```

### Leave Requests Collection
```
leaveRequests/{requestId}
├── studentId: string (uid)
├── startDate: string
├── endDate: string
├── reason: string
├── status: 'pending_parent' | 'pending_teacher' | 'approved' | 'rejected'
├── parentApproval: { approved, remarks, timestamp }
├── teacherApproval: { approved, remarks, timestamp }
├── createdAt: timestamp
└── updatedAt: timestamp
```
