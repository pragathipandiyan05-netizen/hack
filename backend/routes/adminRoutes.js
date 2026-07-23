const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const masterController = require('../controllers/masterController');
const requireAdmin = require('../middleware/auth');

// Admin Login (No auth required)
router.post('/login', adminController.login);

// --- Protected Admin Routes ---
router.use(requireAdmin);

// Dashboard
router.get('/dashboard', adminController.getDashboardStats);

// Bookings Management
router.get('/bookings', adminController.getBookings);
router.post('/bookings/:id/status', adminController.updateBookingStatus);
router.put('/bookings/:id', adminController.editBooking);
router.delete('/bookings/:id', adminController.deleteBooking);

// Master Management
router.get('/masters/hospitals', masterController.getHospitals);
router.post('/masters/hospitals', masterController.addHospital);
router.get('/masters/departments', masterController.getDepartments);
router.post('/masters/departments', masterController.addDepartment);

module.exports = router;
