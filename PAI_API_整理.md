# 阿里云 PAI API 使用整理

> 基于阿里云官方帮助中心公开文档整理，重点放在“怎么调 API、有哪些 API、适合干什么”。
>
> 主要参考：
> - 产品总览：<https://help.aliyun.com/zh/pai/product-overview/what-is-machine-learning-platform-for-ai/>
> - PAI-DSW API 概览：<https://help.aliyun.com/zh/pai/developer-reference/api-pai-dsw-2022-01-01-overview>
> - PAI-EAS API 概览：<https://help.aliyun.com/zh/pai/developer-reference/api-eas-2021-07-01-overview>

---

## 1. 先说结论：PAI 的 API 不是一个统一大接口

阿里云 PAI 是一个平台型产品，但从 API 视角看，至少要拆成下面这几类来理解：

1. **PAI-DSW API**
   - 管理交互式开发实例（Notebook / VSCode / Terminal 开发机）
   - 适合做：创建开发环境、启停实例、查监控、做快照、自动关机、拿临时 Token

2. **PAI-EAS API**
   - 管理在线推理服务、资源组、服务伸缩、网关、压测
   - 适合做：部署模型服务、更新服务版本、获取服务访问端点、查日志、做自动扩缩容

3. **模型推理调用接口（服务级调用）**
   - 这个和“管理型 OpenAPI”不同
   - 你先用 EAS OpenAPI 创建/查询服务，再通过服务暴露的 endpoint 去做真正的在线预测调用
   - 也就是说：
     - **EAS OpenAPI** = 管理服务
     - **EAS 服务 endpoint** = 调模型

4. **Model Gallery / Designer / DLC 等能力**
   - 从产品上属于 PAI 体系，但你给的这批公开“API 概览”里，明确可抓到的官方 OpenAPI 重点是 **DSW** 和 **EAS**。
   - Model Gallery 更像是对 DLC/EAS 的上层封装，不是“单独一套你必须直接调的统一 API”。

所以如果你要“搞清楚 PAI API 怎么用”，核心就是先把 **DSW 管理 API** 和 **EAS 管理 API + 服务调用接口** 吃透。

---

## 2. 调用前的共同规则

### 2.1 鉴权

官方文档明确写了：

- **PAI-DSW（pai-dsw/2022-01-01）使用 ROA 风格 OpenAPI 签名**
- **PAI-EAS（eas/2021-07-01）使用 ROA 风格 OpenAPI 签名**
- 调用前需要准备 **阿里云账号 / RAM 身份 + AccessKey**
- 官方优先建议：
  - 用 **阿里云 SDK** 调
  - 不建议一开始自己手搓签名

也就是说，实际接入时建议优先路线是：

1. 开通 PAI 相关产品权限
2. 准备 RAM 用户 / 角色与 AccessKey
3. 使用官方 SDK
4. 只有 SDK 不满足时才考虑自签名

### 2.2 SDK 下载入口

- DSW SDK：<https://api.aliyun.com/api-tools/sdk/pai-dsw?version=2022-01-01>
- EAS SDK：<https://api.aliyun.com/api-tools/sdk/eas?version=2021-07-01>

### 2.3 API 风格

PAI 这两套管理 API 都是 **ROA（RESTful OpenAPI）** 风格，不是 RPC 风格。

你实际写代码时，通常不需要关心底层签名细节，只要：

- 选对产品：`pai-dsw` 或 `eas`
- 选对版本：`2022-01-01` 或 `2021-07-01`
- 用 SDK 初始化客户端
- 传入请求对象

---

## 3. PAI 整体产品链路，和 API 落点对应关系

PAI 平台从产品上覆盖：

- 数据标注（iTAG）
- 交互式开发（DSW）
- 可视化建模（Designer）
- 分布式训练（DLC）
- 在线部署（EAS）
- 模型广场（Model Gallery）

但从你现在最需要的“API 使用”角度，建议按下面理解：

- **开发环境编排**：DSW API
- **训练后模型上线 / 在线推理**：EAS API
- **最终业务请求打模型**：EAS 服务 endpoint
- **零代码模型部署/微调**：Model Gallery（背后常常还是落到 DLC/EAS）

