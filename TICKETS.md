# Tickets: Operate and rebuild QuoteFinder on Local Kubernetes

You run QuoteFinder for a client. In **Part 1** you run the system the client has today. In **Part 2** you rebuild it as stateless services and compare the two designs with measurements.

**Do the tickets in order**: each one builds on the cluster state the previous one left. For each ticket, write down what you did and save the evidence it asks for. Run everything on the cluster that `setup-minikube.sh` creates. The Canvas assignment page says which tickets you need for each grade.

## What you are given

| Item | Name |
| --- | --- |
| QuoteFinder source | `QFApp/`, `QFWorker/`, `docker-compose.yml`. In ticket 1 you build your own version 1.0 images from it. |
| Release for ticket 3 | `ghcr.io/02zetdan/pa1488-qfworker:3.0` in the registry |
| API of the rebuilt system | `API.md`, for Part 2 |
| Browser page for Part 2 | `part2-page/`, already converted to the API in `API.md` (ticket 4) |
| Load generator | `ghcr.io/02zetdan/pa1488-loadgen:1.1` in the registry; example Job in `loadgen-job.yaml` |
| Measuring tools | `tools/measure.py` and `tools/requested-average.py` (see `tools/README.md`) |

The registry images are public, so the cluster pulls them without logging in. Your own images do not need a registry: build them with `docker build` and copy them into the cluster with `minikube image load <image>`. Use `imagePullPolicy: IfNotPresent` for images you load this way. The same works as a fallback if the cluster cannot reach the registry: run `docker pull <image>` on your computer, then `minikube image load <image>`.

**The client's standard for search workers** is a CPU request and limit of 250m (`requests.cpu` = `limits.cpu` = `250m`) and a memory limit of 256Mi on every container that runs searches: QFWorker in Part 1, and your search service in Part 2. Keep it in all tickets.

## About the load generator

It behaves like browser users and has two phases, set with environment variables in `loadgen-job.yaml`:
- **idle**: one search every 10 s for 5 minutes;
- **peak**: 100 users who each search, read the results for about 20 s, and search again, for 5 minutes. The users join during the first 2 minutes.

`MODE` selects the design: `socketio` for today's QuoteFinder (Part 1), `rest` for your rebuilt system, which offers the API in `API.md` (Part 2). Both modes use the same load and print the same summary.

The end of the Job's log has a summary with p50 and p95 latency and the error rate per phase. The extra row `steady` is the peak without its first 2 minutes, the ramp: it shows whether the system keeps up once all users are there, without the delay before an autoscaler reacts. Between the `CSV BEGIN` and `CSV END` lines you find every single search.

The application must have at least one text in the database first (see `README.md`). During a measurement, keep your computer plugged in and awake, with the lid open.

## Part 1: Run what the client has today

### 1. Go live

The client wants QuoteFinder on Kubernetes instead of Docker Compose.

**Done when:** you have your own Kubernetes manifests translated from the Compose file (Deployments, Services, and a PersistentVolumeClaim for MongoDB and for Redis as needed). The images are built and pushed, or loaded. The app can be reached from a browser on your host (see `README.md` for how, on your operating system). Data survives deleting the MongoDB pod.

Then measure the client's current configuration, as the baseline for ticket 6:

| Deployment | Replicas | CPU request | Memory request | Memory limit |
| --- | --- | --- | --- | --- |
| QFApp | 1 | 200m | 128Mi | 256Mi |
| QFWorker | 3 | 250m (also the limit) | 128Mi | 256Mi |
| Redis | 1 | 100m | 32Mi | 64Mi |
| MongoDB | 1 | 100m | 256Mi | 512Mi |

Run the load generator with `MODE=socketio` and the default load through `tools/measure.py`, and run `tools/requested-average.py` on the result (see `tools/README.md`).

**Evidence:** the load generator summary and the output of `tools/requested-average.py` for the baseline. Keep the run's folder: ticket 6 compares against it.

### 2. Database password leaked

MongoDB has no password at the moment, and the client has been told that a password may leak.

**Done when:** MongoDB requires authentication, the credentials come from a Secret, and you have rotated the password without visible downtime. Both services read the optional variables `MONGO_USER` and `MONGO_PASSWORD`.

- A short outage while you first turn authentication on is acceptable. The rotation itself must not cause one.
- **Hint: create the users before you turn authentication on.** Your MongoDB volume already contains data, so the `mongo` image will *not* create the user given in `MONGO_INITDB_ROOT_USERNAME` and `MONGO_INITDB_ROOT_PASSWORD`. It only does that on an empty volume. Setting the two variables still makes it start MongoDB with authentication on. Create the users first, through MongoDB's *localhost exception*: while no user exists, a client connecting from inside the MongoDB pod may create one. For example:
  ```
  kubectl exec deploy/<mongodb-deployment> -- mongosh admin --eval 'db.createUser({user: "admin", pwd: "<password>", roles: ["root"]})'
  kubectl exec deploy/<mongodb-deployment> -- mongosh -u admin -p '<password>' --authenticationDatabase admin admin --eval 'db.createUser({user: "quotefinder-1", pwd: "<password>", roles: [{role: "readWrite", db: "textStore"}]})'
  ```
  Create the users in the `admin` database, because QuoteFinder logs in with `authSource=admin`. Then give MongoDB the root Secret and give QFApp and QFWorker the application user's Secret.
