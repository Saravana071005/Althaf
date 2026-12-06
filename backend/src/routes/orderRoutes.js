import { Router } from 'express';
import {
  createOrder,
  getOrderById,
  listOrders,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { requireAdminRole, requireAuth } from '../middleware/authMiddleware.js';
import { requireDatabase } from '../middleware/dbReadyMiddleware.js';

const router = Router();

router.use(requireDatabase);
router.post('/', createOrder);
router.get('/', requireAuth, requireAdminRole, listOrders);
router.get('/:id', getOrderById);
router.patch('/:id/status', requireAuth, requireAdminRole, updateOrderStatus);

export default router;
