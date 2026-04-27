const express = require('express')
const router = express.Router()
const auth = require('../middleware/auth')
const adminOnly = require('../middleware/adminOnly')
const ctrl = require('../controllers/adminQuestionController')

router.use(auth, adminOnly)

router.get('/',        ctrl.getQuestions)
router.post('/',       ctrl.addQuestion)
router.put('/:id',     ctrl.updateQuestion)
router.delete('/:id',  ctrl.deleteQuestion)
router.put('/reorder', ctrl.reorderQuestions)   // PUT /reorder before /:id

module.exports = router