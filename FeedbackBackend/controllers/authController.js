const pool   = require('../config/db')
const bcrypt = require('bcryptjs')
const jwt    = require('jsonwebtoken')

exports.register = async (req, res) => {
    const { email, password } = req.body
    try {
        const hashed = await bcrypt.hash(password, 10)
        const result = await pool.query(
            `INSERT INTO users (email, password, role)
             VALUES ($1, $2, 'user') RETURNING id, role, client_id`,
            [email, hashed]
        )
        const user  = result.rows[0]
        const token = jwt.sign(
            { id: user.id, role: user.role, client_id: user.client_id },
            process.env.JWT_SECRET, { expiresIn: '7d' }
        )
        res.json({ success: true, token, role: user.role, client_id: user.client_id })
    } catch (err) {
        if (err.code === '23505') return res.status(400).json({ error: 'Email already registered' })
        console.error(err)
        res.status(500).json({ error: 'Registration failed' })
    }
}

exports.login = async (req, res) => {
    const { email, password } = req.body
    try {
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email])
        const user   = result.rows[0]
        if (!user) return res.status(400).json({ error: 'Invalid email or password' })

        const valid = await bcrypt.compare(password, user.password)
        if (!valid) return res.status(400).json({ error: 'Invalid email or password' })

        const token = jwt.sign(
            { id: user.id, role: user.role, client_id: user.client_id },
            process.env.JWT_SECRET, { expiresIn: '7d' }
        )
        res.json({ success: true, token, role: user.role, client_id: user.client_id })
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Login failed' })
    }
}