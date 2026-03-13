const express = require("express")
const router = express.Router()

const { getSurveyQuestions } = require("../controllers/surveyController")

router.get("/questions/:clientId", getSurveyQuestions)

module.exports = router