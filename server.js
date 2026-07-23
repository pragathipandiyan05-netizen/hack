const express = require('express');
const cors = require('cors');
const path = require('path');
const { db, hashPassword } = require('./database');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Admin Authorization Middleware
function requireAdmin(req, res, next) {
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader === 'Bearer admin-session-token-96192') {
        next();
    } else {
        res.status(401).json({ error: 'அனுமதி இல்லை. தயவுசெய்து மீண்டும் உள்நுழையவும்.' }); // Unauthorized in Tamil
    }
}

// Helper to generate a unique ticket number
function generateTicketNumber(dateStr) {
    const formattedDate = dateStr.replace(/-/g, '');
    const randomNum = Math.floor(1000 + Math.random() * 9000); // 4 digit random
    return `TN-OP-${formattedDate}-${randomNum}`;
}

// 1. Citizen Registration (சுய பதிவு)
app.post('/api/register', (req, res) => {
    const { name, dob, age, gender, mobile, whatsapp, address, district, aadhaar } = req.body;

    // Validation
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

    db.run(query, params, function (err) {
        if (err) {
            if (err.message.includes('UNIQUE constraint failed')) {
                return res.status(400).json({ error: 'இந்த கைபேசி எண் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது.' });
            }
            console.error('Registration error:', err.message);
            return res.status(500).json({ error: 'பதிவு செய்வதில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.' });
        }
        res.json({
            success: true,
            patientId: this.lastID,
            message: 'பதிவு வெற்றிகரமாக முடிந்தது!'
        });
    });
});

// 2. Fetch Patient by Mobile
app.get('/api/patient/:mobile', (req, res) => {
    const { mobile } = req.params;
    db.get('SELECT * FROM patients WHERE mobile = ?', [mobile], (err, row) => {
        if (err) {
            console.error('Fetch patient error:', err.message);
            return res.status(500).json({ error: 'தகவல் பெறுவதில் பிழை ஏற்பட்டது.' });
        }
        if (!row) {
            return res.status(404).json({ error: 'இந்த கைபேசி எண்ணில் எந்தப் பதிவும் காணப்படவில்லை.' });
        }
        res.json(row);
    });
});

