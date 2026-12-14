# Blush Dress Rental (Firebase Realtime Database)

Project: looprent-706b8. Uses Realtime Database only (no Auth, no Firestore, no Storage yet).
Photos are resized in the browser and saved inside the database.

## Setup
1. Firebase Console > Realtime Database > Rules > paste `database.rules.json` > Publish.
   (Or with the CLI: `firebase deploy --only database`)
2. Run the site through a server (ES modules don't work from file://):
   VS Code "Live Server", or `firebase deploy --only hosting` (firebase.json included).
3. Open the site > Admin > "Add 3 sample dresses" or "+ Add dress".

## IMPORTANT
Admin has no login yet and the rules are open, so anyone can read/edit data (including booking names and phones).
Fine for testing. Before real customers use it, add Firebase Auth and tighten the rules.

## Data
- dresses/{id}: name, cat, size, price, img, visible, createdAt
- bookings/{id}: dress, dressName, name, phone, from, to, status, createdAt
- blocks/{dressId}/{YYYY-MM-DD}: bookingId  (atomic transaction => no double booking)
