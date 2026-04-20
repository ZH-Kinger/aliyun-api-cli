# PAI DSW 本地 CLI/API 使用文档

## 1. 目标

通过本地 Node.js 脚本直接调用阿里云 PAI DSW OpenAPI，实现：

- 查看规格
- 查看实例列表
- 查看单个实例详情
- 启动/停止/删除实例
- 创建实例（两种方式）
- 发现可复用资源

当前主脚本：

- `pai-dsw-cli.js`

兼容旧脚本：

- `pai-test-sdk.js`

---

## 2. 前提准备

### 2.1 工作目录

```bash
cd /home/l/.openclaw/workspace
```

### 2.2 安装依赖

```bash
npm install
```

### 2.3 查看帮助

```bash
./pai-dsw-cli.js help
```

---

## 3. 环境变量配置

```bash
export ALIBABA_CLOUD_ACCESS_KEY_ID='你的AK'
export ALIBABA_CLOUD_ACCESS_KEY_SECRET='你的SK'
export ALIBABA_CLOUD_REGION_ID='cn-hangzhou'
```

说明：

- `ALIBABA_CLOUD_ACCESS_KEY_ID`：阿里云 AccessKey ID
- `ALIBABA_CLOUD_ACCESS_KEY_SECRET`：阿里云 AccessKey Secret
- `ALIBABA_CLOUD_REGION_ID`：地域，这里杭州是 `cn-hangzhou`

---

## 4. 查询类命令

### 4.1 查看 GPU 规格

```bash
./pai-dsw-cli.js specs GPU
```

### 4.2 查看 CPU 规格

```bash
./pai-dsw-cli.js specs CPU
```

`specs` 接口必须带 `AcceleratorType`，否则会报错 `MissingAcceleratorType`。

返回里重点字段：

- `instanceType`
- `GPUType`
- `GPU`
- `CPU`
- `memory`
- `GPUMemorySize`
- `price`
- `isAvailable`
- `spotStockStatus`

### 4.3 查看当前账号 DSW 基础配置

```bash
./pai-dsw-cli.js userconfig
```

### 4.4 查看单个实例详情

```bash
./pai-dsw-cli.js instance <instanceId>
```

示例：

```bash
./pai-dsw-cli.js instance dsw-cdzloepdy4moysn0ps
```

### 4.5 查看实例列表

参数顺序：

```bash
./pai-dsw-cli.js instances <workspaceId> <instanceName> <createUserId> <resourceId>
```

不传的参数用 `-` 占位。

#### 查 workspace + resourceId 下所有实例

```bash
./pai-dsw-cli.js instances 590221 - - quotai7l7gqmouqw
```

#### 查某个用户的实例

```bash
./pai-dsw-cli.js instances 590221 - 1704065796538912 quotai7l7gqmouqw
```

### 4.6 查看精简列表（适合选择实例）

参数顺序：

```bash
./pai-dsw-cli.js picklist <workspaceId> <createUserId> <resourceId>
```

查 workspace + resourceId 下精简列表：

```bash
./pai-dsw-cli.js picklist 590221 - quotai7l7gqmouqw
```

更适合人眼快速选择实例的文本摘要版：

```bash
./pai-dsw-cli.js picktext 590221 - quotai7l7gqmouqw
```

---

## 5. 控制类命令

### 5.1 启动实例

```bash
./pai-dsw-cli.js start <instanceId>
```

示例：

```bash
./pai-dsw-cli.js start dsw-cdzloepdy4moysn0ps
```

### 5.2 停止实例

```bash
./pai-dsw-cli.js stop <instanceId> [true|false]
```

说明：

- 第二个参数表示 `saveImage`
- `true` = 停止时保存镜像
- `false` = 不保存镜像

示例：

```bash
./pai-dsw-cli.js stop dsw-cdzloepdy4moysn0ps
./pai-dsw-cli.js stop dsw-cdzloepdy4moysn0ps false
```

### 5.3 删除实例

```bash
./pai-dsw-cli.js delete <instanceId>
```

示例：

```bash
./pai-dsw-cli.js delete dsw-cdzloepdy4moysn0ps
```

---

## 6. 资源发现命令

如果你不知道有哪些资源、镜像、挂载方式、网络配置可以复用，先用：

```bash
./pai-dsw-cli.js discover 590221 - quotai7l7gqmouqw
```

它会自动从现有实例中提取：

- `workspaceCandidates`
- `resourceCandidates`
- `userCandidates`
- `priorityCandidates`
- `imageCandidates`
- `vpcCandidates`
- `vSwitchCandidates`
- `securityGroupCandidates`
- `datasetCandidates`
- `forwardInfoHints`

