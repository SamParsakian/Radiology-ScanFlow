# Radiology-ScanFlow

ScanFlow is a fictional radiology worklist application, built as a personal project to practice and demonstrate core DevOps skills: containerization with Docker Compose, and container orchestration with a real, self-managed Kubernetes cluster.

The same application is run in two ways across this repository:

- **Locally, with Docker Compose** — a frontend, backend, and database run together as one multi-container application on a single machine.
- **On a real Kubernetes cluster** — the same application deployed across three Hetzner Cloud VPS, set up by hand with `kubeadm`, including pod self-healing and node-failure recovery demonstrations.

Every step taken in both phases — setup, configuration, real issues hit, and how they were fixed — is documented in full, with screenshots, in [DOCKER_COMPOSE_STEPS.md](DOCKER_COMPOSE_STEPS.md) and [KUBERNETES_STEPS.md](KUBERNETES_STEPS.md).

## Main Features

The following actions are supported by ScanFlow:

- View fictional imaging cases in a radiology worklist.
- See the exam name, modality, priority, status, site, note, and scan thumbnail.
- Add an imaging case with a small form and an uploaded image.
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

## Kubernetes Setup

A three-node cluster — one control-plane and two workers — was built on Hetzner Cloud VPS using `kubeadm`, with Calico used for pod networking. The same three services are deployed there as Kubernetes Deployments and Services, instead of Docker Compose containers on a single machine.

Two resilience concepts are demonstrated on the cluster as well:

- **Self-healing** — a pod is deleted directly, and Kubernetes replaces it automatically to keep the desired replica count.
- **Node failure recovery** — a whole node is drained, and every pod on it is automatically rescheduled onto a healthy node instead.

Both are shown step by step, with real command output and screenshots, in [KUBERNETES_STEPS.md](KUBERNETES_STEPS.md), using both `kubectl` directly and Lens, a Kubernetes IDE used to visualize and manage the cluster.

## Tech Stack

- **Frontend:** React
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB
- **Containerization:** Docker, Docker Compose
- **Orchestration:** Kubernetes (`kubeadm`), Calico CNI
- **Infrastructure:** Hetzner Cloud VPS
- **Tooling:** Lens (Kubernetes IDE)

## Ports

| Service | Port |
| --- | ---: |
| Frontend | `3000` |
| Backend API | `3001` |
| MongoDB | `27017` |

Only fake names, case details, notes, and scan records are used in this project. No real patient data is contained in ScanFlow.

## Demo Video

A short video walkthrough of this project, covering both the Docker Compose and Kubernetes setups, is available below:

[![ScanFlow Demo Video](https://img.youtube.com/vi/TwiWlHcLDvM/maxresdefault.jpg)](https://youtu.be/TwiWlHcLDvM)
