const state = {
  activeView: "dashboard",
  editingProductId: null,
  editingLicenseKey: null,
  appConfig: {
    port: null,
    domain: "",
    verifyUrl: `${window.location.origin}/verify`
  },
  settings: {
    siteTitle: "لوحة الرخص",
    defaultWebhook: "",
    defaultProductId: ""
  },
  products: [],
  licenses: []
};

const elements = {
  navItems: Array.from(document.querySelectorAll(".nav-item")),
  views: Array.from(document.querySelectorAll(".view")),
  openModalButtons: Array.from(document.querySelectorAll("[data-open-modal]")),
  closeModalButtons: Array.from(document.querySelectorAll("[data-close-modal]")),
  siteTitle: document.getElementById("siteTitle"),
  sidebarTitle: document.getElementById("sidebarTitle"),
  siteTitleInput: document.getElementById("siteTitleInput"),
  defaultWebhookInput: document.getElementById("defaultWebhookInput"),
  defaultProductIdInput: document.getElementById("defaultProductIdInput"),
  verifyUrlPreview: document.getElementById("verifyUrlPreview"),
  verifyUrlPreviewSettings: document.getElementById("verifyUrlPreviewSettings"),
  dashboardPort: document.getElementById("dashboardPort"),
  productsCount: document.getElementById("productsCount"),
  licensesCount: document.getElementById("licensesCount"),
  dashboardActivity: document.getElementById("dashboardActivity"),
  productsList: document.getElementById("productsList"),
  licensesList: document.getElementById("licensesList"),
  productsEmpty: document.getElementById("productsEmpty"),
  licensesEmpty: document.getElementById("licensesEmpty"),
  codeOutput: document.getElementById("codeOutput"),
  toast: document.getElementById("toast"),
  productModal: document.getElementById("productModal"),
  licenseModal: document.getElementById("licenseModal"),
  productInfoModal: document.getElementById("productInfoModal"),
  productModalTitle: document.getElementById("productModalTitle"),
  productModalSubtitle: document.getElementById("productModalSubtitle"),
  licenseModalTitle: document.getElementById("licenseModalTitle"),
  licenseModalSubtitle: document.getElementById("licenseModalSubtitle"),
  productInfoName: document.getElementById("productInfoName"),
  productInfoId: document.getElementById("productInfoId"),
  copyProductIdBtn: document.getElementById("copyProductIdBtn"),
  productIdInput: document.getElementById("productIdInput"),
  productNameInput: document.getElementById("productNameInput"),
  productStatusInput: document.getElementById("productStatusInput"),
  productNotesInput: document.getElementById("productNotesInput"),
  licenseKeyInput: document.getElementById("licenseKeyInput"),
  licenseProductIdInput: document.getElementById("licenseProductIdInput"),
  licenseIpInput: document.getElementById("licenseIpInput"),
  licenseOwnerInput: document.getElementById("licenseOwnerInput"),
  licenseNotesInput: document.getElementById("licenseNotesInput"),
  licenseExpiresInput: document.getElementById("licenseExpiresInput"),
  randomLicenseBtn: document.getElementById("randomLicenseBtn"),
  templateTypeInput: document.getElementById("templateTypeInput"),
  templateProductIdInput: document.getElementById("templateProductIdInput"),
  templateLicenseKeyInput: document.getElementById("templateLicenseKeyInput"),
  templateWebhookInput: document.getElementById("templateWebhookInput"),
  obfuscationLanguageInput: document.getElementById("obfuscationLanguageInput"),
  obfuscationLevelInput: document.getElementById("obfuscationLevelInput"),
  obfuscationInput: document.getElementById("obfuscationInput"),
  obfuscationOutput: document.getElementById("obfuscationOutput"),
  obfuscationStats: document.getElementById("obfuscationStats"),
  saveAllBtn: document.getElementById("saveAllBtn"),
  reloadBtn: document.getElementById("reloadBtn"),
  addProductBtn: document.getElementById("addProductBtn"),
  addLicenseBtn: document.getElementById("addLicenseBtn"),
  generateBtn: document.getElementById("generateBtn"),
  copyCodeBtn: document.getElementById("copyCodeBtn"),
  obfuscateBtn: document.getElementById("obfuscateBtn"),
  copyObfuscatedBtn: document.getElementById("copyObfuscatedBtn"),
  clearObfuscationBtn: document.getElementById("clearObfuscationBtn")
};

