# ScanFlow Docker Compose Project Steps

This document shows the steps used to prepare and run ScanFlow with Docker Compose. Screenshots are included to show the expected terminal output.

## Step 1 - Verify Docker Compose

Run the following command to confirm that Docker Compose is installed and available:

```bash
docker compose version
```

A working installation prints the installed Docker Compose version.

![Docker Compose version output](docs/images/project-steps/step-1-docker-compose-version.png)

## Step 2 - Clean Docker Workspace

Check the Docker workspace before building the project:

```bash
docker ps -a
docker image ls
```

The existing containers and images were cleared to provide a clean starting point for the project build. Docker volumes were not removed, so stored database data could be preserved.

### Terminal output

![Empty Docker container and image lists](docs/images/project-steps/step-2-clean-docker-workspace.png)

### Docker Desktop containers

![Docker Desktop with no containers](docs/images/project-steps/step-2-docker-desktop-no-containers.png)

### Docker Desktop images

![Docker Desktop with no images](docs/images/project-steps/step-2-docker-desktop-no-images.png)
