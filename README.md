# 📽️ Filhaal Project: The Backbone (Backend API)

Welcome to the heart of the **Filhaal** platform. This repository houses the powerful Express.js and PostgreSQL engine that drives our mission.

Whether you're a developer joining the team or just setting up a local environment, this guide will walk you through every single detail of how this backend operates.

---

## 🌟 What is Filhaal?

Filhaal is more than just a website; it's a digital archive and a marketplace. It was built to solve the challenge of managing high-volume research data alongside a commercial book-selling platform. 

The backend is architected to be **modular**, **secure**, and **user-friendly**, handling everything from simple text articles to complex, multi-PDF periodical issues.

---

## 🚀 Core Features in Detail

### 1. Robust Authentication & Security
We don't just use simple logins. Our authentication system features:
- **JWT (JSON Web Tokens)**: Secure, stateless sessions.
- **Role-Based Access Control (RBAC)**: Distinctions between Public users, Researchers (content creators), and Admins (platform gatekeepers).
- **CAPTCHA Protection**: Every login and registration is shielded by a custom-built CAPTCHA system to prevent bot attacks.
- **OTP Verification**: Email-based One-Time Passwords for secure password resets.

### 2. The Content Engine (Research & Media)
- **Moderation Workflow**: Researchers can draft and "Submit for Review". Admins then vet the content before it goes live.
- **Rich Media**: Integrated Cloudinary support for high-resolution images and document hosting.
- **Dynamic Categorization**: Create and manage categories and post types on the fly directly from the admin interface.

### 3. The Literary Marketplace (Bookstore)
- **Cart System**: A persistent, user-specific cart saved in the database.
- **Razorpay Integration**: Fully integrated payment gateway for secure transactions.
- **Delivery Management**: A complete address book system where users can save multiple delivery locations, complete with mandatory phone number tracking for logistics.

### 4. Periodical Archive (Previous Editions)
A specialized system for digital magazines:
- **Year/Month Cataloging**: Browse archives based on when they were published.
- **Multi-PDF Support**: Each "Issue" can contain up to 5 different PDF documents, perfect for supplements or multi-part reports.

### 5. Automated Migration System
No more manual `psql` commands. Our built-in `migrationRunner` scans the `/migrations` folder on every startup and applies new SQL changes automatically. It tracks what's been run in the `schema_migrations` table.

---

## 🛠️ Technology Stack

| Technology | Purpose |
| :--- | :--- |
| **Node.js (v20.20.0)** | The core runtime environment. |
| **Express.js** | Our web framework for building the RESTful API. |
| **PostgreSQL** | The primary relational database for structured data. |
| **Cloudinary** | Used for storing images, PDFs, and other media assets. |
| **Razorpay** | Our trusted payment processing partner. |
| **Nodemailer** | Handles outgoing emails (OTP, notifications) via Gmail SMTP. |
| **Helmet & CORS** | Critical middleware for hardening the API against common web attacks. |

---

## ⚙️ Getting Started (Step-by-Step)

### 1. Version Requirements
Ensure you are using **Node.js version 18 or higher**. The current environment is tested and optimized for **Node.js v20.20.0**. You can check your version by running:
```bash
node -v
```

### 2. Initial Setup
Clone the repository and jump into the `Filhaal` directory:
```bash
cd Filhaal
npm install
```

### 3. The Environment File (.env)
This is the most critical step. Create a file named `.env` in the root and fill in these details. **Never share this file or commit it to Git.**

```env
# Basic Server Info
PORT=5000                   # The port the API will listen on
NODE_ENV=development        # set to 'production' on your live server
BACKEND_URL=http://localhost:5000
FRONTEND_URL=http://localhost:5173

# Database (PostgreSQL)
# Format: postgresql://USER:PASSWORD@HOST:PORT/DATABASE
DATABASE_URL=your_full_connection_string

# Security
JWT_SECRET=choose_a_very_long_random_string

# Cloudinary (Media Hosting)
CLOUDINARY_CLOUD_NAME=find_this_in_your_console
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret

# Razorpay (Payments)
RAZORPAY_KEY_ID=your_id
RAZORPAY_KEY_SECRET=your_secret

# Gmail (Email Service)
GMAIL_USER=your_email@gmail.com
GMAIL_APP_PASSWORD=your_16_character_google_app_password
```

### 3. Run Development Server
```bash
npm install
npm run dev
```
*Migrations will run automatically on startup to ensure your schema is up to date.*

### 🐳 4. Running with Docker  
If you prefer to run the entire stack (Frontend + Backend) using Docker:
```bash
# In the project root (where docker-compose.yml is)
docker compose build
docker compose up -d
```
This will start the backend on port 5000 and the frontend on port 80.

---

## 📂 Understanding the Folder Structure

- `src/server.js`: The main entry point where the Express app is initialized.
- `src/routes/`: Defines the URL paths (e.g., `/api/auth`, `/api/books`).
- `src/controllers/`: Contains the "brains" of the operation—the logic for each request.
- `src/config/`: Database and service configurations.
- `src/middleware/`: Reusable logic like authentication checks and rate limiting.
- `src/utils/`: Helper scripts (Email service, CAPTCHA generators, Migration runner).
- `migrations/`: A chronological list of SQL files that build your database structure.

---

## 🚦 Common Troubleshooting

- **Port 5000 is occupied**: If your computer says the port is in use, you can kill the existing process or change the `PORT` in your `.env`.
- **Database Connection Error**: Double-check your `DATABASE_URL`. Ensure your IP is whitelisted if using a cloud provider like Neon or Supabase.
- **Emails not sending**: Ensure you have a **Google App Password**, not your regular Gmail password. 2-Step verification must be ON.

---

## 🤝 Contributing
We take code quality seriously. Please ensure all new features include:
1. A corresponding database migration if schema changes are required.
2. Proper error handling within the controller.
3. Updated roles/permissions if applicable.

**Happy Coding! 🚀**
