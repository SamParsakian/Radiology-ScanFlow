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
