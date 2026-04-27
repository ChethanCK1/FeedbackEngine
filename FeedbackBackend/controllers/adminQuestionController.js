const pool = require('../config/db')

exports.getQuestions = async (req, res) => {
    const { client_id } = req.user
    if (!client_id) return res.status(403).json({ error: 'Not linked to a client' })
    try {
        const result = await pool.query(
            'SELECT * FROM survey_questions WHERE client_id = $1 ORDER BY order_index',
            [client_id]
        )
        res.json({ success: true, questions: result.rows })
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch questions' })
    }
}

exports.addQuestion = async (req, res) => {
    const { client_id } = req.user
    const { question_text, type = "sus" } = req.body   // ✅ added type

    if (!question_text?.trim()) return res.status(400).json({ error: 'question_text required' })
    try {
        const { rows: [{ max }] } = await pool.query(
            'SELECT MAX(order_index) FROM survey_questions WHERE client_id = $1',
            [client_id]
        )
        const nextIdx = (max ?? -1) + 1
        const result = await pool.query(
            'INSERT INTO survey_questions (client_id, question_text, order_index, type) VALUES ($1,$2,$3,$4) RETURNING *',  // ✅ added type
            [client_id, question_text.trim(), nextIdx, type]   // ✅ added type
        )
        res.json({ success: true, question: result.rows[0] })
    } catch (err) {
        res.status(500).json({ error: 'Failed to add question' })
    }
}

exports.updateQuestion = async (req, res) => {
    const { client_id } = req.user
    const { id } = req.params
    const { question_text, type = "sus" } = req.body   // ✅ added type
    if (!question_text?.trim()) return res.status(400).json({ error: 'question_text required' })
    try {
        const result = await pool.query(
            'UPDATE survey_questions SET question_text=$1, type=$2 WHERE id=$3 AND client_id=$4 RETURNING *',  // ✅ added type
            [question_text.trim(), type, id, client_id]   // ✅ added type
        )
        if (!result.rows.length) return res.status(404).json({ error: 'Not found' })
        res.json({ success: true, question: result.rows[0] })
    } catch (err) {
        res.status(500).json({ error: 'Failed to update question' })
    }
}

exports.deleteQuestion = async (req, res) => {
    const { client_id } = req.user
    const { id } = req.params
    try {
        // ✅ delete related answers first to avoid foreign key violation
        await pool.query(
            'DELETE FROM survey_answers WHERE question_id = $1',
            [id]
        )
        await pool.query(
            'DELETE FROM survey_questions WHERE id=$1 AND client_id=$2',
            [id, client_id]
        )
        res.json({ success: true })
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Failed to delete question' })
    }
}
exports.reorderQuestions = async (req, res) => {
    const { client_id } = req.user
    const { orderedIds } = req.body
    if (!Array.isArray(orderedIds)) return res.status(400).json({ error: 'orderedIds array required' })
    try {
        const client = await pool.connect()
        try {
            await client.query('BEGIN')
            for (let i = 0; i < orderedIds.length; i++) {
                await client.query(
                    'UPDATE survey_questions SET order_index=$1 WHERE id=$2 AND client_id=$3',
                    [i, orderedIds[i], client_id]
                )
            }
            await client.query('COMMIT')
            res.json({ success: true })
        } catch (e) {
            await client.query('ROLLBACK'); throw e
        } finally {
            client.release()
        }
    } catch (err) {
        res.status(500).json({ error: 'Failed to reorder' })
    }
}