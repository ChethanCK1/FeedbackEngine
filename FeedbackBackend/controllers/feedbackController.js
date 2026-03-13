const { insertSurveyResponse, insertSurveyAnswer } = require('../ models/ queries')
const { calculateSUS } = require('../services/scoringService')

exports.submitFeedback = async (req, res) => {
    const { answers, nps_score } = req.body
    // client_id always comes from the verified JWT — never trust the body
    const user_id   = req.user.id
    const client_id = req.user.client_id

    if (!client_id) return res.status(400).json({ error: 'User is not linked to a client' })
    if (!answers || answers.length !== 10) return res.status(400).json({ error: 'Exactly 10 answers required' })
    if (nps_score === undefined || nps_score < 0 || nps_score > 10)
        return res.status(400).json({ error: 'NPS score must be 0–10' })

    try {
        const susScore = calculateSUS(answers)
        const result   = await insertSurveyResponse(client_id, susScore, nps_score, null, user_id)
        const responseId = result.rows[0].id
        for (const ans of answers) {
            await insertSurveyAnswer(responseId, ans.question_id, ans.value)
        }
        res.json({ success: true, response_id: responseId })
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Failed to submit feedback' })
    }
}