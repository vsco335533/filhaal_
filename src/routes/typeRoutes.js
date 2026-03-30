import express from 'express';
import { body } from 'express-validator';
import { getAllTypes, createType, deleteType } from '../controllers/typeController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

router.get('/post-types', getAllTypes);
router.post(
    '/post-types',
    authenticate,
    requireAdmin,
    [body('name').trim().notEmpty(), validate],
    createType
);
router.delete('/post-types/:id', authenticate, requireAdmin, deleteType);

export default router;
