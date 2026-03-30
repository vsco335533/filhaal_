import express from 'express';
import { body } from 'express-validator';
import { getAllImageCategories, createImageCategory, updateImageCategory, deleteImageCategory } from '../controllers/imageCategoryController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

router.get('/image-categories', getAllImageCategories);
router.post('/image-categories', authenticate, requireAdmin, [body('name').trim().notEmpty(), validate], createImageCategory);
router.put('/image-categories/:id', authenticate, requireAdmin, [body('name').trim().notEmpty(), validate], updateImageCategory);
router.delete('/image-categories/:id', authenticate, requireAdmin, deleteImageCategory);

export default router;
