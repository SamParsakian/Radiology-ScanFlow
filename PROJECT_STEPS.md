# ScanFlow Docker Compose Project Steps

These steps were followed to prepare ScanFlow and run it with Docker Compose. Screenshots from the terminal and Docker Desktop are included to show the result of each step.

## Step 1 - Verify Docker Compose

Docker Compose was checked first to make sure it was installed:

```bash
docker compose version
```

The installed version was returned by the command, so the project setup could continue.

![Docker Compose version output](docs/images/project-steps/step-1-docker-compose-version.png)

## Step 2 - Clean Docker Workspace

Before ScanFlow was built, the existing containers and images were checked:

```bash
docker ps -a
docker image ls
```

The old containers and images were removed to provide a clean Docker workspace. Docker volumes were not removed, so stored database data remained separate from the cleanup.

### Terminal output

![Empty Docker container and image lists](docs/images/project-steps/step-2-clean-docker-workspace.png)

### Docker Desktop containers

The Containers page in Docker Desktop was also checked to make sure no containers were left.

![Docker Desktop with no containers](docs/images/project-steps/step-2-docker-desktop-no-containers.png)

### Docker Desktop images

The Images page confirmed that the old images had also been removed.

![Docker Desktop with no images](docs/images/project-steps/step-2-docker-desktop-no-images.png)

## Step 3 - Adding Project - ScanFlow

ScanFlow was added as the application for this Docker Compose project. It has a React frontend, an Express backend, MongoDB storage, a Dockerfile for each application service, and a Compose file that connects the services.

### Build and start the project

From the `scanflow` directory, the images were built and the services were started in the background:

```bash
docker compose up --build -d
```

This command pulled the MongoDB image, built the frontend and backend images, created the ScanFlow network, and started all three containers.

![Building and starting ScanFlow with Docker Compose](docs/images/project-steps/step-3-compose-build-and-start.png)

After the services started, the worklist was checked at `http://localhost:3000`. The page shows fictional imaging cases, scan thumbnails, workflow details, an add form, and delete controls.

![ScanFlow radiology worklist](docs/images/project-steps/step-3-scanflow-worklist.png)

### Project containers

Three containers are used for ScanFlow:

- `scanflow-frontend-1` runs the React interface on port `3000`.
- `scanflow-backend-1` runs the Express API on port `3001`.
- `scanflow-db-1` runs MongoDB on port `27017`.

The frontend depends on the backend, and the backend depends on MongoDB. Docker Compose puts them on the same network, so the backend can reach MongoDB through the `db` service name.

The `docker ps -a` command was used to check that all three containers were running and that their ports were published correctly.

![Running ScanFlow containers in the terminal](docs/images/project-steps/step-3-running-containers-terminal.png)

Docker Desktop was also checked, where the three containers appear together under the ScanFlow Compose project.

![Running ScanFlow containers in Docker Desktop](docs/images/project-steps/step-3-docker-desktop-running-containers.png)

### Project images

Three Docker images are used by ScanFlow. One image is built for the frontend and another is built for the backend. The official MongoDB image defined in `docker-compose.yml` is used by the database.

The `docker image ls` command was used to check the three images from the terminal.

![ScanFlow Docker images in the terminal](docs/images/project-steps/step-3-project-images-terminal.png)

The same frontend, backend, and MongoDB images are visible on the Images page in Docker Desktop.

![ScanFlow images in Docker Desktop](docs/images/project-steps/step-3-docker-desktop-project-images.png)

Only fictional names, case details, notes, and scan records are used in ScanFlow. No real patient data is included.

### Stop the project

When ScanFlow is no longer needed, its containers and network can be removed from the `scanflow` directory with:

```bash
docker compose down
```

The frontend, backend, and database containers are stopped and removed by this command. The project images and MongoDB volume are preserved, so the application can be started again without deleting stored data.

![Stopping the ScanFlow project with Docker Compose](docs/images/project-steps/step-3-compose-down.png)

## Step 4 - Docker Compose Networking

Docker Compose networking was checked to show how the ScanFlow services communicate without relying on fixed container IP addresses.

### Create the project network

The ScanFlow services were started from the `scanflow` directory with:

```bash
docker compose up -d
```

The `scanflow_default` network was created automatically, and the frontend, backend, and database containers were started on that network.

![Docker Compose creating the ScanFlow network](docs/images/project-steps/step-4-compose-network-created.png)

### List Docker networks

