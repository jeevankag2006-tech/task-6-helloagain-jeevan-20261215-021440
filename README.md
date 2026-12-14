# Hello Again

**Workora App Development · Task 6 — Sign-Up and Login Screens**  
**Developer:** Jeevan V · **Version:** 1.0.0

![Expo](https://img.shields.io/badge/Expo-SDK_58-000020?logo=expo)
![React Native](https://img.shields.io/badge/React_Native-0.88.2-20232A?logo=react)
![Checks](https://img.shields.io/badge/Original_checker-28%2F28_passed-brightgreen)

**Screen recording:** Pending real Android recording and publication.

## Overview

A local educational authentication flow with accessible email and password controls, validation and secure device storage.

## Key features

- Sign-up, login, welcome and logout screens.
- Email normalization, format checks and 8–64 character password rules.
- Common-password and email-name checks.
- Show/hide password control with screen-reader labels.
- Random 16-byte salt and SHA-256 verifier stored in Expo SecureStore; never store raw passwords.

## Architecture

Auth Context → validation → salted hash → SecureStore → conditional navigation.

## Technology

React Native, Expo SDK 58, JavaScript and React hooks. Native dependencies are aligned with the Expo SDK by the setup script. React Navigation native stack. Expo Crypto and SecureStore. 

## Getting started

Prerequisites: Node.js 22.13 or newer (compatible LTS recommended), npm, a compatible Expo Go app or Android emulator. Git and GitHub CLI are required for publication. From the project folder:

```bash
bash scripts/setup.sh
npm test
npm start
```

Scan the Expo QR code in Expo Go while the phone and computer share a network, or launch an Android emulator and press `a` in the Expo terminal. No API keys are required for these apps.

## Project structure

```text
App.js                 Application entry and UI/navigation
index.js               Expo registration
app.json               App configuration
package.json           Dependencies and scripts
src/                   Screens, components and pure logic
check.mjs              Original Workora automated checker
scripts/               Setup, recording and publishing tools
docs/check-results.txt Original checker results
.github/workflows/     Automated checks on GitHub
```

## Quality assurance

**28/28 checks passed** using the unmodified Workora checker on Node.js 22.16.0. See [test output](docs/check-results.txt). These checks verify required source patterns and pure logic; they do not replace native runtime testing. Dependency installation and actual Android testing were not performed in the packaging environment.

### Manual acceptance test

Use a made-up email (e.g. demo@example.com) and a unique test password, demonstrate validation and show/hide, create the account, log out, and log back in.

## Record and publish

With the app running on an unlocked Android phone or emulator connected to ADB, run `bash scripts/record-demo.sh` from another Terminal tab. Follow the prompt to demonstrate the app; review the MP4. Run `bash scripts/publish.sh` to create or update the public repository with the demo and README link. Workora may require a separate publicly viewable recording link even when GitHub hosts the video.

## Authentication scope

This is a single-device learning demonstration, not a production identity service. The kit uses salted SHA-256 with SecureStore; SHA-256 is not a suitable standalone password hashing scheme for production. Use a managed authentication provider or a server-side slow password hash such as Argon2id, with rate limiting and secure session management. Use fictional test accounts only.

## Credits

Built by Jeevan V using the supplied Workora App Development Task 6 starter kit. Original checker preserved. The project is an educational internship deliverable.
