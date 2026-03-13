const pool = require('../config/db')

// Regular admin — sees only their own client's data
exports.getAllResponses = async (req, res) => {
    const client_id = req.user.client_id
    if (!client_id) return res.status(403).json({ error: 'Not linked to a client' })
    try {
        const result = await pool.query(`
                    SELECT sr.id, u.email, sr.sus_score, sr.nps_score, sr.created_at
                    FROM   survey_responses sr
                               JOIN   users u ON sr.user_id = u.id
                    WHERE  sr.client_id = $1
                    ORDER  BY sr.created_at DESC`,
            [client_id]
        )
        res.json({ success: true, responses: result.rows })
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Failed to fetch responses' })
    }
}