const express = require('express');
const {
  triggerCheck,
  getServiceHistory,
  getOverview
} = require('../controllers/monitoringController');
const { protect } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/overview', getOverview);
router.post('/:serviceId/check', validateObjectId('serviceId'), triggerCheck);
router.get('/:serviceId/history', validateObjectId('serviceId'), getServiceHistory);

module.exports = router;
