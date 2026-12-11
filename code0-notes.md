# Code0 Usage Log

## Task 1 – Backend planning & document controller
- **What I asked:** Asked Code0 to plan and generate the document vault backend
  (multer upload, metadata in MongoDB, list/search/expiry filter, stats, download,
  update with file replacement, delete with file removal).
- **What Code0 gave:** A full plan: folder structure, models, controllers, routes,
  middleware, and a Vite proxy ('/api' -> localhost:5000).
- **What I verified / rejected:**
  - It planned mongodb-memory-server for development, so data would be lost on
    every restart. I kept MongoDB Atlas.
  - Its error handler returned "Internal Server Error" for everything. I kept a
    handler that returns real validation messages (400/401/404/409).
  - It used nodemon, which isn't installed. I used Node's built-in `--watch`.
  - No ownership check was mentioned. I made every query filter by owner
    (`findOwned` helper) so users can't see each other's documents.
  - It kept re-submitting its plan and would have rewritten my existing files,
    so I stopped it and committed my work to git first.
- **Kept from Code0:** the Vite proxy idea for the frontend.
- **Outcome:** Final controller in `server/src/controllers/documentController.js`,
  tested with Thunder Client.
- **Screenshot:** screenshots/code0-task1.png

- Code0 kept re-submitting its own plan and would have rewritten my existing files,
  so I stopped it and committed my work to git first. Lesson: review AI plans
  before approving file changes.

  ## Task 2 – Debugging MongoDB Atlas connection
- **Problem:** Server failed with "querySrv ECONNREFUSED _mongodb._tcp.cluster0..."
- **What Code0 said:** (its explanation in 1 line)
- **What I verified:** The connection string was correct; the issue was my ISP's DNS
  blocking SRV lookups. Fixed by setting dns.setServers(['8.8.8.8','1.1.1.1']) in db.js.
- **Outcome:** Server connected to MongoDB Atlas successfully.