#!/usr/bin/env node
const fs = require('fs');
const PAI_DSW = require('@alicloud/pai-dsw20220101');

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

function optional(name, fallback) {
  return process.env[name] || fallback;
}

function parseBool(value, fallback = false) {
  if (value === undefined || value === null || value === '-') {
    return fallback;
  }
  if (value === true || value === 'true' || value === '1' || value === 'yes') {
    return true;
  }
  if (value === false || value === 'false' || value === '0' || value === 'no') {
    return false;
  }
  return fallback;
}

function parseDatasetsArg(raw) {
  if (!raw || raw === '-') {
    return [];
  }
  return raw.split(',').filter(Boolean).map((item) => {
    const parts = item.split('|');
    const uri = parts[0];
    const mountPath = parts[1];
    const mountAccess = parts[2] || 'RW';
    const dynamic = parseBool(parts[3], false);
    if (!uri || !mountPath) {
      throw new Error('Invalid datasets argument. Format: uri|mountPath|mountAccess|dynamic');
    }
    return new PAI_DSW.CreateInstanceRequestDatasets({
      uri,
      mountPath,
      mountAccess,
      dynamic,
    });
  });
}

function parseForwardInfosArg(raw) {
  if (!raw || raw === '-') {
    return [];
  }
  return raw.split(',').filter(Boolean).map((item) => {
    const parts = item.split('|');
    const name = parts[0];
    const forwardPort = parts[1];
    const externalPort = parts[2] && parts[2] !== '-' ? parts[2] : undefined;
    const accessTypeRaw = parts[3] && parts[3] !== '-' ? parts[3] : 'internet';
    const sshPublicKey = parts[4] && parts[4] !== '-' ? parts[4] : undefined;
    if (!name || !forwardPort) {
      throw new Error('Invalid forwardInfos argument. Format: name|forwardPort|externalPort|accessType1+accessType2|sshPublicKey');
    }
    return {
      name,
      forwardPort: String(forwardPort),
      externalPort: externalPort ? String(externalPort) : undefined,
      accessType: accessTypeRaw.split('+').filter(Boolean),
      enable: true,
      SSHPublicKey: sshPublicKey,
    };
  });
}

function buildCreateRequestFromFile(configPath) {
  const raw = fs.readFileSync(configPath, 'utf8');
  const cfg = JSON.parse(raw);

  const reqBody = {
    accessibility: cfg.accessibility || 'PRIVATE',
    instanceName: cfg.instanceName,
    workspaceId: cfg.workspaceId !== undefined ? String(cfg.workspaceId) : undefined,
    resourceId: cfg.resourceId,
    imageUrl: cfg.imageUrl,
    imageId: cfg.imageId,
    priority: cfg.priority,
    workspaceSource: cfg.workspaceSource,
    environmentVariables: cfg.environmentVariables,
  };

  if (cfg.requestedResource) {
    reqBody.requestedResource = new PAI_DSW.CreateInstanceRequestRequestedResource({
      CPU: cfg.requestedResource.CPU !== undefined ? String(cfg.requestedResource.CPU) : undefined,
      GPU: cfg.requestedResource.GPU !== undefined ? String(cfg.requestedResource.GPU) : undefined,
      GPUType: cfg.requestedResource.GPUType,
      memory: cfg.requestedResource.memory !== undefined ? String(cfg.requestedResource.memory) : undefined,
      sharedMemory: cfg.requestedResource.sharedMemory !== undefined ? String(cfg.requestedResource.sharedMemory) : undefined,
    });
  }

  if (Array.isArray(cfg.datasets)) {
    reqBody.datasets = cfg.datasets.map((ds) => new PAI_DSW.CreateInstanceRequestDatasets(ds));
  }

  if (cfg.userVpc) {
    reqBody.userVpc = new PAI_DSW.CreateInstanceRequestUserVpc(cfg.userVpc);
  }

  return new PAI_DSW.CreateInstanceRequest(reqBody);
}

function summarizeInstances(instances) {
  return (instances || []).map((x, i) => {
    const rr = x.requestedResource || {};
    return `${String(i + 1).padStart(2, ' ')}. ${x.instanceName} | ${x.status} | ${x.acceleratorType} | CPU ${rr.CPU || '-'} GPU ${rr.GPU || '-'} MEM ${rr.memory || '-'} | ${x.instanceId}`;
  }).join('\n');
}

