const { getSurveyQuestions } = require("../ models/ queries");

exports.getSurveyQuestions = async (req, res) => {
    const { clientId } = req.params;
    try {
        const result = await getSurveyQuestions(clientId);
        res.json({ success: true, questions: result.rows });
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch questions" });
    }
};