换句话说，真正最常用的两类程序化能力是：

- `DSW OpenAPI`
- `EAS OpenAPI + EAS 推理调用`

---

## 4. PAI-DSW API：交互式开发实例管理

### 4.1 DSW 是干什么的

DSW = Data Science Workshop。

它本质上是云上的 AI 开发机，支持：

- Notebook
- VSCode
- Terminal
- 挂载 OSS / NAS / CPFS
- 使用 CPU / GPU 规格

如果你想自动化管理这些开发实例，就调 DSW API。

### 4.2 DSW API 版本

- **产品名**：`pai-dsw`
- **版本**：`2022-01-01`

### 4.3 DSW API 能干什么

#### A. 实例生命周期管理

这是最核心的一组：

- `CreateInstance`：创建实例
- `DeleteInstance`：删除实例
- `UpdateInstance`：更新实例属性
- `StartInstance`：启动实例
- `StopInstance`：停止实例
- `GetInstance`：查询实例详情
- `ListInstances`：查询实例列表
- `DeleteInstances`：批量删除实例
- `StopInstances`：批量停止实例
- `GetInstanceEvents`：获取实例事件
- `UpdateInstanceLabels`：更新实例标签
- `DeleteInstanceLabels`：删除实例标签

**典型用法：**

- 平台自动给用户创建一个 Notebook 开发环境
- 夜间批量停止空闲实例节省成本
- 通过标签管理不同项目组的实例
- 查询实例状态，决定是否允许用户进入开发环境

#### B. 生命周期与监控

- `GetLifecycle`：获取实例生命周期
- `GetInstanceMetrics`：获取实例运行资源指标
- `GetMetrics`：获取实例 Metrics 指标

**适合做：**

- 拉 CPU / 内存 / GPU 等资源使用情况
- 结合自动化告警和运维面板
- 判断实例是否异常、是否闲置

#### C. 实例快照

- `CreateInstanceSnapshot`：创建快照
- `DeleteInstanceSnapshot`：删除快照
- `GetInstanceSnapshot`：获取快照详情
- `ListInstanceSnapshot`：查询快照列表

**适合做：**

- 在升级环境前做备份
- 复用开发环境模板
- 故障恢复

#### D. 自动关机能力

1. **定时关机**
   - `CreateInstanceShutdownTimer`
   - `DeleteInstanceShutdownTimer`
   - `GetInstanceShutdownTimer`

2. **闲置自动关机**
   - `CreateIdleInstanceCuller`
   - `DeleteIdleInstanceCuller`
   - `GetIdleInstanceCuller`

**适合做：**

- 控成本
- 学生/开发者实例下班自动停机
- GPU 开发环境闲置自动回收

#### E. 规格与用户信息

- `ListEcsSpecs`：查看可用 ECS 规格
- `GetUserConfig`：查询用户信息

**适合做：**

- 创建实例前动态展示可选规格
- 根据用户配置决定默认实例模板

#### F. 诊断、临时鉴权、日志、健康检查

- `CreateDiagnosis`：诊断实例问题
- `GetToken`：获取实例临时鉴权信息
- `GetUserCommand`：获取用户自定义命令
- `ListSystemLogs`：系统日志（官方标明待下线，不建议新用）
- `CreateSanityCheckTask`：提交异步健康检查任务
- `GetSanityCheckTask`：查询健康检查结果

**这里特别重要的是 `GetToken`：**

它适合在你自己的平台里做“代用户进入 DSW 实例”这类场景，先通过管理 API 拿到实例临时鉴权信息，再拼接访问链路。

#### G. 临时文件相关

- `CreateTempFile`
- `CreateTempFileTask`
- `DeleteTempFile`
- `DeleteTempFileTask`
- `DeleteTempFileTasks`
- `GetTempFile`
- `GetTempFileTask`
- `ListTempFiles`
- `UpdateTempFile`
- `UpdateTempFileTask`

这组更偏平台内部文件中转 / 临时文件任务管理，通常不是普通“模型上线”场景的第一优先 API。

