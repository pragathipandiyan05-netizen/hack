const pool = require('../config/db');

const masterController = {
    // Master Management: Hospitals
    getHospitals: (req, res) => {
        pool.query('SELECT * FROM hospitals ORDER BY name ASC', [], (err, rows) => {
            if (err) return res.status(500).json({ error: 'Error fetching hospitals' });
            res.json(rows);
        });
    },
    
    addHospital: (req, res) => {
        const { name, district, status } = req.body;
        pool.query('INSERT INTO hospitals (name, district, status) VALUES (?, ?, ?)', [name, district, status || 'Active'], (err, results) => {
            if (err) return res.status(500).json({ error: 'Error adding hospital' });
            res.json({ success: true, id: results.insertId });
        });
    },

    // Master Management: Departments
    getDepartments: (req, res) => {
        pool.query('SELECT * FROM departments ORDER BY name ASC', [], (err, rows) => {
            if (err) return res.status(500).json({ error: 'Error fetching departments' });
            res.json(rows);
        });
    },
    
    addDepartment: (req, res) => {
        const { name, description, status } = req.body;
        pool.query('INSERT INTO departments (name, description, status) VALUES (?, ?, ?)', [name, description, status || 'Active'], (err, results) => {
            if (err) return res.status(500).json({ error: 'Error adding department' });
            res.json({ success: true, id: results.insertId });
        });
    }
};

module.exports = masterController;
