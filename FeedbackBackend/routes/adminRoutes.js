// routes/adminRoutes.js  — full replacement
const express    = require('express')
const router     = express.Router()
const verifyToken = require('../middleware/auth')
const adminOnly  = require('../middleware/adminOnly')

const adminCtrl  = require('../controllers/adminController')
const batchCtrl  = require('../controllers/batchController')

// All admin routes require auth + admin role
router.use(verifyToken, adminOnly)

// ── Responses ─────────────────────────────────────────────────────
router.get('/responses',     adminCtrl.getAllResponses)
router.get('/responses/:id', adminCtrl.getResponseDetail)

// ── Batches ───────────────────────────────────────────────────────
router.post('/batches/publish',       batchCtrl.publishBatch)    // publish new version
router.get('/batches',                batchCtrl.listBatches)     // list all versions + stats
router.get('/batches/:batchId',       batchCtrl.getBatchDetail)  // questions + responses for one version

module.exports = router