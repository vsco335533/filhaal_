// Book Routes
import express from 'express';

import { getBooks, addBook, updateBook, deleteBook, purchaseBook, getMyBooks, getCart, addToCart, removeFromCart, getAllOrders } from '../controllers/bookController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
const router = express.Router();

// Get all books
router.get('/', getBooks);
// Get user's purchased books
router.get('/my-books', authenticate, getMyBooks);
// Purchase a book
router.post('/purchase', authenticate, purchaseBook);

// Cart management
router.get('/cart', authenticate, getCart);
router.post('/cart/add', authenticate, addToCart);
router.delete('/cart/:id', authenticate, removeFromCart);

// Admin: Get all orders
router.get('/admin/orders', authenticate, requireAdmin, getAllOrders);

// Add a new book (Admin only in theory, but currently handled by frontend isAdmin check)
router.post('/', authenticate, requireAdmin, addBook);
// Update a book
router.put('/:id', authenticate, requireAdmin, updateBook);
// Delete a book
router.delete('/:id', authenticate, requireAdmin, deleteBook);

export default router;
