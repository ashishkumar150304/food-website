# FoodExpress delivery app

This project is a small full-stack food delivery starter: customers can browse restaurants, search and filter menus, place cash-on-delivery orders, and track order status. Restaurant staff can sign in to a separate dashboard and update orders. Orders are saved by the server in `data/orders.json`, not in a customer's browser.

## Run on Windows

1. Install Node.js 18 or newer.
2. Open PowerShell in this project folder and set an admin username and a unique password:

   ```powershell
   $env:ADMIN_USERNAME = "admin"
   $env:ADMIN_PASSWORD = "choose-a-unique-password-with-12-or-more-characters"
   npm start
   ```

3. Open `http://localhost:3000` for the customer site.
4. Open `http://localhost:3000/admin.html` for the admin dashboard and sign in with the values configured above.

The server creates `data/orders.json` automatically. Keep order data and admin credentials private. Admin sessions are cleared when the server restarts.

## Using another device on the same trusted network

Set `HOST` to `0.0.0.0` before starting the server, then open `http://<computer-LAN-IP>:3000` from the other device. The computer running Node must stay on. Do not expose this development server directly to the public internet; public deployment should use HTTPS, a managed database, backups, and production-grade authentication.

## Current scope

- The included restaurants and menu are sample data in `restaurants.json`.
- Checkout currently supports cash on delivery only. Online payments require a payment provider account and server-side credentials.
- This is a starter application, not a production-ready clone of another food delivery service.