function printUsage() {
  console.log(`PAI DSW CLI

Commands:
  specs [CPU|GPU]
  userconfig
  instance <instanceId>
  instances [workspaceId] [instanceName] [createUserId] [resourceId]
  picklist [workspaceId] [createUserId] [resourceId]
  picktext [workspaceId] [createUserId] [resourceId]
  discover [workspaceId] [createUserId] [resourceId]
  start <instanceId>
  stop <instanceId> [true|false]
  delete <instanceId>
  create-cpu <instanceName> <workspaceId> <resourceId> <imageUrl> [cpu] [memory] [priority] [datasetsArg]
  create-gpu <instanceName> <workspaceId> <resourceId> <imageUrl> [cpu] [gpu] [memory] [gpuType] [priority] [datasetsArg] [vpcId] [vSwitchId] [securityGroupId] [forwardInfosArg]
  create-like <sourceInstanceIdOrName> <newInstanceName> [includeVpc=true|false] [cpu] [gpu] [memory] [priority]
  create --file <config.json>
`);
}

function createClient() {
  const regionId = optional('ALIBABA_CLOUD_REGION_ID', 'cn-beijing');
  return new PAI_DSW.default({
    accessKeyId: required('ALIBABA_CLOUD_ACCESS_KEY_ID'),
    accessKeySecret: required('ALIBABA_CLOUD_ACCESS_KEY_SECRET'),
    regionId,
    endpoint: `pai-dsw.${regionId}.aliyuncs.com`,
  });
}