// 3. OP Ticket Booking (முன்பதிவு)
app.post('/api/book', (req, res) => {
    const { mobile, hospital_name, department, appointment_date, time_slot, symptoms } = req.body;

    if (!mobile || !hospital_name || !department || !appointment_date || !time_slot) {
        return res.status(400).json({ error: 'தேவையான அனைத்து விவரங்களையும் தேர்ந்தெடுக்கவும்.' });
    }

    // Step 1: Find patient
    db.get('SELECT id FROM patients WHERE mobile = ?', [mobile], (err, patient) => {
        if (err) {
            console.error('Find patient error:', err.message);
            return res.status(500).json({ error: 'முன்பதிவு செய்யும்போது பிழை ஏற்பட்டது.' });
        }
        if (!patient) {
            return res.status(404).json({ error: 'முன்பதிவு செய்வதற்கு முன் தயவுசெய்து சுய பதிவு செய்யவும்.' });
        }

        const patientId = patient.id;

        // Step 2: Check for duplicate booking for same patient, same department and same date
        db.get(
            'SELECT id FROM bookings WHERE patient_id = ? AND department = ? AND appointment_date = ? AND status != "Cancelled"',
            [patientId, department, appointment_date],
            (dupErr, dupBooking) => {
                if (dupErr) {
                    console.error('Check duplicate error:', dupErr.message);
                    return res.status(500).json({ error: 'சரிபார்ப்பதில் பிழை ஏற்பட்டது.' });
                }
                if (dupBooking) {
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

                db.run(query, params, function (bookErr) {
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
});

// 4. Get OP Ticket Details (by ticket number)
app.get('/api/ticket/:ticket_number', (req, res) => {
    const { ticket_number } = req.params;
    const query = `
        SELECT b.*, p.name, p.age, p.gender, p.mobile, p.whatsapp, p.address, p.district
        FROM bookings b
        JOIN patients p ON b.patient_id = p.id
        WHERE b.ticket_number = ?
    `;
    db.get(query, [ticket_number], (err, row) => {
        if (err) {
            console.error('Fetch ticket error:', err.message);
            return res.status(500).json({ error: 'சீட்டு விவரங்களை பெறுவதில் பிழை.' });
        }
        if (!row) {
            return res.status(404).json({ error: 'இந்த சீட்டு எண் தவறானது.' });
        }
        res.json(row);
    });
});

// 5. Admin Login
app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: 'பயனர் பெயர் மற்றும் கடவுச்சொல் தேவை.' });
    }

    const hashed = hashPassword(password);
    db.get('SELECT * FROM admins WHERE username = ? AND password = ?', [username, hashed], (err, row) => {
        if (err) {
            console.error('Admin login error:', err.message);
            return res.status(500).json({ error: 'உள்நுழைவதில் பிழை ஏற்பட்டது.' });
        }
        if (!row) {
            return res.status(401).json({ error: 'தவறான பயனர் பெயர் அல்லது கடவுச்சொல்.' });
        }
        res.json({
            success: true,
            token: 'admin-session-token-96192',
            message: 'உள்நுழைவு வெற்றிகரமாக முடிந்தது!'
        });
    });
});

// 6. Admin Dashboard Stats
app.get('/api/admin/dashboard', requireAdmin, (req, res) => {
    const today = new Date().toISOString().split('T')[0];

    const queries = {
        totalPatients: 'SELECT COUNT(*) as count FROM patients',
        todayRegistrations: 'SELECT COUNT(*) as count FROM patients WHERE date(created_at) = ?',
        todayBookings: 'SELECT COUNT(*) as count FROM bookings WHERE appointment_date = ?',
        completedBookings: 'SELECT COUNT(*) as count FROM bookings WHERE status = "Completed"',
        pendingBookings: 'SELECT COUNT(*) as count FROM bookings WHERE status = "Pending"',
        cancelledBookings: 'SELECT COUNT(*) as count FROM bookings WHERE status = "Cancelled"',
        deptStats: 'SELECT department, COUNT(*) as count FROM bookings GROUP BY department',
        recentBookings: `
            SELECT b.*, p.name, p.mobile
            FROM bookings b
            JOIN patients p ON b.patient_id = p.id
            ORDER BY b.id DESC LIMIT 5
        `
    };

    db.get(queries.totalPatients, [], (err1, rTotalP) => {
        db.get(queries.todayRegistrations, [today], (err2, rTodayReg) => {
            db.get(queries.todayBookings, [today], (err3, rTodayB) => {
                db.get(queries.completedBookings, [], (err4, rCompB) => {
                    db.get(queries.pendingBookings, [], (err5, rPendB) => {
                        db.get(queries.cancelledBookings, [], (err6, rCancB) => {
                            db.all(queries.recentBookings, [], (err7, rRecents) => {
                                if (err1 || err2 || err3 || err4 || err5 || err6 || err7) {
                                    return res.status(500).json({ error: 'புள்ளியியல் தரவுகளைப் பெறுவதில் பிழை.' });
                                }

                                res.json({
                                    totalPatients: rTotalP.count,
                                    todayRegistrations: rTodayReg.count,
                                    todayBookings: rTodayB.count,
                                    completedBookings: rCompB.count,
                                    pendingBookings: rPendB.count,
                                    cancelledBookings: rCancB.count,
                                    recentBookings: rRecents
                                });
                            });
                        });
                    });
                });
            });
        });
    });
});

// 7. Admin Bookings List (with filters)
app.get('/api/admin/bookings', requireAdmin, (req, res) => {
    const { date, department, status, mobile } = req.query;

    let query = `
        SELECT b.*, p.name, p.age, p.gender, p.mobile, p.whatsapp, p.aadhaar, p.district
        FROM bookings b
        JOIN patients p ON b.patient_id = p.id
        WHERE 1=1
    `;
    const params = [];

    if (date) {
        query += ' AND b.appointment_date = ?';
        params.push(date);
    }
    if (department) {
        query += ' AND b.department = ?';
        params.push(department);
    }
    if (status) {
        query += ' AND b.status = ?';
        params.push(status);
    }
    if (mobile) {
        query += ' AND p.mobile LIKE ?';
        params.push(`%${mobile}%`);
    }

    query += ' ORDER BY b.id DESC';

    db.all(query, params, (err, rows) => {
        if (err) {
            console.error('Fetch admin bookings error:', err.message);
            return res.status(500).json({ error: 'பதிவுகளை பெறுவதில் பிழை ஏற்பட்டது.' });
        }
        res.json(rows);
    });
});

// 8. Admin Update Booking Status
app.post('/api/admin/bookings/:id/status', requireAdmin, (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!['Pending', 'Checked-In', 'Completed', 'Cancelled'].includes(status)) {
        return res.status(400).json({ error: 'தவறான நிலை மாற்றம்.' });
    }

    db.run('UPDATE bookings SET status = ? WHERE id = ?', [status, id], function (err) {
        if (err) {
            console.error('Update status error:', err.message);
            return res.status(500).json({ error: 'நிலை மாற்றம் செய்வதில் பிழை.' });
        }
        res.json({ success: true, message: 'நிலை வெற்றிகரமாக மாற்றப்பட்டது!' });
    });
});

// 9. Admin Edit Booking
app.put('/api/admin/bookings/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const { appointment_date, hospital_name, department, status, symptoms } = req.body;

    const query = `
        UPDATE bookings 
        SET appointment_date = ?, hospital_name = ?, department = ?, status = ?, symptoms = ?
        WHERE id = ?
    `;
    db.run(query, [appointment_date, hospital_name, department, status, symptoms, id], function (err) {
        if (err) return res.status(500).json({ error: 'புதுப்பிப்பதில் பிழை.' });
        res.json({ success: true, message: 'வெற்றிகரமாக புதுப்பிக்கப்பட்டது!' });
    });
});

