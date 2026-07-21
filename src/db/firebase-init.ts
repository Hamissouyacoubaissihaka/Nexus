/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from "fs";
import * as path from "path";
import { initializeApp } from "firebase/app";
import { initializeFirestore, setLogLevel } from "firebase/firestore";

let firebaseConfig: any = {};

try {
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(configPath)) {
    firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));
    console.log("[Firebase] Successfully loaded firebase-applet-config.json");
  } else {
    console.warn("[Firebase] firebase-applet-config.json not found at " + configPath);
  }
} catch (e) {
  console.error("[Firebase] Failed to read firebase-applet-config.json", e);
}

// Ensure minimal config exists before initializing
const appConfig = {
  apiKey: firebaseConfig.apiKey || process.env.FIREBASE_API_KEY,
  authDomain: firebaseConfig.authDomain || process.env.FIREBASE_AUTH_DOMAIN,
  projectId: firebaseConfig.projectId || process.env.FIREBASE_PROJECT_ID,
  storageBucket: firebaseConfig.storageBucket || process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: firebaseConfig.messagingSenderId || process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: firebaseConfig.appId || process.env.FIREBASE_APP_ID,
};

const app = initializeApp(appConfig);

// Suppress verbose or benign SDK warning logs (like CANCELLED idle stream disconnects)
setLogLevel("error");

// Initialize Firestore with custom database ID if provided, using standard settings
export const firestoreDb = (firebaseConfig.firestoreDatabaseId || process.env.FIREBASE_FIRESTORE_DATABASE_ID) 
  ? initializeFirestore(app, { ignoreUndefinedProperties: true }, firebaseConfig.firestoreDatabaseId || process.env.FIREBASE_FIRESTORE_DATABASE_ID)
  : initializeFirestore(app, { ignoreUndefinedProperties: true });

console.log(`[Firebase] Firestore initialized for project: ${appConfig.projectId} (Database: ${firebaseConfig.firestoreDatabaseId || "(default)"})`);
