# Nalam AI - Frontend

This is the **plain HTML/CSS/JS frontend** for the Nalam AI Tamil Nadu Government Healthcare Portal.

## Structure
```
frontend/
├── index.html          ← Home page
├── register.html       ← Citizen self-registration
├── book.html           ← OP ticket booking
├── ticket.html         ← Ticket download / status
├── admin.html          ← Admin dashboard (login required)
├── css/
│   └── style.css       ← Global stylesheet
├── js/
│   ├── app.js          ← Shared utility functions
│   └── admin.js        ← Admin panel helpers
└── images/
    ├── tn_gov_logo.png
    └── national_health_authority_logo.png
```

## How to Run

The frontend is served by the **backend Express server**.

```bash
cd ../backend
node server.js
```

Then open: **http://localhost:3000/**

> There is no separate frontend dev server. The Express backend at port 3000 serves all HTML pages.
