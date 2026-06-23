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

![Installing the ScanFlow frontend dependencies](docs/images/project-steps/step-6-install-frontend-dependencies.png)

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

This is the point of Step 6: source code changes made on the host reach the running containers right away, and for the backend, `nodemon` restarts the process automatically to pick them up.

## Step 7 - Database Migrations

ScanFlow already sets up its database automatically each time the backend container starts. This step looks at how that works.

### How the backend starts

In `docker-compose.yml`, the backend service overrides its normal start command:

```yaml
backend:
  command: ./docker-entrypoint.sh
```

That script, `backend/docker-entrypoint.sh`, runs three things in order:

```sh
echo "Waiting for MongoDB to start..."
./wait-for db:27017

echo "Migrating the databse..."
npm run db:up

echo "Starting the server..."
npm start
```

`wait-for` checks that MongoDB is actually accepting connections on port 27017 before anything else runs. This matters because the backend container can start faster than MongoDB is ready, and trying to connect too soon would fail. Once MongoDB is reachable, `npm run db:up` applies any pending database migrations, and only after that does the server start.

The `db:up` script is defined in `backend/package.json`:

```json
"db:up": "migrate-mongo up"
```

`migrate-mongo` is configured in `backend/migrate-mongo-config.js`, which points it at the `scanflow` database and the `backend/migrations` folder.

These three steps could have been written directly on the `command:` line in `docker-compose.yml`, chained with `&&`, something like `./wait-for db:27017 && npm run db:up && npm start`. That works, but it makes the line long and harder to read, especially once `echo` messages are added to show progress. Putting the steps in `docker-entrypoint.sh` instead keeps `docker-compose.yml` short and keeps the startup logic in one readable file.

### Checking migration status

The containers were started in detached mode this time, since the next commands use `exec` rather than watching attached logs:

```bash
docker compose up -d
```

With the containers running, the current migration status was checked:

```bash
docker compose exec backend npx migrate-mongo status
```

The single existing migration, `20260621000000-populate-scanflow-cases.js`, showed as already applied, with the timestamp of when it ran:

![migrate-mongo status showing the existing migration as applied](docs/images/project-steps/step-7-migrate-mongo-status.png)

`migrate-mongo` keeps a record of applied migrations in a `changelog` collection inside the database. Because this migration is already recorded there, running `db:up` again would not insert the same cases a second time. This is what keeps repeated container restarts safe: the entrypoint script can run the migration command every time without duplicating data.

### Reversing and reapplying the migration

To confirm the migration is reversible, its `down` function was run:

```bash
docker compose exec backend npx migrate-mongo down
```

```js
async down(db) {
  await db.collection("imagingcases").deleteMany({
    caseId: { $in: cases.map((imagingCase) => imagingCase.caseId) },
  });
}
```

This removed only the five seeded cases, matched by their `caseId` values. The Shoulder X-ray case added earlier through the application was not affected, since its `caseId` is not part of that list.

![migrate-mongo down removing the seeded cases](docs/images/project-steps/step-7-migrate-mongo-down.png)

The migration was then reapplied:

```bash
docker compose exec backend npx migrate-mongo up
```

The five seeded cases were inserted again, bringing the worklist back to its normal state.

![migrate-mongo up reapplying the seeded cases](docs/images/project-steps/step-7-migrate-mongo-up.png)

### Backing up the current cases

Before testing what happens with a completely fresh database, the current case list was checked through the API:

```bash
curl http://localhost:3001/api/cases
```

This included the five seeded cases and the Shoulder X-ray case that had been added earlier through the application directly:

- `caseId: XR-2026-44356`
- modality XR, priority Routine, status Scheduled
- site Orthopedic Clinic
- note: "Right shoulder pain after sports injury"

![Current case list backed up before resetting the database](docs/images/project-steps/step-7-backup-cases-before-reset.png)

The Shoulder X-ray case is not part of the migration, so a fresh database would not include it. This record allows it to be added back afterward.

### Resetting to a fresh database

To see what a brand new database looks like, the stack was brought down along with its volume:

```bash
docker compose down -v
```

The `-v` flag removes the named volume together with the containers and network. This deletes all current MongoDB data, which is why the case list was backed up first.

![docker compose down -v removing containers, network, and the named volume](docs/images/project-steps/step-7-compose-down-with-volume.png)

The stack was then started again:

