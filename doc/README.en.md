# SimTerm Frontend

[简体中文](README.md)

SimTerm is a browser-based terminal simulator built with React, TypeScript, and Vite. It offers a Unix-style login prompt, built-in commands, and server-side file management. The frontend registers and runs commands. File commands operate on files uploaded to the SimTerm server.

## Quick start

This project uses pnpm. We recommend Node.js 24 and pnpm 12 for local development. The examples assume that the frontend (`simterm/`) and FastAPI backend (`simterm_backend/`) share a parent directory.

**To connect to the backend**, open a terminal in `simterm_backend/` and start the server.

```sh
uv sync --locked
uv run dev
```

Open another terminal in `simterm/`, install the dependencies, and start the frontend.

```sh
cp -n .env.example .env
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Vite, usually [http://localhost:5173](http://localhost:5173). To try the interface without a backend, follow the static demo instructions below.

### Login and sessions

- **Guest access** — Press Enter at the username prompt. When you see `Log in as guest? [Y/n]`, press Enter again or type `y` to confirm. Type `n` to return to the username prompt. Guests must log in again after refreshing the page.
- **Account login** — Enter your username and password. Run `uv run python -m app.create_user alice` in the backend directory to create an account with no roles. You can assign multiple roles at creation, e.g. `uv run python -m app.create_user bob --role admin --role uploader`.
- **Session recovery** — The frontend calls `GET /api/me` to retrieve your identity. The browser automatically sends the HttpOnly cookie. Account sessions last 7 days from login. `logout` revokes the current session and signals other same-origin tabs to log out in browsers that support BroadcastChannel.
- **Welcome message** — The terminal shows the current IP seen by the backend. When available, it also shows the time (UTC+8) and IP of the last successful login before this session. Guests and first-time users see no previous login. Refreshing the page does not count as a login.

### Commands

| Command | Action |
| --- | --- |
| `help` | Show only the commands available to the current account and their usage |
| `whoami` | Refresh and show the username and roles, e.g. `bob, [admin, uploader]`. If there are no roles, show only the username |
| `useradd alice` | Create an account without roles. Available to everyone, including guests |
| `userlist` | Show `ID`, `USERNAME` and `ROLES` in username order (admin only) |
| `rolelist` | Show role IDs, names and descriptions in ID order (admin only). Empty descriptions appear as `-`. |
| `userdel alice` or `userdel --id 17` | Delete another account by username or account ID and revoke all its sessions (admin only) |
| `grant alice downloader` | Assign the download role and show the account’s updated roles (admin only) |
| `revoke alice downloader` | Remove the download role and keep the others (admin only) |
| `echo hello world` | Print arguments one word at a time |
| `clear` | Clear terminal output |
| `upload` | Open the local file picker to select one or more files. Cancel to skip the upload |
| `ls` | List all undeleted files in descending ID order. Columns appear in this order — `ID`, `NAME`, `LOCKED`, `SIZE` (in B, KiB, or MiB), `UPLOAD_TIME (UTC+8)`, and `UPLOADER`. |
| `download "notes 1.txt"` or `download --id 17` | Download the file through the browser using its original filename |
| `filelock "notes 1.txt"` or `filelock --id 17` | Lock a file to block downloads and deletion |
| `filelock --unlock "notes 1.txt"` or `filelock --unlock --id 17` | Unlock a file |
| `rm "notes 1.txt"` | Delete one file by matching its original filename exactly |
| `rm --id 17` | Delete a file by the ID shown by `ls`. Use this when multiple files share a name |
| `logout` | Log out and return to the login prompt |

Press `Ctrl+C` to interrupt a running command. Double-click the terminal to focus the input field again.

`userlist` shows stable account IDs. Roles are comma-separated, with `-` for accounts without roles. `userdel 17` targets the username `17`, while `userdel --id 17` targets account ID 17.

`useradd` takes only a username and echoes the full command. **Both password prompts show plain text as you type.** Submitting or pressing `Ctrl+C` clears the input without adding the password to terminal history. Login passwords remain hidden. Usernames are case-sensitive after trimming surrounding whitespace. Duplicate requests leave the existing account intact. The name `guest` is reserved. Registration keeps your current identity. Run `logout` to sign in with the new account. Admins can assign roles with `grant`.

`userdel "Alice Chen"` immediately removes the account’s credentials and role grants. The username stays reserved. Uploaded files and audit records remain available. Admins cannot delete their own accounts. With `useradd` and `userdel`, double any quotation marks inside a quoted username, as in `userdel "Li ""Kai"""`.

At login and session recovery, the terminal registers only commands allowed by the account’s combined roles. Unregistered commands return `command not found`. The server applies permission changes on the next request. Run `whoami` to refresh the command list, then `help` to view it. Use double quotes around usernames or role names containing spaces.

`download`, `filelock`, and `rm` match filenames exactly. If multiple files share a name, use `ls` to find the ID and specify it with `--id`. New files start unlocked. Only users with the `admin` role can lock and unlock files. Even admins must unlock a locked file before downloading or deleting it.

**Deletion takes effect immediately.** `rm` deletes the file contents from the server. The database retains an audit record that cannot restore the file.

| Role | List files | Upload | Download | Delete |
| --- | --- | --- | --- | --- |
| `guest`, accounts without roles, and other roles | All | No | No | No |
| `uploader` | All | Yes | No | No |
| `downloader` | All | No | Unlocked files only | No |
| `admin` | All | Yes | Unlocked files only | Unlocked files only |

The default limits are 20 files and 100 MiB total per batch. Configure upload limits and the storage directory in the backend’s `.env`. Guest sessions do not persist. The file listing endpoint allows anonymous access to metadata.

## API and static demo

Before the first run, copy [.env.example](../.env.example) to `.env`. The `cp -n` command above preserves an existing file. Put local overrides in `.env.local` and restart Vite after saving. Builds use the configuration in effect at build time.

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api` | API prefix for Axios requests |
| `API_PROXY_TARGET` | `http://127.0.0.1:8000` | Backend to which Vite proxies requests when the API prefix is relative |
| `VITE_USE_MOCK` | `false` | Set to `true` to enable the static JSON adapter |
| `VITE_MOCK_BASE_URL` | `/mock` | Base URL for static JSON files. Can point to a separate static server |