// 10. Admin Delete Booking
app.delete('/api/admin/bookings/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    db.run('DELETE FROM bookings WHERE id = ?', [id], function (err) {
        if (err) return res.status(500).json({ error: 'நீக்குவதில் பிழை.' });
        res.json({ success: true, message: 'பதிவு நீக்கப்பட்டது!' });
    });
});

// 11. Master Management: Hospitals
app.get('/api/admin/masters/hospitals', requireAdmin, (req, res) => {
    db.all('SELECT * FROM hospitals ORDER BY name ASC', [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Error fetching hospitals' });
        res.json(rows);
    });
});
app.post('/api/admin/masters/hospitals', requireAdmin, (req, res) => {
    const { name, district, status } = req.body;
    db.run('INSERT INTO hospitals (name, district, status) VALUES (?, ?, ?)', [name, district, status || 'Active'], function (err) {
        if (err) return res.status(500).json({ error: 'Error adding hospital' });
        res.json({ success: true, id: this.lastID });
    });
});

// 12. Master Management: Departments
app.get('/api/admin/masters/departments', requireAdmin, (req, res) => {
    db.all('SELECT * FROM departments ORDER BY name ASC', [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Error fetching departments' });
        res.json(rows);
    });
});
app.post('/api/admin/masters/departments', requireAdmin, (req, res) => {
    const { name, description, status } = req.body;
    db.run('INSERT INTO departments (name, description, status) VALUES (?, ?, ?)', [name, description, status || 'Active'], function (err) {
        if (err) return res.status(500).json({ error: 'Error adding department' });
        res.json({ success: true, id: this.lastID });
    });
});

// Start the independent servers

const FRONTEND_PORT = 3000;
const ADMIN_PORT = 3001;

// 1. Frontend Server
const frontendServer = express();
frontendServer.use(express.static(path.join(__dirname, 'frontend')));
frontendServer.use(app); // API routes
frontendServer.listen(FRONTEND_PORT, () => {
    console.log(`Frontend Website is running on http://localhost:${FRONTEND_PORT}`);
});

// 2. Admin Server
const adminServer = express();
adminServer.use(express.static(path.join(__dirname, 'admin'), { index: 'admin-login.html' }));
adminServer.use(app); // API routes
adminServer.listen(ADMIN_PORT, () => {
    console.log(`Admin Portal is running on http://localhost:${ADMIN_PORT}`);
});
