# Fortress Password Manager

Fortress is a premium, zero-knowledge client-side password manager. All encryption and decryption logic runs entirely in the browser using the secure **Web Crypto API**.

## Features
- **Zero-Knowledge Architecture**: Encryption happens entirely on your machine. Master password is never saved or sent over the network.
- **Strong Cryptography**: Uses AES-GCM (256-bit keys derived using PBKDF2 with 100,000 iterations).
- **Glassmorphic Dark Mode**: Premium visual styling with responsive grids and active state micro-animations.
- **Vault Management**: Easy categories (Work, Personal, Social, Finance) with live searches.
- **Secure Password Generator**: Configurable rules (uppercase, lowercase, numbers, symbols, length).
- **Import / Export**: Encrypted JSON backups for easy migration.
- **Auto-Lock Security**: Interactive activity tracking triggers locking after 5 minutes of idle time.

## Project Structure
- `index.html`: Structuring the app interfaces, modals, and elements.
- `style.css`: Obsidian-glassmorphic styling sheet and design variables.
- `crypto.js`: PBKDF2 key derivation and AES-GCM encryption/decryption functions.
- `app.js`: Application state, event hooks, and local storage bindings.

## How to Run Locally
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the local server:
   ```bash
   npm start
   ```
3. Open [http://localhost:8085](http://localhost:8085) in your web browser.
