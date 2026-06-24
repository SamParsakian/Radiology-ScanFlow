# ScanFlow Kubernetes Project Steps

These steps continue from DOCKER_COMPOSE_STEPS.md, after ScanFlow's three services were already running with Docker Compose on one machine. Here, the same application is moved onto a small Kubernetes cluster across three VPS. Screenshots from the terminal, browser, and Hetzner Console are included to show the result of each step.

## Step 1 - Kubernetes Cluster Setup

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

## Step 2 - Deploying ScanFlow to Kubernetes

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

Both repositories show up on Docker Hub afterward, marked Public. This matters for the cluster: a Public repository can be pulled by any node without registry credentials, so no `imagePullSecrets` are needed in the Kubernetes manifests written further down.

![scanflow-frontend and scanflow-backend repositories listed on Docker Hub, both Public](docs/images/project-steps/step-10-dockerhub-repositories.png)

### Getting the manifests onto the cluster

Four manifest files were written in `scanflow/k8s/`: a `Namespace`, a `Deployment` and `Service` for each of `db`, `backend`, and `frontend`, and a `PersistentVolume`/`PersistentVolumeClaim` for MongoDB's data. `kubectl` only runs on `k8s-cp1`, since that is where the cluster's admin config was set up back in Step 1, so the manifests had to get onto that node first.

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

The Hetzner firewall set up back in Step 1 only allowed SSH (22) and the Kubernetes API (6443) in from one known address. Nothing in the NodePort range (30000–32767) was ever opened, so the request never reached the node at all — it was blocked before that.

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

### Making uploaded images persist

While testing the worklist, uploading an image only ever created a temporary preview in the browser. Nothing was actually sent to the backend, so the server kept saving a fixed stock image based on the case's modality, and the uploaded picture disappeared on refresh.

The fix sends the picture itself to the backend as a base64 string, and the backend saves it on the case instead of the stock image:

```js
// backend/routes/imagingCases.js
const isUploadedImage =
  typeof req.body.image === "string" && req.body.image.startsWith("data:image/");
// ...
image: isUploadedImage ? req.body.image : fallbackImages[modality],
```

The frontend reads the selected file with `FileReader.readAsDataURL` instead of `URL.createObjectURL`, so the same data shown as the preview is also what gets saved. No new storage was needed for this — the image lives in the same MongoDB document field as before, so it persists the same way on both Docker Compose and the Kubernetes cluster. The only other change was raising the backend's JSON body size limit from Express's 100kb default to 8mb, since a photo encoded as base64 no longer fits in 100kb.

## Step 3 - Visualizing the Cluster with Lens

Up to this point, all interaction with the cluster happened through `kubectl` from an SSH session on `k8s-cp1`, since that is the only node with a configured kubeconfig. Lens, a desktop Kubernetes IDE, was installed locally to get a visual view of the same cluster instead of reading raw `kubectl` output over SSH.

### Getting the kubeconfig off the cluster

Lens needs a kubeconfig file to connect to a cluster. The cluster's admin kubeconfig already exists on `k8s-cp1`, created during the original `kubeadm init` in Step 1:

```bash
ls -la ~/.kube/config
```

![Confirming the admin kubeconfig file exists on k8s-cp1](docs/images/project-steps/step-11-kubeconfig-listing.png)

This file carries full administrator credentials for the cluster, not just a connection address, so it is treated like any other secret in this project: it stays out of the Git repository entirely, copied only to `~/.kube/` on the Mac, never into a folder tracked by this repo.

The file was copied down with `scp`, into its own filename so it would not collide with any other kubeconfig on the Mac.

### Reaching the cluster from the Mac

The copied kubeconfig pointed at the cluster's private address, `https://10.0.0.4:6443`, which the Mac has no route to — only the cluster's own private network can reach it directly. Reissuing the certificate for the public IP, or opening the API server further on the firewall, would have worked too, but both add more to the cluster than this needed. Instead, an SSH tunnel forwards a local port on the Mac to port 6443 on `k8s-cp1`, with the kubeconfig pointed at that local port:

