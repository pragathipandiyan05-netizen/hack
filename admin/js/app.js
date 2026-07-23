// Nalam AI - Global Frontend Utilities
console.log('Nalam AI Portal Initialized.');

// Standard mappings for departments
const DEPARTMENTS = {
    'General Medicine': 'பொது மருத்துவம்',
    'Pediatrics': 'குழந்தை மருத்துவம்',
    'Orthopaedics': 'எலும்பியல்',
    'Gynaecology': 'மகப்பேறு மருத்துவம்',
    'Cardiology': 'இருதயவியல்',
    'Ophthalmology': 'கண் மருத்துவம்',
    'Dermatology': 'தோல் மருத்துவம்'
};

// Standard mappings for genders
const GENDERS = {
    'Male': 'ஆண்',
    'Female': 'பெண்',
    'Transgender': 'மூன்றாம் பாலினம்'
};

// Global helper to format dates from YYYY-MM-DD to DD-MM-YYYY
function formatDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
        return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return dateStr;
}
