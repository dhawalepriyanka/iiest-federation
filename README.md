# IIEST Federation — To-Do List Management Application

A full-stack To-Do List Management Application built for the IIEST Federation Technical Assessment using **Angular**, **Node.js**, **Express.js**, and **MongoDB (Mongoose)**.

---

## Project Overview

This application provides an enterprise-style task management dashboard allowing users to create, view, search, paginate, update, and delete tasks persisted in MongoDB through a RESTful API.

---

## Assessment Features

- **Task Listing Dashboard (Screen 1):**
  - Displays tasks in a structured table with `Assigned To`, `Status`, `Due Date`, `Priority`, `Comments`, row selection checkboxes, and row-level `Edit` / `Delete` actions.
  - Dynamic total record count (`N records`).
  - Live debounced search across assignee, status, priority, and comments/description.
  - `Refresh` button to fetch the latest records from the backend.
  - Configurable page size (`5`, `10`, `20`, `50`) and `First`, `Prev`, `Next`, `Last` pagination controls.
  - Responsive layout for both desktop tables and mobile card views.
- **New Task & Edit Task Dialog (Screens 2 & 3):**
  - Reusable modal component (`TaskFormComponent`) with Reactive Forms validation, required field markers, dropdown selectors for `Status` and `Priority`, native date picker for `Due Date`, and `Description` textarea.
- **Delete Confirmation Dialog (Screen 4):**
  - Confirmation dialog clearly identifying the selected task, with `No` (cancel) and `Yes` (permanent delete and list refresh).
- **REST API & MongoDB Persistence:**
  - Modular Express architecture (`routes`, `controllers`, `models`, `middleware`, `config`) with Mongoose schema validation, centralized error handling, ObjectId validation, and CORS configuration.

---

## Technology Stack

- **Frontend:** Angular 20, TypeScript, Reactive Forms, HttpClient, RxJS, HTML5, CSS3
- **Backend:** Node.js, Express.js 4, Mongoose 8, CORS, dotenv
- **Database:** MongoDB
- **Testing:** Jest + Supertest (Backend), Jasmine + Karma (`ChromeHeadless`) (Frontend)

---

## Project Folder Structure

```text
iiest-federation/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   └── taskController.js
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   └── validateTask.js
│   ├── models/
│   │   └── Task.js
│   ├── routes/
│   │   └── taskRoutes.js
│   ├── tests/
│   │   ├── tasks.test.js
│   │   └── tasks.integration.test.js
│   ├── .env.example
│   ├── app.js
│   ├── jest.config.js
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/
│   │   │   │   ├── task-form/
│   │   │   │   └── task-list/
│   │   │   ├── models/
│   │   │   │   └── task.model.ts
│   │   │   ├── services/
│   │   │   │   ├── task.service.ts
│   │   │   │   └── task.service.spec.ts
│   │   │   ├── app.config.ts
│   │   │   ├── app.ts
│   │   │   ├── app.html
│   │   │   ├── app.css
│   │   │   └── app.spec.ts
│   │   ├── environments/
│   │   │   ├── environment.ts
│   │   │   └── environment.development.ts
│   │   ├── index.html
│   │   ├── main.ts
│   │   └── styles.css
│   ├── angular.json
│   ├── package.json
│   ├── package-lock.json
│   └── tsconfig.json
├── .gitignore
├── package.json
└── README.md
```

---

## Prerequisites

- **Node.js** `>= 20.19` (verified with `v24.11.1`)
- **npm** `>= 10` (verified with `11.6.2`)
- **MongoDB** (Local MongoDB Community Server running on `127.0.0.1:27017` or a MongoDB Atlas cluster URI)
- **Google Chrome** (for running Angular Karma headless unit tests)

---

## Installation Instructions

Clone the repository and install dependencies for both `backend` and `frontend`:

```bash
git clone https://github.com/dhawalepriyanka/iiest-federation.git
cd iiest-federation
npm run install:all
```

Or install each workspace individually:

```bash
cd backend && npm install
cd ../frontend && npm install
```