async function main() {
  const client = createClient();
  const action = process.argv[2] || 'specs';

  if (action === 'help' || action === '--help' || action === '-h') {
    printUsage();
    return;
  }

  if (action === 'specs') {
    const acceleratorType = process.argv[3] || 'CPU';
    const req = new PAI_DSW.ListEcsSpecsRequest({ pageSize: 20, pageNumber: 1, acceleratorType });
    const res = await client.listEcsSpecs(req);
    console.log(JSON.stringify(res.body, null, 2));
    return;
  }

  if (action === 'instances') {
    const workspaceId = process.argv[3] && process.argv[3] !== '-' ? Number(process.argv[3]) : undefined;
    const instanceName = process.argv[4] && process.argv[4] !== '-' ? process.argv[4] : undefined;
    const createUserId = process.argv[5] && process.argv[5] !== '-' ? process.argv[5] : undefined;
    const resourceId = process.argv[6] && process.argv[6] !== '-' ? process.argv[6] : undefined;
    const req = new PAI_DSW.ListInstancesRequest({ pageSize: 100, pageNumber: 1, workspaceId, instanceName, createUserId, resourceId });
    const res = await client.listInstances(req);
    console.log(JSON.stringify(res.body, null, 2));
    return;
  }

  if (action === 'picklist' || action === 'picktext') {
    const workspaceId = process.argv[3] && process.argv[3] !== '-' ? Number(process.argv[3]) : undefined;
    const createUserId = process.argv[4] && process.argv[4] !== '-' ? process.argv[4] : undefined;
    const resourceId = process.argv[5] && process.argv[5] !== '-' ? process.argv[5] : undefined;
    const req = new PAI_DSW.ListInstancesRequest({ pageSize: 100, pageNumber: 1, workspaceId, createUserId, resourceId });
    const res = await client.listInstances(req);
    const items = (res.body.instances || []).map((x, i) => ({
      index: i + 1,
      instanceId: x.instanceId,
      instanceName: x.instanceName,
      status: x.status,
      workspaceId: x.workspaceId,
      workspaceName: x.workspaceName,
      userId: x.userId,
      userName: x.userName,
      resourceId: x.resourceId,
      resourceName: x.resourceName,
      acceleratorType: x.acceleratorType,
      requestedResource: x.requestedResource,
      imageName: x.imageName,
    }));
    if (action === 'picktext') {
      console.log(summarizeInstances(items.map((x) => ({ ...x, requestedResource: x.requestedResource }))));
    } else {
      console.log(JSON.stringify({ totalCount: res.body.totalCount, items, requestId: res.body.requestId, success: res.body.success }, null, 2));
    }
    return;
  }

  if (action === 'start') {
    const instanceId = process.argv[3];
    if (!instanceId) throw new Error('Usage: ./pai-dsw-cli.js start <instanceId>');
    const res = await client.startInstance(instanceId);
    console.log(JSON.stringify(res.body, null, 2));
    return;
  }

  if (action === 'stop') {
    const instanceId = process.argv[3];
    const saveImageArg = process.argv[4];
    if (!instanceId) throw new Error('Usage: ./pai-dsw-cli.js stop <instanceId> [true|false]');
    const req = new PAI_DSW.StopInstanceRequest({ saveImage: saveImageArg === 'true' });
    const res = await client.stopInstance(instanceId, req);
    console.log(JSON.stringify(res.body, null, 2));
    return;
  }

  if (action === 'delete') {
    const instanceId = process.argv[3];
    if (!instanceId) throw new Error('Usage: ./pai-dsw-cli.js delete <instanceId>');
    const res = await client.deleteInstance(instanceId);
    console.log(JSON.stringify(res.body, null, 2));
    return;
  }

  if (action === 'discover') {
    const workspaceId = process.argv[3] && process.argv[3] !== '-' ? Number(process.argv[3]) : undefined;
    const createUserId = process.argv[4] && process.argv[4] !== '-' ? process.argv[4] : undefined;
    const resourceId = process.argv[5] && process.argv[5] !== '-' ? process.argv[5] : undefined;
    const req = new PAI_DSW.ListInstancesRequest({ pageSize: 100, pageNumber: 1, workspaceId, createUserId, resourceId });
    const res = await client.listInstances(req);
    const instances = res.body.instances || [];
    const uniq = (arr) => [...new Set(arr.filter((x) => x !== undefined && x !== null && x !== ''))];
    const datasets = [];
    const sshHints = [];
    for (const inst of instances) {
      for (const ds of inst.datasets || []) {
        datasets.push({ uri: ds.uri, mountPath: ds.mountPath, mountAccess: ds.mountAccess, dynamic: ds.dynamic, sampleFrom: inst.instanceName });
      }
      for (const fi of (((inst.userVpc || {}).forwardInfos) || [])) {
        sshHints.push({ name: fi.name, forwardPort: fi.forwardPort, externalPort: fi.externalPort, accessType: fi.accessType, hasSshPublicKey: !!fi.SSHPublicKey, sampleFrom: inst.instanceName });
      }
    }
    const imageCatalog = instances.map((inst) => ({ instanceName: inst.instanceName, imageName: inst.imageName, imageUrl: inst.imageUrl, acceleratorType: inst.acceleratorType, requestedResource: inst.requestedResource }));
    const output = {
      totalCount: res.body.totalCount,
      workspaceCandidates: uniq(instances.map((x) => x.workspaceId)).map((id) => ({ workspaceId: id, workspaceName: (instances.find((x) => x.workspaceId === id) || {}).workspaceName })),
      resourceCandidates: uniq(instances.map((x) => x.resourceId)).map((id) => ({ resourceId: id, resourceName: (instances.find((x) => x.resourceId === id) || {}).resourceName })),
      userCandidates: uniq(instances.map((x) => x.userId)).map((id) => ({ userId: id, userName: (instances.find((x) => x.userId === id) || {}).userName })),
      priorityCandidates: uniq(instances.map((x) => x.priority)).sort((a, b) => a - b),
      imageCandidates: imageCatalog,
      vpcCandidates: uniq(instances.map((x) => ((x.userVpc || {}).vpcId))),
      vSwitchCandidates: uniq(instances.map((x) => ((x.userVpc || {}).vSwitchId))),
      securityGroupCandidates: uniq(instances.map((x) => ((x.userVpc || {}).securityGroupId))),
      datasetCandidates: datasets,
      forwardInfoHints: sshHints,
      requestId: res.body.requestId,
      success: res.body.success,
    };
    console.log(JSON.stringify(output, null, 2));
    return;
  }

  if (action === 'create' && process.argv[3] === '--file') {
    const configPath = process.argv[4];
    if (!configPath) throw new Error('Usage: ./pai-dsw-cli.js create --file <config.json>');
    const req = buildCreateRequestFromFile(configPath);
    const res = await client.createInstance(req);
    console.log(JSON.stringify(res.body, null, 2));
    return;
  }

  if (action === 'create-cpu') {
    const instanceName = process.argv[3];
    const workspaceId = process.argv[4];
    const resourceId = process.argv[5];
    const imageUrl = process.argv[6];
    const cpu = process.argv[7] || '8';
    const memory = process.argv[8] || '16GB';
    const priority = process.argv[9] && process.argv[9] !== '-' ? Number(process.argv[9]) : 1;
    const datasetsArg = process.argv[10];
    if (!instanceName || !workspaceId || !resourceId || !imageUrl) throw new Error('Usage: ./pai-dsw-cli.js create-cpu <instanceName> <workspaceId> <resourceId> <imageUrl> [cpu] [memory] [priority] [datasetsArg]');
    const req = new PAI_DSW.CreateInstanceRequest({
      accessibility: 'PRIVATE', instanceName, workspaceId: String(workspaceId), resourceId, imageUrl, priority,
      datasets: parseDatasetsArg(datasetsArg),
      requestedResource: new PAI_DSW.CreateInstanceRequestRequestedResource({ CPU: String(cpu), GPU: '0', memory: String(memory), sharedMemory: String(memory) }),
    });
    const res = await client.createInstance(req);
    console.log(JSON.stringify(res.body, null, 2));
    return;
  }

  if (action === 'create-gpu') {
    const instanceName = process.argv[3];
    const workspaceId = process.argv[4];
    const resourceId = process.argv[5];
    const imageUrl = process.argv[6];
    const cpu = process.argv[7] || '8';
    const gpu = process.argv[8] || '1';
    const memory = process.argv[9] || '32GB';
    const gpuType = process.argv[10];
    const priority = process.argv[11] && process.argv[11] !== '-' ? Number(process.argv[11]) : 1;
    const datasetsArg = process.argv[12];
    const vpcId = process.argv[13] && process.argv[13] !== '-' ? process.argv[13] : undefined;
    const vSwitchId = process.argv[14] && process.argv[14] !== '-' ? process.argv[14] : undefined;
    const securityGroupId = process.argv[15] && process.argv[15] !== '-' ? process.argv[15] : undefined;
    const forwardInfosArg = process.argv[16];
    if (!instanceName || !workspaceId || !resourceId || !imageUrl) throw new Error('Usage: ./pai-dsw-cli.js create-gpu <instanceName> <workspaceId> <resourceId> <imageUrl> [cpu] [gpu] [memory] [gpuType] [priority] [datasetsArg] [vpcId] [vSwitchId] [securityGroupId] [forwardInfosArg]');
    const requestedResource = { CPU: String(cpu), GPU: String(gpu), memory: String(memory), sharedMemory: String(memory) };
    if (gpuType && gpuType !== '-') requestedResource.GPUType = String(gpuType);
    const userVpc = (vpcId && vSwitchId && securityGroupId)
      ? new PAI_DSW.CreateInstanceRequestUserVpc({ vpcId, vSwitchId, securityGroupId, defaultRoute: 'eth0', forwardInfos: parseForwardInfosArg(forwardInfosArg) })
      : undefined;
    const req = new PAI_DSW.CreateInstanceRequest({
      accessibility: 'PRIVATE', instanceName, workspaceId: String(workspaceId), resourceId, imageUrl, priority,
      datasets: parseDatasetsArg(datasetsArg), userVpc,
      requestedResource: new PAI_DSW.CreateInstanceRequestRequestedResource(requestedResource),
    });
    const res = await client.createInstance(req);
    console.log(JSON.stringify(res.body, null, 2));
    return;
  }

  if (action === 'create-like') {
    const source = process.argv[3];
    const newInstanceName = process.argv[4];
    const includeVpc = parseBool(process.argv[5], false);
    const overrideCpu = process.argv[6] && process.argv[6] !== '-' ? process.argv[6] : undefined;
    const overrideGpu = process.argv[7] && process.argv[7] !== '-' ? process.argv[7] : undefined;
    const overrideMemory = process.argv[8] && process.argv[8] !== '-' ? process.argv[8] : undefined;
    const overridePriority = process.argv[9] && process.argv[9] !== '-' ? Number(process.argv[9]) : undefined;
    if (!source || !newInstanceName) throw new Error('Usage: ./pai-dsw-cli.js create-like <sourceInstanceIdOrName> <newInstanceName> [includeVpc=true|false] [cpu] [gpu] [memory] [priority]');
    let sourceInstance = null;
    if (source.startsWith('dsw-')) {
      const res = await client.getInstance(source, new PAI_DSW.GetInstanceRequest({}));
      sourceInstance = res.body;
    } else {
      const listRes = await client.listInstances(new PAI_DSW.ListInstancesRequest({ pageSize: 100, pageNumber: 1, instanceName: source }));
      const matched = (listRes.body.instances || []).find((x) => x.instanceName === source);
      if (!matched) throw new Error(`Source instance not found by name: ${source}`);
      const res = await client.getInstance(matched.instanceId, new PAI_DSW.GetInstanceRequest({}));
      sourceInstance = res.body;
    }
    const reqBody = {
      accessibility: sourceInstance.accessibility || 'PRIVATE',
      instanceName: newInstanceName,
      workspaceId: String(sourceInstance.workspaceId),
      resourceId: sourceInstance.resourceId,
      imageUrl: sourceInstance.imageUrl,
      priority: overridePriority !== undefined ? overridePriority : sourceInstance.priority,
      datasets: (sourceInstance.datasets || []).map((ds) => new PAI_DSW.CreateInstanceRequestDatasets({ uri: ds.uri, mountPath: ds.mountPath, mountAccess: ds.mountAccess, dynamic: ds.dynamic, datasetId: ds.datasetId, datasetVersion: ds.datasetVersion, optionType: ds.optionType, options: ds.options })),
      requestedResource: new PAI_DSW.CreateInstanceRequestRequestedResource({
        CPU: overrideCpu !== undefined ? String(overrideCpu) : (sourceInstance.requestedResource && sourceInstance.requestedResource.CPU ? String(sourceInstance.requestedResource.CPU) : '8'),
        GPU: overrideGpu !== undefined ? String(overrideGpu) : (sourceInstance.requestedResource && sourceInstance.requestedResource.GPU ? String(sourceInstance.requestedResource.GPU) : '0'),
        GPUType: sourceInstance.requestedResource && sourceInstance.requestedResource.GPUType ? String(sourceInstance.requestedResource.GPUType) : undefined,
        memory: overrideMemory !== undefined ? String(overrideMemory) : (sourceInstance.requestedResource && sourceInstance.requestedResource.memory ? String(sourceInstance.requestedResource.memory) : '16GB'),
        sharedMemory: overrideMemory !== undefined ? String(overrideMemory) : (sourceInstance.requestedResource && sourceInstance.requestedResource.sharedMemory ? String(sourceInstance.requestedResource.sharedMemory) : (sourceInstance.requestedResource && sourceInstance.requestedResource.memory ? String(sourceInstance.requestedResource.memory) : '16GB')),
      }),
    };
    if (includeVpc && sourceInstance.userVpc && sourceInstance.userVpc.vpcId && sourceInstance.userVpc.vSwitchId && sourceInstance.userVpc.securityGroupId) {
      reqBody.userVpc = new PAI_DSW.CreateInstanceRequestUserVpc({
        vpcId: sourceInstance.userVpc.vpcId,
        vSwitchId: sourceInstance.userVpc.vSwitchId,
        securityGroupId: sourceInstance.userVpc.securityGroupId,
        defaultRoute: sourceInstance.userVpc.defaultRoute || 'eth0',
        forwardInfos: ((sourceInstance.userVpc.forwardInfos) || []).map((fi) => ({ name: fi.name, forwardPort: fi.forwardPort, externalPort: fi.externalPort, accessType: fi.accessType, enable: fi.enable, SSHPublicKey: fi.SSHPublicKey, containerName: fi.containerName, eipAllocationId: fi.eipAllocationId, natGatewayId: fi.natGatewayId })),
      });
    }
    const res = await client.createInstance(new PAI_DSW.CreateInstanceRequest(reqBody));
    console.log(JSON.stringify({ success: res.body.success, requestId: res.body.requestId, instanceId: res.body.instanceId, clonedFrom: { instanceId: sourceInstance.instanceId, instanceName: sourceInstance.instanceName }, includeVpc, overrides: { cpu: overrideCpu, gpu: overrideGpu, memory: overrideMemory, priority: overridePriority } }, null, 2));
    return;
  }

  if (action === 'userconfig') {
    const res = await client.getUserConfig();
    console.log(JSON.stringify(res.body, null, 2));
    return;
  }

  if (action === 'instance') {
    const instanceId = process.argv[3];
    if (!instanceId) throw new Error('Usage: ./pai-dsw-cli.js instance <instanceId>');
    const req = new PAI_DSW.GetInstanceRequest({});
    const res = await client.getInstance(instanceId, req);
    console.log(JSON.stringify(res.body, null, 2));
    return;
  }

  printUsage();
  process.exit(1);
}

main().catch((err) => {
  console.error('\n[PAI SDK TEST FAILED]');
  console.error(err && err.message ? err.message : err);
  if (err && err.data) {
    console.error('\nError data:');
    console.error(JSON.stringify(err.data, null, 2));
  }
  process.exit(1);
});
