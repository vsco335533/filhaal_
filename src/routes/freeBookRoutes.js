import express from 'express';
import multer from 'multer';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
    getAllFreeBooks,
    addFreeBook,
    deleteFreeBook,
    downloadFreeBook
} from '../controllers/freeBookController.js';

const router = express.Router();

// Multer storage for mult-part uploads (image and pdf)
const storage = multer.memoryStorage();
const upload = multer({
    storage,
    limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

// Admin upload fields
const uploadFields = upload.fields([
    { name: 'image', maxCount: 1 },
    { name: 'pdf', maxCount: 1 }
]);

// Public routes
router.get('/', getAllFreeBooks);
router.get('/download/:id', downloadFreeBook);

// Admin routes
router.post('/', authenticate, requireRole(['admin', 'super_admin']), uploadFields, addFreeBook);
router.delete('/:id', authenticate, requireRole(['admin', 'super_admin']), deleteFreeBook);

export default router;