用途：

- 创建实例时不知道 `resourceId` 怎么填
- 不知道现有常用镜像有哪些
- 不知道挂载怎么写
- 不知道 VPC / 安全组怎么填
- 不知道 SSH/Forwarding 常见模式

---

## 7. 创建实例：两种方式

当前支持两种创建方式：

1. **方案 A：显式参数创建**
2. **方案 B：按现有实例复用创建**

---

## 8. 方案 A：显式参数创建

适合：

- 明确知道自己要什么
- 想精确控制
- 想自己指定镜像/资源/挂载/优先级/网络

### 8.1 创建 CPU 实例

```bash
./pai-dsw-cli.js create-cpu <instanceName> <workspaceId> <resourceId> <imageUrl> [cpu] [memory] [priority] [datasetsArg]
```

示例：

```bash
./pai-dsw-cli.js create-cpu test-api-cpu 590221 quotai7l7gqmouqw dsw-registry-vpc.cn-hangzhou.cr.aliyuncs.com/pai/python:3.10.19-gpu-cu126-ubuntu22.04-3995b779-1764339017 8 16GB 5
```

### 8.2 创建 GPU 实例

```bash
./pai-dsw-cli.js create-gpu <instanceName> <workspaceId> <resourceId> <imageUrl> [cpu] [gpu] [memory] [gpuType] [priority] [datasetsArg] [vpcId] [vSwitchId] [securityGroupId] [forwardInfosArg]
```

示例：

```bash
./pai-dsw-cli.js create-gpu test-api-gpu 590221 quotai7l7gqmouqw dsw-registry-vpc.cn-hangzhou.cr.aliyuncs.com/pai/python:3.10.19-gpu-cu126-ubuntu22.04-3995b779-1764339017 8 1 32GB - 5
```

### 8.3 datasetsArg 格式

```text
uri|mountPath|mountAccess|dynamic
```

多个挂载之间用英文逗号分隔。

#### 示例：挂 OSS

```bash
./pai-dsw-cli.js create-gpu test-api-gpu-mount 590221 quotai7l7gqmouqw dsw-registry-vpc.cn-hangzhou.cr.aliyuncs.com/pai/python:3.10.19-gpu-cu126-ubuntu22.04-3995b779-1764339017 8 1 32GB - 5 "oss://wuji-bucket-hangzhou.oss-cn-hangzhou-internal.aliyuncs.com/|/oss|RW|false"
```

#### 示例：挂 OSS + CPFS

```bash
./pai-dsw-cli.js create-gpu test-api-gpu-mount2 590221 quotai7l7gqmouqw dsw-registry-vpc.cn-hangzhou.cr.aliyuncs.com/pai/python:3.10.19-gpu-cu126-ubuntu22.04-3995b779-1764339017 8 1 32GB - 5 "oss://wuji-bucket-hangzhou.oss-cn-hangzhou-internal.aliyuncs.com/|/oss|RW|false,bmcpfs://cpfs-00000ub3ici1dnniit2i0-000001.cn-hangzhou.cpfs.aliyuncs.com/|/cpfs|RW|false"
```

### 8.4 forwardInfosArg 格式（SSH/WAM/端口转发）

```text
name|forwardPort|externalPort|accessType1+accessType2|sshPublicKey
```

多个规则之间用英文逗号分隔。

#### 示例：SSH

```text
SSH|22|-|internet|ssh-ed25519 AAAA...
```

#### 示例：WAM

```text
WAM|8848|8848|internet|-
```

#### 示例：SSH + WAM

```text
SSH|22|-|intranet+internet|ssh-ed25519 AAAA...,WAM|8848|8848|intranet+internet|-
```

---

## 9. 方案 B：按现有实例复用创建

适合：

- 已经有一个正确配置的样板实例
- 不想重新填一堆参数
- 想快速复制一个新实例

### 9.1 基本用法

```bash
./pai-dsw-cli.js create-like <sourceInstanceIdOrName> <newInstanceName> [includeVpc=true|false] [cpu] [gpu] [memory] [priority]
```

默认：

- `includeVpc=false`
- 即默认不复制 VPC / SSH / forwardInfos

它会自动复用源实例的：

- `workspaceId`
- `resourceId`
- `imageUrl`
- `priority`
- `datasets`
- `requestedResource`

### 9.2 示例：最简单克隆

按实例名克隆：

```bash
./pai-dsw-cli.js create-like test-api-gpu test-api-gpu-copy
```

按实例 ID 克隆：

```bash
./pai-dsw-cli.js create-like dsw-58tk7fb66e9em9gjqm test-api-gpu-copy
```

