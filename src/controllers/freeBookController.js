import cloudinary from '../config/cloudinary.js';
import db from '../config/database.js';

const transformFreeBookUrls = (book) => {
    if (book.id) {
        const raw = process.env.BACKEND_URL || process.env.BASE_URL || '';
        const base = raw.replace(/\/$/, '');
        return {
            ...book,
            pdf_url: `${base}/api/free-books/download/${book.id}`,
            // Image URL remains direct Cloudinary for performance, or we can proxy too.
            // Usually images are fine direct.
        };
    }
    return book;
};

// Get all free books
export const getAllFreeBooks = async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM free_books ORDER BY created_at DESC');
        res.status(200).json({
            success: true,
            books: result.rows.map(transformFreeBookUrls)
        });
    } catch (error) {
        console.error('Fetch error:', error);
        res.status(500).json({ message: 'Error fetching free books' });
    }
};

// Add a free book (Admin only)
export const addFreeBook = async (req, res) => {
    try {
        const { title, author } = req.body;
        const files = req.files; // multer fields

        if (!title || !files?.pdf?.[0]) {
            return res.status(400).json({ message: 'Title and PDF are required' });
        }

        let imageUrl = null;
        let imagePublicId = null;

        // Upload Image if exists
        if (files.image?.[0]) {
            const imgResult = await new Promise((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream(
                    { folder: 'free_books/covers' },
                    (error, result) => {
                        if (error) reject(error);
                        else resolve(result);
                    }
                );
                stream.end(files.image[0].buffer);
            });
            imageUrl = imgResult.secure_url;
            imagePublicId = imgResult.public_id;
        }

        // Upload PDF
        const pdfResult = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    resource_type: 'raw',
                    folder: 'free_books/pdfs',
                    format: 'pdf'
                },
                (error, result) => {
                    if (error) reject(error);
                    else resolve(result);
                }
            );
            stream.end(files.pdf[0].buffer);
        });

        const pdfUrl = pdfResult.secure_url;
        const pdfPublicId = pdfResult.public_id;

        const result = await db.query(
            'INSERT INTO free_books (title, author, image_url, image_public_id, pdf_url, pdf_public_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [title, author || null, imageUrl, imagePublicId, pdfUrl, pdfPublicId]
        );

        res.status(201).json({
            success: true,
            book: transformFreeBookUrls(result.rows[0])
        });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ message: 'Error adding free book' });
    }
};

// Delete a free book (Admin only)
export const deleteFreeBook = async (req, res) => {
    try {
        const { id } = req.params;
        const bookResult = await db.query('SELECT * FROM free_books WHERE id = $1', [id]);

        if (bookResult.rows.length === 0) {
            return res.status(404).json({ message: 'Book not found' });
        }

        const book = bookResult.rows[0];

        // Delete from Cloudinary
        if (book.image_public_id) {
            await cloudinary.uploader.destroy(book.image_public_id);
        }
        if (book.pdf_public_id) {
            await cloudinary.api.delete_resources([book.pdf_public_id], { resource_type: 'raw' });
        }

        // Delete from DB
        await db.query('DELETE FROM free_books WHERE id = $1', [id]);

        res.status(200).json({ success: true, message: 'Book deleted successfully' });
    } catch (error) {
        console.error('Delete error:', error);
        res.status(500).json({ message: 'Error deleting book' });
    }
};

// Proxy Download
export const downloadFreeBook = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query('SELECT pdf_url, title FROM free_books WHERE id = $1', [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Book not found' });
        }

        const { pdf_url, title } = result.rows[0];
        const response = await fetch(pdf_url);
        const buffer = await response.arrayBuffer();

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${title}.pdf"`);
        res.send(Buffer.from(buffer));
    } catch (error) {
        console.error('Download error:', error);
        res.status(500).json({ message: 'Error downloading book' });
    }
};
