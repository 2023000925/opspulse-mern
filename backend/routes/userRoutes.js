const express = require('express');
const {
  getUsers,
  updateUserRole,
  getProfile,
  updateProfile
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/', authorize('admin'), getUsers);
router.put('/:id/role', validateObjectId('id'), authorize('admin'), updateUserRole);

module.exports = router;