```bash
docker compose up -d
```

A new `scanflow_default` network and a new, empty `scanflow_scanflow` volume were created along with the containers:

![docker compose up -d creating a new network, volume, and containers](docs/images/project-steps/step-7-fresh-volume-created.png)

The case list was checked again:

```bash
curl http://localhost:3001/api/cases
```

The fresh database contained only the five cases from the migration, each with a new `_id` value. The Shoulder X-ray case was gone, since it had only existed in the previous volume and was never part of the migration.

![Fresh database containing only the five migrated cases](docs/images/project-steps/step-7-fresh-database-cases.png)

This shows how `docker-entrypoint.sh` behaves on a brand new database: `wait-for` waits for MongoDB, `migrate-mongo up` sets up the expected cases, and only then does the server start. A case added directly through the application, outside of a migration, does not survive a volume reset.

### Restoring the case added outside the migration

Since the Shoulder X-ray case was added through the application rather than through a migration, it had to be added back the same way, using the details recorded in the backup:

![Adding the Shoulder X-ray case back through the worklist form](docs/images/project-steps/step-7-restore-shoulder-case-form.png)

![Worklist showing all six cases after restoring the Shoulder X-ray case](docs/images/project-steps/step-7-worklist-restored.png)

The database now matches its state from before the reset. This is the difference between data that comes from a migration, which is rebuilt automatically on a fresh database, and data added by hand through the application, which only exists in the volume and is lost if that volume is removed.

## Step 8 - Running Tests

ScanFlow already has a small test suite: two backend tests covering the cases API, and frontend tests covering rendering, adding, and deleting a case. This step runs that suite inside the containers.

`App.jsx` rolls back the worklist and shows an error when an add or delete request fails, but none of the existing tests covered that part. A test for the failed delete case was added to `frontend/src/components/App.test.js`, next to the rendering, adding, and deleting tests that were already there.

### Run the backend tests

```bash
docker compose exec backend npm test -- --watchAll=false
```

Without `--watchAll=false`, the backend's `test` script stays in Jest's watch mode and never exits on its own. Both backend tests passed:

![Backend tests passing inside the container](docs/images/project-steps/step-8-backend-tests-passing.png)

### Run the frontend tests

```bash
docker compose exec frontend npm test -- --watchAll=false
```

All four frontend tests passed, including the new one for the delete-failure rollback:

![Frontend tests passing inside the container, including the new rollback test](docs/images/project-steps/step-8-frontend-tests-passing.png)

These commands run against the same `node_modules` already installed inside each container.

Instead of `exec`, two new services could be added to `docker-compose.yml` just for running tests. This was not done here, to keep the project at three services, but here is what that would look like:

```yaml
backend-tests:
  build: ./backend
  depends_on:
    - db
  environment:
    DB_URL: mongodb://db/scanflow
  command: npm test -- --watchAll=false
  volumes:
    - ./backend:/app

frontend-tests:
  build: ./frontend
  command: npm test -- --watchAll=false
  volumes:
    - ./frontend:/app
```

Two things worth knowing about this setup:

- These two services would just run the tests once and stop, unlike `frontend`, `backend`, and `db`, which keep running. So they should be started on their own with `docker compose run --rm backend-tests`, not with `docker compose up`. Otherwise, the tests would run every single time the project starts.
- `backend-tests` uses the same `DB_URL` as the real backend, so it would run against the same `scanflow` database the app actually uses. To keep test data separate from real app data, it would be safer to point it to a different database name, like `mongodb://db/scanflow_test`.

Both `frontend` and `backend` already run in watch mode by default (`jest --watchAll` and `react-scripts test`). Since the source folders are bind-mounted, running the tests without `--watchAll=false` would make them re-run on their own whenever a file is saved, the same way `nodemon` restarts the backend after a code change.

## Step 9 - Kubernetes Cluster Setup

ScanFlow has only run on a single machine so far, through Docker Compose. This step moves away from that and builds a small Kubernetes cluster on three separate VPS, using kubeadm. The cluster has one control-plane node and two worker nodes, instead of a high-availability control plane spread across all three, to keep the setup closer to a normal small cluster rather than a production-grade one. kubeadm was used instead of a lighter tool like k3s, to go through the same setup steps a real cluster would need.