function getVerifyUrl() {
  return state.appConfig.verifyUrl || `${window.location.origin}/verify`;
}

function normalizeValue(value) {
  return String(value || "").trim();
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function showToast(message, isError = false) {
  elements.toast.textContent = message;
  elements.toast.classList.remove("hidden", "error");

  if (isError) {
    elements.toast.classList.add("error");
  }

  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => {
    elements.toast.classList.add("hidden");
  }, 2200);
}

function setActiveView(viewName) {
  state.activeView = viewName;

  elements.navItems.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === viewName);
  });

  elements.views.forEach((view) => {
    view.classList.toggle("is-active", view.id === `view-${viewName}`);
  });
}

function openModal(type) {
  const modal =
    type === "product"
      ? elements.productModal
      : type === "license"
        ? elements.licenseModal
        : elements.productInfoModal;
  modal.classList.remove("hidden");
}

function closeModal(type) {
  const modal =
    type === "product"
      ? elements.productModal
      : type === "license"
        ? elements.licenseModal
        : elements.productInfoModal;
  modal.classList.add("hidden");
}

function syncModalText() {
  const isEditingProduct = Boolean(state.editingProductId);
  const isEditingLicense = Boolean(state.editingLicenseKey);

  elements.productModalTitle.textContent = isEditingProduct ? "تعديل منتج" : "إضافة منتج";
  elements.productModalSubtitle.textContent = isEditingProduct
    ? "حدّث بيانات المنتج الحالي"
    : "أنشئ منتجاً جديداً داخل لوحة الحماية";
  elements.addProductBtn.textContent = isEditingProduct ? "حفظ التعديل" : "إضافة منتج";

  elements.licenseModalTitle.textContent = isEditingLicense ? "تعديل ترخيص" : "إضافة ترخيص";
  elements.licenseModalSubtitle.textContent = isEditingLicense
    ? "حدّث بيانات الترخيص الحالي"
    : "اربط الرخصة بمنتج وحدد الـ IP إذا رغبت";
  elements.addLicenseBtn.textContent = isEditingLicense ? "حفظ التعديل" : "إضافة ترخيص";
}

function generateUuid() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === "x" ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

function syncSettingsInputs() {
  const title = state.settings.siteTitle || "لوحة الرخص";

  elements.siteTitle.textContent = title;
  elements.sidebarTitle.textContent = title.toLowerCase().replaceAll(" ", "");
  elements.siteTitleInput.value = title;
  elements.defaultWebhookInput.value = state.settings.defaultWebhook || "";
  elements.defaultProductIdInput.value = state.settings.defaultProductId || "";
  elements.verifyUrlPreview.textContent = getVerifyUrl();
  elements.verifyUrlPreviewSettings.textContent = getVerifyUrl();
  elements.dashboardPort.textContent = getVerifyUrl();
  document.title = title;
}

function renderDashboard() {
  elements.productsCount.textContent = String(state.products.length);
  elements.licensesCount.textContent = String(state.licenses.length);

  const lastProduct = state.products[0];
  const lastLicense = state.licenses[0];

  if (!lastProduct && !lastLicense) {
    elements.dashboardActivity.textContent = "لا يوجد نشاط بعد";
    return;
  }

  const lines = [];

  if (lastProduct) {
    lines.push(`آخر منتج: ${lastProduct.name} (${lastProduct.id})`);
  }

  if (lastLicense) {
    lines.push(`آخر رخصة: ${lastLicense.key} / ${lastLicense.productId}`);
  }

  elements.dashboardActivity.innerHTML = lines.map((line) => `<div>${escapeHtml(line)}</div>`).join("");
}

