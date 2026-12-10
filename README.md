# SHAUNDIK marketplace preview

This is the first development milestone for the proposed SHAUNDIK food marketplace. It has city-filtered sample restaurant cards and a restaurant partner application form. Partner applications are stored on the server and can be reviewed from the protected admin page. It does not yet include restaurant self-service/menu management, rider accounts/assignment, a native Android app, or online payments.

The customer storefront includes an install prompt for supported Android browsers. This is a PWA shortcut, not a Play Store Android package.

The restaurant data is fictional sample data for layout testing. It is not sourced from real restaurants, and sample restaurants cannot receive real orders unless `ALLOW_SAMPLE_ORDERS=true` is enabled for local testing.

## Run on Windows

1. Install Node.js 20.19 or newer and have a MongoDB database available.
2. Set `MONGODB_URI`, `ADMIN_USERNAME`, and a unique `ADMIN_PASSWORD` in the ignored root `.env` file:

   ```text
   MONGODB_URI=your-mongodb-connection-string
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=choose-a-unique-password-with-12-or-more-characters
   ```

3. Run `npm start` in PowerShell.
4. Open `http://localhost:3000` for the customer preview.
5. Open `http://localhost:3000/partner.html` to submit a restaurant application.
6. Open `http://localhost:3000/admin.html` to review applications.

For local-only checkout testing with fictional sample restaurants, set `$env:ALLOW_SAMPLE_ORDERS = "true"` before starting the server. This must not be enabled for a public launch.

## Current development limits

- The four launch cities are Noida, Greater Noida, Delhi and Gurugram.
- Partner applications are leads for manual review; approval does not yet create a restaurant account or publish a menu.
- Checkout currently supports cash on delivery only. Online UPI/card/netbanking requires a verified payment-gateway account and server-side integration.
- COD cancellation restrictions require verified customer identity/OTP. Phone numbers in this preview are not verified.
- There is no native Android customer/rider app, rider assignment, live location, public hosting, or production database yet.
- Do not use real customer, restaurant, payment, or rider data in this preview. Partner contacts are stored locally in `data/partner-applications.json`, which is excluded from Git.

This preview is not ready for public orders or production deployment. A live launch needs restaurant verification and menu ownership, business/legal checks, payment and OTP providers, rider operations, secure production hosting/database, and Android app publishing.