No ScanFlow manifests are deployed in this step. The goal here is just a working, idle cluster with three Ready nodes. Deploying ScanFlow onto it is a separate step on its own.

### Setting up the VPS

Three servers were created on Hetzner Cloud, named `k8s-cp1`, `k8s-worker1`, and `k8s-worker2`. Each one is a CX23 (2 vCPU, 4GB RAM, 40GB disk) running Ubuntu 24.04 LTS.

![Hetzner Cloud project created for the cluster](docs/images/project-steps/step-9-hetzner-project-create.png)

A private network was created so the three servers can reach each other directly instead of going over the public internet for cluster traffic:

![Creating a Hetzner private network for the cluster nodes](docs/images/project-steps/step-9-hetzner-network-create.png)

A firewall was added as well, allowing SSH and the Kubernetes API port only from one known address, with outbound traffic left open so the nodes can still download packages and container images:

![Firewall created and attached to the cluster nodes](docs/images/project-steps/step-9-hetzner-firewall-list.png)

Once the three servers were running, each had both a public and a private address. The public IP column is blacked out below, since those addresses belonged to servers that get removed once this step is recorded:

![Three servers created, public IP column hidden](docs/images/project-steps/step-9-hetzner-servers-list.png)

### Logging in and preparing each node

SSH was used to connect to each server as root, one terminal tab per node:

```bash
ssh root@<server-public-ip>
```

![First SSH connection to k8s-cp1, public IP and address lines hidden](docs/images/project-steps/step-9-ssh-login-cp1.png)

The same preparation was repeated on all three nodes. Swap was turned off, and the `overlay` and `br_netfilter` kernel modules were loaded, since kubeadm refuses to start otherwise:

```bash
sudo swapoff -a
sudo sed -i '/ swap / s/^/#/' /etc/fstab

cat <<EOF | sudo tee /etc/modules-load.d/k8s.conf
overlay
br_netfilter
EOF
sudo modprobe overlay
sudo modprobe br_netfilter
```

```bash
lsmod | grep -E 'overlay|br_netfilter'
```

![Kernel modules confirmed loaded with lsmod](docs/images/project-steps/step-9-modules-loaded.png)

A few sysctl values are also required, so pod traffic gets routed correctly between nodes:

```bash
cat <<EOF | sudo tee /etc/sysctl.d/k8s.conf
net.bridge.bridge-nf-call-iptables  = 1
net.bridge.bridge-nf-call-ip6tables = 1
net.ipv4.ip_forward                 = 1
EOF
sudo sysctl --system
```

```bash
sysctl net.bridge.bridge-nf-call-iptables net.bridge.bridge-nf-call-ip6tables net.ipv4.ip_forward
```

![sysctl values applied on the node](docs/images/project-steps/step-9-sysctl-applied.png)

`containerd` was installed as the container runtime, and switched to the systemd cgroup driver so it matches kubelet:

```bash
sudo apt-get update
sudo apt-get install -y containerd
sudo mkdir -p /etc/containerd
containerd config default | sudo tee /etc/containerd/config.toml
sudo sed -i 's/SystemdCgroup = false/SystemdCgroup = true/' /etc/containerd/config.toml
sudo systemctl restart containerd
sudo systemctl enable containerd
```

```bash
sudo systemctl status containerd --no-pager
```

![containerd running on the node](docs/images/project-steps/step-9-containerd-active.png)

`kubeadm`, `kubelet`, and `kubectl` were installed from the official Kubernetes package repository, then held at their installed version so a routine `apt upgrade` cannot change them later:

```bash
sudo apt-get install -y apt-transport-https ca-certificates curl gpg
curl -fsSL https://pkgs.k8s.io/core:/stable:/v1.36/deb/Release.key \
  | sudo gpg --dearmor -o /etc/apt/keyrings/kubernetes-apt-keyring.gpg
echo 'deb [signed-by=/etc/apt/keyrings/kubernetes-apt-keyring.gpg] https://pkgs.k8s.io/core:/stable:/v1.36/deb/ /' \
  | sudo tee /etc/apt/sources.list.d/kubernetes.list
sudo apt-get update
sudo apt-get install -y kubelet kubeadm kubectl
sudo apt-mark hold kubelet kubeadm kubectl
```

```bash
kubeadm version
kubelet --version
```

Kubernetes v1.36.2 was installed, the current stable release at the time:

