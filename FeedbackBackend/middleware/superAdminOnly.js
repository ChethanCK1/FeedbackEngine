module.exports = function superAdminOnly(req, res, next) {
    if (req.user?.role !== 'superadmin') {
        return res.status(403).json({ error: 'Super admin access required' })
    }
    next()
}