### 9.3 示例：连 VPC/SSH 一起复用

```bash
./pai-dsw-cli.js create-like dsw-58tk7fb66e9em9gjqm test-api-gpu-copy true
```

### 9.4 示例：克隆时覆盖资源规格

```bash
./pai-dsw-cli.js create-like test-api-gpu test-api-gpu-copy false 16 2 64GB 5
```

含义：

- 从 `test-api-gpu` 继承配置
- 不复制 VPC
- CPU 改为 `16`
- GPU 改为 `2`
- 内存改为 `64GB`
- 优先级改为 `5`

### 9.5 配置文件创建

当命令行参数太长时，推荐用 JSON 配置：

```bash
./pai-dsw-cli.js create --file ./pai-dsw-create.example.json
```

示例模板：

- `pai-dsw-create.example.json`

模板已包含：

- GPU 资源配置
- OSS / CPFS 挂载样例
- VPC / vSwitch / securityGroup 样例
- SSH 转发样例
- environmentVariables 示例

> 注意：模板里的 `SSHPublicKey` 只是占位符，使用前请替换成你自己的公钥。

---

## 10. 当前环境下的重要结论

根据实测，当前 DSW 列表查询有以下规律：

1. `GetInstance(instanceId)` 可以稳定查单实例详情
2. `ListInstances(workspaceId)` 不能稳定返回完整列表
3. `ListInstances(workspaceId + createUserId + resourceId)` 会缩小到某个用户的实例
4. `ListInstances(workspaceId + resourceId)` 当前可以返回工作空间下多用户实例列表
5. 因此，如果目标是“查看所有实例”，当前最推荐命令是：

```bash
./pai-dsw-cli.js instances 590221 - - quotai7l7gqmouqw
```

---

## 11. 当前已知环境参数

### 工作空间

- 名称：`ai_hz_gpu`
- `workspaceId`：`590221`

### 已验证资源组

- `resourceId`：`quotai7l7gqmouqw`

### 当前环境中常见网络资源

- `vpcId`：`vpc-bp1w4vnrtyrs76z1uyj4c`
- `vSwitchId`：`vsw-bp1fv5lj7oh7hbii0j0ae`
- `securityGroupId`：`sg-bp1hzayjxnkruu2rg26j`

### 已验证优先级候选

- `1`
- `4`
- `5`
- `9`

---

## 12. 常用命令速查

### 看 GPU 规格

```bash
./pai-dsw-cli.js specs GPU
```

### 看 CPU 规格

```bash
./pai-dsw-cli.js specs CPU
```

### 看用户配置

```bash
./pai-dsw-cli.js userconfig
```

### 看单实例详情

```bash
./pai-dsw-cli.js instance dsw-cdzloepdy4moysn0ps
```

### 看 workspace + resourceId 下所有实例

```bash
./pai-dsw-cli.js instances 590221 - - quotai7l7gqmouqw
```

### 看适合选择的精简列表

```bash
./pai-dsw-cli.js picklist 590221 - quotai7l7gqmouqw
```

### 看适合人类阅读的摘要列表

```bash
./pai-dsw-cli.js picktext 590221 - quotai7l7gqmouqw
```

### 发现可复用资源

```bash
./pai-dsw-cli.js discover 590221 - quotai7l7gqmouqw
```

### 启动实例

```bash
./pai-dsw-cli.js start <instanceId>
```

### 停止实例

```bash
./pai-dsw-cli.js stop <instanceId>
```

### 删除实例

```bash
./pai-dsw-cli.js delete <instanceId>
```

### 显式创建 GPU 实例

```bash
./pai-dsw-cli.js create-gpu <instanceName> <workspaceId> <resourceId> <imageUrl> [cpu] [gpu] [memory] [gpuType] [priority] [datasetsArg] [vpcId] [vSwitchId] [securityGroupId] [forwardInfosArg]
```

### 按样板克隆实例

```bash
./pai-dsw-cli.js create-like <sourceInstanceIdOrName> <newInstanceName> [includeVpc=true|false] [cpu] [gpu] [memory] [priority]
```

### 按 JSON 配置创建实例

```bash
./pai-dsw-cli.js create --file ./pai-dsw-create.example.json
```

---

## 13. 安全提醒

你在调试过程中返回结果里可能包含敏感信息，例如：

- AK/SK
- SSH 公钥
- EIP
- VPC / vSwitch / SecurityGroup
- 实例访问 URL

建议：

- 不要把完整原始返回随意外发
- AccessKey 一旦贴到聊天或日志里，应尽快轮换