To run the frontend on its own, add this line to `.env.local`.

```dotenv
VITE_USE_MOCK=true
```

The static demo reads JSON from [mock/](../mock/). Account login uses `demo` with no roles, guest login returns `guest, [guest]`, and `ls` shows an empty list by default. Demo mode does not persist sessions or modify roles or files. To reconnect to the backend, set the flag back to `false` and restart Vite.

If the backend runs on port 8001, set `API_PROXY_TARGET=http://127.0.0.1:8001` in `.env.local`. If Vite changes ports, add the actual browser origin to the backend’s `SIMTERM_CORS_ORIGINS`. When deploying `dist/`, configure the web server to forward `/api` to FastAPI or set `VITE_API_BASE_URL` to the full API URL before building.

## Frontend directories

| Directory | Responsibilities |
| --- | --- |
| [src/lib/commands/](../src/lib/commands/) | Parsing, access policy, registry, execution, and common commands. [index.ts](../src/lib/commands/index.ts) collects command groups and registers permitted commands |
| [src/lib/auth/](../src/lib/auth/) | Login state, identity and session types, and account and role commands |
| [src/lib/files/](../src/lib/files/) | File types, file commands, and browser file selection and saving |
| [src/lib/output/](../src/lib/output/) | Terminal status, output lines, and merging streamed chunks |

## Testing and building

| Command | Purpose |
| --- | --- |
| `pnpm test` | Run the automated tests with `node --test tests/*.test.ts` |
| `pnpm lint` | Run ESLint across the project |
| `pnpm build` | Run TypeScript checks and build into `dist/` |
| `pnpm preview` | Preview the latest build locally |

Project tests live in [tests/](../tests/). See [AGENTS.md](../AGENTS.md) for development conventions and instructions for adding commands.
