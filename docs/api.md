# HTTP contract

GET /health returns available worker status. GET /sample?n=100 exports a valid CSV. Use n=0 for the header or 500 and 1000 for larger pools.

POST /start as multipart with source 100, 500, 1000, upload or research. Optional file and config JSON string. The response key is the session bearer capability. Send it in X-Session and keep it private.

GET /state returns committed metrics, cycle, action, job and proposed changes. POST /action as JSON with cycle, action and optional labels as ordered integers 0 through 9. Valid actions are rank, review, edit, train, retry, cancel and finish. An active job rejects duplicate operations. Poll until stage changes. A stale cycle returns 409. GET /export streams the private ZIP. GET /journey/{id} returns committed observations. POST /predict accepts index or a single RGB image as multipart plus an optional session header.

GET /cycles.csv provides the recorded experiment table. GET /guide and /report serve the guide and optional local report.