function renderProducts() {
  const hasProducts = state.products.length > 0;
  elements.productsEmpty.classList.toggle("hidden", hasProducts);
  elements.productsList.classList.toggle("hidden", !hasProducts);

  if (!hasProducts) {
    elements.productsList.innerHTML = "";
    return;
  }

  elements.productsList.innerHTML = state.products
    .map((product, index) => {
      return `
        <article class="entity-card">
          <div class="entity-main">
            <strong>${escapeHtml(product.name)}</strong>
            <p>${escapeHtml(product.id)}</p>
            <small>${escapeHtml(product.notes || "بدون ملاحظات")}</small>
          </div>
          <div class="entity-side">
            <span class="status ${escapeHtml(product.status)}">${escapeHtml(product.status)}</span>
            <div class="entity-actions">
              <button class="mini-action" data-action="show-product-info" data-index="${index}">معلومات</button>
              <button class="mini-action" data-action="edit-product" data-index="${index}">تعديل</button>
              <button class="danger-link" data-type="product" data-index="${index}">حذف</button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderLicenseProductOptions() {
  const currentValue = elements.licenseProductIdInput.value;
  const options = ['<option value="">اختر المنتج...</option>']
    .concat(
      state.products.map((product) => {
        return `<option value="${escapeHtml(product.id)}">${escapeHtml(product.name)} - ${escapeHtml(product.id)}</option>`;
      })
    )
    .join("");

  elements.licenseProductIdInput.innerHTML = options;

  if (state.products.some((product) => product.id === currentValue)) {
    elements.licenseProductIdInput.value = currentValue;
    return;
  }

  elements.licenseProductIdInput.value = state.settings.defaultProductId || state.products[0]?.id || "";
}

function renderLicenses() {
  const hasLicenses = state.licenses.length > 0;
  elements.licensesEmpty.classList.toggle("hidden", hasLicenses);
  elements.licensesList.classList.toggle("hidden", !hasLicenses);

  if (!hasLicenses) {
    elements.licensesList.innerHTML = "";
    return;
  }

  elements.licensesList.innerHTML = state.licenses
    .map((license, index) => {
      const details = [
        license.productId,
        license.boundIp || "IP مفتوح",
        license.expiresAt || "بدون انتهاء"
      ];

      return `
        <article class="entity-card">
          <div class="entity-main">
            <strong>${escapeHtml(license.owner || license.key)}</strong>
            <p>${escapeHtml(license.key)}</p>
            <small>${escapeHtml(details.join(" | "))}</small>
          </div>
          <div class="entity-side">
            <span class="status ${escapeHtml(license.status)}">${escapeHtml(license.status)}</span>
            <div class="entity-actions">
              <button class="mini-action" data-action="edit-license" data-index="${index}">تعديل</button>
              <button class="mini-action ${license.status === "active" ? "is-disabled" : "is-success"}" data-action="activate-license" data-index="${index}" ${license.status === "active" ? "disabled" : ""}>تشغيل</button>
              <button class="mini-action ${license.status !== "active" ? "is-disabled" : "is-warning"}" data-action="deactivate-license" data-index="${index}" ${license.status !== "active" ? "disabled" : ""}>إيقاف</button>
              <button class="danger-link" data-type="license" data-index="${index}">حذف</button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function generateNodeTemplate() {
  const apiLink = getVerifyUrl();
  const productId = normalizeValue(elements.templateProductIdInput.value);
  const licenseKey = normalizeValue(elements.templateLicenseKeyInput.value);
  const webhook = normalizeValue(elements.templateWebhookInput.value);

  return `const API_LINK = "${apiLink}";
const PRODUCT_ID = "${productId}";
const LICENSE_KEY = "${licenseKey}";
const DISCORD_WEBHOOK = "${webhook}";

async function getPublicIP() {
  try {
    const res = await fetch("https://api.ipify.org?format=json");
    const data = await res.json();
    return data.ip || "unknown";
  } catch (error) {
    return "unknown";
  }
}

async function sendDiscordLog(options) {
  if (!DISCORD_WEBHOOK) return;

  const {
    title,
    color,
    ip = "unknown",
    reason = "غير محدد",
    status = "unknown"
  } = options;

  try {
    await fetch(DISCORD_WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "License System",
        embeds: [
          {
            title,
            color,
            timestamp: new Date().toISOString(),
            fields: [
              {
                name: "License Key",
                value: "\`\`\`" + (LICENSE_KEY || "EMPTY") + "\`\`\`",
                inline: false
              },
              {
                name: "Product ID",
                value: "\`\`\`" + (PRODUCT_ID || "EMPTY") + "\`\`\`",
                inline: false
              },
              {
                name: "IP Address",
                value: "\`\`\`" + (ip || "unknown") + "\`\`\`",
                inline: true
              },
              {
                name: "Status",
                value: "\`\`\`" + status + "\`\`\`",
                inline: true
              },
              {
                name: "Reason",
                value: "\`\`\`" + reason + "\`\`\`",
                inline: false
              }
            ],
            footer: {
              text: "Product Protection Logs"
            }
          }
        ]
      })
    });
  } catch (error) {
    console.log("[WEBHOOK ERROR]", error.message);
  }
}

(async () => {
  let ip = "unknown";

  try {
    ip = await getPublicIP();
    const query = new URLSearchParams({
      license: LICENSE_KEY,
      ip,
      product: PRODUCT_ID
    });

    const res = await fetch(\`\${API_LINK}?\${query.toString()}\`);
    const data = await res.json();

    if (data.status === "valid") {
      console.log("\\x1b[32m", "[LICENSE] Valid license", "\\x1b[37m");
      await sendDiscordLog({
        title: "✅ License Valid",
        color: 0x57f287,
        ip,
        reason: "License approved successfully",
        status: "valid"
      });

      // ضع كود مشروعك هنا
      return;
    }

    console.log("\\x1b[31m", "[LICENSE ERROR]", data.reason || "invalid", "\\x1b[37m");
    await sendDiscordLog({
      title: "❌ License Invalid",
      color: 0xed4245,
      ip,
      reason: data.reason || "unknown",
      status: data.status || "invalid"
    });
    process.exit(1);
  } catch (error) {
    console.log("\\x1b[31m", "[LICENSE ERROR]", error.message, "\\x1b[37m");
    await sendDiscordLog({
      title: "💥 License API Error",
      color: 0xfee75c,
      ip,
      reason: error.message,
      status: "api_error"
    });
    process.exit(1);
  }
})();`;
}

function generateLuaTemplate() {
  const apiLink = getVerifyUrl();
  const productId = normalizeValue(elements.templateProductIdInput.value);
  const licenseKey = normalizeValue(elements.templateLicenseKeyInput.value);
  const webhook = normalizeValue(elements.templateWebhookInput.value);

  return `local API_LINK = "${apiLink}"
local PRODUCT_ID = "${productId}"
local LICENSE_KEY = "${licenseKey}"
local WEBHOOK = "${webhook}"

local function StopForever()
    while true do
    end
end

local function SendWebhookLog(title, color, ip, status, reason)
    if WEBHOOK == "" then
        return
    end

    PerformHttpRequest(WEBHOOK, function() end, "POST",
        json.encode({
            username = "License System",
            embeds = {
                {
                    title = title,
                    color = color,
                    fields = {
                        {
                            name = "License Key",
                            value = "\`\`\`" .. (LICENSE_KEY ~= "" and LICENSE_KEY or "EMPTY") .. "\`\`\`",
                            inline = false
                        },
                        {
                            name = "Product ID",
                            value = "\`\`\`" .. (PRODUCT_ID ~= "" and PRODUCT_ID or "EMPTY") .. "\`\`\`",
                            inline = false
                        },
                        {
                            name = "IP Address",
                            value = "\`\`\`" .. (ip or "unknown") .. "\`\`\`",
                            inline = true
                        },
                        {
                            name = "Status",
                            value = "\`\`\`" .. (status or "unknown") .. "\`\`\`",
                            inline = true
                        },
                        {
                            name = "Reason",
                            value = "\`\`\`" .. (reason or "غير محدد") .. "\`\`\`",
                            inline = false
                        }
                    },
                    footer = {
                        text = "Product Protection Logs"
                    }
                }
            }
        }),
        { ["Content-Type"] = "application/json" }
    )
end

PerformHttpRequest("https://api.ipify.org?format=json", function(_, body)
    local ip = "unknown"

    if body then
        local ok, data = pcall(json.decode, body)
        if ok and data and data.ip then
            ip = data.ip
        end
    end

    local url = API_LINK .. "?license=" .. LICENSE_KEY .. "&ip=" .. ip .. "&product=" .. PRODUCT_ID

    PerformHttpRequest(url, function(status, response)
        if status ~= 200 or not response then
            print("\\27[31m", "[API ERROR]", "\\27[37m")
            SendWebhookLog("💥 API Error", 16705372, ip, "api_error", "No valid response from API")
            StopForever()
            return
        end

        local ok, data = pcall(json.decode, response)
        if not ok or not data then
            print("\\27[31m", "[LICENSE ERROR]", "\\27[37m")
            SendWebhookLog("⚠️ Decode Error", 16705372, ip, "decode_error", "Invalid JSON response")
            StopForever()
            return
        end

        if data.status == "valid" then
            print("\\27[32m", "[LICENSE GOOD]", "\\27[37m")
            SendWebhookLog("✅ License Valid", 5763719, ip, "valid", "License approved successfully")

            -- ضع كود السكربت هنا
            return
        end

        print("\\27[31m", "[LICENSE ERROR]", "\\27[37m")
        SendWebhookLog("❌ License Invalid", 15548997, ip, data.status or "invalid", data.reason or "unknown")
        StopForever()
    end, "GET", "", {
        ["User-Agent"] = "FXServer"
    })
end)`;
}

function updateTemplate() {
  const type = elements.templateTypeInput.value;
  elements.codeOutput.textContent = type === "lua" ? generateLuaTemplate() : generateNodeTemplate();
}

function updateSettingsFromInputs() {
  state.settings = {
    siteTitle: normalizeValue(elements.siteTitleInput.value) || "لوحة الرخص",
    defaultWebhook: normalizeValue(elements.defaultWebhookInput.value),
    defaultProductId: normalizeValue(elements.defaultProductIdInput.value)
  };
}

function resetProductForm() {
  state.editingProductId = null;
  elements.productNameInput.value = "";
  elements.productIdInput.value = generateUuid();
  elements.productStatusInput.value = "active";
  elements.productNotesInput.value = "";
  syncModalText();
}

function resetLicenseForm() {
  state.editingLicenseKey = null;
  renderLicenseProductOptions();
  elements.licenseOwnerInput.value = "";
  elements.licenseKeyInput.value = "";
  elements.licenseIpInput.value = "";
  elements.licenseExpiresInput.value = "";
  elements.licenseNotesInput.value = "";
  syncModalText();
}

function startEditProduct(index) {
  const product = state.products[index];
  if (!product) {
    return;
  }

  state.editingProductId = product.id;
  elements.productNameInput.value = product.name || "";
  elements.productIdInput.value = product.id || "";
  elements.productStatusInput.value = product.status || "active";
  elements.productNotesInput.value = product.notes || "";
  syncModalText();
  openModal("product");
}

function showProductInfo(index) {
  const product = state.products[index];
  if (!product) {
    return;
  }

  elements.productInfoName.textContent = product.name || "بدون اسم";
  elements.productInfoId.textContent = product.id || "-";
  elements.copyProductIdBtn.dataset.productId = product.id || "";
  openModal("product-info");
}

function startEditLicense(index) {
  const license = state.licenses[index];
  if (!license) {
    return;
  }

  state.editingLicenseKey = license.key;
  renderLicenseProductOptions();
  elements.licenseProductIdInput.value = license.productId || "";
  elements.licenseOwnerInput.value = license.owner || "";
  elements.licenseKeyInput.value = license.key || "";
  elements.licenseIpInput.value = license.boundIp || "";
  elements.licenseExpiresInput.value = license.expiresAt || "";
  elements.licenseNotesInput.value = license.notes || "";
  syncModalText();
  openModal("license");
}

async function addProduct() {
  const wasEditing = Boolean(state.editingProductId);
  const product = {
    id: normalizeValue(elements.productIdInput.value),
    name: normalizeValue(elements.productNameInput.value),
    status: normalizeValue(elements.productStatusInput.value) || "active",
    notes: normalizeValue(elements.productNotesInput.value)
  };

  if (!product.id || !product.name) {
    showToast("أدخل اسم المنتج ومعرفه", true);
    return;
  }

  const existingIndex = state.products.findIndex((item) => item.id === (state.editingProductId || product.id));
  const duplicateNameIndex = state.products.findIndex(
    (item) => item.name.toLowerCase() === product.name.toLowerCase() && item.id !== state.editingProductId
  );

  if (!wasEditing && state.products.some((item) => item.id === product.id)) {
    showToast("تم توليد معرف مكرر، افتح النافذة مرة ثانية", true);
    resetProductForm();
    return;
  }

  if (duplicateNameIndex >= 0) {
    showToast("اسم المنتج مستخدم مسبقاً", true);
    return;
  }

  if (existingIndex >= 0) {
    state.products[existingIndex] = product;
  } else {
    state.products.unshift(product);
  }

  if (!elements.templateProductIdInput.value) {
    elements.templateProductIdInput.value = product.id;
  }

  // #region debug-point A:add-product-state
  fetch("http://127.0.0.1:7777/event",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sessionId:"store-reset-save",runId:"pre-fix",hypothesisId:"A",location:"app.js:addProduct",msg:"[DEBUG] addProduct prepared state",data:{wasEditing,productId:product.id,productName:product.name,productsCountBeforeRender:state.products.length,licensesCountBeforeRender:state.licenses.length},ts:Date.now()})}).catch(()=>{});
  // #endregion
  renderAll();
  updateTemplate();
  try {
    await saveStore();
    closeModal("product");
    resetProductForm();
    showToast(wasEditing ? "تم تحديث المنتج وحفظه" : "تمت إضافة المنتج وحفظه");
  } catch (error) {
    showToast(error.message || "تعذر حفظ المنتج", true);
  }
}

