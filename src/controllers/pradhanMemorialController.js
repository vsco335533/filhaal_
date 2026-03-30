import cloudinary from '../config/cloudinary.js';
import db from '../config/database.js';

const transformPdfUrl = (item) => {
    if (item.id) {
        const raw = process.env.BACKEND_URL || process.env.BASE_URL || '';
        const base = raw.replace(/\/$/, '');
        return {
            ...item,
            pdf_url: `${base}/api/pradhan-memorial/pdf-proxy/${item.id}`
        };
    }
    return item;
};

// Upload Pradhan Memorial Issue
export const uploadMemorial = async (req, res) => {
    try {
        const { year, month, title, description } = req.body;
        const userId = req.user.id;

        if (req.user.role !== 'super_admin' && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Insufficient permissions' });
        }

        if (!year || !month || !title || !req.file) {
            return res.status(400).json({ message: 'Required fields missing' });
        }

        const buffer = req.file.buffer;
        const uploadResult = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    resource_type: 'raw',
                    folder: 'pradhan_memorial',
                    public_id: `pm_${year}_${month}_${Date.now()}`,
                    format: 'pdf',
                },
                (error, result) => {
                    if (error) reject(error);
                    else resolve(result);
                }
            );
            stream.end(buffer);
        });

        const pdfPublicId = uploadResult.public_id.endsWith('.pdf') ? uploadResult.public_id : `${uploadResult.public_id}.pdf`;

        const result = await db.query(
            'INSERT INTO pradhan_memorial (year, month, title, description, pdf_url, cloudinary_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [year, month, title, description || null, uploadResult.secure_url, pdfPublicId]
        );

        return res.status(201).json({
            message: 'Uploaded successfully',
            issue: result.rows[0]
        });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ message: 'Error uploading', error: error.message });
    }
};

// Get by Year and Month
export const getMemorialByYearMonth = async (req, res) => {
    try {
        const { year, month } = req.query;
        let query = 'SELECT * FROM pradhan_memorial WHERE 1=1';
        const params = [];

        if (year) {
            params.push(year);
            query += ` AND year = $${params.length}`;
        }
        if (month) {
            params.push(month);
            query += ` AND month = $${params.length}`;
        }

        query += ' ORDER BY year DESC, month DESC';
        const result = await db.query(query, params);

        res.status(200).json({
            message: 'Retrieved successfully',
            issues: result.rows.map(transformPdfUrl)
        });
    } catch (error) {
        console.error('Fetch error:', error);
        res.status(500).json({ message: 'Error fetching', error: error.message });
    }
};

// Proxy PDF
export const getPdfProxy = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query('SELECT pdf_url FROM pradhan_memorial WHERE id = $1', [id]);
        if (result.rows.length === 0) return res.status(404).json({ message: 'Not found' });

        const response = await fetch(result.rows[0].pdf_url);
        if (!response.ok) return res.status(502).json({ message: 'Cloudinary error' });

        const buffer = await response.arrayBuffer();
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'inline; filename="memorial.pdf"');
        res.send(Buffer.from(buffer));
    } catch (error) {
        console.error('Proxy error:', error);
        res.status(500).json({ message: 'Proxy error' });
    }
};

// Update
export const updateMemorialMeta = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description } = req.body;

        if (req.user.role !== 'super_admin' && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Insufficient permissions' });
        }

        const result = await db.query(
            'UPDATE pradhan_memorial SET title = $1, description = $2 WHERE id = $3 RETURNING *',
            [title, description || null, id]
        );

        if (result.rows.length === 0) return res.status(404).json({ message: 'Not found' });

        res.status(200).json({ message: 'Updated', issue: result.rows[0] });
    } catch (error) {
        console.error('Update error:', error);
        res.status(500).json({ message: 'Update error' });
    }
};

// Delete
export const deleteMemorial = async (req, res) => {
    try {
        const { id } = req.params;
        if (req.user.role !== 'super_admin' && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Insufficient permissions' });
        }

        const issueResult = await db.query('SELECT cloudinary_id FROM pradhan_memorial WHERE id = $1', [id]);
        if (issueResult.rows.length === 0) return res.status(404).json({ message: 'Not found' });

        const cloudinaryId = issueResult.rows[0].cloudinary_id;
        if (cloudinaryId) {
            await cloudinary.api.delete_resources([cloudinaryId], { resource_type: 'raw' });
        }

        await db.query('DELETE FROM pradhan_memorial WHERE id = $1', [id]);
        res.status(200).json({ message: 'Deleted' });
    } catch (error) {
        console.error('Delete error:', error);
        res.status(500).json({ message: 'Delete error' });
    }
};
