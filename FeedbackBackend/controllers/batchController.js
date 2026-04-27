// controllers/batchController.js
const pool = require('../config/db')

// ─────────────────────────────────────────────────────────────────────────────
// Internal helper — used by feedbackController to stamp batch_id on submit
// ─────────────────────────────────────────────────────────────────────────────
exports.getActiveBatch = async (clientId) => {
    const { rows } = await pool.query(
        'SELECT * FROM question_batches WHERE client_id = $1 AND is_active = TRUE LIMIT 1',
        [clientId]
    )
    return rows[0] || null
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /admin/batches/publish
// Snapshots current live questions into a new immutable batch.
// Deactivates the previous active batch first.
// ─────────────────────────────────────────────────────────────────────────────
exports.publishBatch = async (req, res) => {
    const { client_id, id: created_by } = req.user
    if (!client_id) return res.status(403).json({ error: 'Not linked to a client' })

    const { label } = req.body   // optional custom label

    const client = await pool.connect()
    try {
        await client.query('BEGIN')

        // Step 1 — deactivate existing active batch
        await client.query(
            'UPDATE question_batches SET is_active = FALSE WHERE client_id = $1 AND is_active = TRUE',
            [client_id]
        )

        // Step 2 — determine next version number
        const { rows: [{ maxver }] } = await client.query(
            `SELECT COALESCE(MAX(version), 0) AS maxver
             FROM question_batches WHERE client_id = $1`,
            [client_id]
        )
        const version = maxver + 1

        // Step 3 — insert batch row
        const { rows: [batch] } = await client.query(
            `INSERT INTO question_batches (client_id, version, label, created_by, is_active)
             VALUES ($1, $2, $3, $4, TRUE)
             RETURNING *`,
            [client_id, version, label?.trim() || `Version ${version}`, created_by]
        )

        // Step 4 — snapshot current questions (order matters for SUS scoring)
        const { rows: questions } = await client.query(
            `SELECT * FROM survey_questions
             WHERE client_id = $1
             ORDER BY order_index ASC`,
            [client_id]
        )

        if (questions.length === 0) {
            await client.query('ROLLBACK')
            return res.status(400).json({ error: 'No questions to publish. Add questions first.' })
        }

        for (const q of questions) {
            await client.query(
                `INSERT INTO batch_questions
                    (batch_id, question_id, question_text, type, order_index)
                 VALUES ($1, $2, $3, $4, $5)`,
                [batch.id, q.id, q.question_text, q.type || 'sus', q.order_index]
            )
        }

        await client.query('COMMIT')
        res.json({ success: true, batch, question_count: questions.length })
    } catch (err) {
        await client.query('ROLLBACK')
        console.error('publishBatch error:', err)
        res.status(500).json({ error: 'Failed to publish batch' })
    } finally {
        client.release()
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /admin/batches
// Lists all batches for the client with aggregate stats per version.
// ─────────────────────────────────────────────────────────────────────────────
exports.listBatches = async (req, res) => {
    const { client_id } = req.user
    if (!client_id) return res.status(403).json({ error: 'Not linked to a client' })

    try {
        const { rows } = await pool.query(
            `SELECT
                qb.id,
                qb.version,
                qb.label,
                qb.published_at,
                qb.is_active,
                COUNT(DISTINCT sr.id)::int                   AS response_count,
                ROUND(AVG(sr.sus_score)::numeric, 1)         AS avg_sus,
                ROUND(AVG(sr.nps_score)::numeric, 1)         AS avg_nps,
                COUNT(DISTINCT bq.id)::int                   AS question_count,
                -- NPS breakdown
                COUNT(DISTINCT CASE WHEN sr.nps_score >= 9 THEN sr.id END)::int AS promoters,
                COUNT(DISTINCT CASE WHEN sr.nps_score >= 7 AND sr.nps_score < 9 THEN sr.id END)::int AS passives,
                COUNT(DISTINCT CASE WHEN sr.nps_score < 7  THEN sr.id END)::int AS detractors
             FROM question_batches qb
             LEFT JOIN survey_responses sr ON sr.batch_id = qb.id
             LEFT JOIN batch_questions  bq ON bq.batch_id = qb.id
             WHERE qb.client_id = $1
             GROUP BY qb.id
             ORDER BY qb.version DESC`,
            [client_id]
        )
        res.json({ success: true, batches: rows })
    } catch (err) {
        console.error('listBatches error:', err)
        res.status(500).json({ error: 'Failed to list batches' })
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /admin/batches/:batchId
// Full detail: the snapshot questions + all responses for that batch.
// ─────────────────────────────────────────────────────────────────────────────
exports.getBatchDetail = async (req, res) => {
    const { client_id } = req.user
    const { batchId }   = req.params

    try {
        // Ownership check
        const { rows: [batch] } = await pool.query(
            `SELECT qb.*,
                    COUNT(DISTINCT sr.id)::int                   AS response_count,
                    ROUND(AVG(sr.sus_score)::numeric, 1)         AS avg_sus,
                    ROUND(AVG(sr.nps_score)::numeric, 1)         AS avg_nps
             FROM question_batches qb
             LEFT JOIN survey_responses sr ON sr.batch_id = qb.id
             WHERE qb.id = $1 AND qb.client_id = $2
             GROUP BY qb.id`,
            [batchId, client_id]
        )
        if (!batch) return res.status(404).json({ error: 'Batch not found' })

        // Frozen questions for this batch
        const { rows: questions } = await pool.query(
            `SELECT * FROM batch_questions
             WHERE batch_id = $1
             ORDER BY order_index ASC`,
            [batchId]
        )

        // Responses belonging to this batch
        const { rows: responses } = await pool.query(
            `SELECT sr.id, u.email, sr.sus_score, sr.nps_score, sr.created_at
             FROM survey_responses sr
             JOIN users u ON sr.user_id = u.id
             WHERE sr.batch_id = $1
             ORDER BY sr.created_at DESC`,
            [batchId]
        )

        res.json({ success: true, batch, questions, responses })
    } catch (err) {
        console.error('getBatchDetail error:', err)
        res.status(500).json({ error: 'Failed to fetch batch detail' })
    }
}