const express = require('express')
const router = express.Router()

const auth = require('../middlewares/authentication')
const { loginLimiter, sendCodeLimiter } = require('../middlewares/rateLimiter')

const {
    register,
    sendCode,
    login,
    refresh,
    logout,
    getProfile,
    resetPassword,
    forgotPassword,
    changePassword
} = require('../controllers/auth')

router.route('/send-code').post(sendCodeLimiter, sendCode)
router.route('/register').post(register)
router.route('/login').post(loginLimiter, login)
router.route('/logout').post(auth,logout)
router.route('/profile').get(auth,getProfile)
router.route('/refresh').post(refresh)
router.route('/forgot-password').post(forgotPassword)
router.route('/reset-password/:token').post(resetPassword)
router.route('/change-password').post(auth, changePassword)

module.exports = router
