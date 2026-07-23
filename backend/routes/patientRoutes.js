const express = require('express');
const router = express.Router();
const patientController = require('../controllers/patientController');

// Citizen Registration (சுய பதிவு)
router.post('/register', patientController.register);

// Fetch Patient by Mobile
router.get('/patient/:mobile', patientController.getPatient);

// OP Ticket Booking (முன்பதிவு)
router.post('/book', patientController.bookTicket);

// Get OP Ticket Details (by ticket number)
router.get('/ticket/:ticket_number', patientController.getTicket);

module.exports = router;
