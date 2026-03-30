import { query } from '../config/database.js';

export const getAllImageCategories = async (req, res) => {
  try {
    const rs = await query('SELECT * FROM image_categories ORDER BY name ASC');
    res.json(rs.rows);
  } catch (err) {
    console.error('Get image categories error:', err);
    res.status(500).json({ error: 'Failed to fetch image categories' });
  }
};

export const createImageCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ error: 'Category name is required' });
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    // Check if category already exists
    const existing = await query(
      'SELECT * FROM image_categories WHERE slug = $1',
      [slug]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        error: 'Image category already exists',
        category: existing.rows[0]
      });
    }

    const result = await query(
      'INSERT INTO image_categories (name, slug, description) VALUES ($1, $2, $3) RETURNING *',
      [name, slug, description]
    );

    res.status(201).json({ message: 'Image category created', category: result.rows[0] });
  } catch (err) {
    console.error('Create image category error:', err);

    // Handle duplicate key constraint errors
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Image category with this name already exists' });
    }

    res.status(500).json({ error: 'Failed to create image category' });
  }
};

export const updateImageCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ error: 'Category name is required' });
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const result = await query(
      `UPDATE image_categories 
       SET name = $1, slug = $2, description = $3, updated_at = NOW() 
       WHERE id = $4 RETURNING *`,
      [name, slug, description, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    res.json({ message: 'Category updated successfully', category: result.rows[0] });
  } catch (err) {
    console.error('Update image category error:', err);
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Category with this name already exists' });
    }
    res.status(500).json({ error: 'Failed to update image category' });
  }
};

export const deleteImageCategory = async (req, res) => {
  try {
    const { id } = req.params;

    // Optional: Decide whether to delete media in the category or just make them uncategorized.
    // Making them uncategorized is safer as it prevents accidental data loss.
    await query(
      `UPDATE media SET image_category_id = NULL WHERE image_category_id = $1`,
      [id]
    );

    const result = await query(
      `DELETE FROM image_categories WHERE id = $1 RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    res.json({ message: 'Category deleted successfully' });
  } catch (err) {
    console.error('Delete image category error:', err);
    res.status(500).json({ error: 'Failed to delete image category' });
  }
};