### 4.4 DSW 的典型自动化流程

#### 流程 1：自动创建开发环境

1. 调 `ListEcsSpecs` 确认可用规格
2. 调 `CreateInstance` 创建实例
3. 调 `GetInstance` / `ListInstances` 轮询状态
4. 调 `GetToken` 获取临时访问凭证
5. 把访问入口发给用户

#### 流程 2：空闲治理

1. 调 `ListInstances` 拉全量实例
2. 调 `GetInstanceMetrics` 查看活跃度
3. 对长期闲置实例调用 `CreateIdleInstanceCuller`
4. 或直接 `StopInstance` / `StopInstances`

#### 流程 3：故障排查

1. 调 `GetInstanceEvents` 看系统事件
2. 调 `CreateDiagnosis`
3. 调 `CreateSanityCheckTask`
4. 用 `GetSanityCheckTask` 查详细检查结果

---

## 5. PAI-EAS API：在线服务、资源、网关、压测

### 5.1 EAS 是干什么的

EAS = Elastic Algorithm Service。

它是 PAI 的在线推理 / 在线服务能力，负责把模型变成可调用服务。

你可以用它做：

- 部署传统 ML 模型
- 部署深度学习推理服务
- 部署大模型推理服务
- 做版本切换、回滚、扩缩容
- 暴露内外网访问地址
- 做压测、日志查询、诊断

### 5.2 EAS API 版本

- **产品名**：`eas`
- **版本**：`2021-07-01`

### 5.3 EAS API 按能力分组

#### A. 服务管理（最核心）

##### 创建/删除/更新/启停

- `CreateService`：创建服务
- `CreateAppService`：创建应用服务（偏大模型推理能力入口）
- `UpdateService`：更新服务
- `UpdateAppService`：更新应用服务
- `DeleteService`：删除服务
- `StartService`：启动服务
- `StopService`：停止服务
- `RestartService`：重启服务
- `CloneService`：复制服务
- `CommitService`：将开发态容器提交为新镜像并重新部署
- `DevelopService`：进入/退出开发模式
- `UpdateServiceVersion`：切换历史版本，支持回滚

##### 查询

- `DescribeService`：查询服务详情
- `ListServices`：查询服务列表
- `ListServiceVersions`：查询服务历史版本
- `ListServiceInstances`：查询服务实例列表
- `ListServiceContainers`：查询服务容器列表
- `DescribeServiceEvent`：查询服务事件
- `DescribeServiceLog`：查看服务日志
- `DescribeServiceDiagnosis`：查看服务诊断
- `DescribeServiceInstanceDiagnosis`：查看实例诊断

##### 标签 / 实例属性 / 安全锁 / 服务组

- `UpdateServiceLabel`
- `DeleteServiceLabel`
- `UpdateServiceInstance`
- `UpdateServiceSafetyLock`
- `UpdateGroup`
- `DescribeGroup`
- `ListGroups`
- `DescribeGroupEndpoints`

**典型用法：**

- 自动部署模型服务
- 做蓝绿/灰度/回滚
- 看日志定位线上问题
- 查询各实例健康状况

#### B. 服务伸缩

##### 自动扩缩容

- `CreateServiceAutoScaler`
- `UpdateServiceAutoScaler`
- `DeleteServiceAutoScaler`
- `DescribeServiceAutoScaler`

##### 定时扩缩容

- `CreateServiceCronScaler`
- `UpdateServiceCronScaler`
- `DeleteServiceCronScaler`
- `DescribeServiceCronScaler`

##### 直接伸缩

- `ScaleService`
- `UpdateService`（如果只改 `metadata.instance` 字段，也可用于伸缩）

**适合做：**

- 按 QPS、CPU、并发数自动扩容
- 白天/晚上的定时容量切换
- 短期活动期间临时扩容

#### C. 流量与发布

- `ReleaseService`：调整服务流量权重和流量状态
- `CreateServiceMirror`：开通流量镜像
- `UpdateServiceMirror`：更新流量镜像配置
- `DeleteServiceMirror`：关闭流量镜像
- `DescribeServiceMirror`：查看流量镜像配置

