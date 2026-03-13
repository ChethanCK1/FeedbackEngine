const express        = require('express')
const router         = express.Router()
const verifyToken    = require('../middleware/auth')
const superAdminOnly = require('../middleware/superAdminOnly')
const ctrl           = require('../controllers/superAdminController')

// All routes need JWT + superadmin role
router.use(verifyToken, superAdminOnly)

router.get('/overview',                    ctrl.getOverview)
router.get('/clients',                     ctrl.getAllClients)
router.post('/clients',                    ctrl.createClient)
router.delete('/clients/:id',              ctrl.deleteClient)
router.get('/clients/:id/responses',       ctrl.getClientResponses)
router.post('/clients/:id/users',          ctrl.createClientUser)

module.exports = router