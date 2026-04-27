// controllers/feedbackController.js  — full replacement
const pool = require('../config/db')
const { getSurveyQuestions, insertSurveyAnswer } = require('../ models/ queries')
const { calculateSUS } = require('../services/scoringService')
const { getActiveBatch } = require('./batchController')

// ─────────────────────────────────────────────────────────────────────────────
// POST /feedback/submit
// Stamps the active batch_id (if one exists) onto each new response.
// If no batch has been published yet, batch_id is NULL ("legacy" mode).
// ─────────────────────────────────────────────────────────────────────────────
exports.submitFeedback = async (req, res) => {
    const { answers, nps_score } = req.body
    const user_id   = req.user.id
    const client_id = req.user.client_id

    if (!client_id)
        return res.status(400).json({ error: 'User is not linked to a client' })
    if (!Array.isArray(answers) || answers.length === 0)
        return res.status(400).json({ error: 'Answers array is required' })
    if (nps_score === undefined || nps_score === null || nps_score < 0 || nps_score > 10)
        return res.status(400).json({ error: 'NPS score must be 0–10' })

    try {
        // Resolve which batch was active at submit time (may be null)
        const activeBatch = await getActiveBatch(client_id)
        const batch_id    = activeBatch?.id ?? null

        const susScore = calculateSUS(answers)

        // Insert response row — batch_id stamps accountability permanently
        const { rows: [{ id: responseId }] } = await pool.query(
            `INSERT INTO survey_responses
                (client_id, sus_score, nps_score, user_id, batch_id)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id`,
            [client_id, susScore, nps_score, user_id, batch_id]
        )

        // Insert individual answers
        for (const ans of answers) {
            const isText = ans.text_value !== null && ans.text_value !== undefined
            await insertSurveyAnswer(
                responseId,
                ans.question_id,
                isText ? null        : (ans.value ?? null),
                isText ? ans.text_value : null
            )
        }

        res.json({ success: true, response_id: responseId, batch_id })
    } catch (err) {
        console.error('submitFeedback error:', err)
        res.status(500).json({ error: 'Failed to submit feedback' })
    }
}