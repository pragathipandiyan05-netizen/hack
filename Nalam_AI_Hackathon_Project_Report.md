# 🏥 Nalam AI (நலம் AI) – Project Progress & Technical Report

**Project Title:** Nalam AI – Tamil Nadu Government Healthcare Portal & OP Ticket Booking System  
**Document Purpose:** Hackathon Project Status, Architecture Overview, and Feature Summary for Management Review  
**Date:** July 26, 2026  

---

## 1. Executive Summary

**Nalam AI** is an advanced, user-centric citizen healthcare portal and outpatient (OP) appointment booking system developed to streamline healthcare access across Tamil Nadu. Designed with **bilingual support (Tamil and English)**, the platform bridges the digital divide, allowing rural and urban citizens to self-register, book hospital appointments, and download digital OP tickets effortlessly.

To complement the citizen experience, the project includes a robust **Dual-Port Backend Architecture** and a dedicated **Hospital Administration Portal** for real-time patient queue management, status tracking, and hospital master data administration.

---

## 2. System Architecture & Tech Stack

The application is built on a highly responsive, modern web stack prioritizing speed, zero-build-time frontend deployment, and robust backend relational database management.

```mermaid
graph TD
    subgraph Citizen Layer [Port 3000 - Citizen Website]
        UI[Citizen Portal HTML/CSS/JS]
        Reg[Self-Registration / சுய பதிவு]
        Book[OP Booking / முன்பதிவு]
        Ticket[Ticket Status / சீட்டு]
    end

    subgraph Admin Layer [Port 3001 - Admin Portal]
        AdminUI[Admin Dashboard UI]
        Auth[Token-Based Auth Middleware]
        Manage[Booking & Queue Management]
        Master[Master Data - Hospitals & Depts]
    end

    subgraph Backend API [Express.js REST API]
        Router[API Routers - /api & /api/admin]
        Controller[Patient, Admin & Master Controllers]
        Pool[MySQL Connection Pool - 10 Conn]
    end

    subgraph Database Layer [MySQL Database]
        DB[(nalam_ai Database)]
        Tables[6 Relational Tables]
    end

    UI --> Router
    AdminUI --> Auth --> Router
    Router --> Controller --> Pool --> DB
```

### **Technology Stack**
*   **Frontend (Citizen & Admin):** HTML5, Vanilla CSS3 (Modern Glassmorphism, Responsive Grid/Flexbox, Custom Design Tokens), Vanilla JavaScript (ES6+ Fetch API).
*   **Backend Server:** Node.js, Express.js v5 (configured with CORS, JSON body parsing, and dual-server port binding).
*   **Database:** MySQL / XAMPP (using `mysql2` driver with auto-reconnecting connection pools).
*   **Security & Utilities:** SHA-256 Password Hashing (`hashPassword`), Custom Ticket Number Generator (`generateTicketNumber`), Token-based Admin Middleware (`requireAdmin`).

---

## 3. Detailed Feature Breakdown

