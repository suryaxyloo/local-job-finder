# Local Job Finder — phone-friendly MVP

A responsive local job listing website starter. It includes:
- Job search by keyword, town/district, type and category
- Employer vacancy submission
- Pending/approved/rejected job states
- WhatsApp contact link for approved vacancies
- Firebase Authentication and Firestore integration (optional setup)
- Admin approval queue (admin role configured manually)
- Basic PWA shell

## Important: demo mode vs live website

The project opens in **demo mode** by default. Sample vacancies and new test submissions are stored only in the current browser using localStorage. They are not shared with other people.

To operate as a real multi-user website, configure Firebase and switch `USE_DEMO_MODE` to `false` in `app.js`. Do not publish real employer or applicant data before configuring and testing security rules.

## Run it

Because this project uses JavaScript modules, serve it from a local web server or deploy it to a static host. You can use Replit on Android:
1. Create a new HTML/CSS/JS project.
2. Upload the project files.
3. Run/preview the project.

For a simple static deployment, GitHub Pages or Netlify can host the frontend. Firebase is used separately for accounts and database.

## Firebase setup

1. Create a project at https://console.firebase.google.com/
2. Add a Web App and copy its config.
3. Enable **Authentication → Email/Password**.
4. Create a **Cloud Firestore** database.
5. Publish the contents of `firestore.rules` as Firestore Rules.
6. Copy `firebase-config.example.js` to `firebase-config.js`, then replace every placeholder with your Firebase Web App config.
7. In `index.html`, add this line before `app.js`:
   `<script src="firebase-config.js"></script>`
8. In `app.js`, change `const USE_DEMO_MODE = true;` to `false`.
9. Create a document in Firestore collection `users` with document ID equal to your own Firebase Authentication UID and field `{ "role": "admin" }`.
10. Test with a separate employer account: submit a vacancy, sign in as admin, approve it, then confirm it appears publicly.

**Never share your Firebase service-account private key or admin credentials in frontend code.** The web app config is not a service-account secret; Firestore Security Rules protect database access.

## Before launch checklist

- Replace demo listings with genuine, permission-based vacancies.
- Verify employer identity and contact details before approving jobs.
- Do not rely on AI alone to verify a vacancy or guarantee safety.
- Add a privacy policy and terms of use with your actual operator/contact details.
- Add a report-job process and promptly review complaints.
- Set job expiry dates and remove filled/expired roles.
- Test search, login, employer posting, admin approval and mobile layouts.
- Do not collect unnecessary personal information from job seekers.
- Consider a secure server-side function for automated moderation, email/SMS, and scheduled expiry. Never put a private AI API key in browser JavaScript.

## Current limitations

This is a working starter/MVP, not a fully audited production recruitment platform. It does not include CV uploads, payments, automated identity verification, AI API integration, push notifications, or a secure scheduled job-expiry backend. These can be added in later stages.
