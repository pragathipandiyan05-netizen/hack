const pool = require('../config/db');
const { generateTicketNumber } = require('../utils/helpers');

const patientController = {
    // Citizen Registration (சுய பதிவு)
    register: (req, res) => {
        const { name, dob, age, gender, mobile, whatsapp, address, district, aadhaar } = req.body;

        if (!name || !dob || !age || !gender || !mobile || !whatsapp || !address || !district) {
            return res.status(400).json({ error: 'அனைத்து விவரங்களையும் சரியாக நிரப்பவும்.' });
        }

        if (!/^\d{10}$/.test(mobile)) {
            return res.status(400).json({ error: 'கைபேசி எண் 10 இலக்கங்களாக இருக்க வேண்டும்.' });
        }

        if (!/^\d{10}$/.test(whatsapp)) {
            return res.status(400).json({ error: 'வாட்ஸ்அப் எண் 10 இலக்கங்களாக இருக்க வேண்டும்.' });
        }

        const query = `
            INSERT INTO patients (name, dob, age, gender, mobile, whatsapp, address, district, aadhaar)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const params = [name, dob, age, gender, mobile, whatsapp, address, district, aadhaar || null];

        pool.query(query, params, (err, results) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(400).json({ error: 'இந்த கைபேசி எண் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது.' });
                }
                console.error('Registration error:', err.message);
                return res.status(500).json({ error: 'பதிவு செய்வதில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.' });
            }
            res.json({
                success: true,
                patientId: results.insertId,
                message: 'பதிவு வெற்றிகரமாக முடிந்தது!'
            });
        });
    },

    // Fetch Patient by Mobile
    getPatient: (req, res) => {
        const { mobile } = req.params;
        pool.query('SELECT * FROM patients WHERE mobile = ?', [mobile], (err, results) => {
            if (err) {
                console.error('Fetch patient error:', err.message);
                return res.status(500).json({ error: 'தகவல் பெறுவதில் பிழை ஏற்பட்டது.' });
            }
            if (results.length === 0) {
                return res.status(404).json({ error: 'இந்த கைபேசி எண்ணில் எந்தப் பதிவும் காணப்படவில்லை.' });
            }
            res.json(results[0]);
        });
    },

    // OP Ticket Booking (முன்பதிவு)
    bookTicket: (req, res) => {
        const { mobile, hospital_name, department, appointment_date, time_slot, symptoms } = req.body;

        if (!mobile || !hospital_name || !department || !appointment_date || !time_slot) {
            return res.status(400).json({ error: 'தேவையான அனைத்து விவரங்களையும் தேர்ந்தெடுக்கவும்.' });
        }

        // Step 1: Find patient
        pool.query('SELECT id FROM patients WHERE mobile = ?', [mobile], (err, results) => {
            if (err) {
                console.error('Find patient error:', err.message);
                return res.status(500).json({ error: 'முன்பதிவு செய்யும்போது பிழை ஏற்பட்டது.' });
            }
            if (results.length === 0) {
                return res.status(404).json({ error: 'முன்பதிவு செய்வதற்கு முன் தயவுசெய்து சுய பதிவு செய்யவும்.' });
            }

            const patientId = results[0].id;

            // Step 2: Check for duplicate booking for same patient, same department and same date
            pool.query(
                'SELECT id FROM bookings WHERE patient_id = ? AND department = ? AND appointment_date = ? AND status != "Cancelled"',
                [patientId, department, appointment_date],
                (dupErr, dupResults) => {
                    if (dupErr) {
                        console.error('Check duplicate error:', dupErr.message);
                        return res.status(500).json({ error: 'சரிபார்ப்பதில் பிழை ஏற்பட்டது.' });
                    }
                    if (dupResults.length > 0) {
                        return res.status(400).json({
                            error: 'அதே நோயாளி இந்தத் துறைக்கு இந்தத் தேதியில் ஏற்கனவே ஒரு முன்பதிவு செய்துள்ளார்.'
                        });
                    }

                    // Step 3: Book the ticket
                    const ticketNumber = generateTicketNumber(appointment_date);
                    const query = `
                        INSERT INTO bookings (ticket_number, patient_id, hospital_name, department, appointment_date, time_slot, symptoms)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                    `;
                    const params = [ticketNumber, patientId, hospital_name, department, appointment_date, time_slot, symptoms || ''];

                    pool.query(query, params, (bookErr) => {
                        if (bookErr) {
                            console.error('Booking insert error:', bookErr.message);
                            return res.status(500).json({ error: 'முன்பதிவு செய்வதில் தோல்வி. மீண்டும் முயற்சிக்கவும்.' });
                        }
                        res.json({
                            success: true,
                            ticket_number: ticketNumber,
                            message: 'முன்பதிவு வெற்றிகரமாக முடிந்தது!'
                        });
                    });
                }
            );
        });
    },

    // Get OP Ticket Details (by ticket number)
    getTicket: (req, res) => {
        const { ticket_number } = req.params;
        const query = `
            SELECT b.*, p.name, p.age, p.gender, p.mobile, p.whatsapp, p.address, p.district
            FROM bookings b
            JOIN patients p ON b.patient_id = p.id
            WHERE b.ticket_number = ?
        `;
        pool.query(query, [ticket_number], (err, results) => {
            if (err) {
                console.error('Fetch ticket error:', err.message);
                return res.status(500).json({ error: 'சீட்டு விவரங்களை பெறுவதில் பிழை.' });
            }
            if (results.length === 0) {
                return res.status(404).json({ error: 'இந்த சீட்டு எண் தவறானது.' });
            }
            res.json(results[0]);
        });
    }
};

module.exports = patientController;
