const express         = require('express')
const cors            = require('cors')
require('dotenv').config()

const authRoutes       = require('./routes/authRoutes')
const surveyRoutes     = require('./routes/surveyRoutes')
const feedbackRoutes   = require('./routes/feedbackRoutes')
const adminRoutes      = require('./routes/adminRoutes')
const superAdminRoutes = require('./routes/superAdminRoutes')
const adminQuestionRoutes = require('./routes/adminQuestionRoutes')

const app = express()
app.use(cors())
app.use(express.json())

app.use('/api/auth',       authRoutes)
app.use('/api/survey',     surveyRoutes)
app.use('/api/feedback',   feedbackRoutes)
app.use('/api/admin',      adminRoutes)
app.use('/api/superadmin', superAdminRoutes)
app.use('/api/admin/questions', adminQuestionRoutes)

app.get('/', (req, res) => res.send('Feedback System API running'))

const PORT = process.env.PORT || 5000
app.listen(PORT, () => console.log(`Server running on port ${PORT}`))