**适合做：**

- 灰度发布
- 新版本影子流量验证
- A/B 验证

#### D. 服务访问入口与连接信息

- `DescribeServiceEndpoints`：获取服务端点列表
- `DescribeServiceSignedUrl`：获取服务免登录 Web 链接
- `CreateServiceInstanceToken`：获取连接服务实例容器的 token 和 websocket 地址

**这组非常关键：**

- `DescribeServiceEndpoints` 常用于拿真正业务调用地址
- `CreateServiceInstanceToken` 更偏容器实例级运维/调试访问
- `DescribeServiceSignedUrl` 更偏 Web 化访问入口

#### E. 资源组

EAS 对资源组支持很全，分两类概念：

1. **虚拟资源组**
   - `CreateVirtualResource`
   - `UpdateVirtualResource`
   - `DeleteVirtualResource`
   - `DescribeVirtualResource`
   - `ListVirtualResource`

2. **专属资源组 / 资源实例**
   - `CreateResource`
   - `DeleteResource`
   - `UpdateResource`
   - `DescribeResource`
   - `ListResources`
   - `CreateResourceInstances`
   - `DeleteResourceInstances`
   - `ListResourceInstances`
   - `UpdateResourceInstance`
   - `MigrateResourceInstance`
   - `ListResourceServices`
   - `ListResourceInstanceWorker`

##### 资源组的附加能力

- VPC 直连：
  - `UpdateResourceDLink`
  - `DeleteResourceDLink`
  - `DescribeResourceDLink`

- 日志投递：
  - `CreateResourceLog`
  - `DeleteResourceLog`
  - `DescribeResourceLog`

- 机器实例标签：
  - `UpdateResourceInstanceLabel`
  - `DeleteResourceInstanceLabel`

**适合做：**

- 给核心服务准备专属算力池
- 管理资源组中的机器实例
- 打通专网访问链路
- 给资源组统一接入日志系统

#### F. 压测任务

- `CreateBenchmarkTask`
- `DeleteBenchmarkTask`
- `DescribeBenchmarkTask`
- `DescribeBenchmarkTaskReport`
- `ListBenchmarkTask`
- `StartBenchmarkTask`
- `StopBenchmarkTask`
- `UpdateBenchmarkTask`

**适合做：**

- 上线前压测模型服务
- 比较不同规格/不同版本延迟吞吐
- 生成性能测试报告

#### G. 私有网关

网关相关 API 很完整：

- `CreateGateway`
- `UpdateGateway`
- `DeleteGateway`
- `DescribeGateway`
- `ListGateway`
- `AttachGatewayDomain`
- `DetachGatewayDomain`
- `ListGatewayDomains`
- `CreateAclPolicy`
- `DeleteAclPolicy`
- `ListAclPolicy`
- `UpdateGatewayLabel`
- `DeleteGatewayLabel`

内网访问端点 / 跨 VPC：

- `CreateGatewayIntranetLinkedVpc`
- `ListGatewayIntranetLinkedVpc`
- `DeleteGatewayIntranetLinkedVpc`
- `ListGatewayIntranetSupportedZone`
- `CreateGatewayIntranetLinkedVpcPeer`
- `ListGatewayIntranetLinkedVpcPeer`
- `DeleteGatewayIntranetLinkedVpcPeer`

**适合做：**

- 给 EAS 服务挂私有接入网关
- 自定义域名
- 设置 ACL 白名单
- 跨 VPC 打通内网访问

#### H. 其他能力

- `DescribeRegions`：查询可用地域
- `DescribeMachineSpec`：查询可用机器规格
- `DescribeSpotDiscountHistory`：查询抢占式实例历史价格
- `ReinstallTenantAddon`：重置租户配置
- 故障注入：
  - `CreateFaultInjection`
  - `DeleteFaultInjection`
  - `ListServiceInstanceFaultInjectionInfo`
- `ListTenantAddons`

这部分偏运维、平台能力或高级测试。

---

## 6. EAS 真正“给业务调用模型”的方式