---

## Environment Variable Configuration

Create `backend/.env` from the provided example file:

```bash
cp backend/.env.example backend/.env
```

`backend/.env.example`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/iiest_federation
CORS_ORIGIN=http://localhost:4200
```

> **Security Note:** Never commit `backend/.env` or real database credentials. `.env` is excluded by `.gitignore`.

---

## MongoDB Configuration

1. **Local MongoDB:**
   - Start your local MongoDB service (`mongod`) on port `27017`.
   - Set `MONGODB_URI=mongodb://127.0.0.1:27017/iiest_federation` in `backend/.env`.
2. **MongoDB Atlas (Cloud):**
   - Create a cluster in MongoDB Atlas and whitelist your IP address.
   - Replace `MONGODB_URI` in `backend/.env` with your Atlas connection string.

---

## Backend Setup & Run

```bash
cd backend
npm run dev       # Development mode with nodemon
# or
npm start         # Production start (node server.js)
```

The API server runs at `http://localhost:5000`.

---

## Frontend Setup & Run

```bash
cd frontend
npm start         # Runs ng serve on http://localhost:4200
```

Development builds automatically use `frontend/src/environments/environment.development.ts` (`http://localhost:5000/api`).

To create an optimized production build:

```bash
cd frontend
npm run build     # Outputs to frontend/dist/frontend
```

---

## API Endpoint Documentation

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Check API & MongoDB connection health |
| `GET` | `/api/tasks` | List tasks (supports `?search=&page=&limit=`) |
| `GET` | `/api/tasks/:id` | Retrieve a single task by ObjectId |
| `POST` | `/api/tasks` | Create a new task |
| `PUT` | `/api/tasks/:id` | Update an existing task by ObjectId |
| `DELETE` | `/api/tasks/:id` | Delete a task by ObjectId |

### Example Request (`POST /api/tasks`)

```json
{
  "assignedTo": "User 1",
  "status": "Not Started",
  "dueDate": "2026-12-20",
  "priority": "High",
  "description": "Complete technical assessment documentation"
}
```

### Example Response (`201 Created`)

```json
{
  "success": true,
  "message": "Task created successfully",
  "data": {
    "_id": "675300000000000000000001",
    "assignedTo": "User 1",
    "status": "Not Started",
    "dueDate": "2026-12-20T00:00:00.000Z",
    "priority": "High",
    "description": "Complete technical assessment documentation",
    "createdAt": "2026-12-06T08:00:00.000Z",
    "updatedAt": "2026-12-06T08:00:00.000Z"
  }
}
```

### Validation Rules
- `assignedTo`: Required string, trimmed, 1–100 characters.
- `status`: Required enum — `Not Started`, `In Progress`, or `Completed`.
- `priority`: Required enum — `Low`, `Normal`, or `High`.
- `dueDate`: Optional valid date or `null`.
- `description`: Optional string, trimmed, max 1000 characters.

---

## Testing Instructions

### Backend Tests (Jest + Supertest)

```bash
cd backend
npm test
```

To run the live MongoDB integration suite (`backend/tests/tasks.integration.test.js`) against a running MongoDB instance:

```bash
MONGODB_URI_TEST=mongodb://127.0.0.1:27017/iiest_federation_test npm run test:integration
```

### Frontend Unit Tests (Karma + Jasmine)

```bash
cd frontend
npx ng test --watch=false --browsers=ChromeHeadless
```

---

## Screenshots

- **Screen 1 — Task Listing Dashboard:** Displays task table, search bar, `New Task` / `Refresh` buttons, row action menu (`Edit` / `Delete`), record count, and pagination footer.
- **Screen 2 — New Task Modal:** Two-column form modal with required field indicators, dropdown selectors, date picker, and `Cancel` / `Save` buttons.
- **Screen 3 — Edit Task Modal:** Reusable task form pre-populated with existing task details for updating in MongoDB.
- **Screen 4 — Delete Confirmation Modal:** Crimson header alert dialog prompting confirmation (`No` / `Yes`) before deleting the selected task.
