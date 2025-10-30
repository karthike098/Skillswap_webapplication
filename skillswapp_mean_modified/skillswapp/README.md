# Skill Swap Platform - MEAN Stack

Separate frontend and backend architecture.

## Project Structure
```
skillswapp/
├── backend/          # Express.js API (Port 3001)
│   ├── models/       # MongoDB schemas
│   ├── controllers/  # Business logic
│   ├── routes/       # API routes
│   └── server.js     # Express server
└── frontend/         # Angular.js app (Port 4000)
    ├── partials/     # HTML templates
    ├── js/           # Angular services
    ├── app.js        # Angular app
    └── index.html    # Main HTML

```

## Setup

### Backend (Port 3001)
```bash
cd backend
npm install
npm start
```

### Frontend (Port 4000)
```bash
cd frontend
npm install
npm start
```

## Usage
1. Start MongoDB service
2. Run backend server: `cd backend && npm start`
3. Run frontend server: `cd frontend && npm start`
4. Visit: http://localhost:4000