// Admin Authorization Middleware
function requireAdmin(req, res, next) {
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader === 'Bearer admin-session-token-96192') {
        next();
    } else {
        res.status(401).json({ error: 'அனுமதி இல்லை. தயவுசெய்து மீண்டும் உள்நுழையவும்.' }); // Unauthorized in Tamil
    }
}

module.exports = requireAdmin;