async function addLicense() {
  const wasEditing = Boolean(state.editingLicenseKey);
  const currentLicense = wasEditing
    ? state.licenses.find((item) => item.key === state.editingLicenseKey)
    : null;
  const license = {
    key: normalizeValue(elements.licenseKeyInput.value),
    productId: normalizeValue(elements.licenseProductIdInput.value),
    boundIp: normalizeValue(elements.licenseIpInput.value),
    owner: normalizeValue(elements.licenseOwnerInput.value),
    status: currentLicense?.status || "active",
    notes: normalizeValue(elements.licenseNotesInput.value),
    expiresAt: normalizeValue(elements.licenseExpiresInput.value)
  };

  if (!license.key || !license.productId) {
    showToast("أدخل الرخصة والمنتج", true);
    return;
  }

  const existingIndex = state.licenses.findIndex((item) => item.key === (state.editingLicenseKey || license.key));
  const duplicateKeyIndex = state.licenses.findIndex(
    (item) => item.key.toLowerCase() === license.key.toLowerCase() && item.key !== state.editingLicenseKey
  );

  if (duplicateKeyIndex >= 0) {
    showToast("مفتاح الرخصة مستخدم مسبقاً", true);
    return;
  }

  if (existingIndex >= 0) {
    state.licenses[existingIndex] = license;
  } else {
    state.licenses.unshift(license);
  }

  if (!elements.templateLicenseKeyInput.value) {
    elements.templateLicenseKeyInput.value = license.key;
  }

  // #region debug-point B:add-license-state
  fetch("http://127.0.0.1:7777/event",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sessionId:"store-reset-save",runId:"pre-fix",hypothesisId:"B",location:"app.js:addLicense",msg:"[DEBUG] addLicense prepared state",data:{wasEditing,licenseKey:license.key,productId:license.productId,licensesCountBeforeRender:state.licenses.length,productsCountBeforeRender:state.products.length},ts:Date.now()})}).catch(()=>{});
  // #endregion
  renderAll();
  updateTemplate();
  try {
    await saveStore();
    closeModal("license");
    resetLicenseForm();
    showToast(wasEditing ? "تم تحديث الترخيص وحفظه" : "تمت إضافة الترخيص وحفظه");
  } catch (error) {
    showToast(error.message || "تعذر حفظ الترخيص", true);
  }
}

