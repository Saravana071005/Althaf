import { Router } from 'express';
import { getTableById, listTables, updateTableOccupancy } from '../controllers/tableController.js';
import { requireAdminRole, requireAuth } from '../middleware/authMiddleware.js';
import { requireDatabase } from '../middleware/dbReadyMiddleware.js';

const router = Router();

router.use(requireDatabase);
router.get('/', listTables);
router.get('/:id', getTableById);
router.patch('/:id/occupancy', requireAuth, requireAdminRole, updateTableOccupancy);

export default router;