- To rotate without downtime, think about what happens to running pods if you change the password of the user they are logged in as.
- Do not commit Secret files with real passwords to your repository.

**Evidence:** the load generator, or a request loop that reads from the database, running during the rotation.

### 3. Pod keeps crashing

Operations deployed `ghcr.io/02zetdan/pa1488-qfworker:3.0` to one replica, with the client's standard limits. Under sustained load, the worker pod does not stay up.

Deploy the same setup, one replica, and run the load generator with `PHASES=peak`, `PEAK_USERS=15` and `PEAK_DURATION_S=600`.

**Done when:**
- you have diagnosed the problem at one replica, using only logs, `kubectl describe` and `kubectl top`, and written down the root cause and how you reached it;
- you have applied what operations can do about it. Rolling back is allowed if you explain why;
- you have said what the developers need to change.

## Part 2: Rebuild it as stateless services

The client's developers want to get rid of Redis and the message queue, and of the socket.io connection between the browser and QFApp. The rebuilt system offers the API in `API.md`. Behind it, the design is yours. You may write new services in any language.

### 4. Replace the queue

**Done when:**
- Redis and QFWorker are gone. A stateless search service does the searching, and QFApp calls it over HTTP through a Kubernetes Service.
- QFApp serves the page in `part2-page/`, which is given and already uses plain HTTP requests to the API in `API.md`; socket.io is gone.
- QFApp runs with at least 2 replicas.
- You switched the client from the old design to the new one without downtime: the page could be loaded throughout. Afterwards, you updated your search service to a new version while the load generator ran with `MODE=rest`. A few failed searches during the update (under 1%) are acceptable if you note them in your ticket log.

**Evidence:** how you switched over and what showed that the page stayed available; the load generator summary from the update; the rollout history.

Also answer: in the old design, QFApp could not simply run several replicas, because socket.io's HTTP long-polling needs all requests of one connection to reach the same QFApp pod. Why does that problem not appear in your design?

### 5. One entry point

**Done when:** the page and the API are reached through one Ingress (`minikube addons enable ingress`), and every request the browser makes goes to that one origin: the page, its scripts, styles and images, and the API calls.

**Evidence:** the browser's developer tools (the Network tab) while you load the page, add a text and search, showing that every request goes to the same origin.

Also answer: what would the browser require if the page and the API were served from different origins?

### 6. Scale and compare

The client wants to know whether the rebuild was worth it.

**Done when:**
- your search service has a HorizontalPodAutoscaler;
- you have run the load generator against the new design with `MODE=rest` and the same load as the ticket 1 baseline, through `tools/measure.py`, starting from a settled state;
- you have compared throughput, `steady` p95 latency and requested resources with the ticket 1 baseline, using `tools/requested-average.py` on both runs;
- no pod in the new design requests less CPU or memory than its average use in the peak phase.

**Goal:** with the same load, the new design's requested CPU, averaged over the idle and peak phases, is at least 30% below the baseline's, its `steady` p95 latency is no higher than the baseline's, and under 1% of its searches fail. Falling short is acceptable if you show why. If the new design is not cheaper than the baseline, find out where the CPU goes.

Graded with the other tickets against the criteria on the Canvas assignment page.

**Evidence:** the outputs of `tools/requested-average.py` for both designs, the load generator summaries, and the replica counts over time.

Also answer: which design would you recommend to the client, and what in your measurements supports that?

### 7. Split the texts

**Done when:**
- adding a text is done by a separate service that downloads the text, splits it into chunks and stores them;
- one search is split across the chunks, and the work is spread over the replicas of your search service;
- you have shown, for example in the logs, that a single search used more than one replica.

Measure under the same load as in ticket 6. Did spreading the search help? Explain.

**Evidence:** the logs or measurements that show the search work spread over replicas, and the load generator summary and the output of `tools/requested-average.py` for that run.

Also answer: how did you spread the work, and what is one alternative you considered?

## Practical notes

- In Part 1, QFApp has `GET /healthz` and `GET /readyz` on port 3000, QFWorker on port 8081. Use them for your probes. `/readyz` checks that MongoDB (with the configured user) and Redis can be reached.
- A search keeps the worker's single thread busy in short bursts, so give the probes a `timeoutSeconds` of 2 or more with the 250m CPU limit.
- A search that is not finished after 20 seconds is abandoned by QFApp.
- When a pod is stopped, QFApp finishes the searches it is running (at most about 25 seconds) and QFWorker finishes its current job before exiting.
- In Part 2, every service you write needs `GET /healthz` and `GET /readyz` too (see `API.md`).
