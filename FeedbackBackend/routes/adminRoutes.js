const express = require("express")
const router = express.Router()
const verifyToken = require("../middleware/auth")
const adminOnly = require("../middleware/adminOnly")
const { getAllResponses } = require("../controllers/adminController")

router.get("/responses", verifyToken, adminOnly, getAllResponses)

module.exports = router