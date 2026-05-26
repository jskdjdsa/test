const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");
const JavaScriptObfuscator = require("javascript-obfuscator");

const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const DATA_DIR = path.join(ROOT_DIR, "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");
const CONFIG_PATH = path.join(ROOT_DIR, "config.json");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml"
};

function ensureConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    const initialConfig = {
      port: 9009,
      domain: "http://93.115.101.151:9009"
    };

    fs.writeFileSync(CONFIG_PATH, JSON.stringify(initialConfig, null, 2), "utf8");
  }
}

function sanitizePort(value, fallbackPort) {
  const parsed = Number.parseInt(String(value || ""), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallbackPort;
}

function normalizeDomain(domain, port) {
  const raw = sanitizeText(domain);
  if (!raw) {
    return `http://localhost:${port}`;
  }

  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `http://${raw}`;
  return withProtocol.replace(/\/+$/, "");
}

function readAppConfig() {
  ensureConfig();

  try {
    const raw = fs.readFileSync(CONFIG_PATH, "utf8");
    const parsed = JSON.parse(raw);
    const defaultPort = 9009;
    const port = sanitizePort(parsed.port, defaultPort);
    const domain = normalizeDomain(parsed.domain, port);

    return {
      port,
      domain
    };
  } catch (error) {
    return {
      port: 9009,
      domain: "http://93.115.101.151:9009"
    };
  }
}

function buildPublicBaseUrl(domain, port) {
  const normalized = normalizeDomain(domain, port);

  try {
    const parsed = new URL(normalized);
    if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
      parsed.port = String(port);
      return parsed.toString().replace(/\/+$/, "");
    }

    return parsed.toString().replace(/\/+$/, "");
  } catch (error) {
    return normalizeDomain(domain, port);
  }
}

const APP_CONFIG = readAppConfig();
const PORT = sanitizePort(process.env.PORT, APP_CONFIG.port);
const PUBLIC_BASE_URL = buildPublicBaseUrl(APP_CONFIG.domain, PORT);

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(STORE_PATH)) {
    const initialStore = {
      settings: {
        siteTitle: "لوحة الرخص",
        defaultWebhook: "",
        defaultProductId: ""
      },
      products: [],
      licenses: []
    };

    fs.writeFileSync(STORE_PATH, JSON.stringify(initialStore, null, 2), "utf8");
  }
}

function readStore() {
  ensureStore();
  const raw = fs.readFileSync(STORE_PATH, "utf8");
  return JSON.parse(raw);
}

function writeStore(store) {
  ensureStore();
  // #region debug-point E:write-store
  (()=>{const p=".dbg/store-reset-save.env";let u="http://127.0.0.1:7777/event",s="store-reset-save";try{const e=fs.readFileSync(p,"utf8");u=e.match(/DEBUG_SERVER_URL=(.+)/)?.[1]||u;s=e.match(/DEBUG_SESSION_ID=(.+)/)?.[1]||s}catch{}fetch(u,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sessionId:s,runId:"pre-fix",hypothesisId:"E",location:"server.js:writeStore",msg:"[DEBUG] writeStore called",data:{storePath:STORE_PATH,productsCount:Array.isArray(store?.products)?store.products.length:-1,licensesCount:Array.isArray(store?.licenses)?store.licenses.length:-1,productIds:Array.isArray(store?.products)?store.products.map((item)=>item.id):[],licenseKeys:Array.isArray(store?.licenses)?store.licenses.map((item)=>item.key):[]},ts:Date.now()})}).catch(()=>{})})();
  // #endregion
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
}

function sendJson(response, statusCode, payload, extraHeaders = {}) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders
  });
  response.end(JSON.stringify(payload, null, 2));
}

function sendText(response, statusCode, body, contentType = "text/plain; charset=utf-8") {
  response.writeHead(statusCode, { "Content-Type": contentType });
  response.end(body);
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";

    request.on("data", (chunk) => {
      body += chunk.toString("utf8");

      if (body.length > 1024 * 1024) {
        reject(new Error("Payload too large"));
        request.destroy();
      }
    });

    request.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(new Error("Invalid JSON body"));
      }
    });

    request.on("error", reject);
  });
}

function sanitizeText(value) {
  return String(value || "").trim();
}

function normalizeProduct(rawProduct) {
  return {
    id: sanitizeText(rawProduct.id),
    name: sanitizeText(rawProduct.name),
    status: sanitizeText(rawProduct.status || "active") || "active",
    notes: sanitizeText(rawProduct.notes)
  };
}

function normalizeLicense(rawLicense) {
  return {
    key: sanitizeText(rawLicense.key),
    productId: sanitizeText(rawLicense.productId),
    boundIp: sanitizeText(rawLicense.boundIp),
    owner: sanitizeText(rawLicense.owner),
    status: sanitizeText(rawLicense.status || "active") || "active",
    notes: sanitizeText(rawLicense.notes),
    expiresAt: sanitizeText(rawLicense.expiresAt)
  };
}

