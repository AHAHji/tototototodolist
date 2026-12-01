# MyDayList

MyDayList is a responsive, animated task app backed exclusively by the original C++ menu program. The bridge keeps one `todo.cpp` process alive so its in-memory task list remains available for the lifetime of the bridge; restarting the bridge resets the list, matching the C++ program's original behavior.

## Requirements

- Node.js 18 or newer
- npm
- `g++` (GCC) available on `PATH`

## Start the app

Open two terminals from the project root.

### Terminal 1 — bridge and C++ backend

```powershell
cd bridge
npm start
```

```sh
cd bridge
npm start
```

The bridge builds `backend/todo.exe` on Windows or `backend/todo` on macOS/Linux before it starts. To build explicitly, run `npm run build` from `bridge/`. The build reads the original `backend/todo.cpp` without editing it and pipes its source to `g++`. The checked-in source contains one unterminated string literal in the “mark incomplete” error message; the build corrects only that newline in compiler input so the intended message compiles. The original C++ file remains unchanged.

The bridge listens on `http://localhost:8080`. Set `PORT` to use another port.

### Terminal 2 — React frontend

```powershell
cd frontend
npm install
npm run dev
```

```sh
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). For a production frontend bundle, run `npm run build` from `frontend/`; host the generated `frontend/dist/` separately and configure its API origin to reach the bridge.

The frontend reads the API origin from `VITE_API_URL` and defaults to `http://localhost:8080` outside Vite development. In local development, requests use Vite's `/api` proxy to reach the bridge on its default port, `8080`. You can copy `frontend/.env.example` to `frontend/.env.local` to target the local bridge directly, or set `VITE_API_URL` to another origin. For a Vercel deployment such as `https://mydaylist.vercel.app/`, configure `VITE_API_URL` to a publicly reachable bridge/API origin in the Vercel project settings and redeploy; the local C++ bridge is not hosted by Vercel. The bridge must allow requests from the deployed site.

### Run with VS Code Go Live

The workspace configures Live Server to open Chrome and serve `frontend/dist/`. Build the frontend after making changes, start the bridge in a terminal as described above, then click **Go Live**. The app will open at `http://127.0.0.1:5500` and connect to the bridge on port `8080`. Live Server serves the built app; it does not compile React source or start the C++ bridge.

## API

All task operations are serialized through the running C++ process:

- `GET /api/tasks?filter=all|pending|completed` — list tasks through C++ menu options 2, 3, or 4.
- `POST /api/tasks` with `{"title":"..."}` — add through option 1.
- `PUT /api/tasks/:id` with `{"title":"..."}` — edit through option 7.
- `PUT /api/tasks/:id/complete` or `/incomplete` — update completion through option 5 or 6.
- `DELETE /api/tasks/:id` — remove through option 8.
- `DELETE /api/tasks/completed` — clear completed tasks through option 9.

The UI search narrows the task list returned by the C++ list operation; it does not persist or change tasks. Theme and daily-goal preferences are stored in browser `localStorage`, separately from task state. Each task remains the C++ model's title and completion state, and the program has a maximum capacity of 100 tasks.

## Notes

- `backend/todo.cpp` is intentionally not edited. Its original process-local in-memory storage is preserved; there is no file or database persistence.
- If startup reports that `g++` cannot be run, install a C++ toolchain and ensure its `g++` executable is on `PATH`.
- The bridge returns JSON errors with appropriate HTTP status codes when validation or a C++ operation fails.
