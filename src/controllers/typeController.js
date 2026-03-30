import { query } from '../config/database.js';

export const getAllTypes = async (req, res) => {
    try {
        const result = await query(
            'SELECT * FROM post_types ORDER BY name ASC'
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Get types error:', error);
        res.status(500).json({ error: 'Failed to fetch post types' });
    }
};

export const createType = async (req, res) => {
    try {
        const { name } = req.body;

        if (!name || name.trim() === '') {
            return res.status(400).json({ error: 'Type name is required' });
        }

        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

        // Check if already exists
        const existing = await query(
            'SELECT * FROM post_types WHERE slug = $1',
            [slug]
        );

        if (existing.rows.length > 0) {
            return res.status(409).json({
                error: 'Type already exists',
                type: existing.rows[0]
            });
        }

        const result = await query(
            'INSERT INTO post_types (name, slug) VALUES ($1, $2) RETURNING *',
            [name, slug]
        );

        res.status(201).json({
            message: 'Type created successfully',
            type: result.rows[0]
        });
    } catch (error) {
        console.error('Create type error:', error);
        if (error.code === '23505') {
            return res.status(409).json({ error: 'Type with this name already exists' });
        }
        res.status(500).json({ error: 'Failed to create post type' });
    }
};

export const deleteType = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await query('DELETE FROM post_types WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Type not found' });
        }
        res.json({ message: 'Type deleted successfully' });
    } catch (error) {
        console.error('Delete type error:', error);
        res.status(500).json({ error: 'Failed to delete type' });
    }
};
