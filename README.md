ElectroProof – Digital Product Ownership & Verification

ElectroProof is a web application designed to help users register electronic products, track warranty information, transfer ownership, and verify product details through QR codes.

Features

* User registration and login
* Product registration with image uploads
* Edit and delete registered products
* QR-code generation and public product verification
* Ownership transfer requests and history
* Warranty tracking
* Purchase price and resale price tracking
* Indicative resale value estimation

Technologies Used

* Frontend: React.js, JavaScript, CSS, Vite
* Backend: Node.js, Express.js
* Database: MongoDB (planned integration)
* Authentication: JWT and bcryptjs
* File Uploads: Multer
* QR Codes: qrcode.react

Architecture

ElectroProof is designed around the MERN stack (MongoDB, Express.js, React.js, and Node.js).

The React frontend communicates with the Express backend through REST APIs. The current implementation uses local JSON files for data persistence. MongoDB Atlas connection setup has been attempted but is not yet operational due to an SSL connection issue.

Project Structure

* client/ – React frontend
* server/ – Node.js and Express backend
* server/data/ – Local JSON data storage
* server/uploads/ – Uploaded product images

How to Run

Backend

Open the first terminal:

cd server
npm install
node server.js

Frontend

Open a second terminal:

cd client
npm install
npm run dev

Open the Vite URL displayed in the terminal.

Workflows to Test

1. Register and log in.
2. Register an electronic product.
3. Edit and delete a product.
4. Generate and scan a QR code.
5. Verify product details.
6. Request and process an ownership transfer.
7. Check warranty information and ownership history.

Code0 AI-Assisted Development Activities

The Code0 extension in Visual Studio Code was used to analyze and review the existing ElectroProof source code. Four analysis activities were completed. These activities were performed without modifying project files.

Activity 1: Project Architecture and Code Analysis

Objective: Understand the existing project structure and implementation.

Areas analyzed:

* React frontend architecture and components.
* Express.js backend API routes.
* User registration, login, and JWT authentication.
* Product information and ownership transfer storage.
* QR-code generation and public verification.
* Current limitations and possible improvements.

Outcome: Obtained an overview of the frontend, backend, authentication, JSON-based storage, QR verification, and areas for future improvement.

Activity 2: Backend Security Review

Objective: Review backend code, especially server/server.js, for security and data-validation concerns.

Areas analyzed:

* JWT secret handling and authentication.
* Password hashing and security.
* CORS configuration.
* Product ownership and transfer authorization.
* File upload security.
* Input validation and error handling.

Outcome: Identified security concerns and improvement recommendations, including the hardcoded fallback JWT secret, unrestricted CORS configuration, and additional file validation and input validation measures.

Activity 3: Frontend Code Review

Objective: Analyze the React frontend implementation and user workflows.

Areas analyzed:

* Component structure and organization.
* Frontend-to-backend API communication.
* JWT token storage and authentication handling.
* Product registration, editing, and deletion.
* Ownership transfer and QR verification workflows.
* Loading states, error handling, and form validation.
* Accessibility and user experience.

Outcome: Identified areas for improvement, including large component files, hardcoded API configuration, response handling, form validation, and accessibility.

Activity 4: Manual Testing Checklist

Objective: Prepare a manual testing plan based on the existing project source code.

Areas covered:

* User registration and login.
* Invalid registration and login inputs.
* Product registration, editing, and deletion.
* Product image uploads.
* Warranty and resale price estimation.
* Ownership transfer requests, acceptance, and rejection.
* Ownership history.
* QR-code generation and public verification.
* Unauthorized API access and invalid JWT tokens.
* Error handling and edge cases.

Outcome: Generated a proposed manual testing checklist containing 77 test cases with test steps, expected results, and pass/fail criteria.

Note: The checklist is a proposed testing plan. These 77 manual test cases have not been executed.

Verification Performed

The following technical checks were performed separately from the Code0 analysis activities:

* Frontend production build completed successfully using npm.cmd run build.
* Backend JavaScript syntax check completed successfully using node --check server.js.
* Backend server started successfully.
* Frontend development server was accessible at the Vite local URL.
* Git repository was pushed to GitHub successfully.

Automated testing: A backend automated test suite has not yet been implemented. The current npm test command is a placeholder.

Known Limitations

* MongoDB Atlas integration is not yet operational.
* Current data persistence uses local JSON files.
* Uploaded images are stored locally.
* Resale value estimation is indicative and not based on live market data.
* Automated backend tests are not implemented.

Future Improvements

* Complete MongoDB database integration.
* Deploy the application online.
* Implement automated testing.
* Improve security and input validation.
* Add cloud image storage.
* Improve frontend component organization and accessibility.
## AI Development Experience – Code0

During the development of ElectroProof, I used the Code0 VS Code extension to understand the existing codebase, review implementation quality, and prepare testing documentation.

I completed the following four activities:

### Activity 1: Project Architecture and Code Analysis
- **Task:** Analyse the ElectroProof project architecture and understand the frontend, backend, API structure, and database integration.
- **How Code0 helped:** Assisted in understanding the project structure and relationships between its major components.
- **Independent verification:** Reviewed the existing React components, Express routes, and MongoDB integration in the source code.
- **Outcome:** Improved my understanding of the complete MERN application architecture.

### Activity 2: Backend Security Review
- **Task:** Review the Node.js and Express backend for potential security concerns.
- **How Code0 helped:** Assisted in reviewing backend implementation and identifying areas that deserved security attention.
- **Independent verification:** Examined the backend source code and existing authentication, authorization, and API-handling logic.
- **Outcome:** Gained a clearer understanding of backend security considerations and areas requiring attention.

### Activity 3: Frontend Code Review
- **Task:** Review the React frontend code and its implementation.
- **How Code0 helped:** Assisted in analysing frontend structure, component implementation, and code quality.
- **Independent verification:** Reviewed the React application and ran the Vite production build successfully.
- **Outcome:** Improved understanding of frontend structure and maintainability.

### Activity 4: Manual Testing Checklist Generation
- **Task:** Generate a comprehensive manual testing checklist for ElectroProof.
- **How Code0 helped:** Generated 77 proposed manual test cases covering application workflows and functionality.
- **Independent verification:** Manually tested the major application workflows, including registration, login, product registration, QR verification, editing, ownership transfers, ownership history, and deletion.
- **Outcome:** Obtained a structured testing checklist and successfully verified the major application workflows. The 77 generated test cases were not all individually executed.

### My Experience
Code0 helped me understand my codebase, review implementation decisions, and organise testing activities. I used my own understanding of the application to inspect the code, run the application, build the frontend, and manually verify its core functionality.

I treated AI-generated suggestions as assistance and independently checked the application's behaviour rather than assuming every suggestion was correct.