function validateStoreShape(store) {
  const settings = store && typeof store.settings === "object" ? store.settings : {};
  const products = Array.isArray(store.products) ? store.products.map(normalizeProduct) : [];
  const licenses = Array.isArray(store.licenses) ? store.licenses.map(normalizeLicense) : [];

  const filteredProducts = products.filter((product) => product.id && product.name);
  const filteredLicenses = licenses.filter((license) => license.key && license.productId);

  return {
    settings: {
      siteTitle: sanitizeText(settings.siteTitle || "لوحة الرخص"),
      defaultWebhook: sanitizeText(settings.defaultWebhook),
      defaultProductId: sanitizeText(settings.defaultProductId)
    },
    products: filteredProducts,
    licenses: filteredLicenses
  };
}

function findProduct(store, productId) {
  return store.products.find((product) => product.id === productId);
}

function findLicense(store, licenseKey) {
  return store.licenses.find((license) => license.key === licenseKey);
}

function verifyLicense(store, query) {
  const licenseKey = sanitizeText(query.license);
  const ip = sanitizeText(query.ip);
  const productId = sanitizeText(query.product);

  if (!licenseKey || !productId) {
    return {
      statusCode: 400,
      payload: {
        status: "invalid",
        reason: "missing_fields"
      }
    };
  }

  const product = findProduct(store, productId);
  if (!product) {
    return {
      statusCode: 404,
      payload: {
        status: "invalid",
        reason: "product_not_found"
      }
    };
  }

  if (product.status !== "active") {
    return {
      statusCode: 403,
      payload: {
        status: "invalid",
        reason: "product_inactive"
      }
    };
  }

  const license = findLicense(store, licenseKey);
  if (!license) {
    return {
      statusCode: 404,
      payload: {
        status: "invalid",
        reason: "not_found"
      }
    };
  }

  if (license.productId !== productId) {
    return {
      statusCode: 403,
      payload: {
        status: "invalid",
        reason: "product_mismatch"
      }
    };
  }

  if (license.status === "revoked") {
    return {
      statusCode: 403,
      payload: {
        status: "invalid",
        reason: "revoked"
      }
    };
  }

  if (license.status !== "active") {
    return {
      statusCode: 403,
      payload: {
        status: "invalid",
        reason: "inactive"
      }
    };
  }

  if (license.boundIp && ip && license.boundIp !== ip) {
    return {
      statusCode: 403,
      payload: {
        status: "invalid",
        reason: "ip_mismatch",
        expectedIp: license.boundIp,
        incomingIp: ip
      }
    };
  }

  return {
    statusCode: 200,
    payload: {
      status: "valid",
      reason: "ok",
      license: license.key,
      ip: ip || "unknown",
      product: product.id,
      owner: license.owner || null
    }
  };
}

function obfuscateSourceCode(payload) {
  const language = sanitizeText(payload.language || "javascript").toLowerCase();
  const level = sanitizeText(payload.level || "balanced").toLowerCase();
  const code = String(payload.code || "");

  if (language !== "javascript") {
    throw new Error("نوع التشفير الحالي يدعم JavaScript فقط");
  }

  if (!sanitizeText(code)) {
    throw new Error("لا يوجد كود لتشفيره");
  }

  const presets = {
    balanced: {
      compact: true,
      controlFlowFlattening: false,
      deadCodeInjection: false,
      identifierNamesGenerator: "hexadecimal",
      renameGlobals: false,
      selfDefending: true,
      splitStrings: true,
      splitStringsChunkLength: 10,
      stringArray: true,
      stringArrayEncoding: ["base64"],
      stringArrayThreshold: 0.75,
      transformObjectKeys: false,
      unicodeEscapeSequence: false
    },
    strong: {
      compact: true,
      controlFlowFlattening: true,
      controlFlowFlatteningThreshold: 0.75,
      deadCodeInjection: true,
      deadCodeInjectionThreshold: 0.2,
      disableConsoleOutput: false,
      identifierNamesGenerator: "hexadecimal",
      renameGlobals: false,
      selfDefending: true,
      splitStrings: true,
      splitStringsChunkLength: 8,
      stringArray: true,
      stringArrayEncoding: ["base64"],
      stringArrayThreshold: 0.85,
      transformObjectKeys: true,
      unicodeEscapeSequence: false
    },
    extreme: {
      compact: true,
      controlFlowFlattening: true,
      controlFlowFlatteningThreshold: 1,
      deadCodeInjection: true,
      deadCodeInjectionThreshold: 0.35,
      debugProtection: true,
      disableConsoleOutput: true,
      identifierNamesGenerator: "hexadecimal",
      numbersToExpressions: true,
      renameGlobals: false,
      selfDefending: true,
      simplify: true,
      splitStrings: true,
      splitStringsChunkLength: 5,
      stringArray: true,
      stringArrayEncoding: ["rc4", "base64"],
      stringArrayRotate: true,
      stringArrayShuffle: true,
      stringArrayThreshold: 1,
      stringArrayWrappersChainedCalls: true,
      stringArrayWrappersCount: 5,
      stringArrayWrappersParametersMaxCount: 5,
      stringArrayWrappersType: "function",
      transformObjectKeys: true,
      unicodeEscapeSequence: false
    }
  };

  const options = presets[level] || presets.extreme;

  const result = JavaScriptObfuscator.obfuscate(code, options);

  return {
    code: result.getObfuscatedCode(),
    inputLength: code.length,
    outputLength: result.getObfuscatedCode().length,
    level
  };
}

