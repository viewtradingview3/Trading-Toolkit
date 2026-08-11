TRADING TOOLKIT PRO v2
======================

READY-TO-USE:
1) Upload this project to CodeSandbox / GitHub, or run npm install then npm start.
2) Firebase login is already configured to the Trading Toolkit Firebase project used in your current app.
3) The app automatically works with local backup storage if Firestore security rules block cloud sync.

FOR FULL CLOUD SYNC ACROSS PHONE + PC:
Firebase Console > Firestore Database > Rules
Replace the rules with the included firestore.rules file, then Publish.

VERCEL:
Import the GitHub repository and deploy as Create React App.
Build command: npm run build
Output directory: build
vercel.json is already included for React Router routes.

APP / PWA:
manifest.json, service-worker.js, icon-192.png and icon-512.png are already included.

FEATURES:
- Firebase login/register/forgot password/logout
- Per-user Trading Journal with cloud/local fallback
- Dashboard analytics and equity curve
- Advanced filters, edit/view/delete, screenshot compression
- Risk Calculator + Lot Size Calculator
- Statistics, strategy and psychology analysis
- Strategy Lab
- Trading Plan / Checklist
- Goals / Prop Firm tracker
- Backup import/export
- Responsive mobile hamburger navigation
- PWA install support
