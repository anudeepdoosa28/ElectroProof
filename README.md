# ElectroProof – Digital Product Ownership & Verification

ElectroProof is a web application designed to help users register electronic products, track warranty information, transfer ownership, and verify product details through QR codes.

## Features

- User registration and login
- Product registration with image uploads
- Edit and delete registered products
- QR-code generation and public product verification
- Ownership transfer requests and history
- Warranty tracking
- Purchase price and resale price tracking
- Indicative resale value estimation

## Technologies Used

- **Frontend:** React.js, JavaScript, CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB (planned integration)
- **Authentication:** JWT and bcryptjs
- **File Uploads:** Multer
- **QR Codes:** qrcode.react

## Architecture

ElectroProof is designed around the MERN stack (MongoDB, Express.js, React.js, and Node.js).

The React frontend communicates with the Express backend through REST APIs. The current implementation uses local JSON files for data persistence. MongoDB Atlas connection setup has been attempted but is not yet operational.

## Project Structure

- `client/` – React frontend
- `server/` – Node.js and Express backend
- `server/data/` – Local JSON data storage
- `server/uploads/` – Uploaded product images

## How to Run

### Backend

Open the first terminal:

```bash
cd server
npm install
node server.js
```

### Frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

Open the Vite URL displayed in the terminal.
## Workflows to Test

1. Register and log in.
2. Register an electronic product.
3. Edit and delete a product.
4. Generate and scan a QR code.
5. Verify product details.
6. Request and process an ownership transfer.
7. Check warranty information and ownership history.

## Known Limitations

- MongoDB Atlas integration is not yet operational.
- Current data persistence uses local JSON files.
- Uploaded images are stored locally.
- Resale value estimation is indicative, not based on live market data.

## Future Improvements

- Complete MongoDB database integration.
- Deploy the application online.
- Add automated testing.
- Improve security and validation.
- Add cloud image storage.

## AI Development Tool

Code0 usage, prompts, and independently verified outcomes will be documented after completing the actual development activities using the Code0 VS Code extension.