function serveStaticFile(filePath, response) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";

  fs.readFile(filePath, (error, data) => {
    if (error) {
      sendText(response, 404, "Not Found");
      return;
    }

    response.writeHead(200, { "Content-Type": contentType });
    response.end(data);
  });
}

function handleStatic(requestUrl, response) {
  const pathname = requestUrl.pathname === "/" ? "/index.html" : requestUrl.pathname;
  const safePath = path.normalize(path.join(PUBLIC_DIR, pathname));

  if (!safePath.startsWith(PUBLIC_DIR)) {
    sendText(response, 403, "Forbidden");
    return;
  }

  serveStaticFile(safePath, response);
}

const server = http.createServer(async (request, response) => {
  const requestUrl = new URL(request.url, `http://${request.headers.host}`);

  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    response.end();
    return;
  }

  if (request.method === "GET" && requestUrl.pathname === "/api/store") {
    const store = readStore();
    sendJson(response, 200, store);
    return;
  }

  if (request.method === "GET" && requestUrl.pathname === "/api/runtime-config") {
    sendJson(response, 200, {
      port: PORT,
      domain: PUBLIC_BASE_URL,
      verifyUrl: `${PUBLIC_BASE_URL}/verify`
    });
    return;
  }

  if (request.method === "POST" && requestUrl.pathname === "/api/store") {
    try {
      const body = await readBody(request);
      // #region debug-point F:api-store-body
      (()=>{const p=".dbg/store-reset-save.env";let u="http://127.0.0.1:7777/event",s="store-reset-save";try{const e=fs.readFileSync(p,"utf8");u=e.match(/DEBUG_SERVER_URL=(.+)/)?.[1]||u;s=e.match(/DEBUG_SESSION_ID=(.+)/)?.[1]||s}catch{}fetch(u,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sessionId:s,runId:"pre-fix",hypothesisId:"F",location:"server.js:/api/store",msg:"[DEBUG] /api/store received body",data:{productsCount:Array.isArray(body?.products)?body.products.length:-1,licensesCount:Array.isArray(body?.licenses)?body.licenses.length:-1,defaultProductId:body?.settings?.defaultProductId||"",productIds:Array.isArray(body?.products)?body.products.map((item)=>item.id):[],licenseKeys:Array.isArray(body?.licenses)?body.licenses.map((item)=>item.key):[]},ts:Date.now()})}).catch(()=>{})})();
      // #endregion
      const normalized = validateStoreShape(body);
      // #region debug-point G:api-store-normalized
      (()=>{const p=".dbg/store-reset-save.env";let u="http://127.0.0.1:7777/event",s="store-reset-save";try{const e=fs.readFileSync(p,"utf8");u=e.match(/DEBUG_SERVER_URL=(.+)/)?.[1]||u;s=e.match(/DEBUG_SESSION_ID=(.+)/)?.[1]||s}catch{}fetch(u,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sessionId:s,runId:"pre-fix",hypothesisId:"G",location:"server.js:/api/store",msg:"[DEBUG] /api/store normalized body",data:{productsCount:normalized.products.length,licensesCount:normalized.licenses.length,defaultProductId:normalized.settings.defaultProductId||"",productIds:normalized.products.map((item)=>item.id),licenseKeys:normalized.licenses.map((item)=>item.key)},ts:Date.now()})}).catch(()=>{})})();
      // #endregion
      writeStore(normalized);
      sendJson(response, 200, {
        success: true,
        message: "Store updated successfully"
      });
    } catch (error) {
      sendJson(response, 400, {
        success: false,
        message: error.message
      });
    }
    return;
  }

  if (request.method === "POST" && requestUrl.pathname === "/api/obfuscate") {
    try {
      const body = await readBody(request);
      const result = obfuscateSourceCode(body);
      sendJson(response, 200, {
        success: true,
        message: "Code obfuscated successfully",
        ...result
      });
    } catch (error) {
      sendJson(response, 400, {
        success: false,
        message: error.message
      });
    }
    return;
  }

  if (request.method === "GET" && requestUrl.pathname === "/verify") {
    const store = readStore();
    const result = verifyLicense(store, Object.fromEntries(requestUrl.searchParams.entries()));
    sendJson(response, result.statusCode, result.payload, {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store"
    });
    return;
  }

  if (request.method === "GET") {
    handleStatic(requestUrl, response);
    return;
  }

  sendJson(response, 404, {
    success: false,
    message: "Route not found"
  });
});

ensureStore();
ensureConfig();

server.listen(PORT, () => {
  console.log(`License panel running on ${PUBLIC_BASE_URL}`);
});
