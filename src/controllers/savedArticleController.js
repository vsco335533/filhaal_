// src/controllers/savedArticleController.js
import { query } from '../config/database.js';

/**
 * GET /api/saved-articles
 * Get all saved articles for the current user
 */
export const getSavedArticles = async (req, res) => {
    try {
        const userId = req.user.id;

        const rs = await query(
            `SELECT p.*, pr.full_name as author_name
       FROM saved_articles sa
       JOIN posts p ON sa.post_id = p.id
       JOIN profiles pr ON p.author_id = pr.id
       WHERE sa.user_id = $1
       ORDER BY sa.created_at DESC`,
            [userId]
        );

        return res.json(rs.rows);
    } catch (err) {
        console.error('Error fetching saved articles:', err);
        return res.status(500).json({ error: 'Failed to fetch saved articles' });
    }
};

/**
 * POST /api/saved-articles/toggle
 * Toggle save/unsave an article
 */
export const toggleSavedArticle = async (req, res) => {
    try {
        const userId = req.user.id;
        const { postId } = req.body;

        if (!postId) {
            return res.status(400).json({ error: 'postId is required' });
        }

        // Check if already saved
        const existing = await query(
            'SELECT id FROM saved_articles WHERE user_id = $1 AND post_id = $2',
            [userId, postId]
        );

        if (existing.rows.length > 0) {
            // Unsave
            await query(
                'DELETE FROM saved_articles WHERE user_id = $1 AND post_id = $2',
                [userId, postId]
            );
            return res.json({ saved: false, message: 'Article unsaved' });
        } else {
            // Save
            await query(
                'INSERT INTO saved_articles (user_id, post_id) VALUES ($1, $2)',
                [userId, postId]
            );
            return res.json({ saved: true, message: 'Article saved' });
        }
    } catch (err) {
        console.error('Error toggling saved article:', err);
        return res.status(500).json({ error: 'Failed to toggle saved article' });
    }
};