![kubeadm and kubectl version confirmed as v1.36.2](docs/images/project-steps/step-9-kubeadm-version.png)

The same commands were repeated on `k8s-worker1` and `k8s-worker2`:

![Node preparation repeated on a worker node](docs/images/project-steps/step-9-worker-node-prep-repeated.png)

### Starting the control plane

`kubeadm init` was run on `k8s-cp1` only, using the node's private network address so the cluster talks over the private network instead of the public internet:

```bash
sudo kubeadm init \
  --apiserver-advertise-address=10.0.0.4 \
  --pod-network-cidr=192.168.0.0/16
```

![kubeadm init generating certificates and starting the control plane](docs/images/project-steps/step-9-kubeadm-init-start.png)

At the end, kubeadm printed a join command for the worker nodes, made up of a token and a certificate hash that let new nodes join the cluster securely. Both are blacked out below, since that token would let anyone with it join this cluster, and it would otherwise stay sitting in this file long after the token itself expires:

![kubeadm init join command, token and certificate hash hidden](docs/images/project-steps/step-9-kubeadm-init-join-command.png)

kubectl was then set up for the regular user on `k8s-cp1`:

```bash
mkdir -p $HOME/.kube
sudo cp -i /etc/kubernetes/admin.conf $HOME/.kube/config
sudo chown $(id -u):$(id -g) $HOME/.kube/config
```

```bash
kubectl get nodes
```

At this point the control-plane node showed up, but stayed `NotReady`, since no pod network had been installed yet:

![k8s-cp1 showing NotReady before a pod network is installed](docs/images/project-steps/step-9-nodes-notready-before-cni.png)

### Installing a pod network

A cluster needs a CNI plugin before pods can reach each other across nodes. Calico was installed for this:

```bash
kubectl create -f https://raw.githubusercontent.com/projectcalico/calico/v3.28.0/manifests/tigera-operator.yaml
kubectl create -f https://raw.githubusercontent.com/projectcalico/calico/v3.28.0/manifests/custom-resources.yaml
```

```bash
kubectl get pods -n calico-system
```

Calico's pods took a short while to start:

![Calico pods starting up, some still Pending](docs/images/project-steps/step-9-calico-pods-pending.png)

and were Running shortly after:

![All Calico pods Running](docs/images/project-steps/step-9-calico-pods-running.png)

```bash
kubectl get nodes
```

With the pod network in place, the control-plane node turned `Ready`:

![k8s-cp1 Ready after Calico finished starting](docs/images/project-steps/step-9-nodes-ready-after-cni.png)

### Joining the worker nodes

The join command printed by `kubeadm init` was run as root on both `k8s-worker1` and `k8s-worker2`:

```bash
sudo kubeadm join 10.0.0.4:6443 --token <token> \
  --discovery-token-ca-cert-hash sha256:<hash>
```

Both nodes joined without any errors.

```bash
kubectl get nodes -o wide
```

All three nodes showed up `Ready`, but the `INTERNAL-IP` column was wrong: each node had picked its public address instead of its private one.

![All three nodes Ready, but INTERNAL-IP showing public addresses](docs/images/project-steps/step-9-nodes-internal-ip-bug.png)

### Fixing the node IP

kubelet picks the first address it finds on a machine by default, which on these servers was the public one, not the private network address used when the cluster was created. Each node was told which address to use through a kubelet override file:

```bash
echo 'KUBELET_EXTRA_ARGS=--node-ip=10.0.0.4' | sudo tee /etc/default/kubelet   # on k8s-cp1
echo 'KUBELET_EXTRA_ARGS=--node-ip=10.0.0.3' | sudo tee /etc/default/kubelet   # on k8s-worker1
echo 'KUBELET_EXTRA_ARGS=--node-ip=10.0.0.2' | sudo tee /etc/default/kubelet   # on k8s-worker2

sudo systemctl daemon-reload
sudo systemctl restart kubelet
```

```bash
kubectl get nodes -o wide
```

After restarting kubelet on each node, this showed every node's private network address instead:

![All three nodes showing their private network address after the kubelet fix](docs/images/project-steps/step-9-nodes-private-ip-fixed.png)

### Checking the cluster is ready

A last check went through every namespace to make sure nothing was left half-started:

```bash
kubectl get pods -A
```

![Every system pod Running across kube-system, calico-system, calico-apiserver, and tigera-operator](docs/images/project-steps/step-9-final-pods-all-running.png)