这个很容易混淆，单独说。

### 6.1 管理 API 不等于推理调用 API

很多人会以为 `CreateService` 之后，后面还是继续通过某个 OpenAPI 去传入 prompt / 图片 / 向量做预测。

**不是。**

通常流程是：

1. 用 **EAS OpenAPI** 创建或更新服务
2. 用 `DescribeServiceEndpoints` 获取服务访问端点
3. 业务系统对这个服务 endpoint 发起 HTTP 请求
4. 由 endpoint 背后的模型服务返回推理结果

所以真正在线预测调用，多数时候是：

- 你自己 `POST` 请求到 EAS 服务地址
- 请求体格式由你部署的模型服务/Processor 决定
- 这部分不是统一的“所有模型一个格式”

### 6.2 为什么会这样

因为 EAS 更像一个“模型服务托管平台”，不是只有一种固定模型。

你部署的可能是：

- sklearn/xgboost 分类器
- 自定义 PyTorch 服务
- 多模态推理服务
- OpenAI 兼容接口包装的大模型
- 文本 embedding 服务

所以：

- **管理面**：统一，走 EAS OpenAPI
- **数据面**：不完全统一，取决于服务本身暴露的协议

### 6.3 业务接入时应怎么设计

最稳的做法是把接入分成两层：

#### 层 1：平台管理层

负责：

- 创建服务
- 更新版本
- 查 endpoint
- 看日志
- 配置伸缩
- 压测

这一层调 **EAS OpenAPI**。

#### 层 2：业务调用层

负责：

- 把业务请求发到服务 endpoint
- 处理模型的输入输出协议
- 做重试、超时、熔断、鉴权

这一层调 **EAS 服务地址**。

---

## 7. DSW 和 EAS 怎么配合

这是 PAI 最常见的工程链路：

1. **在 DSW 开发/调试模型**
2. 训练完成后产出模型文件 / 镜像 / 推理代码
3. **在 EAS 部署服务**
4. 通过 `DescribeServiceEndpoints` 拿服务地址
5. 业务侧直接请求 endpoint

所以一个比较完整的自动化平台可以是：

- 用 DSW API 管理开发机
- 用 EAS API 管理推理服务
- 用你自己的业务网关来调用最终 endpoint

---

## 8. 常见实战场景怎么选 API

### 场景 1：我想自动给算法工程师开开发机

用 **DSW API**：

- `ListEcsSpecs`
- `CreateInstance`
- `GetInstance`
- `GetToken`
- `StopInstance` / `DeleteInstance`

### 场景 2：我想自动部署一个模型推理服务

用 **EAS API**：

- `CreateService` 或 `CreateAppService`
- `DescribeService`
- `DescribeServiceEndpoints`
- `UpdateService`
- `ListServiceVersions`
- `UpdateServiceVersion`

### 场景 3：我想做灰度发布 / 流量镜像

用 **EAS API**：

- `ReleaseService`
- `CreateServiceMirror`
- `UpdateServiceMirror`
- `DeleteServiceMirror`

### 场景 4：我想做服务自动扩缩容

用 **EAS API**：

- `CreateServiceAutoScaler`
- `UpdateServiceAutoScaler`
- `DescribeServiceAutoScaler`
- `DeleteServiceAutoScaler`

### 场景 5：我想让 GPU 开发机闲置自动停机

用 **DSW API**：

- `CreateIdleInstanceCuller`
- `GetIdleInstanceCuller`
- `DeleteIdleInstanceCuller`

### 场景 6：我想排查线上模型服务异常

用 **EAS API**：

- `DescribeService`
- `DescribeServiceEvent`
- `DescribeServiceLog`
- `DescribeServiceDiagnosis`
- `DescribeServiceInstanceDiagnosis`
- `ListServiceInstances`

### 场景 7：我想给推理服务配私网和白名单

用 **EAS 网关 API**：

- `CreateGateway`
- `AttachGatewayDomain`
- `CreateAclPolicy`
- `CreateGatewayIntranetLinkedVpc`

---

## 9. 推荐你采用的接入方法

### 9.1 优先用 SDK，不要先手写签名