function removeItem(type, index) {
  if (type === "product") {
    state.products.splice(index, 1);
    showToast("تم حذف المنتج");
  } else {
    state.licenses.splice(index, 1);
    showToast("تم حذف الترخيص");
  }

  renderAll();
  updateTemplate();
}

function setLicenseStatus(index, nextStatus) {
  const license = state.licenses[index];
  if (!license) {
    return;
  }

  license.status = nextStatus;
  renderAll();
  updateTemplate();
  showToast(nextStatus === "active" ? "تم تشغيل الترخيص" : "تم إيقاف الترخيص");
}

function renderAll() {
  syncSettingsInputs();
  syncModalText();
  renderDashboard();
  renderProducts();
  renderLicenseProductOptions();
  renderLicenses();
}

async function loadStore() {
  const [storeResponse, configResponse] = await Promise.all([
    fetch("/api/store"),
    fetch("/api/runtime-config")
  ]);

  const data = await storeResponse.json();
  const runtimeConfig = await configResponse.json();

  state.appConfig = {
    port: runtimeConfig.port || null,
    domain: runtimeConfig.domain || window.location.origin,
    verifyUrl: runtimeConfig.verifyUrl || `${window.location.origin}/verify`
  };

  state.settings = data.settings || state.settings;
  state.products = Array.isArray(data.products) ? data.products : [];
  state.licenses = Array.isArray(data.licenses) ? data.licenses : [];

  renderAll();

  if (!elements.templateProductIdInput.value) {
    elements.templateProductIdInput.value = state.settings.defaultProductId || state.products[0]?.id || "";
  }

  if (!elements.templateWebhookInput.value) {
    elements.templateWebhookInput.value = state.settings.defaultWebhook || "";
  }

  if (!elements.templateLicenseKeyInput.value) {
    elements.templateLicenseKeyInput.value = state.licenses[0]?.key || "";
  }

  resetLicenseForm();
  updateTemplate();
}