### A. Citizen Healthcare Portal (`http://localhost:3000`)
1. **Interactive Home Page ([index.html](file:///d:/hackathon/frontend/index.html)):**
   *   Welcome landing page featuring Tamil Nadu Government and National Health Authority branding.
   *   Quick-access navigation cards directing users to Registration, OP Booking, Ticket Download, and WhatsApp info.
2. **Citizen Self-Registration / சுய பதிவு ([register.html](file:///d:/hackathon/frontend/register.html)):**
   *   Comprehensive citizen profile capture: Name, Date of Birth, Age, Gender, Mobile Number (10 digits), WhatsApp Number, Residential Address, District, and optional Aadhaar Number.
   *   **Duplicate Prevention:** Checks against existing mobile numbers in the database (`ER_DUP_ENTRY` handling) to prevent duplicate profiles.
3. **Outpatient (OP) Ticket Booking / முன்பதிவு ([book.html](file:///d:/hackathon/frontend/book.html)):**
   *   Two-step validation flow: Verifies citizen registration by mobile number before permitting appointment scheduling.
   *   Allows selection of Hospital, Department, Appointment Date, Preferred Time Slot, and symptom description.
   *   **Smart Scheduling Protection:** Prevents duplicate bookings for the same patient, same department, and same appointment date unless previous appointments were cancelled.
   *   **Automated Ticket Generation:** Creates a unique, time-stamped alphanumeric ticket number upon successful booking.
4. **Digital Ticket Download & Status Check ([ticket.html](file:///d:/hackathon/frontend/ticket.html)):**
   *   Live lookup of appointment details by Ticket Number.
   *   Displays complete patient details, hospital name, department, time slot, symptoms, and real-time queue status (`Pending`, `Checked-In`, `Completed`, `Cancelled`).
5. **WhatsApp Integration Guidance ([whatsapp-info.html](file:///d:/hackathon/frontend/whatsapp-info.html)):**
   *   Dedicated portal explaining automated WhatsApp booking flows and instant notification features for citizens without web access.

---

### B. Hospital & Admin Management Portal (`http://localhost:3001`)
1. **Secure Admin Authentication ([admin-login.html](file:///d:/hackathon/admin/admin-login.html)):**
   *   Protected access for hospital staff and system administrators using hashed password verification.
   *   Auto-seeds a default administrator account (`admin` / `admin123`) on system startup if none exists.
2. **Real-Time Statistical Dashboard ([admin-dashboard.html](file:///d:/hackathon/admin/admin-dashboard.html)):**
   *   Live KPI metrics: Total Registered Patients, Today's Registrations, Today's Appointments, Completed Appointments, Pending Queue, and Cancelled Bookings.
   *   Interactive recent bookings feed for quick hospital triage.
3. **Appointment & Queue Management:**
   *   **Multi-Parameter Filtering:** Filter appointments by Date, Medical Department, Status, or Patient Mobile Number.
   *   **Live Queue Lifecycle Management:** One-click status updates (`Pending` ➔ `Checked-In` ➔ `Completed` ➔ `Cancelled`).
   *   **Full CRUD Capabilities:** Modify appointment details (date, hospital, department, symptoms) or delete erroneous records.
4. **Master Data Administration ([masterController.js](file:///d:/hackathon/backend/controllers/masterController.js)):**
   *   **Hospital Master:** Add and manage participating hospitals and their geographical districts.
   *   **Department Master:** Configure hospital departments (General Medicine, Pediatrics, Cardiology, Orthopedics, etc.) with operational descriptions and status toggles.

---

## 4. Database Architecture & Schema

The MySQL relational database (`nalam_ai`) is automatically checked and initialized upon server startup in [db.js](file:///d:/hackathon/backend/config/db.js). It consists of 6 core tables:

| Table Name | Primary Purpose | Key Fields |
| :--- | :--- | :--- |
| **`patients`** | Stores registered citizen profiles | `id`, `name`, `dob`, `age`, `gender`, `mobile` (UNIQUE), `whatsapp`, `address`, `district`, `aadhaar`, `created_at` |
| **`bookings`** | Stores OP appointment tickets | `id`, `ticket_number` (UNIQUE), `patient_id` (FK), `hospital_name`, `department`, `appointment_date`, `time_slot`, `symptoms`, `status` |
| **`hospitals`** | Master list of healthcare centers | `id`, `name` (UNIQUE), `district`, `status`, `created_at` |
| **`departments`** | Medical departments master | `id`, `name` (UNIQUE), `description`, `status`, `created_at` |
| **`doctors`** | Assigned healthcare providers | `id`, `name`, `hospital_id` (FK), `department_id` (FK), `status` |
| **`admins`** | System administrator credentials | `id`, `username` (UNIQUE), `password` (Hashed), `created_at` |

---

## 5. Key Engineering Highlights & Innovations

1. **Dual-Server Port Architecture ([server.js:L21-L40](file:///d:/hackathon/backend/server.js#L21-L40)):**  
   By spinning up two distinct Express server instances on different ports (`3000` for public citizens, `3001` for admin staff) within a single Node process, the platform enforces clean separation of concerns and prevents unauthorized public routing to administrative assets.
2. **Zero-Setup Database Auto-Initialization & Seeding ([db.js:L38-L141](file:///d:/hackathon/backend/config/db.js#L38-L141)):**  
   The backend automatically connects to MySQL, creates the `nalam_ai` database if missing, generates all required tables, and seeds the default admin user without requiring manual SQL script execution.
3. **Bilingual Accessibility (Tamil First Design):**  
   All error messages, UI prompts, and success notifications in the citizen APIs and frontend are written in clear Tamil alongside English, ensuring inclusivity for rural citizens across Tamil Nadu.
4. **Data Integrity & Duplicate Protection:**  
   Strict backend checks prevent spam bookings and duplicate registrations, protecting hospital schedules from bottlenecking.

---

## 6. How to Run & Demo the Project

To demonstrate the project locally to judges or management:

1. **Start MySQL Server:** Open XAMPP Control Panel and start **MySQL**.
2. **Launch Backend Servers:**
   ```powershell
   cd d:\hackathon\backend
   npm install
   node server.js
   ```
3. **Access the Portals in Browser:**
   *   🌐 **Citizen Portal (Public):** Open [http://localhost:3000/](http://localhost:3000/)
   *   🔐 **Admin Dashboard (Hospital Staff):** Open [http://localhost:3001/](http://localhost:3001/)
       *   *Default Login Credentials:* Username: `admin` | Password: `admin123`

---

## 7. Future Roadmap / Hackathon Enhancements

To take the project to the next level during final presentation or Phase 2:
*   **🤖 AI Symptom Triage Assistant:** Integrate an AI chatbot on the home page to help citizens identify appropriate medical departments based on their described symptoms in Tamil.
*   **📱 WhatsApp Bot Integration (Twilio/Meta API):** Connect the backend to WhatsApp Business API to automatically message OP ticket PDFs and queue status reminders directly to patients' WhatsApp numbers.
*   **📺 Live Display Queue for Hospital Waiting Rooms:** Create a public live-board view (`queue.html`) showing currently called ticket numbers for TV screens in hospital OPD waiting areas.
