# SHAUNDIK marketplace preview

This is the first development milestone for the proposed SHAUNDIK food marketplace. The storefront loads approved restaurants with menus from the MongoDB `restaurants` collection and filters them by delivery city. Partner applications are still stored on the server and reviewed from the protected admin page. It does not yet include restaurant self-service/menu management, rider accounts/assignment, a native Android app, or online payments.

The customer storefront includes an install prompt for supported Android browsers. This is a PWA shortcut, not a Play Store Android package.

Only documents with `status: "approved"` and at least one menu item are shown or can receive orders. See `models/Restaurant.js` for the restaurant/menu schema. The existing partner-application workflow does not publish restaurant records; an application marked "Approved for setup" must still be entered as a restaurant with its menu before it appears in the storefront.

## Run on Windows

1. Install Node.js 20.19 or newer and have a MongoDB database available.
2. Set `MONGODB_URI`, `ADMIN_USERNAME`, and a unique `ADMIN_PASSWORD` in the ignored root `.env` file:

   ```text
   MONGODB_URI=your-mongodb-connection-string
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=choose-a-unique-password-with-12-or-more-characters
   # Optional comma-separated frontend origins for credentialed cross-origin API requests
   CORS_ORIGINS=https://your-frontend.example
   ```

3. Run `npm start` in PowerShell.
4. Open `http://localhost:3000` for the customer preview.
5. Open `http://localhost:3000/partner.html` to submit a restaurant application.
6. Open `http://localhost:3000/admin.html` to review applications.

## Seed sample restaurants

With `MONGODB_URI` set in the root `.env` file, run this command from the project root:

```powershell
node seed.js
```

The script upserts 17 sample restaurants (Greater Noida, Noida, Delhi and Gurugram) into `restaurants` and four menu items per restaurant into `foodItems`. It also embeds each menu in its restaurant document for the current storefront and checkout. Running it again updates these same sample records without deleting other restaurant data.

User sessions use `SameSite=None; Secure` in production and `SameSite=Lax` for local HTTP development. For a separate frontend origin, set `CORS_ORIGINS` to its exact HTTPS origin (multiple origins may be comma-separated); do not use `*` with credentialed requests.

## Current development limits

- The four launch cities are Noida, Greater Noida, Delhi and Gurugram.
- Partner applications are leads for manual review; approval does not yet create a restaurant account or publish a menu.
- Checkout currently supports cash on delivery only. Online UPI/card/netbanking requires a verified payment-gateway account and server-side integration.
- COD cancellation restrictions require verified customer identity/OTP. Phone numbers in this preview are not verified.
- There is no native Android customer/rider app, rider assignment, live location, public hosting, or production database yet.
- Do not use real customer, restaurant, payment, or rider data in this preview. Partner contacts are stored locally in `data/partner-applications.json`, which is excluded from Git.

This preview is not ready for public orders or production deployment. A live launch needs restaurant verification and menu ownership, business/legal checks, payment and OTP providers, rider operations, secure production hosting/database, and Android app publishing.
