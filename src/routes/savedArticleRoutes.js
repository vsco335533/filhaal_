// src/routes/savedArticleRoutes.js
import express from 'express';
import { getSavedArticles, toggleSavedArticle } from '../controllers/savedArticleController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// All saved article routes require authentication
router.use(authenticate);

router.get('/', getSavedArticles);
router.post('/toggle', toggleSavedArticle);

export default router;
