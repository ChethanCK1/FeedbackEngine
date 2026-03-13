const pool   = require('../config/db')
const bcrypt = require('bcryptjs')

// GET /api/superadmin/clients — list all clients with stats
exports.getAllClients = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                c.id,
                c.name,
                c.email,
                c.created_at,
                COUNT(DISTINCT u.id)           AS user_count,
                COUNT(DISTINCT sr.id)          AS response_count,
                ROUND(AVG(sr.sus_score), 1)    AS avg_sus,
                ROUND(AVG(sr.nps_score), 1)    AS avg_nps
            FROM   clients c
            LEFT   JOIN users u            ON u.client_id = c.id AND u.role = 'user'
            LEFT   JOIN survey_responses sr ON sr.client_id = c.id
            GROUP  BY c.id
            ORDER  BY c.created_at DESC
        `)
        res.json({ success: true, clients: result.rows })
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Failed to fetch clients' })
    }
}

// POST /api/superadmin/clients — create a new client + their admin user
exports.createClient = async (req, res) => {
    const { name, email, admin_email, admin_password } = req.body
    if (!name || !email || !admin_email || !admin_password)
        return res.status(400).json({ error: 'name, email, admin_email, admin_password are all required' })

    const pgClient = await pool.connect()
    try {
        await pgClient.query('BEGIN')

        // Create client
        const clientRes = await pgClient.query(
            'INSERT INTO clients (name, email) VALUES ($1, $2) RETURNING *',
            [name, email]
        )
        const newClient = clientRes.rows[0]

        // Create admin user for this client
        const hashed = await bcrypt.hash(admin_password, 10)
        await pgClient.query(
            `INSERT INTO users (email, password, role, client_id)
             VALUES ($1, $2, 'admin', $3)`,
            [admin_email, hashed, newClient.id]
        )

        await pgClient.query('COMMIT')
        res.json({ success: true, client: newClient })
    } catch (err) {
        await pgClient.query('ROLLBACK')
        if (err.code === '23505') return res.status(400).json({ error: 'Client email or admin email already exists' })
        console.error(err)
        res.status(500).json({ error: 'Failed to create client' })
    } finally {
        pgClient.release()
    }
}

// DELETE /api/superadmin/clients/:id — remove a client and all their data
exports.deleteClient = async (req, res) => {
    const { id } = req.params
    const pgClient = await pool.connect()
    try {
        await pgClient.query('BEGIN')
        // Delete in correct FK order
        await pgClient.query(`
            DELETE FROM survey_answers
            WHERE response_id IN (
                SELECT id FROM survey_responses WHERE client_id = $1
            )`, [id])
        await pgClient.query('DELETE FROM survey_responses    WHERE client_id = $1', [id])
        await pgClient.query('DELETE FROM survey_questions    WHERE client_id = $1', [id])
        await pgClient.query('DELETE FROM users               WHERE client_id = $1', [id])
        await pgClient.query('DELETE FROM clients             WHERE id        = $1', [id])
        await pgClient.query('COMMIT')
        res.json({ success: true })
    } catch (err) {
        await pgClient.query('ROLLBACK')
        console.error(err)
        res.status(500).json({ error: 'Failed to delete client' })
    } finally {
        pgClient.release()
    }
}

// GET /api/superadmin/clients/:id/responses — responses for one client
exports.getClientResponses = async (req, res) => {
    const { id } = req.params
    try {
        const result = await pool.query(`
            SELECT sr.id, u.email, sr.sus_score, sr.nps_score, sr.created_at
            FROM   survey_responses sr
            JOIN   users u ON sr.user_id = u.id
            WHERE  sr.client_id = $1
            ORDER  BY sr.created_at DESC`,
            [id]
        )
        res.json({ success: true, responses: result.rows })
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Failed to fetch responses' })
    }
}

// POST /api/superadmin/clients/:id/users — add a user to a client
exports.createClientUser = async (req, res) => {
    const { id } = req.params
    const { email, password, role = 'user' } = req.body
    if (!email || !password) return res.status(400).json({ error: 'email and password required' })
    if (!['user', 'admin'].includes(role)) return res.status(400).json({ error: 'role must be user or admin' })
    try {
        const hashed = await bcrypt.hash(password, 10)
        await pool.query(
            'INSERT INTO users (email, password, role, client_id) VALUES ($1, $2, $3, $4)',
            [email, hashed, role, id]
        )
        res.json({ success: true })
    } catch (err) {
        if (err.code === '23505') return res.status(400).json({ error: 'Email already registered' })
        console.error(err)
        res.status(500).json({ error: 'Failed to create user' })
    }
}

// GET /api/superadmin/overview — aggregated stats across ALL clients
exports.getOverview = async (req, res) => {
    try {
        const stats = await pool.query(`
            SELECT
                COUNT(DISTINCT c.id)           AS total_clients,
                COUNT(DISTINCT u.id)           AS total_users,
                COUNT(DISTINCT sr.id)          AS total_responses,
                ROUND(AVG(sr.sus_score), 1)    AS avg_sus,
                ROUND(AVG(sr.nps_score), 1)    AS avg_nps
            FROM clients c
            LEFT JOIN users u             ON u.client_id = c.id
            LEFT JOIN survey_responses sr ON sr.client_id = c.id
        `)

        const perClient = await pool.query(`
            SELECT
                c.id,
                c.name,
                COUNT(sr.id)                AS responses,
                ROUND(AVG(sr.sus_score),1)  AS avg_sus,
                ROUND(AVG(sr.nps_score),1)  AS avg_nps
            FROM clients c
            LEFT JOIN survey_responses sr ON sr.client_id = c.id
            GROUP BY c.id
            ORDER BY c.id
        `)

        res.json({
            success: true,
            overview:   stats.rows[0],
            per_client: perClient.rows
        })
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Failed to fetch overview' })
    }
}