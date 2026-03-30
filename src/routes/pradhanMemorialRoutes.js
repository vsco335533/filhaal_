import express from 'express';
import multer from 'multer';
import { authenticate } from '../middleware/auth.js';
import {
    uploadMemorial,
    getMemorialByYearMonth,
    getPdfProxy,
    updateMemorialMeta,
    deleteMemorial
} from '../controllers/pradhanMemorialController.js';

const router = express.Router();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 }
});

router.get('/content', getMemorialByYearMonth);
router.get('/pdf-proxy/:id', getPdfProxy);

// Admin only
router.post('/upload', authenticate, upload.single('pdf'), uploadMemorial);
router.put('/:id', authenticate, updateMemorialMeta);
router.delete('/:id', authenticate, deleteMemorial);

export default router;
