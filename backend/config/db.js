const mysql = require('mysql2');
const { hashPassword } = require('../utils/helpers');

// Create a connection to just the server to ensure DB exists
const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'mysql@password'
});

connection.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL server. Please ensure XAMPP MySQL is running:', err.message);
        return;
    }
    
    connection.query('CREATE DATABASE IF NOT EXISTS nalam_ai', (err) => {
        if (err) {
            console.error('Error creating database:', err.message);
        } else {
            console.log("Database 'nalam_ai' checked/created successfully.");
            initializeTables();
        }
        connection.end();
    });
});

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'mysql@password',
    database: 'nalam_ai',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

function initializeTables() {
    // Patients table
    pool.query(`
        CREATE TABLE IF NOT EXISTS patients (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            dob VARCHAR(50) NOT NULL,
            age INT NOT NULL,
            gender VARCHAR(50) NOT NULL,
            mobile VARCHAR(20) UNIQUE NOT NULL,
            whatsapp VARCHAR(20) NOT NULL,
            address TEXT NOT NULL,
            district VARCHAR(100) NOT NULL,
            aadhaar VARCHAR(50),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Bookings table
    pool.query(`
        CREATE TABLE IF NOT EXISTS bookings (
            id INT AUTO_INCREMENT PRIMARY KEY,
            ticket_number VARCHAR(100) UNIQUE NOT NULL,
            patient_id INT NOT NULL,
            hospital_name VARCHAR(255) NOT NULL,
            department VARCHAR(255) NOT NULL,
            appointment_date DATE NOT NULL,
            time_slot VARCHAR(100) NOT NULL,
            symptoms TEXT,
            status VARCHAR(50) DEFAULT 'Pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (patient_id) REFERENCES patients (id)
        )
    `);
    
    // Hospitals table
    pool.query(`
        CREATE TABLE IF NOT EXISTS hospitals (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) UNIQUE NOT NULL,
            district VARCHAR(100),
            status VARCHAR(50) DEFAULT 'Active',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Departments table
    pool.query(`
        CREATE TABLE IF NOT EXISTS departments (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) UNIQUE NOT NULL,
            description TEXT,
            status VARCHAR(50) DEFAULT 'Active',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Doctors table
    pool.query(`
        CREATE TABLE IF NOT EXISTS doctors (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            hospital_id INT,
            department_id INT,
            status VARCHAR(50) DEFAULT 'Active',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (hospital_id) REFERENCES hospitals (id),
            FOREIGN KEY (department_id) REFERENCES departments (id)
        )
    `);

    // Admins table
    pool.query(`
        CREATE TABLE IF NOT EXISTS admins (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(100) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (!err) {
            // Insert default admin if not exists
            const defaultAdmin = 'admin';
            const defaultPass = 'admin123';
            const hashedPassword = hashPassword(defaultPass);

            pool.query('SELECT * FROM admins WHERE username = ?', [defaultAdmin], (err, results) => {
                if (err) {
                    console.error('Error checking admin:', err.message);
                    return;
                }
                if (results.length === 0) {
                    pool.query('INSERT INTO admins (username, password) VALUES (?, ?)', [defaultAdmin, hashedPassword], (insertErr) => {
                        if (insertErr) {
                            console.error('Error seeding admin:', insertErr.message);
                        } else {
                            console.log('Default admin seeded successfully. (username: admin, password: admin123)');
                        }
                    });
                }
            });
        }
    });
}

module.exports = pool;
