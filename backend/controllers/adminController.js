const pool = require('../config/db');
const { hashPassword } = require('../utils/helpers');

const adminController = {
    // Admin Login
    login: (req, res) => {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ error: 'பயனர் பெயர் மற்றும் கடவுச்சொல் தேவை.' });
        }

        const hashed = hashPassword(password);
        pool.query('SELECT * FROM admins WHERE username = ? AND password = ?', [username, hashed], (err, results) => {
            if (err) {
                console.error('Admin login error:', err.message);
                return res.status(500).json({ error: 'உள்நுழைவதில் பிழை ஏற்பட்டது.' });
            }
            if (results.length === 0) {
                return res.status(401).json({ error: 'தவறான பயனர் பெயர் அல்லது கடவுச்சொல்.' });
            }
            res.json({
                success: true,
                token: 'admin-session-token-96192',
                message: 'உள்நுழைவு வெற்றிகரமாக முடிந்தது!'
            });
        });
    },

    // Admin Dashboard Stats
    getDashboardStats: (req, res) => {
        const today = new Date().toISOString().split('T')[0];

        const queries = {
            totalPatients: 'SELECT COUNT(*) as count FROM patients',
            todayRegistrations: 'SELECT COUNT(*) as count FROM patients WHERE DATE(created_at) = ?',
            todayBookings: 'SELECT COUNT(*) as count FROM bookings WHERE appointment_date = ?',
            completedBookings: 'SELECT COUNT(*) as count FROM bookings WHERE status = "Completed"',
            pendingBookings: 'SELECT COUNT(*) as count FROM bookings WHERE status = "Pending"',
            cancelledBookings: 'SELECT COUNT(*) as count FROM bookings WHERE status = "Cancelled"',
            recentBookings: `
                SELECT b.*, p.name, p.mobile
                FROM bookings b
                JOIN patients p ON b.patient_id = p.id
                ORDER BY b.id DESC LIMIT 5
            `
        };

        pool.query(queries.totalPatients, [], (err1, rTotalP) => {
            pool.query(queries.todayRegistrations, [today], (err2, rTodayReg) => {
                pool.query(queries.todayBookings, [today], (err3, rTodayB) => {
                    pool.query(queries.completedBookings, [], (err4, rCompB) => {
                        pool.query(queries.pendingBookings, [], (err5, rPendB) => {
                            pool.query(queries.cancelledBookings, [], (err6, rCancB) => {
                                pool.query(queries.recentBookings, [], (err7, rRecents) => {
                                    if (err1 || err2 || err3 || err4 || err5 || err6 || err7) {
                                        return res.status(500).json({ error: 'புள்ளியியல் தரவுகளைப் பெறுவதில் பிழை.' });
                                    }

                                    res.json({
                                        totalPatients: rTotalP[0].count,
                                        todayRegistrations: rTodayReg[0].count,
                                        todayBookings: rTodayB[0].count,
                                        completedBookings: rCompB[0].count,
                                        pendingBookings: rPendB[0].count,
                                        cancelledBookings: rCancB[0].count,
                                        recentBookings: rRecents
                                    });
                                });
                            });
                        });
                    });
                });
            });
        });
    },

    // Admin Bookings List (with filters)
    getBookings: (req, res) => {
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

        pool.query(query, params, (err, rows) => {
            if (err) {
                console.error('Fetch admin bookings error:', err.message);
                return res.status(500).json({ error: 'பதிவுகளை பெறுவதில் பிழை ஏற்பட்டது.' });
            }
            res.json(rows);
        });
    },

    // Admin Update Booking Status
    updateBookingStatus: (req, res) => {
        const { id } = req.params;
        const { status } = req.body;

        if (!['Pending', 'Checked-In', 'Completed', 'Cancelled'].includes(status)) {
            return res.status(400).json({ error: 'தவறான நிலை மாற்றம்.' });
        }

        pool.query('UPDATE bookings SET status = ? WHERE id = ?', [status, id], (err) => {
            if (err) {
                console.error('Update status error:', err.message);
                return res.status(500).json({ error: 'நிலை மாற்றம் செய்வதில் பிழை.' });
            }
            res.json({ success: true, message: 'நிலை வெற்றிகரமாக மாற்றப்பட்டது!' });
        });
    },

    // Admin Edit Booking
    editBooking: (req, res) => {
        const { id } = req.params;
        const { appointment_date, hospital_name, department, status, symptoms } = req.body;

        const query = `
            UPDATE bookings 
            SET appointment_date = ?, hospital_name = ?, department = ?, status = ?, symptoms = ?
            WHERE id = ?
        `;
        pool.query(query, [appointment_date, hospital_name, department, status, symptoms, id], (err) => {
            if (err) return res.status(500).json({ error: 'புதுப்பிப்பதில் பிழை.' });
            res.json({ success: true, message: 'வெற்றிகரமாக புதுப்பிக்கப்பட்டது!' });
        });
    },

    // Admin Delete Booking
    deleteBooking: (req, res) => {
        const { id } = req.params;
        pool.query('DELETE FROM bookings WHERE id = ?', [id], (err) => {
            if (err) return res.status(500).json({ error: 'நீக்குவதில் பிழை.' });
            res.json({ success: true, message: 'பதிவு நீக்கப்பட்டது!' });
        });
    }
};

module.exports = adminController;