The available Docker networks were listed with:

```bash
docker network ls
```

The `scanflow_default` network appears as a local bridge network. Docker's standard `bridge`, `host`, and `none` networks are also shown, along with any networks created by other local projects.

![Docker network list showing scanflow_default](docs/images/project-steps/step-4-list-docker-networks.png)

### Inspect the ScanFlow network

The project network was inspected with the standard Docker command:

```bash
docker network inspect scanflow_default
```

The output shows that a bridge network is used. It also contains the subnet, gateway, connected containers, and internal IP address assigned to each container.

![Full inspection of the ScanFlow network](docs/images/project-steps/step-4-inspect-network-details.png)

The same information can be displayed in a shorter form with Docker's `--format` option. This makes the main network details easier to read without changing the network.

```bash
docker network inspect scanflow_default --format '{{println "Network:" .Name}}{{println "Driver:" .Driver}}{{println "Subnet:" (index .IPAM.Config 0).Subnet}}{{println "Gateway:" (index .IPAM.Config 0).Gateway}}{{range .Containers}}{{println .Name "->" .IPv4Address}}{{end}}'
```

![Short summary of the ScanFlow network](docs/images/project-steps/step-4-inspect-network-summary.png)

### Verify Docker DNS between services

Name resolution from the frontend container to the backend service was tested with:

```bash
docker compose exec frontend ping -c 4 backend
```

The service name `backend` was resolved to the backend container's internal IP address, and all four packets were received. This address belongs to the Docker network and may change when the containers are recreated, so the service name is used instead of a fixed IP address.

![Frontend container resolving the backend service](docs/images/project-steps/step-4-frontend-resolves-backend.png)

The same DNS behavior was checked from the backend container to the MongoDB service:

```bash
docker compose exec backend ping -c 4 db
```

The service name `db` was resolved to the database container's internal IP address, confirming that the backend can find MongoDB through the Compose network.

![Backend container resolving the database service](docs/images/project-steps/step-4-backend-resolves-database.png)

### Test an internal HTTP connection

An HTTP request was sent from the frontend container to the backend API using the backend service name:

```bash
docker compose exec frontend wget -qO- http://backend:3001/api/
```

The API response confirmed that the frontend container could reach `backend:3001` through the Compose network. The hostname `backend` is provided by Docker DNS for containers on this network. A browser running on the host uses the published address `http://localhost:3001` instead.

![Frontend container calling the backend API](docs/images/project-steps/step-4-frontend-calls-backend-api.png)

### Docker-only database address

The database connection address configured inside the backend container was displayed with:

```bash
docker compose exec backend printenv DB_URL
```

The value is `mongodb://db/scanflow`. In this address, `db` is the MongoDB service name registered with Docker DNS. It can be resolved by containers on `scanflow_default`, but it cannot be used as a hostname in the host browser.

MongoDB also uses its own database protocol rather than HTTP, so the frontend browser does not connect to it directly. The browser sends HTTP requests to the backend, and the backend communicates with MongoDB inside the Docker network. If a MongoDB client is used from the host machine, the published address is `mongodb://localhost:27017/scanflow`.

![MongoDB service address inside the backend container](docs/images/project-steps/step-4-backend-database-url.png)

### Check the database from its container

The Mongo shell included in the database container was opened with:

```bash
docker compose exec db mongo scanflow
```

The active database name and collections were checked from the shell. A read-only query was then used to display only the exam name, modality, and status fields from the fictional imaging cases.

```javascript
db.getName()
show collections
db.imagingcases.find(
  {},
  { _id: 0, examName: 1, modality: 1, status: 1 }
).pretty()
```

The result shows that the `scanflow` database contains the migration history and imaging case collections. It also confirms that the database container can be accessed directly for inspection without using MongoDB Compass.

![Fictional ScanFlow cases displayed in the Mongo shell](docs/images/project-steps/step-4-mongodb-shell-data.png)

## Step 5 - Viewing Container Logs

Docker Compose logs were used to inspect output from the ScanFlow services without opening each container separately.

### View logs from all services

The latest 10 log lines from each service were displayed with:

```bash
docker compose logs --tail=10
```

Output from the frontend, backend, and database is combined in the terminal. Each line is prefixed and color-coded with its service name, which makes the source of each message easier to identify. The `--tail=10` option keeps the output short by showing only the latest 10 lines from each service.

![Combined logs from all ScanFlow services](docs/images/project-steps/step-5-combined-service-logs.png)

