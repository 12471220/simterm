# SimTerm 前端

[English Version](README.en.md)

SimTerm 是用 React、TypeScript 和 Vite 开发的浏览器模拟终端。它提供 Unix 风格的登录提示、内置命令和服务器文件管理。命令由前端注册和执行，文件命令操作的是 SimTerm 服务器上的上传文件。

## 快速启动

本项目使用 pnpm。本地开发推荐 Node.js 24 和 pnpm 12。以下示例假设前端 `simterm/` 和 FastAPI 后端 `simterm_backend/` 位于同一父目录。

**连接真实后端**时，在 `simterm_backend/` 打开一个终端，启动服务。

```sh
uv sync --locked
uv run dev
```

在 `simterm/` 打开另一个终端，安装依赖并启动前端。

```sh
cp -n .env.example .env
pnpm install --frozen-lockfile
pnpm dev
```

打开 Vite 输出的地址，通常是 [http://localhost:5173](http://localhost:5173)。如果只想体验交互，可以跳过后端，按下文的静态演示配置启动前端。

### 登录和会话

- **访客**在用户名提示处直接回车，看到 `Log in as guest? [Y/n]` 后再次回车或输入 `y` 确认。输入 `n` 会回到用户名提示。访客刷新页面后需要重新登录。
- **普通账号**依次输入用户名和密码。在后端目录运行 `uv run python -m app.create_user alice` 可创建无角色账号。建号时可重复指定角色，例如 `uv run python -m app.create_user bob --role admin --role uploader`。
- **恢复会话**时，浏览器自动携带 HttpOnly Cookie，前端通过 `GET /api/me` 读取身份。普通会话从登录起有效 7 天。`logout` 撤销当前会话，并通知支持 BroadcastChannel 的同源标签页退出。
- **登录欢迎语**显示后端看到的当前 IP。有历史记录时，还会显示本次会话之前的上次成功登录时间（UTC+8）和 IP。首次登录和访客登录省略上次登录信息。刷新页面不会产生新的登录记录。

### 命令

| 命令 | 行为 |
| --- | --- |
| `help` | 仅显示当前账号可用的命令及其用法 |
| `whoami` | 刷新并显示用户名和角色，如 `bob, [admin, uploader]`。角色为空时只显示用户名 |
| `useradd alice` | 创建无角色账号，所有用户（包括访客）均可使用 |
| `userlist` | 按用户名排序，显示账号编号（`ID`）、用户名（`USERNAME`）和角色（`ROLES`），仅管理员可用 |
| `rolelist` | 按 ID 升序显示角色编号、名称和描述，空描述显示为 `-`，仅管理员可用 |
| `userdel alice` 或 `userdel --id 17` | 按用户名或账号 ID 删除其他账号并撤销其全部会话，仅管理员可用 |
| `grant alice downloader` | 授予下载角色并显示目标账号的最新角色，仅管理员可用 |
| `revoke alice downloader` | 撤销下载角色，保留其他角色，仅管理员可用 |
| `echo hello world` | 逐词输出参数 |
| `clear` | 清空终端输出 |
| `upload` | 打开本地文件选择器，支持多选。取消选择不会发起上传 |
| `ls` | 按 ID 降序列出所有未删除的文件。各列依次为 `ID`、文件名（`NAME`）、锁定状态（`LOCKED`）、大小（`SIZE`，单位为 B、KiB 或 MiB）、上传时间（`UPLOAD_TIME (UTC+8)`）和上传者（`UPLOADER`） |
| `download "notes 1.txt"` 或 `download --id 17` | 通过浏览器按原文件名下载 |
| `filelock "notes 1.txt"` 或 `filelock --id 17` | 锁定文件，禁止下载和删除 |
| `filelock --unlock "notes 1.txt"` 或 `filelock --unlock --id 17` | 解锁文件 |
| `rm "notes 1.txt"` | 按原文件名精确匹配并删除一个文件 |
| `rm --id 17` | 按 `ls` 显示的 ID 删除一个文件，重名时用此方式指定 |
| `logout` | 退出当前身份，返回登录提示 |

按 `Ctrl+C` 可以中断正在运行的命令。双击终端区域可重新聚焦输入框。

`userlist` 中的 ID 固定属于该账号。多个角色用逗号分隔，无角色时显示 `-`。例如 `userdel 17` 删除用户名为 `17` 的账号，`userdel --id 17` 删除 ID 为 17 的账号。

`useradd` 只接收用户名，终端会显示完整命令。**密码和确认密码在输入时以明文显示**，提交或按 `Ctrl+C` 取消后清空，不写入终端历史。登录密码仍然隐藏。用户名去掉首尾空白后区分大小写，重复创建不会覆盖原账号。`guest` 为保留名称。注册后仍保持当前身份，使用 `logout` 后可登录新账号。管理员可通过 `grant` 授权。

`userdel "Alice Chen"` 会立即删除指定账号，清除密码和角色授权。原用户名保留，无法重新注册。已上传的文件和审计记录继续保留。管理员不能删除自己的账号。使用 `useradd` 和 `userdel` 时，用户名中的双引号写成两个连续的双引号，例如 `userdel "Li ""Kai"""`。

登录或恢复会话时，终端只注册当前角色可执行的命令。多个角色的权限可以叠加。输入未注册的命令会提示 `command not found`。管理员修改授权后，服务端在下一次请求时按新权限校验。已登录的用户运行 `whoami` 即可更新命令列表，再用 `help` 查看。用户名或角色名包含空格时请使用双引号。

`download`、`filelock` 和 `rm` 都精确匹配文件名。遇到同名文件时，先用 `ls` 查看 ID，再用 `--id` 指定文件。新文件默认未锁定。只有 `admin` 可以加锁和解锁，锁定后管理员也必须先解锁才能下载或删除。

**删除立即生效。** `rm` 会删除服务器上的文件内容，数据库保留操作记录，无法用这些记录还原文件。

| 角色 | 查看列表 | 上传 | 下载 | 删除 |
| --- | --- | --- | --- | --- |
| `guest`、无角色账号及其他角色 | 全部 | 无 | 无 | 无 |
| `uploader` | 全部 | 允许 | 无 | 无 |
| `downloader` | 全部 | 无 | 仅未锁定的文件 | 无 |
| `admin` | 全部 | 允许 | 仅未锁定的文件 | 仅未锁定的文件 |

默认每批最多上传 20 个文件，合计 100 MiB。后端 `.env` 控制上传限制和存储目录。访客没有持久会话，文件列表接口允许匿名读取元数据。

## API 与静态演示

首次运行前，将 [.env.example](../.env.example) 复制为 `.env`。上面的 `cp -n` 会保留已有配置。可在 `.env.local` 中覆盖本地设置，保存后重启 Vite。构建时会使用当时的配置。

| 变量 | 默认值 | 用途 |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api` | Axios 请求的 API 前缀 |
| `API_PROXY_TARGET` | `http://127.0.0.1:8000` | 使用相对 API 前缀时，Vite 将请求代理到该后端 |
| `VITE_USE_MOCK` | `false` | 设为 `true` 时启用静态 JSON 适配器 |
| `VITE_MOCK_BASE_URL` | `/mock` | 静态 JSON 的根地址，可以指向独立的静态服务 |

只体验前端时，在 `.env.local` 中加入以下一行。

```dotenv
VITE_USE_MOCK=true
```

静态演示读取 [mock/](../mock/) 中的 JSON。普通登录使用无角色账号 `demo`，访客登录返回 `guest, [guest]`，`ls` 默认显示空列表。演示模式不持久化会话，也不会修改角色或文件。恢复真实接口时将开关设回 `false` 并重启。

如果后端改用 8001 端口，在 `.env.local` 设置 `API_PROXY_TARGET=http://127.0.0.1:8001`。如果 Vite 换了端口，在后端 `SIMTERM_CORS_ORIGINS` 中加入实际的浏览器来源。部署 `dist/` 时，由站点服务器将 `/api` 转发给 FastAPI，或在构建前设置完整的 `VITE_API_BASE_URL`。

## 前端目录

| 目录 | 职责 |
| --- | --- |
| [src/lib/commands/](../src/lib/commands/) | 解析、权限策略、注册表、执行器和通用命令。[index.ts](../src/lib/commands/index.ts) 汇总各组命令并按权限注册 |
| [src/lib/auth/](../src/lib/auth/) | 登录状态、身份和会话类型、账号及角色命令 |
| [src/lib/files/](../src/lib/files/) | 文件类型、文件命令、浏览器文件选择和保存 |
| [src/lib/output/](../src/lib/output/) | 终端运行状态、输出行和分段输出合并 |

## 测试与构建

| 命令 | 用途 |
| --- | --- |
| `pnpm test` | 使用 `node --test tests/*.test.ts` 运行自动化测试 |
| `pnpm lint` | 对整个项目运行 ESLint |
| `pnpm build` | 运行 TypeScript 检查并构建到 `dist/` |
| `pnpm preview` | 本地预览上一次构建 |

项目测试位于 [tests/](../tests/)。开发约定和新增命令的步骤见 [AGENTS.md](../AGENTS.md)。
