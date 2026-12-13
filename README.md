# ElectroProof – Digital Product Ownership & Verification

ElectroProof is a MERN-stack web application designed to help users register electronic products, track warranty information, transfer ownership, and verify product details through QR codes.

The project aims to improve trust and transparency in the second-hand electronics market by maintaining digital product and ownership records.

## Problem Statement

When electronic products are resold, verifying their ownership, purchase details, and warranty information can be difficult. Buyers may have limited information about a product's history.

ElectroProof addresses this problem by providing digital product registration, QR-based verification, and ownership transfer tracking.

## Features

- User registration and login
- JWT-based authentication
- Product registration with image uploads
- Edit and delete registered products
- QR-code generation and public product verification
- Ownership transfer requests
- Ownership transfer acceptance and rejection
- Ownership history tracking
- Warranty tracking
- Purchase price and resale price tracking
- Indicative resale value estimation

## Technologies Used

| Component | Technology |
|---|---|
| Frontend | React.js, JavaScript, CSS, Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| File uploads | Multer |
| QR codes | qrcode.react |
| Version control | Git and GitHub |

## Application Architecture

ElectroProof follows the MERN architecture.

- **React frontend:** Provides the user interface and communicates with the backend through REST APIs.
- **Express and Node.js backend:** Handles authentication, product management, ownership transfers, and verification requests.
- **MongoDB database:** Stores application data using Mongoose models.
- **JWT authentication:** Protects authenticated application routes.
- **Multer:** Handles product image uploads.
- **QR code generation:** Creates verification links for registered products.

The application currently uses a local MongoDB database. MongoDB Atlas migration and public cloud deployment are planned future improvements.

## Project Structure

```text
ElectroProof/
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   └── Verify.jsx
│   ├── package.json
│   └── .env
│
├── server/
│   ├── server.js
│   ├── uploads/
│   └── package.json
│
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB Community Server
- Git
- Visual Studio Code

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd ElectroProof
```

Replace `YOUR_GITHUB_REPOSITORY_URL` with the actual public repository URL.

### 2. Start MongoDB

Make sure the local MongoDB service is running.

The application uses the following default database connection:

```text
mongodb://127.0.0.1:27017/electroproof
```

### 3. Start the backend

Open a terminal:

```bash
cd server
npm install
npm start
```

The backend runs on port 5000 by default.

### 4. Configure the frontend

Create a `.env` file inside the client folder:

```env
VITE_API_URL=http://localhost:5000
```

### 5. Start the frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Workflows to Test

1. Register a new user and log in.
2. Register an electronic product.
3. Edit and delete a registered product.
4. Generate and scan its QR code.
5. Verify product details through the public verification page.
6. Send an ownership transfer request.
7. Accept or reject an incoming transfer.
8. Check the product's ownership history.
9. Check warranty and price information.

## Testing and Verification

The following major workflows were manually tested successfully:

- User registration and login.
- Product registration.
- QR-code generation and public verification.
- Product editing and updating.
- Ownership transfer request creation.
- Ownership transfer acceptance.
- Ownership history display.
- Product deletion.

Additional technical verification:

- Frontend production build completed successfully using `npm run build`.
- Backend JavaScript syntax check completed using `node --check server.js`.
- Backend server started successfully.
- Frontend development server was accessible locally.
- Changes were committed and pushed to GitHub.

**Automated testing:** A backend automated test suite has not yet been implemented. The current npm test command is a placeholder.

## Code0 AI-Assisted Development Experience

During development, I used the Code0 VS Code extension to analyse the existing application, review implementation quality, and prepare testing documentation.

Four Code0-assisted analysis activities were completed.

### Activity 1: Project Architecture and Code Analysis

**Objective:** Understand the existing project structure and implementation.

**Areas analysed:**
- React frontend architecture and components.
- Express.js backend API routes.
- User registration, login, and JWT authentication.
- Product information and ownership transfer storage.
- QR-code generation and public verification.
- Current limitations and possible improvements.

**Outcome:** Obtained an overview of the frontend, backend, authentication, MongoDB integration, QR verification, and areas for future improvement.

### Activity 2: Backend Security Review

**Objective:** Review the backend, especially `server/server.js`, for security and data-validation concerns.

**Areas analysed:**
- JWT secret handling and authentication.
- Password hashing and security.
- CORS configuration.
- Product ownership and transfer authorization.
- File upload security.
- Input validation and error handling.

**Outcome:** Identified security concerns and improvement recommendations, including the hardcoded fallback JWT secret, unrestricted CORS configuration, and additional file and input validation measures.

### Activity 3: Frontend Code Review

**Objective:** Analyse the React frontend implementation and user workflows.

**Areas analysed:**
- Component structure and organization.
- Frontend-to-backend API communication.
- JWT token storage and authentication handling.
- Product registration, editing, and deletion.
- Ownership transfer and QR verification workflows.
- Loading states, error handling, and form validation.
- Accessibility and user experience.

**Outcome:** Identified improvement areas, including large component files, hardcoded API configuration, response handling, form validation, and accessibility.

### Activity 4: Manual Testing Checklist Generation

**Objective:** Prepare a manual testing plan based on the existing project source code.

**Areas covered:**
- User registration and login.
- Invalid registration and login inputs.
- Product registration, editing, and deletion.
- Product image uploads.
- Warranty and resale price estimation.
- Ownership transfer requests, acceptance, and rejection.
- Ownership history.
- QR-code generation and public verification.
- Unauthorized API access and invalid JWT tokens.
- Error handling and edge cases.

**Outcome:** Code0 generated a proposed manual testing checklist containing 77 test cases with test steps, expected results, and pass/fail criteria.

**Note:** The checklist is a proposed testing plan. These 77 manual test cases have not all been executed.

### Independent Verification

I independently inspected the source code, ran the application, completed the production build, and manually tested the major application workflows. Code0 was used as a development assistance tool, and its suggestions were treated as recommendations to review rather than automatically accepted changes.

## Known Limitations

- MongoDB Atlas integration and cloud deployment are not yet completed.
- The current database runs locally.
- Uploaded product images are stored locally on the backend.
- Resale value estimation is indicative and not based on live market data.
- A comprehensive automated backend test suite has not yet been implemented.
- Further security hardening and frontend accessibility improvements are required.

## Future Improvements

- Complete MongoDB Atlas integration.
- Deploy the frontend and backend online.
- Implement automated backend testing.
- Improve security and input validation.
- Add cloud-based image storage.
- Improve frontend component organization and accessibility.

## Project Status

The core application workflows have been implemented and manually tested. The project is currently running in a local development environment, with cloud deployment planned as the next phase.
## Application Screenshots

### 1. Login Page
![Login Page](screenshots/login%20page.png)

### 2. Dashboard
![Dashboard](screenshots/Dashboard.png)

### 3. My Products
![My Products](screenshots/My%20Products.png)

### 4. Register Product
![Register Product](screenshots/Register%20Product.png)

### 5. QR Code
![QR Code](screenshots/QR%20Code.png)

### 6. Transfer Ownership
![Transfer Ownership](screenshots/Transfer%20Ownership.png)

### 7. Accept Approval
![Accept Approval](screenshots/Accept%20Approval.png)

### 8. Product History
![Product History](screenshots/Product%20History.png)