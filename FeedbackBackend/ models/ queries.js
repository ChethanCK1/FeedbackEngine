const pool = require("../config/db")

const getSurveyQuestions = (clientId) => {
    return pool.query(
        "SELECT * FROM survey_questions WHERE client_id = $1 ORDER BY order_index",
        [clientId]
    )
}

const insertSurveyResponse = (clientId, susScore, npsScore, course, userId) => {
    return pool.query(
        "INSERT INTO survey_responses (client_id, sus_score, nps_score, course, user_id) VALUES ($1,$2,$3,$4,$5) RETURNING id",
        [clientId, susScore, npsScore, course, userId]
    )
}

const insertSurveyAnswer = (responseId, questionId, value = null, text_value = null) => {
    return pool.query(
        "INSERT INTO survey_answers (response_id, question_id, answer_value, text_value) VALUES ($1,$2,$3,$4)",
        [responseId, questionId, value, text_value]
    )
}

module.exports = { getSurveyQuestions, insertSurveyResponse, insertSurveyAnswer }

