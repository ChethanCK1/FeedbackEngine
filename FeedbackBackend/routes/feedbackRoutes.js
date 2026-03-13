const express = require("express")
const router = express.Router()
const { submitFeedback } = require("../controllers/feedbackController")
const verifyToken = require("../middleware/auth")

router.post("/submit", verifyToken, submitFeedback)

module.exports = router