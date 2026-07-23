const crypto = require('crypto');

// Helper to hash password
function hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
}

// Helper to generate a unique ticket number
function generateTicketNumber(dateStr) {
    const formattedDate = dateStr.replace(/-/g, '');
    const randomNum = Math.floor(1000 + Math.random() * 9000); // 4 digit random
    return `TN-OP-${formattedDate}-${randomNum}`;
}

module.exports = {
    hashPassword,
    generateTicketNumber
};
