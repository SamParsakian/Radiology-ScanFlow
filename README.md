# ScanFlow

ScanFlow was built as a small radiology worklist application for practicing Docker Compose. A frontend, backend, and database are run together as one application.

## Main Features

The following actions are supported by ScanFlow:

- View fictional imaging cases in a radiology worklist.
- See the exam name, modality, priority, status, site, note, and scan thumbnail.
- Add an imaging case with a small form and image preview.
- Delete an imaging case from the worklist.

## Application Services

### Frontend

React is used for the frontend. The worklist, imaging case form, scan previews, workflow badges, and delete controls are displayed there.

### Backend

The backend was built as an Express API. The frontend is connected to MongoDB through this API, where new case details are validated and listing, adding, and deleting cases are handled. The database migration is also run by the backend.

### MongoDB

MongoDB is used to store the imaging case records. A named Docker volume is used by the database, so its data remains available when containers are stopped or replaced.

## Docker Setup

In the backend Dockerfile, a Node.js container is created, the backend packages and API files are added, port `3001` is exposed, and the server is started.

In the frontend Dockerfile, a Node.js container is created, the frontend packages and React files are added, port `3000` is exposed, and the frontend development server is started.

In `docker-compose.yml`, the frontend and backend images are built, MongoDB is started, the backend is connected to the database, and the service startup order is defined.

## Ports

| Service | Port |
| --- | ---: |
| Frontend | `3000` |
| Backend API | `3001` |
| MongoDB | `27017` |

Only fake names, case details, notes, and scan records are used in this project. No real patient data is contained in ScanFlow.
