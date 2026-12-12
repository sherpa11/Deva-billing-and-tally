const express = require('express');
const router = express.Router();
const {
  createSale,
  createPayment,
  createBulkTransactions,
  voidTransaction,
  getTransactions
} = require('../controllers/transactionController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/', getTransactions);
router.post('/sale', createSale);
router.post('/payment', createPayment);
router.post('/bulk', createBulkTransactions);
router.post('/:id/void', authorize('ADMIN'), voidTransaction);

module.exports = router;