```bash
sed -i '' 's#https://10.0.0.4:6443#https://127.0.0.1:6443#' ~/.kube/scanflow-demo-k8s.config
ssh -L 6443:localhost:6443 root@<k8s-cp1 public IP> -N
```

A plain request through the tunnel, skipping certificate checks, confirmed it reached the real API server:

```bash
curl -sk https://127.0.0.1:6443/version
```

![The Kubernetes API server responding through the SSH tunnel, confirming it is reachable from the Mac](docs/images/project-steps/step-11-tunnel-version-check.png)

Lens does not skip certificate checks the way that `curl -k` did, and it rejected `127.0.0.1` outright. Checking the certificate the API server actually presents explained why:

```bash
openssl s_client -connect 127.0.0.1:6443 -servername 127.0.0.1 </dev/null 2>/dev/null | openssl x509 -noout -text | grep -A2 "Subject Alternative Name"
```

```
Subject Alternative Name:
    DNS:k8s-cp1, DNS:kubernetes, DNS:kubernetes.default, DNS:kubernetes.default.svc,
    DNS:kubernetes.default.svc.cluster.local, IP Address:10.96.0.1, IP Address:10.0.0.4
```

`127.0.0.1` and `localhost` are not on that list, despite being common `kubeadm` defaults — this cluster's certificate only trusts `k8s-cp1` as a name. Rather than reissuing the certificate or turning verification off, `/etc/hosts` on the Mac was used to point that trusted name at the tunnel instead:

```bash
sudo sh -c 'echo "127.0.0.1 k8s-cp1" >> /etc/hosts'
sed -i '' -E 's#server: https://[^:]+:6443#server: https://k8s-cp1:6443#' ~/.kube/scanflow-demo-k8s.config
```

A request to that name, with full certificate verification this time instead of `-k`, succeeded:

```bash
curl -s --cacert <(awk '/certificate-authority-data/{print $2}' ~/.kube/scanflow-demo-k8s.config | base64 -d) https://k8s-cp1:6443/version
```

Lens watches the kubeconfig file for changes, so it picked up the fix automatically and connected — shown here next to Lens's own built-in sample cluster, `demo-k8s`:

