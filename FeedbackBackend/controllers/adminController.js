// controllers/adminController.js  — full replacement
const pool = require('../config/db')

// ─────────────────────────────────────────────────────────────────────────────
// GET /admin/responses
// Returns all responses for this client, joined with batch version info.
// Responses with no batch_id are "legacy" (submitted before versioning was added).
// ─────────────────────────────────────────────────────────────────────────────
exports.getAllResponses = async (req, res) => {
    const { client_id } = req.user
    if (!client_id) return res.status(403).json({ error: 'Not linked to a client' })

    try {
        const { rows } = await pool.query(
            `SELECT
                sr.id,
                u.email,
                sr.sus_score,
                sr.nps_score,
                sr.created_at,
                sr.batch_id,
                qb.version      AS batch_version,
                qb.label        AS batch_label,
                qb.is_active    AS batch_is_active
             FROM survey_responses sr
             JOIN   users u ON sr.user_id = u.id
             LEFT JOIN question_batches qb ON sr.batch_id = qb.id
             WHERE  sr.client_id = $1
             ORDER  BY sr.created_at DESC`,
            [client_id]
        )
        res.json({ success: true, responses: rows })
    } catch (err) {
        console.error('getAllResponses error:', err)
        res.status(500).json({ error: 'Failed to fetch responses' })
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /admin/responses/:id
// Single response detail with per-question answers.
// ─────────────────────────────────────────────────────────────────────────────
exports.getResponseDetail = async (req, res) => {
    const { client_id } = req.user
    const { id }        = req.params

    try {
        const { rows: [resp] } = await pool.query(
            `SELECT sr.id, u.email, sr.sus_score, sr.nps_score, sr.created_at,
                    sr.batch_id, qb.version AS batch_version, qb.label AS batch_label
             FROM survey_responses sr
             JOIN  users u ON sr.user_id = u.id
             LEFT JOIN question_batches qb ON sr.batch_id = qb.id
             WHERE sr.id = $1 AND sr.client_id = $2`,
            [id, client_id]
        )
        if (!resp) return res.status(404).json({ error: 'Not found' })

        // Use batch_questions snapshot if available; fall back to live survey_questions
        const answersQuery = resp.batch_id
            ? `SELECT sa.question_id, sa.answer_value, sa.text_value,
                      bq.question_text, bq.order_index, bq.type
               FROM survey_answers sa
               JOIN batch_questions bq
                 ON bq.question_id = sa.question_id AND bq.batch_id = $2
               WHERE sa.response_id = $1
               ORDER BY bq.order_index`
            : `SELECT sa.question_id, sa.answer_value, sa.text_value,
                      sq.question_text, sq.order_index, sq.type
               FROM survey_answers sa
               JOIN survey_questions sq ON sa.question_id = sq.id
               WHERE sa.response_id = $1
               ORDER BY sq.order_index`

        const params = resp.batch_id ? [id, resp.batch_id] : [id]
        const { rows: answers } = await pool.query(answersQuery, params)

        res.json({ success: true, response: resp, answers })
    } catch (err) {
        console.error('getResponseDetail error:', err)
        res.status(500).json({ error: 'Failed to fetch detail' })
    }
}