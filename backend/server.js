const express = require('express');
const cors = require('cors');
const path = require('path');

// Import routes
const patientRoutes = require('./routes/patientRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Mount API routes
app.use('/api', patientRoutes);
app.use('/api/admin', adminRoutes);

// --- Dual Server Setup ---

const FRONTEND_PORT = 3000;
const ADMIN_PORT = 3001;

// 1. Frontend Server
const frontendServer = express();
// Serve static frontend files from the 'frontend' directory at project root
frontendServer.use(express.static(path.join(__dirname, '..', 'frontend')));
frontendServer.use(app); // API routes
frontendServer.listen(FRONTEND_PORT, () => {
    console.log(`Frontend Website is running on http://localhost:${FRONTEND_PORT}`);
});

// 2. Admin Server
const adminServer = express();
// Serve static admin files from the 'admin' directory at project root
adminServer.use(express.static(path.join(__dirname, '..', 'admin'), { index: 'admin-login.html' }));
adminServer.use(app); // API routes
adminServer.listen(ADMIN_PORT, () => {
    console.log(`Admin Portal is running on http://localhost:${ADMIN_PORT}`);
});