async function saveStore() {
  updateSettingsFromInputs();

  const payload = {
    settings: state.settings,
    products: state.products,
    licenses: state.licenses
  };

  // #region debug-point C:save-store-payload
  fetch("http://127.0.0.1:7777/event",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sessionId:"store-reset-save",runId:"pre-fix",hypothesisId:"C",location:"app.js:saveStore",msg:"[DEBUG] saveStore sending payload",data:{siteTitle:payload.settings?.siteTitle||"",defaultProductId:payload.settings?.defaultProductId||"",productsCount:Array.isArray(payload.products)?payload.products.length:-1,licensesCount:Array.isArray(payload.licenses)?payload.licenses.length:-1,productIds:Array.isArray(payload.products)?payload.products.map((item)=>item.id):[],licenseKeys:Array.isArray(payload.licenses)?payload.licenses.map((item)=>item.key):[]},ts:Date.now()})}).catch(()=>{});
  // #endregion
  const response = await fetch("/api/store", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Save failed" }));
    throw new Error(error.message || "Save failed");
  }

  // #region debug-point D:save-store-success
  fetch("http://127.0.0.1:7777/event",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sessionId:"store-reset-save",runId:"pre-fix",hypothesisId:"D",location:"app.js:saveStore",msg:"[DEBUG] saveStore response ok",data:{productsCount:state.products.length,licensesCount:state.licenses.length},ts:Date.now()})}).catch(()=>{});
  // #endregion
  renderAll();
  updateTemplate();
}

