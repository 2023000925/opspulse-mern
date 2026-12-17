const express = require('express');
const {
  createService,
  getServices,
  getServiceById,
  updateService,
  deleteService
} = require('../controllers/serviceController');
const { protect } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.route('/').post(createService).get(getServices);

router
  .route('/:id')
  .all(validateObjectId('id'))
  .get(getServiceById)
  .put(updateService)
  .delete(deleteService);

module.exports = router;
