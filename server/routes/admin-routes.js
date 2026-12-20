const express = require('express');

const {
	getDashboardStats,
	listActivityLogs,
	listUsers,
	setUserStatus
} = require('../controllers/admin-controller');
const requireAdmin = require('../middleware/require-admin');
const requireAuthentication = require('../middleware/require-authentication');

const router = express.Router();

router.get('/activity', requireAuthentication, requireAdmin, listActivityLogs);
router.get('/users', requireAuthentication, requireAdmin, listUsers);
router.patch('/users/:id/status', requireAuthentication, requireAdmin, setUserStatus);
router.get('/stats', requireAuthentication, requireAdmin, getDashboardStats);

module.exports = router;
