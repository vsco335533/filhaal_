import express from 'express';
import {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  deleteUnusedUsers
} from '../controllers/userController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticate, requireAdmin, getAllUsers);
router.get('/:id', authenticate, getUserById);
router.put('/:id', authenticate, updateUser);
router.delete('/cleanup/unused', authenticate, requireAdmin, deleteUnusedUsers);
router.delete('/:id', authenticate, requireAdmin, deleteUser);

export default router;