![Lens connected to the real cluster, kubernetes-admin@kubernetes, listed alongside Lens's own built-in sample cluster](docs/images/project-steps/step-11-lens-connected.png)

### Browsing ScanFlow's pods

With the cluster connected, `Workloads → Pods`, filtered to the `scanflow` namespace, shows the same three pods from Step 2 — `db`, `backend`, and `frontend` — each `Running`, with their node, restart count, and age, the same information `kubectl get pods -n scanflow` would show, browsable instead of typed:

![The scanflow namespace's three pods (db, backend, frontend) shown Running in Lens, with their node and age](docs/images/project-steps/step-11-lens-pods-running.png)

### Streaming the backend's logs

`DOCKER_COMPOSE_STEPS.md` Step 5 read container logs with `docker compose logs`. The same underlying idea — a container writing its logs, something else reading them — works the same way through Lens: clicking the `backend` pod and opening its Logs tab streams the same startup sequence live, with no command to type:

![Lens streaming the backend pod's logs, showing migrate-mongo running and the server connecting to MongoDB](docs/images/project-steps/step-11-lens-backend-logs.png)

The output is the familiar one from every other step that has touched the backend: `wait-for` waits for MongoDB, `migrate-mongo up` runs, then `nodemon` starts the server and it connects to `mongodb://db/scanflow`.

### Services, not just Pods

`Network → Services` shows the cluster-side counterpart to the manifests written in Step 2 — `backend` and `frontend` as `NodePort`, `db` as a plain `ClusterIP`, each with the virtual IP Kubernetes assigned it:

![The scanflow namespace's three Services, showing db as ClusterIP and backend/frontend as NodePort, each with its ClusterIP and ports](docs/images/project-steps/step-11-lens-services.png)

The `ClusterIP` column (`10.10x.x.x`) is a cluster-internal-only address, the same category as the private node IPs used elsewhere in this document — it means nothing outside the cluster's own network and needs no redaction.

### Scaling a Deployment from Lens

Everything up to this point used Lens only to look at the cluster. Lens can also change it, the same as `kubectl apply` or `kubectl scale` would — `Workloads → Deployments → backend` opens a detail page showing the current state, `2 desired, 2 updated, 2 total, 2 available`:

![The backend Deployment's detail page in Lens, showing 2 desired/total/available replicas before any change](docs/images/project-steps/step-14-lens-backend-before-scale.png)

The pencil icon on that page opens the Deployment's YAML directly inside Lens. Editing `spec.replicas` from `2` to `3` and saving applies the change immediately — no separate "Save" plus "Apply" step, saving the editor *is* the apply:

![Editing backend's replicas from 2 to 3 directly in Lens's built-in YAML editor; the Deployments list already shows 3/3 the moment it was saved](docs/images/project-steps/step-14-lens-backend-scaled-to-3.png)

The `status:` fields visible in that same YAML (`replicas`, `updatedReplicas`, `availableReplicas`, and so on) are not something to edit — they're Kubernetes reporting what's actually running, only `spec.replicas` is the desired-state value Lens (or `kubectl`) is meant to change.

Scaling back down to 2 the same way shows the reverse in progress — one pod `Terminating` while the other two stay `Running`, settling back to the steady state used for the rest of this document:

![Scaling back down to 2: one backend pod Terminating while two others remain Running](docs/images/project-steps/step-14-lens-backend-scaled-back-to-2.png)

### Draining a node from Lens

Nodes can be acted on the same way. Right-clicking a node under `Nodes` offers Cordon, Drain, Edit, and Delete:

![Right-click context menu on a node in Lens, showing Show Details, Summarize, Shell, Cordon, Drain, Edit, and Delete](docs/images/project-steps/step-14-lens-node-context-menu.png)

These options are not equally safe. Delete was clicked by mistake instead of Drain on `k8s-worker1` while preparing this section — Delete has no confirmation dialog, and it removes the Node object from the cluster immediately. Nothing on the actual VPS was affected by this: `kubelet` and `containerd` kept running there the whole time, and ScanFlow had no downtime, since its pods were simply rescheduled onto `k8s-worker2`. The node itself did not come back on its own, though — `kubelet`'s normal loop only *updates* an existing Node object, it does not recreate one that has been deleted — so `systemctl restart kubelet` on the VPS itself was needed to make it re-register. Worth remembering: Delete is a sharper tool than Drain, and Lens does not ask "are you sure" before running it.

Drain, by contrast, confirms first:

![Lens's confirmation dialog before draining a node: "Are you sure you want to drain k8s-worker2?"](docs/images/project-steps/step-14-lens-drain-confirm-dialog.png)

Lens also includes a built-in terminal panel that shows the real command behind a UI action — confirming this dialog ran the same `kubectl drain` used manually earlier in Step 5, just with a `--force` flag Lens adds by default (not strictly needed here, since every ScanFlow pod is managed by a ReplicaSet, but harmless):

![Lens's built-in terminal showing the actual kubectl drain command it ran, with the eviction output](docs/images/project-steps/step-14-lens-drain-terminal-command.png)

The result matches draining from the terminal directly: every ScanFlow pod that was on `k8s-worker2` is now `Running` on `k8s-worker1` instead:

![The scanflow namespace's pods after the Lens-driven drain, all rescheduled onto k8s-worker1](docs/images/project-steps/step-14-lens-pods-after-drain.png)

## Step 4 - Demonstrating Self-Healing

Everything so far has run a single replica of each ScanFlow Deployment, mirroring Docker Compose's one-container-per-service setup. To show a difference Compose doesn't have, `backend` was scaled to two replicas:

```yaml
spec:
  replicas: 2
```

```bash
kubectl apply -f k8s/backend.yaml
kubectl get pods -n scanflow -o wide
```

The two `backend` pods landed on two different worker nodes, since nothing pins them to a specific one the way `db`'s PersistentVolume pins it to `k8s-cp1`:

```
backend-7b4b67d7d4-b6mjn   1/1   Running   ...   k8s-worker2
backend-7b4b67d7d4-dfgd2   1/1   Running   ...   k8s-worker1
```

A pod was deleted directly, the same as if it had crashed or its node had gone down:

```bash
kubectl delete pod backend-7b4b67d7d4-b6mjn -n scanflow
```

Kubernetes replaced it on its own, with no restart command needed, to keep the Deployment at its desired count of two. The same thing was repeated on the second original pod, with the same result both times — a new pod, with a new random name, appears within seconds and the count returns to two:

![Deleting both original backend pods in turn; Kubernetes recreates a replacement each time, ending back at two Running pods on two different worker nodes](docs/images/project-steps/step-12-backend-pod-self-healing.png)

The exact pod name suffixes here (`b6mjn`, `dfgd2`, `q8nt5`, `6xpr8`) are random and will be different every time this is repeated — what matters is the pattern: delete a pod, and the Deployment's controller notices the count dropped below two and starts a replacement immediately, without anyone telling it to. `db` was deliberately left at one replica, since MongoDB can't be scaled this same way without turning it into a StatefulSet with its own replication setup — a `Deployment` with `replicas: 2` only works cleanly for stateless services like `backend` and `frontend`.

## Step 5 - Simulating a Node Failure

Step 4 removed a single pod. This step removes an entire node instead, which is closer to what actually happens if a server goes down or needs maintenance. Before draining, `k8s-worker1` held two of ScanFlow's pods — one `backend` replica and the only `frontend` pod:

```bash
kubectl get pods -n scanflow -o wide
kubectl get nodes
```

```bash
kubectl drain k8s-worker1 --ignore-daemonsets --delete-emptydir-data
```

`--ignore-daemonsets` is required since Calico runs a DaemonSet pod on every node, and `drain` refuses to proceed otherwise — daemonset pods are meant to run on every node and aren't evicted the same way. `drain` first marks the node unschedulable (`cordoned`), then evicts every other pod on it, the same as a real maintenance drain before a reboot or decommission:

![Draining k8s-worker1: the node is cordoned, its frontend and backend pods are evicted, and both reappear Running on k8s-worker2 within about a minute](docs/images/project-steps/step-13-worker1-drain-reschedule.png)

Both evicted pods came back `Running` on `k8s-worker2` — the only node left able to take them, since `k8s-cp1` is excluded by its control-plane taint and `k8s-worker1` by the drain itself. `db` was untouched throughout, since it lives on `k8s-cp1`, not `k8s-worker1`.

Once the demonstration is done, the node is returned to normal:

```bash
kubectl uncordon k8s-worker1
```

This only restores `k8s-worker1` as a valid target for *future* scheduling decisions — Kubernetes does not automatically move the already-rescheduled pods back to it, since they are already running and healthy where they are. After uncordoning, all four ScanFlow pods stayed exactly where they were, on `k8s-worker2`, confirming that.

To see the same thing happen in the other direction, the drain was repeated on `k8s-worker2` instead:

```bash
kubectl drain k8s-worker2 --ignore-daemonsets --delete-emptydir-data
kubectl get pods -n scanflow -o wide
```

Same result, mirrored: both `backend` replicas and the `frontend` pod were evicted from `k8s-worker2`, and all three came back `Running` on `k8s-worker1` within about a minute — the only place left for them, since `k8s-cp1` still carries its control-plane taint:

![Draining k8s-worker2 the same way: both backend replicas and frontend evicted, all three rescheduled and Running on k8s-worker1](docs/images/project-steps/step-13-worker2-drain-reschedule.png)

`k8s-worker2` was uncordoned afterward the same way, to leave the cluster ready for either direction of this demonstration.
