// Book Controller
import db from '../config/database.js';

// Get all books
export const getBooks = async (req, res) => {
  try {
    const books = await db.query('SELECT * FROM books ORDER BY is_popular DESC, created_at DESC');
    res.json(books.rows.map(b => ({
      ...b,
      originalPrice: b.original_price, // Map snake_case to camelCase for frontend
      isPopular: b.is_popular
    })));
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch books' });
  }
};

// Get user's purchased books
export const getMyBooks = async (req, res) => {
  const userId = req.user.id;
  try {
    const result = await db.query(
      `SELECT b.*, ub.purchase_date, ub.payment_id 
       FROM books b 
       JOIN user_books ub ON b.id = ub.book_id 
       WHERE ub.user_id = $1 
       ORDER BY ub.purchase_date DESC`,
      [userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Failed to fetch user books:', err);
    res.status(500).json({ error: 'Failed to fetch your books' });
  }
};

// Purchase a book
export const purchaseBook = async (req, res) => {
  const { bookId, paymentId, amount, addressId } = req.body;
  const userId = req.user.id;

  if (!bookId || !paymentId || !amount) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    // Check if already purchased
    const existing = await db.query(
      'SELECT id FROM user_books WHERE user_id = $1 AND book_id = $2',
      [userId, bookId]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'You already own this book' });
    }

    const result = await db.query(
      `INSERT INTO user_books (user_id, book_id, payment_id, amount, address_id, purchase_date)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING *`,
      [userId, bookId, paymentId, amount, addressId || null]
    );

    // Also remove from cart if it's there
    await db.query('DELETE FROM cart_items WHERE user_id = $1 AND book_id = $2', [userId, bookId]);

    res.status(201).json({
      success: true,
      purchase: result.rows[0]
    });
  } catch (err) {
    console.error('Purchase error:', err);
    res.status(500).json({ error: 'Failed to record purchase' });
  }
};

// Cart Logic
export const getCart = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT b.*, ci.id as cart_item_id, ci.quantity 
       FROM books b 
       JOIN cart_items ci ON b.id = ci.book_id 
       WHERE ci.user_id = $1
       ORDER BY ci.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
};

export const addToCart = async (req, res) => {
  const { bookId } = req.body;
  try {
    await db.query(
      `INSERT INTO cart_items (user_id, book_id, quantity) 
       VALUES ($1, $2, 1) 
       ON CONFLICT (user_id, book_id) 
       DO UPDATE SET quantity = cart_items.quantity + 1`,
      [req.user.id, bookId]
    );
    res.json({ success: true });
  } catch (err) {
    console.error('Add to cart failed:', err);
    res.status(500).json({ error: 'Failed to add to cart' });
  }
};

export const removeFromCart = async (req, res) => {
  const { id } = req.params;
  try {
    // Check quantity
    const item = await db.query('SELECT quantity FROM cart_items WHERE id = $1 AND user_id = $2', [id, req.user.id]);

    if (item.rows.length === 0) {
      return res.status(404).json({ error: 'Item not found in cart' });
    }

    if (item.rows[0].quantity > 1) {
      await db.query('UPDATE cart_items SET quantity = quantity - 1 WHERE id = $1', [id]);
    } else {
      await db.query('DELETE FROM cart_items WHERE id = $1', [id]);
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove from cart' });
  }
};

// Admin: Get all orders
export const getAllOrders = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT ub.*, b.title as book_title, u.email as user_email, p.full_name as user_name,
              addr.address as delivery_address, addr.phone as delivery_phone, addr.email as delivery_email, addr.label as address_label
       FROM user_books ub
       JOIN books b ON ub.book_id = b.id
       JOIN users u ON ub.user_id = u.id
       LEFT JOIN profiles p ON u.id = p.id
       LEFT JOIN addresses addr ON ub.address_id = addr.id
       ORDER BY ub.purchase_date DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Failed to fetch all orders:', err);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
};

// Add a new book
export const addBook = async (req, res) => {
  const { title, author, price, originalPrice, img, isPopular } = req.body;
  if (!title || !author || !price) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    const result = await db.query(
      'INSERT INTO books (title, author, price, original_price, img, is_popular, created_at) VALUES ($1, $2, $3, $4, $5, $6, NOW()) RETURNING *',
      [title, author, price, originalPrice || Math.round(price * 1.5), img || null, isPopular || false]
    );
    res.status(201).json({
      ...result.rows[0],
      originalPrice: result.rows[0].original_price,
      isPopular: result.rows[0].is_popular
    });
  } catch (err) {
    console.error('Add book error:', err);
    res.status(500).json({ error: 'Failed to add book' });
  }
};

// Update an existing book
export const updateBook = async (req, res) => {
  const { id } = req.params;
  const { title, author, price, originalPrice, img, isPopular } = req.body;

  if (!title || !author || !price) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    let result;
    if (img) {
      result = await db.query(
        'UPDATE books SET title = $1, author = $2, price = $3, original_price = $4, img = $5, is_popular = $6 WHERE id = $7 RETURNING *',
        [title, author, price, originalPrice || Math.round(price * 1.5), img, isPopular === true, id]
      );
    } else {
      result = await db.query(
        'UPDATE books SET title = $1, author = $2, price = $3, original_price = $4, is_popular = $5 WHERE id = $6 RETURNING *',
        [title, author, price, originalPrice || Math.round(price * 1.5), isPopular === true, id]
      );
    }

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json({
      ...result.rows[0],
      originalPrice: result.rows[0].original_price,
      isPopular: result.rows[0].is_popular
    });
  } catch (err) {
    console.error('Update book error:', err);
    res.status(500).json({ error: 'Failed to update book' });
  }
};

// Delete a book
export const deleteBook = async (req, res) => {
  const { id } = req.params;
  try {
    await db.query('DELETE FROM books WHERE id = $1', [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete book' });
  }
};
