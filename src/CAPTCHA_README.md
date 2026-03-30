# Advanced Security Check (CAPTCHA) Documentation

This document provides a comprehensive overview of the custom-built CAPTCHA security system implemented in the Filhaal project. This system is designed to provide high-level protection against automated bots while maintaining a smooth user experience.

## 🚀 Overview

The Filhaal CAPTCHA is an image-selection challenge specifically designed to be difficult for automated scripts but simple for human users. Instead of using third-party services like Google reCAPTCHA, we use a custom self-hosted solution that prioritizes privacy and control.

## 🏗️ Architecture

The system is split into two main parts:
1.  **Backend (`Filhaal-/src/controllers/authController.js` & `src/utils/captchaUtils.js`)**: Generates randomized challenges, signs them using JWT, and verifies the user's solution.
2.  **Frontend (`.Filhaal/src/components/AdvancedCaptcha.tsx`)**: Handles the user interface, renders the emoji grid, and manages the selection state.

---

## ✨ Key Features

### 1. 30 Diverse Categories
The system randomly selects from **30 different emoji categories** (expanded from the original 5) to ensure high variety and prevent easy pattern recognition.
- **Categories include**: Vehicles, Fruits, Nature, Space, Sea Creatures, Emojis, Buildings, Tools, etc.

### 2. 4x3 Challenge Grid (12 Items)
Challenges are presented in a **12-item grid (4x3)**. This provides significantly more complexity than a traditional 3x3 grid, making "brute-force" guessing nearly impossible.

### 3. Randomized Target Counts
Instead of a fixed number of items to select, the system requires between **4 and 6 correct matches** per challenge. This randomization adds another layer of unpredictability for bots.

---

## 🛡️ Security Mechanisms

### 🔐 One-Time Use Tokens (`usedTokens`)
Every successful CAPTCHA solution generates a **Success Token**. These tokens are strictly **one-time use**. Once they are used to log in or register, they are immediately invalidated to prevent replay attacks.

### 📜 Signed Challenges (JWT)
Challenges are signed using **JSON Web Tokens (JWT)** on the backend.
- **Answer Hashing**: The correct indices are hashed and encrypted within the challenge token.
- **Time Binding**: Challenges include an "Issued At" (`iat`) timestamp. Solutions submitted instantly (under 1.5 seconds) are rejected as bot-like behavior.

### 🚫 3-Layer Rate Limiting
The system features a production-level rate-limiting engine that tracks attempts by both **IP Address** and **User Email**:
1.  **Layer 1 (Progressive Delay)**: 1–5 failures trigger a 1s to 5s artificial delay to slow down automated scripts.
2.  **Layer 2 (Soft Cooldown)**: 6–10 failures trigger a **2-minute mandatory wait**.
3.  **Layer 4 (Hard Lock)**: Over 10 failures trigger a **15-minute hard lockout** for that IP and Email combination.


---

## 📂 File Structure

| File Path | Description |
| :--- | :--- |
| `Filhaal-/src/controllers/authController.js` | Main logic for generating and verifying CAPTCHA challenges. |
| `Filhaal-/src/utils/captchaUtils.js` | Helper functions for cryptographic signing, hashing, and JWT management. |
| `.Filhaal/src/components/AdvancedCaptcha.tsx` | The React component that renders the interactive 4x3 challenge grid. |
| `.Filhaal/src/components/CaptchaModal.tsx` | A high-level wrapper to show the CAPTCHA in a premium modal. |
| `.Filhaal/src/contexts/AuthContext.tsx` | Handles the integration of CAPTCHA tokens into the Login/Signup flow. |

---

## 🤖 How it Prevents Bots

1.  **Complexity**: A 12-item grid with randomized 4–6 targets has over **924 possible selection combinations**, making blind guessing ineffective.
2.  **Context Recognition**: Bots struggles to understand semantic instructions like "Click on all Sea Creatures" across different emoji sets.
3.  **Timing Analysis**: Our `captchaUtils.js` requires a minimum human reaction time (1.5s+), blocking "instant-solve" bots.
4.  **Failure Penalties**: Our rate-limiting system makes it mathematically impossible for a bot to "brute force" a login without being locked out for hours.
