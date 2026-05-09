# Digital Asset Management

## Follow these steps to get your project up and running:

1. Database Configuration (MongoDB)
    Before starting the servers, ensure MongoDB is running, and the application knows which database to target.
    
    Connection String: Locate your environment variables file (usually .env) in the backend folder. Look for the MONGODB_URI or MONGO_URL and append the database name to the string:
    
    Format: mongodb://localhost:27017/dam_media
    
    Atlas (Cloud): mongodb+srv://<username>:<password>@cluster.mongodb.net/dam_media?retryWrites=true&w=majority

3. Backend Setup (Node.js & Express)
    Open your terminal and navigate to the backend directory:
    cd path/to/your/backend
    
    Install Dependencies: Run npm install to download the necessary packages, such as Mongoose, Express, and Cors.
    
    Verify Database Connection: Open your main server file (e.g., server.js or app.js). Ensure Mongoose is connecting using the variable from your .env file:
    
    Start the Server:
    
    For development (auto-restart): npm run dev (usually uses Nodemon).
    
    For standard start: npm start.
    
    Check the console for a "MongoDB connected" message.

    Add PORT=5000 and FRONTEND_URL="http://localhost:5173" in the backend .env file.

5. Frontend Setup (React)
    Open a new terminal tab and navigate to the frontend directory:
    cd path/to/your/frontend
    
    Install Dependencies: Run npm install.
    
    Environment Variables: Check if there is a .env file here. Ensure the "VITE_BACKEND_URL=http://localhost:5000" is added in the frontend .env file.
    
    Start the Frontend:
    
    Run npm start (for Create React App) or npm run dev (for Vite).

## Features:

1. Upload and download assets like images, videos, and PDFs.
2. View uploaded assets.
3. Search uploaded assets by name.
4. Filter by type, upload date, and size.
5. Pagination for the get api from the backend.
6. Debounce in the frontend for search functionality.
