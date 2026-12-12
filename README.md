# Bugliiee Birthday 🎀

A React + Vite birthday surprise site with Firebase-backed publishing and a private admin CMS.

## Run locally
1. Install Node.js.
2. Copy .env.example to .env and fill in Firebase web-app config.
3. Run `npm install` then `npm run dev`.

## Firebase setup
1. Create a Firebase project and register a Web app.
2. Enable Authentication → Email/Password and create your admin login.
3. Create Firestore Database and Storage.
4. Publish `firestore.rules` and `storage.rules` in the Firebase consoles.
5. In Firestore, create collection `admins`; create a document whose ID is the admin user's Firebase Authentication UID, with field `active` set to boolean `true`. Do this from the Firebase Console; the client app cannot grant itself admin rights.
6. Add all six `VITE_FIREBASE_...` values from your Firebase web app config to Lovable's environment variables.

## Lovable / GitHub
Import this repository into Lovable. Set the environment variables, install dependencies, and deploy. The CMS is available at `/#admin`.

## Editing
The CMS lets the allowlisted admin edit all site copy, emojis, section text, roast lines, and image URLs through the full JSON content editor. Uploads go to Firebase Storage. Add memory entries under `memories.items` as objects like `{"url":"https://...","caption":"A favourite day" }`.

## Security notes
The admin route is not a security boundary by itself: Firebase Auth and the Firestore/Storage allowlist rules enforce access. Never put service-account keys in frontend environment variables. Speech uses the browser's built-in speech synthesis and starts only after the visitor taps the welcome button, due to mobile autoplay restrictions.
