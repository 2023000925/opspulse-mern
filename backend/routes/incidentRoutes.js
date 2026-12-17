const express = require('express');
const {
  getIncidents,
  getIncidentById,
  updateIncidentStatus,
  assignIncident
} = require('../controllers/incidentController');
const { protect, authorize } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/', getIncidents);
router.get('/:id', validateObjectId('id'), getIncidentById);
router.put('/:id/status', validateObjectId('id'), authorize('admin'), updateIncidentStatus);
router.put('/:id/assign', validateObjectId('id'), authorize('admin'), assignIncident);

module.exports = router;
