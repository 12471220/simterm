# SimTerm 前端开发约定

本文适用于 `simterm/`。在本仓库根目录运行前端命令。`../simterm_backend/` 是独立的 Git 仓库，涉及接口变更时对照后端实现和该项目的 `AGENTS.md`。

## 代码入口

| 位置 | 职责 |
| --- | --- |
| `src/main.tsx`、`src/routers.ts` | React 入口和页面路由。`/` 是终端 |
| `src/components/Terminal.tsx`、`TerminalProvider.tsx` | 选择登录界面或终端，提供身份、会话、命令注册表和权限策略 |
| `src/hooks/useLogin.ts`、`src/lib/auth/loginReducer.ts` | 处理登录请求和输入步骤 |
| `src/hooks/useSession.ts` | 恢复会话、登出和同源标签页通知 |
| `src/lib/commands/` | 命令类型、解析、注册、权限、执行和通用命令。`index.ts` 汇总内置命令并按权限创建注册表 |
| `src/lib/auth/` | 身份和会话类型、登录状态、账号和角色命令 |
| `src/lib/files/` | 文件类型、文件命令、浏览器选取和保存文件 |
| `src/lib/output/` | 输出类型、终端状态和 reducer |
| `src/hooks/useCommandRunner.ts` | 连接 React 状态、命令执行器、文件操作和取消信号 |
| `src/api/`、`src/config/api.ts`、`src/mocks/adapter.ts` | 业务 API、Axios 配置、端点和静态数据映射 |

## 修改登录或请求

- 保持 reducer 纯净。`username` 进入 `password` 或 `guest`，`submitting` 保留上一条提示并阻止重复提交。请求放在 Hook 中，密码只用于本次提交，避免写入状态、终端输出或日志。
- `useSession` 中 `undefined` 表示正在恢复会话，`null` 表示需要登录。保留外部传入 `principal` 时直接显示终端的行为。由浏览器管理会话 Cookie，前端只使用 `Principal`。
- 组件和 Hook 从 `@/api` 导入 `api`，调用 `api.logout()` 等业务方法。新增请求在 `src/config/api.ts` 定义端点，在 `src/api/` 按业务封装并从 `index.ts` 汇总。通用 `request` 留在 API 层。
- 真实接口与静态数据通过配置切换。需要演示数据时，将 JSON 放入 `mock/`，在配置中映射请求方法与路径。保持组件、业务方法和命令对 Mock 开关无感。Vite 负责代理和静态资源打包。

## 新增或修改命令

1. 在 `src/lib/` 下按功能实现 `Command`。通用命令放在 `commands/common.ts`，账号和文件命令分别放在 `auth/commands.ts` 和 `files/commands.ts`。将命令加入对应数组，新命令组在 `commands/index.ts` 的 `builtinCommands` 中汇总。仅随组件挂载存在的命令使用 `useTerminalCommand`。
2. 使用 `CommandContext` 的 `io.write` 和 `io.clear` 输出结果。`args` 按空白分词，需要保留文件名空格时读取 `raw`。业务操作经 `session` 或 `files` 等依赖注入，便于脱离浏览器测试。
3. 通过 `permissions` 声明可用角色，默认策略匹配其中任一角色。后端负责最终授权及文件归属检查。重名删除要求明确的文件 ID。
4. 异步操作传递 `signal`，在执行后续写操作前检查取消状态。文件选择器需要在用户提交事件中同步打开。保留 `Ctrl+C`、卸载清理和取消后停止输出的行为。
5. 在 `tests/` 使用 `node:test` 覆盖正常、拒绝、取消及错误路径。Node 直接运行的测试及依赖使用带 `.ts` 扩展名的相对运行时导入。命令用法变化时同步 [README.md](README.md)。

## 验证

- 依赖由 pnpm 管理。首次安装运行 `pnpm install --frozen-lockfile`，依赖变更时同步 `pnpm-lock.yaml`。
- 运行 `pnpm test`（等同于 `node --test tests/*.test.ts`）、`pnpm build` 和 `pnpm lint`。
- 修改登录、Cookie 或文件选择器后，用 `pnpm dev` 连接测试后端验证。文件操作使用临时账号和测试文件，覆盖访客只读、上传者只能删自己的文件、管理员可跨用户删除。