function generateRandomLicense() {
  const suffix = Math.random().toString(36).slice(2, 10).toUpperCase();
  elements.licenseKeyInput.value = `LIC-${suffix}`;
}

function setObfuscationStats(message) {
  elements.obfuscationStats.textContent = message;
}

function clearObfuscationPanel() {
  elements.obfuscationInput.value = "";
  elements.obfuscationOutput.textContent = "";
  elements.obfuscationLevelInput.value = "extreme";
  setObfuscationStats("يدعم حالياً JavaScript فقط داخل اللوحة. مستوى قوي جداً هو الافتراضي الآن.");
}

async function copyCode() {
  await navigator.clipboard.writeText(elements.codeOutput.textContent);
  showToast("تم نسخ الكود");
}

async function obfuscateCode() {
  const code = elements.obfuscationInput.value;
  const language = normalizeValue(elements.obfuscationLanguageInput.value) || "javascript";
  const level = normalizeValue(elements.obfuscationLevelInput.value) || "balanced";

  if (!normalizeValue(code)) {
    showToast("ضع الكود أولاً قبل التشفير", true);
    return;
  }

  elements.obfuscateBtn.disabled = true;
  elements.obfuscateBtn.textContent = "جاري التشفير...";
  setObfuscationStats("جاري معالجة الكود...");

  try {
    const response = await fetch("/api/obfuscate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        language,
        level,
        code
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "فشل التشفير");
    }

    elements.obfuscationOutput.textContent = result.code || "";
    setObfuscationStats(
      `تم التشفير بنجاح | المستوى: ${level} | قبل: ${result.inputLength} حرف | بعد: ${result.outputLength} حرف${level === "extreme" ? " | حماية أعلى مع حجم أكبر" : ""}`
    );
    showToast("تم تشفير الكود");
  } catch (error) {
    elements.obfuscationOutput.textContent = "";
    setObfuscationStats("فشل التشفير. تأكد أن الكود JavaScript صالح.");
    showToast(error.message || "تعذر تشفير الكود", true);
  } finally {
    elements.obfuscateBtn.disabled = false;
    elements.obfuscateBtn.textContent = "تشفير";
  }
}

async function copyProductId() {
  const productId = elements.copyProductIdBtn.dataset.productId || "";
  if (!productId) {
    showToast("لا يوجد معرف لنسخه", true);
    return;
  }

  await navigator.clipboard.writeText(productId);
  showToast("تم نسخ معرف المنتج");
}