原因很简单：

- PAI 用的是 ROA 签名
- 自签复杂
- 阿里云官方也明确更推荐 SDK

### 9.2 接入顺序建议

如果你是从 0 开始接：

#### 第一步：先打通 DSW 管理最小闭环

- `ListEcsSpecs`
- `CreateInstance`
- `GetInstance`
- `GetToken`
- `StopInstance`

#### 第二步：再打通 EAS 服务最小闭环

- `CreateService`
- `DescribeService`
- `DescribeServiceEndpoints`
- 对 endpoint 发业务请求
- `DeleteService`

#### 第三步：最后再做高级能力

- 自动扩缩容
- 流量镜像
- 压测
- 私有网关
- 专属资源组

这样最稳。

---

## 10. 一份“速查表”

### 10.1 如果你问“开发机相关 API 是哪些？”

答：看 **PAI-DSW API**。

核心是：

- `CreateInstance`
- `StartInstance`
- `StopInstance`
- `GetInstance`
- `ListInstances`
- `GetToken`
- `GetInstanceMetrics`
- `CreateInstanceSnapshot`
- `CreateIdleInstanceCuller`

### 10.2 如果你问“模型在线部署相关 API 是哪些？”

答：看 **PAI-EAS API**。

核心是：

- `CreateService`
- `UpdateService`
- `DeleteService`
- `DescribeService`
- `DescribeServiceEndpoints`
- `ListServices`
- `DescribeServiceLog`
- `CreateServiceAutoScaler`
- `ReleaseService`

### 10.3 如果你问“真正发 prompt/特征数据去推理走哪个 API？”

答：**不是直接走 EAS 管理 OpenAPI**，而是：

- 先用 `DescribeServiceEndpoints` 拿服务地址
- 再对服务地址发 HTTP 请求
- 请求体格式由部署的服务定义

---

## 11. 一个比较靠谱的认知模型

你可以把 PAI API 理解成三层：

### 第一层：平台能力层

- DSW
- EAS
- 资源组
- 网关
- 压测

这层主要走 **OpenAPI + SDK**。

### 第二层：模型服务层

- 具体某个 EAS 服务
- 具体某个 endpoint

这层主要走 **业务 HTTP 请求**。

### 第三层：产品封装层

- Model Gallery
- Quick Start
- 一键部署

这层更偏控制台产品体验，本质上常常还是回落到前两层能力。

---

## 12. 我帮你提炼的重点

如果你只记最重要的几件事，记这几条就够了：

1. **PAI API 目前最值得抓的是 DSW 和 EAS 两套。**
2. **两者都是 ROA 风格 OpenAPI，建议直接用官方 SDK。**
3. **DSW API 管开发环境，EAS API 管在线推理服务。**
4. **真正模型推理请求一般不是继续调 EAS 管理 API，而是调服务 endpoint。**
5. **Model Gallery 更像上层封装，不等于一套独立统一的底层 API。**
6. **如果做企业平台接入，最推荐的主线就是：DSW 管开发 -> EAS 管部署 -> endpoint 做推理。**

---

## 13. 官方文档入口

- PAI 产品总览：<https://help.aliyun.com/zh/pai/product-overview/what-is-machine-learning-platform-for-ai/>
- PAI 文档首页：<https://help.aliyun.com/zh/pai/>
- DSW API 概览：<https://help.aliyun.com/zh/pai/developer-reference/api-pai-dsw-2022-01-01-overview>
- EAS API 概览：<https://help.aliyun.com/zh/pai/developer-reference/api-eas-2021-07-01-overview>
- 阿里云 OpenAPI SDK 工具页：<https://api.aliyun.com/>

---

## 14. 后续建议

如果你下一步是要“真正落代码”，最值得继续做的是这 3 件事：

1. 挑一个语言（Python / Java / Go / Node.js）
2. 我按这个语言给你写一份 **DSW SDK 调用示例**
3. 再给你写一份 **EAS 创建服务 + 获取 endpoint + 调推理接口** 的完整 demo

这样就不是“整理文档”了，而是直接能接项目。
