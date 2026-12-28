# Deployment

Use a long-running single CPU container with a read-only /app/assets volume and a writable /app/sessions volume owned by UID 10001. Set SESSIONS to override the latter. Build with docker build -t teach-machine . then run docker run --rm -p 127.0.0.1:7860:7860 -v /absolute/assets:/app/assets:ro -v /absolute/sessions:/app/sessions teach-machine

Use one Uvicorn process. Terminate HTTPS at a reverse proxy. Configure body limits, authenticated or rate-limited access, disk quotas, retention and job monitoring before external use. Purge expired session directories only while the service is stopped and after export. Capacity is capped at 150 sessions and six waiting jobs. Ephemeral disks lose all sessions after a restart. No GPU required or validated. Allow at least 4 GB RAM for full-pool operation as a provisioning estimate and benchmark before enabling public use.

A persistent VM supports the full queue and checkpoints. A managed container needs private artifact storage and durable mounts. The public static host runs the final-layer exercise on CIFAR-10 selector validation photos and an interactive replay using aggregate counts. No paid resources provisioned. Do not expose a developer workstation or put model files, report contact details or session data into public assets.
