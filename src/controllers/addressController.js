import db from '../config/database.js';

// Get user's addresses
export const getAddresses = async (req, res) => {
    const userId = req.user.id;
    try {
        const result = await db.query(
            'SELECT * FROM addresses WHERE user_id = $1 ORDER BY created_at DESC',
            [userId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error('Failed to fetch addresses:', err);
        res.status(500).json({ error: 'Failed to fetch addresses' });
    }
};

// Add new address
export const addAddress = async (req, res) => {
    const userId = req.user.id;
    const { label, address, phone, email, isDefault } = req.body;

    if (!label || !address || !phone) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
        const result = await db.query(
            `INSERT INTO addresses (user_id, label, address, phone, email, is_default)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
            [userId, label, address, phone, email || null, isDefault || false]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('Failed to add address:', err);
        res.status(500).json({ error: 'Failed to add address' });
    }
};

// Update address
export const updateAddress = async (req, res) => {
    const userId = req.user.id;
    const { id } = req.params;
    const { label, address, phone, email, isDefault } = req.body;

    if (!label || !address || !phone) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
        const result = await db.query(
            `UPDATE addresses 
       SET label = $1, address = $2, phone = $3, email = $4, is_default = $5
       WHERE id = $6 AND user_id = $7
       RETURNING *`,
            [label, address, phone, email || null, isDefault || false, id, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Address not found or unauthorized' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error('Failed to update address:', err);
        res.status(500).json({ error: 'Failed to update address' });
    }
};

// Delete address
export const deleteAddress = async (req, res) => {
    const userId = req.user.id;
    const { id } = req.params;

    try {
        const result = await db.query(
            'DELETE FROM addresses WHERE id = $1 AND user_id = $2 RETURNING *',
            [id, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Address not found or unauthorized' });
        }

        res.json({ success: true });
    } catch (err) {
        console.error('Failed to delete address:', err);
        res.status(500).json({ error: 'Failed to delete address' });
    }
};