### Follow logs from one service

The backend logs were monitored separately with:

```bash
docker compose logs --follow --tail=20 backend
```

Adding the `backend` service name limits the output to that service. The `--follow` option keeps the command open so new backend messages can be displayed as they are produced. `Ctrl+C` stops log monitoring without stopping the backend container.

![Live backend logs followed separately](docs/images/project-steps/step-5-follow-backend-logs.png)

## Step 6 - Publishing Changes

The frontend and backend containers were connected to the local source code, so changes saved in VS Code show up without rebuilding the images every time.

### Share the source code with the containers

Bind mounts were added to the `frontend` and `backend` services in `docker-compose.yml`:

```yaml
services:
  frontend:
    volumes:
      - ./frontend:/app

  backend:
    volumes:
      - ./backend:/app
```

This connects each local folder to `/app` inside its container, which is the folder the container uses to run the app. So a file saved on the computer is the same file the container sees.

The services were then started in attached mode, so the logs from all three containers stay visible in the terminal:

```bash
docker compose up
```

The containers were rebuilt to use the new bind mounts, and the MongoDB data stayed untouched.

The first startup showed errors saying `migrate-mongo`, `nodemon`, and `react-scripts` could not be found. This happened because the bind mounts replaced the container's own `/app` folder with the local one, and the local folders did not have `node_modules` installed yet. The packages installed inside the images were no longer visible.

![Missing dependencies after mounting the ScanFlow source directories](docs/images/project-steps/step-6-bind-mount-missing-dependencies.png)

### Install backend dependencies

The fix was to install the backend packages locally too, run from the `scanflow` directory:

```bash
npm ci --prefix backend
```

This installed the same package versions listed in `backend/package-lock.json`, straight into `backend/node_modules`. That folder is ignored by Git, but it is now visible inside the backend container through the bind mount. The warning messages are just from older packages this project already depends on. No `npm audit fix` was run, since that could change package versions and break things.

![Installing the ScanFlow backend dependencies](docs/images/project-steps/step-6-install-backend-dependencies.png)

### Install frontend dependencies

The same fix was applied to the frontend, also run from the `scanflow` directory:

```bash
npm ci --prefix frontend
```

This installed the versions listed in `frontend/package-lock.json` into `frontend/node_modules`. That folder is also ignored by Git, and becomes visible inside the frontend container the next time the service starts. With both `backend/node_modules` and `frontend/node_modules` installed locally, `migrate-mongo`, `nodemon`, and `react-scripts` should no longer be missing.

### Start the app with the bind mounts in place

With both `node_modules` folders installed, the services were started again:

```bash
docker compose up
```

This time everything started without errors. The backend connected to MongoDB and `nodemon` started watching the source files for changes. The frontend compiled and started serving on `http://localhost:3000`. This confirms the bind mounts work as expected: the containers run from the local source code, and the missing-package errors from before are gone.

![ScanFlow backend and frontend starting successfully with the bind mounts](docs/images/project-steps/step-6-application-running-with-bind-mounts.png)

### Edit the backend source and see the change live

To prove the bind mount actually works, a small change was made to the backend's health route in `backend/routes/index.js`. Before the edit, the route returned this:

```js
res.send("<h1>Api is running!</h1>");
```

Visiting `http://localhost:3001/api` in the browser showed this text:

![Backend source before the edit](docs/images/project-steps/step-6-home-route-before-edit.png)

![Browser result before the edit](docs/images/project-steps/step-6-browser-before-edit.png)

The line was changed to:

```js
res.send("<h1>ScanFlow API is running!</h1>");
```

The file was saved, and because `backend/routes/index.js` lives inside the bind-mounted `backend` folder, `nodemon` picked up the change right away and restarted the backend on its own. No rebuild was needed. The attached terminal showed `nodemon` restarting and reconnecting to MongoDB:

![nodemon restarting the backend after the source change](docs/images/project-steps/step-6-nodemon-restart.png)

![Backend source after the edit](docs/images/project-steps/step-6-home-route-after-edit.png)

Refreshing the browser showed the new text:

![Browser result after the edit](docs/images/project-steps/step-6-browser-after-edit.png)

This confirms the goal of Step 6: source code changes made on the host reach the running containers right away, and for the backend, `nodemon` restarts the process automatically to pick them up.

![Installing the ScanFlow frontend dependencies](docs/images/project-steps/step-6-install-frontend-dependencies.png)
