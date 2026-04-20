# PAI DSW CLI

阿里云 PAI DSW（数据科学工作站）实例管理命令行工具。

## 环境要求

- Node.js
- npm

## 安装

```bash
npm install
```

## 环境变量配置

```bash
export ALIBABA_CLOUD_ACCESS_KEY_ID='your-access-key-id'
export ALIBABA_CLOUD_ACCESS_KEY_SECRET='your-access-key-secret'
export ALIBABA_CLOUD_REGION_ID='cn-hangzhou'
```

## 使用方法

```bash
node pai-dsw-cli.js <command> [options]
```

### 查询命令

| 命令 | 说明 |
|------|------|
| `specs [CPU\|GPU]` | 列出可用机器规格 |
| `userconfig` | 获取用户账号配置 |
| `instance <instanceId>` | 查询单个实例详情 |
| `instances [workspaceId] [name] [userId] [resourceId]` | 列出实例（支持过滤） |
| `picklist` | 以 JSON 格式列出实例摘要 |
| `picktext` | 以文本格式列出实例摘要 |
| `discover` | 从现有实例中提取可复用的资源配置 |

### 控制命令

| 命令 | 说明 |
|------|------|
| `start <instanceId>` | 启动实例 |
| `stop <instanceId> [saveImage]` | 停止实例（可选保存镜像） |
| `delete <instanceId>` | 删除实例 |

### 创建命令

| 命令 | 说明 |
|------|------|
| `create-cpu ...` | 创建 CPU 实例 |
| `create-gpu ...` | 创建 GPU 实例（支持高级网络配置） |
| `create-like <instanceId> ...` | 克隆现有实例 |
| `create --file <config.json>` | 从 JSON 配置文件创建实例 |

配置文件示例见 [`pai-dsw-create.example.json`](./pai-dsw-create.example.json)。

## 数据集挂载格式

```
uri|mountPath|mountAccess|dynamic
```

多个数据集用逗号分隔。

## 端口转发格式

```
name|forwardPort|externalPort|accessType|sshPublicKey
```

## 文档

- [CLI 使用文档](./PAI_DSW_CLI_使用文档.md) — 详细命令说明与示例
- [PAI API 整理](./PAI_API_整理.md) — PAI 平台 API 完整参考

## 项目结构

```
.
├── pai-dsw-cli.js              # 主 CLI 入口
├── pai-test-sdk.js             # 早期参考实现
├── fetch_pai_docs.js           # 文档抓取工具
├── scrape_pai_api.js           # API 元数据提取工具
├── pai-dsw-create.example.json # 实例创建配置模板
├── PAI_DSW_CLI_使用文档.md     # 用户使用指南
└── PAI_API_整理.md             # API 参考文档
```

## 安全说明

请勿将 AccessKey 明文提交到代码仓库，使用环境变量或密钥管理服务进行配置。