async function copyObfuscatedCode() {
  const code = elements.obfuscationOutput.textContent;
  if (!normalizeValue(code)) {
    showToast("لا يوجد ناتج لنسخه", true);
    return;
  }

  await navigator.clipboard.writeText(code);
  showToast("تم نسخ الكود المشفر");
}

elements.navItems.forEach((button) => {
  button.addEventListener("click", () => setActiveView(button.dataset.view));
});

elements.openModalButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.openModal === "product") {
      resetProductForm();
    }

    if (button.dataset.openModal === "license") {
      resetLicenseForm();
      generateRandomLicense();
    }

    openModal(button.dataset.openModal);
  });
});

elements.closeModalButtons.forEach((button) => {
  button.addEventListener("click", () => closeModal(button.dataset.closeModal));
});

elements.addProductBtn.addEventListener("click", () => {
  addProduct().catch((error) => showToast(error.message || "تعذر إضافة المنتج", true));
});
elements.addLicenseBtn.addEventListener("click", () => {
  addLicense().catch((error) => showToast(error.message || "تعذر إضافة الترخيص", true));
});
elements.randomLicenseBtn.addEventListener("click", generateRandomLicense);
elements.generateBtn.addEventListener("click", updateTemplate);
elements.copyCodeBtn.addEventListener("click", () => {
  copyCode().catch(() => showToast("تعذر نسخ الكود", true));
});
elements.copyProductIdBtn.addEventListener("click", () => {
  copyProductId().catch(() => showToast("تعذر نسخ المعرف", true));
});
elements.obfuscateBtn.addEventListener("click", () => {
  obfuscateCode().catch(() => showToast("تعذر تشفير الكود", true));
});
elements.copyObfuscatedBtn.addEventListener("click", () => {
  copyObfuscatedCode().catch(() => showToast("تعذر نسخ الكود المشفر", true));
});
elements.clearObfuscationBtn.addEventListener("click", clearObfuscationPanel);

elements.saveAllBtn.addEventListener("click", () => {
  saveStore()
    .then(() => showToast("تم حفظ البيانات"))
    .catch((error) => showToast(error.message, true));
});

elements.reloadBtn.addEventListener("click", () => {
  loadStore()
    .then(() => showToast("تمت إعادة التحميل"))
    .catch((error) => showToast(error.message, true));
});

elements.productsList.addEventListener("click", (event) => {
  const infoButton = event.target.closest("[data-action='show-product-info']");
  if (infoButton) {
    showProductInfo(Number(infoButton.dataset.index));
    return;
  }

  const editButton = event.target.closest("[data-action='edit-product']");
  if (editButton) {
    startEditProduct(Number(editButton.dataset.index));
    return;
  }

  const button = event.target.closest("[data-type='product']");
  if (button) {
    removeItem("product", Number(button.dataset.index));
  }
});

elements.licensesList.addEventListener("click", (event) => {
  const editButton = event.target.closest("[data-action='edit-license']");
  if (editButton) {
    startEditLicense(Number(editButton.dataset.index));
    return;
  }

  const button = event.target.closest("[data-type='license']");
  if (button) {
    removeItem("license", Number(button.dataset.index));
    return;
  }

  const actionButton = event.target.closest("[data-action='activate-license'], [data-action='deactivate-license']");
  if (!actionButton) {
    return;
  }

  if (actionButton.dataset.action === "activate-license") {
    setLicenseStatus(Number(actionButton.dataset.index), "active");
    return;
  }

  setLicenseStatus(Number(actionButton.dataset.index), "inactive");
});

[
  elements.templateTypeInput,
  elements.templateProductIdInput,
  elements.templateLicenseKeyInput,
  elements.templateWebhookInput
].forEach((input) => {
  input.addEventListener("input", updateTemplate);
});

[
  elements.siteTitleInput,
  elements.defaultWebhookInput,
  elements.defaultProductIdInput
].forEach((input) => {
  input.addEventListener("input", () => {
    updateSettingsFromInputs();
    syncSettingsInputs();

    if (!normalizeValue(elements.templateWebhookInput.value)) {
      elements.templateWebhookInput.value = state.settings.defaultWebhook;
    }

    if (!normalizeValue(elements.templateProductIdInput.value)) {
      elements.templateProductIdInput.value = state.settings.defaultProductId;
    }

    updateTemplate();
  });
});

loadStore().catch((error) => {
  showToast(error.message || "تعذر تحميل البيانات", true);
});

clearObfuscationPanel();