The cluster now has three Ready nodes — one control-plane and two workers — with Calico providing pod networking, and is sitting idle. Deploying ScanFlow onto it, including how MongoDB will get persistent storage, is the next step.

## Step 10 - Deploying ScanFlow to Kubernetes

With the cluster ready, this step gets ScanFlow actually running on it: frontend, backend, and MongoDB, each as its own Kubernetes Deployment and Service, the same three pieces `docker-compose.yml` already describes, just expressed for a cluster instead of one machine.

### Building and pushing the images

The cluster nodes have no access to the Docker images built locally on a Mac, so the `scanflow-backend` and `scanflow-frontend` images needed to go somewhere the cluster can pull them from. Docker Hub was used for this.

The Mac building these images uses Apple Silicon (arm64), but the cluster nodes are x86_64, so the images were built specifically for `linux/amd64` using `docker buildx`, and pushed straight to Docker Hub in the same command:

```bash
cd scanflow
docker buildx build --platform linux/amd64 -t samkian0007/scanflow-backend:latest ./backend --push
```

![Backend image built for linux/amd64 and pushed to Docker Hub](docs/images/project-steps/step-10-backend-build-push.png)

The same was done for the frontend image, from the same directory:

```bash
docker buildx build --platform linux/amd64 -t samkian0007/scanflow-frontend:latest ./frontend --push
```

![Frontend image built for linux/amd64 and pushed to Docker Hub](docs/images/project-steps/step-10-frontend-build-push.png)

### Getting the manifests onto the cluster

Four manifest files were written in `scanflow/k8s/`: a `Namespace`, a `Deployment` and `Service` for each of `db`, `backend`, and `frontend`, and a `PersistentVolume`/`PersistentVolumeClaim` for MongoDB's data. `kubectl` only runs on `k8s-cp1`, since that is where the cluster's admin config was set up back in Step 9, so the manifests had to get onto that node first.

A directory was created on `k8s-cp1` to hold MongoDB's data on disk:

```bash
mkdir -p /mnt/scanflow-mongo-data
```

Then, from the Mac, the whole `k8s/` folder was copied over with `scp`:

```bash
scp -r k8s root@<k8s-cp1-public-ip>:~/
```

![Kubernetes manifests copied from the Mac to k8s-cp1 with scp](docs/images/project-steps/step-10-manifests-scp.png)

### Applying the manifests

With the files on `k8s-cp1`, `kubectl apply` was run against each one:

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/db.yaml
kubectl apply -f k8s/backend.yaml
kubectl apply -f k8s/frontend.yaml
```

![All eight resources created: namespace, PV, PVC, and a Deployment plus Service for each of db, backend, and frontend](docs/images/project-steps/step-10-kubectl-apply.png)

A check on the pods showed `backend` and `frontend` already `Running`, but `db` stuck at `0/1 Pending`:

```bash
kubectl get pods -n scanflow
```

![backend and frontend Running, db stuck Pending](docs/images/project-steps/step-10-pods-db-pending.png)

```bash
kubectl describe pod -n scanflow -l app=db
```

The `Events` section explained why: `k8s-cp1` is the only node matching `db`'s `nodeSelector`, but kubeadm taints the control-plane node by default so ordinary pods cannot schedule there. The other two nodes were never candidates in the first place, since they don't match the selector:

![kubectl describe pod showing FailedScheduling: untolerated taint and node affinity mismatch, terminal tab bar hidden](docs/images/project-steps/step-10-db-describe-pending.png)

A toleration for that taint was added to the `db` Deployment in `db.yaml`:

```yaml
tolerations:
  - key: node-role.kubernetes.io/control-plane
    operator: Exists
    effect: NoSchedule
```

The updated file was copied back to `k8s-cp1` and re-applied:

```bash
scp k8s/db.yaml root@<k8s-cp1-public-ip>:~/k8s/db.yaml
kubectl apply -f k8s/db.yaml
```

`deployment.apps/db configured` confirmed the toleration took effect; the `PersistentVolume`, `PersistentVolumeClaim`, and `Service` were untouched since nothing about them had changed:

![kubectl apply showing the db Deployment updated with the new toleration](docs/images/project-steps/step-10-db-apply-fixed.png)

```bash
kubectl get pods -n scanflow
```

This time all three pods showed `Running`:

![backend, db, and frontend all Running in the scanflow namespace](docs/images/project-steps/step-10-pods-all-running.png)

### Checking the Services

```bash
kubectl get svc -n scanflow
```

`backend` and `frontend` showed up as `NodePort` services, exposed on `30081` and `30080` on every node, exactly as set in their manifests. `db` stayed a plain `ClusterIP`, since MongoDB only needs to be reachable from inside the cluster, never from a browser:

![backend and frontend as NodePort services on 30081 and 30080, db as ClusterIP](docs/images/project-steps/step-10-services-nodeport.png)

### A firewall surprise

Opening `http://<any-node-public-ip>:30080` in a browser did not load the worklist — the connection just timed out:

![Browser showing ERR_CONNECTION_TIMED_OUT on port 30080, public IP hidden](docs/images/project-steps/step-10-nodeport-connection-timeout.png)

The Hetzner firewall set up back in Step 9 only allowed SSH (22) and the Kubernetes API (6443) in from one known address. Nothing in the NodePort range (30000–32767) was ever opened, so the request never reached the node at all — it was blocked before that.

Two inbound rules were added to `k8s-firewall`, for TCP `30080` and TCP `30081`, from the same known address already used for the other two rules. The source IP is blacked out below, since it is the actual address this was managed from, not a disposable VPS address:

![Firewall showing four inbound rules: 22, 6443, 30080, and 30081, source address hidden](docs/images/project-steps/step-10-firewall-nodeport-rules.png)

### A second problem: an empty worklist

With the firewall fixed, `http://<any-node-public-ip>:30080` loaded the ScanFlow page itself, but the worklist showed `0 active demo cases` instead of the five seeded by the migration:

![ScanFlow worklist loading, but showing 0 active demo cases](docs/images/project-steps/step-10-worklist-empty.png)

`http://<any-node-public-ip>:30081/api/cases` was checked directly, and it just hung with no response. The backend's own logs explained why:

```bash
kubectl logs deployment/backend -n scanflow
```

![Backend logs showing wait-for timing out, migrate-mongo failing with ECONNREFUSED, and every later query buffering and timing out](docs/images/project-steps/step-10-backend-logs-mongo-error.png)

`docker-entrypoint.sh` has no error-checking between its three steps, so when `wait-for db:27017` timed out, the script carried on anyway: `migrate-mongo up` failed with `ECONNREFUSED`, and then `npm start` still launched the server. Mongoose made one connection attempt, that attempt failed too, and it never retried — every request since had just been queuing behind a connection that was never coming.

The real cause traced back to timing: this `backend` pod was created while `db` was still stuck `Pending` from the taint issue, so its one-shot startup sequence ran before MongoDB existed at all. `docker-compose.yml`'s `depends_on` and quick container restarts normally hide this kind of race; a Kubernetes Deployment has no equivalent, since nothing tells `backend` to wait for `db` to be ready first.

Now that `db` was healthy, restarting `backend` let its entrypoint run again from a clean slate:

```bash
kubectl rollout restart deployment/backend -n scanflow
```

![kubectl rollout restart triggering a fresh backend pod](docs/images/project-steps/step-10-backend-rollout-restart.png)

```bash
kubectl get pods -n scanflow
```

A fresh `backend` pod came up `Running`, next to the already-healthy `db` and `frontend`:

![A new backend pod Running after the restart, alongside the existing db and frontend pods](docs/images/project-steps/step-10-pods-after-restart.png)

`/api/cases` was checked again, and this time it returned the five seeded cases instead of hanging:

![api/cases now returning the five migrated cases as JSON](docs/images/project-steps/step-10-api-cases-seeded.png)

Back in the browser, `http://<any-node-public-ip>:30080` now rendered the full worklist, all five cases showing as cards with their thumbnails, badges, sites, and notes:

![ScanFlow worklist fully rendering all five seeded cases, public IP hidden from the address bar](docs/images/project-steps/step-10-worklist-working.png)

ScanFlow is now running on the Kubernetes cluster: three Deployments, three Services, and a PersistentVolume for MongoDB, reachable from a browser through two NodePorts. Two real problems came up along the way — a node taint blocking MongoDB from scheduling, and a startup race between `backend` and `db` — and both were fixed the same way any of this would be fixed in practice: by reading the actual error and reacting to it, not by getting it right on the first try.
