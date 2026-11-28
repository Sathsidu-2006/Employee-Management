const API_BASE_URL = "https://api.freeprojectapi.com";

const state = {
  employees: []
};

const els = {
  form: document.getElementById("employeeForm"),
  formHeading: document.getElementById("formHeading"),
  employeeId: document.getElementById("employeeId"),
  fullName: document.getElementById("fullName"),
  email: document.getElementById("email"),
  phone: document.getElementById("phone"),
  gender: document.getElementById("gender"),
  departmentId: document.getElementById("departmentId"),
  designationId: document.getElementById("designationId"),
  employeeType: document.getElementById("employeeType"),
  dateOfJoining: document.getElementById("dateOfJoining"),
  salary: document.getElementById("salary"),
  btnSaveEmployee: document.getElementById("btnSaveEmployee"),
  btnUpdateEmployee: document.getElementById("btnUpdateEmployee"),
  btnResetForm: document.getElementById("btnResetForm"),
  searchInput: document.getElementById("searchInput"),
  employeeTableBody: document.getElementById("employeeTableBody"),
  employeeCountBadge: document.getElementById("employeeCountBadge"),
  alertBanner: document.getElementById("alertBanner")
};

function showAlert(type, message) {
  els.alertBanner.textContent = message;
  els.alertBanner.className = `alert alert-${type}`;
}

function hideAlert() {
  els.alertBanner.textContent = "";
  els.alertBanner.className = "alert hidden";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function requestApi(path, options = {}) {
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers
  });

  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    const msg =
      (payload && typeof payload === "object" && (payload.message || payload.title)) ||
      `Request failed with status ${response.status}`;
    throw new Error(msg);
  }

  if (payload && typeof payload === "object" && "result" in payload) {
    if (payload.result === false) {
      throw new Error(payload.message || "Operation failed.");
    }
    return payload.data !== undefined ? payload.data : payload;
  }

  return payload;
}

function setFormMode(mode) {
  const isEdit = mode === "edit";
  els.formHeading.textContent = isEdit ? "Edit Employee" : "Add New Employee";
  els.btnUpdateEmployee.classList.toggle("hidden", !isEdit);
  els.btnSaveEmployee.classList.toggle("hidden", isEdit);
}

function resetFormState() {
  hideAlert();
  els.form.reset();
  els.employeeId.value = "";
  els.designationId.innerHTML = '<option value="">-- Select Department First --</option>';
  els.designationId.disabled = true;
  setFormMode("create");
}

async function loadDepartments() {
  try {
    const data = await requestApi("/api/EmployeeApp/GetDepartments");
    const list = Array.isArray(data) ? data : [];
    let options = '<option value="">-- Select Department --</option>';
    for (const dept of list) {
      const id = dept.departmentId ?? dept.id;
      const name = dept.departmentName ?? dept.name ?? `Department #${id}`;
      options += `<option value="${escapeHtml(id)}">${escapeHtml(name)}</option>`;
    }
    els.departmentId.innerHTML = options;
  } catch (err) {
    showAlert("error", `Failed to load departments: ${err.message}`);
  }
}

async function loadDesignations(deptId, selectedDesignationId = "") {
  if (!deptId) {
    els.designationId.innerHTML = '<option value="">-- Select Department First --</option>';
    els.designationId.disabled = true;
    return;
  }

  els.designationId.disabled = true;
  els.designationId.innerHTML = '<option value="">Loading...</option>';

  try {
    const data = await requestApi(
      `/api/EmployeeApp/GetDesignationsByDeptId?deptId=${encodeURIComponent(deptId)}`
    );
    const list = Array.isArray(data) ? data : [];
    let options = '<option value="">-- Select Designation --</option>';
    for (const desig of list) {
      const id = desig.designationId ?? desig.id;
      const name = desig.designationName ?? desig.name ?? `Designation #${id}`;
      options += `<option value="${escapeHtml(id)}">${escapeHtml(name)}</option>`;
    }
    els.designationId.innerHTML = options;
    els.designationId.disabled = false;

    if (selectedDesignationId) {
      els.designationId.value = String(selectedDesignationId);
    }
  } catch (err) {
    els.designationId.innerHTML = '<option value="">-- Select Designation --</option>';
    els.designationId.disabled = false;
    showAlert("error", `Failed to load designations: ${err.message}`);
  }
}

function collectFormData(id = 0) {
  const fullName = els.fullName.value.trim();
  const email = els.email.value.trim();
  const phone = els.phone.value.trim();

  if (!fullName || !email) {
    throw new Error("Full Name and Email are required.");
  }
  if (phone && !/^\d{10}$/.test(phone)) {
    throw new Error("Phone number must be 10 digits.");
  }

  const joiningRaw = els.dateOfJoining.value;
  return {
    employeeId: Number(id) || 0,
    fullName,
    email,
    phone,
    gender: els.gender.value,
    departmentId: Number(els.departmentId.value) || 0,
    designationId: Number(els.designationId.value) || 0,
    employeeType: els.employeeType.value,
    dateOfJoining: joiningRaw ? new Date(joiningRaw).toISOString() : null,
    salary: Number(els.salary.value) || 0
  };
}

async function addEmployee(event) {
  event.preventDefault();
  hideAlert();

  try {
    const payload = collectFormData(0);
    await requestApi("/api/EmployeeApp/CreateEmployee", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    showAlert("success", "Employee created successfully.");
    resetFormState();
    await loadEmployees();
  } catch (err) {
    showAlert("error", err.message);
  }
}

async function editEmployee(id) {
  hideAlert();
  try {
    const emp = await requestApi(`/api/EmployeeApp/${encodeURIComponent(id)}`);
    if (!emp) throw new Error("Employee record not found.");

    els.employeeId.value = emp.employeeId ?? id;
    els.fullName.value = emp.fullName ?? "";
    els.email.value = emp.email ?? "";
    els.phone.value = emp.phone ?? "";
    els.gender.value = emp.gender ?? "";
    els.departmentId.value = emp.departmentId ?? "";
    els.employeeType.value = emp.employeeType ?? "";
    els.dateOfJoining.value = emp.dateOfJoining ? String(emp.dateOfJoining).split("T")[0] : "";
    els.salary.value = emp.salary ?? "";

    await loadDesignations(emp.departmentId, emp.designationId);
    setFormMode("edit");
    els.fullName.focus();
  } catch (err) {
    showAlert("error", `Could not load employee: ${err.message}`);
  }
}

async function updateEmployee() {
  hideAlert();
  const id = els.employeeId.value;
  if (!id) {
    showAlert("error", "No employee selected for update.");
    return;
  }

  try {
    const payload = collectFormData(id);
    await requestApi(`/api/EmployeeApp/UpdateEmployee?id=${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    });
    showAlert("success", "Employee updated successfully.");
    resetFormState();
    await loadEmployees();
  } catch (err) {
    showAlert("error", err.message);
  }
}

async function deleteEmployee(id) {
  if (!confirm("Are you sure you want to delete this employee?")) return;
  hideAlert();

  try {
    await requestApi(`/api/EmployeeApp/DeleteEmployee?id=${encodeURIComponent(id)}`, {
      method: "DELETE"
    });
    showAlert("success", "Employee deleted.");
    if (String(els.employeeId.value) === String(id)) {
      resetFormState();
    }
    await loadEmployees();
  } catch (err) {
    showAlert("error", `Delete failed: ${err.message}`);
  }
}

function formatDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime()) ? String(dateStr) : d.toLocaleDateString();
}

function renderEmployees() {
  const term = els.searchInput.value.trim().toLowerCase();
  const filtered = state.employees.filter((emp) => {
    if (!term) return true;
    return [
      emp.fullName,
      emp.email,
      emp.phone,
      emp.gender,
      emp.departmentName,
      emp.designationName,
      emp.employeeType
    ]
      .filter(Boolean)
      .some((val) => String(val).toLowerCase().includes(term));
  });

  els.employeeCountBadge.textContent = `Total Employees: ${state.employees.length}`;

  if (!filtered.length) {
    els.employeeTableBody.innerHTML =
      '<tr><td colspan="11" class="empty">No matching employees found.</td></tr>';
    return;
  }

  els.employeeTableBody.innerHTML = filtered
    .map((emp) => {
      const id = emp.employeeId ?? emp.id;
      const dateText = formatDate(emp.dateOfJoining);
      const salaryText = emp.salary != null ? `Rs. ${escapeHtml(emp.salary)}` : "-";
      return `
        <tr>
          <td>EMP-${escapeHtml(id)}</td>
          <td>${escapeHtml(emp.fullName)}</td>
          <td>${escapeHtml(emp.email)}</td>
          <td>${escapeHtml(emp.phone || "-")}</td>
          <td>${escapeHtml(emp.gender || "-")}</td>
          <td><span class="pill">${escapeHtml(emp.departmentName || emp.departmentId || "-")}</span></td>
          <td>${escapeHtml(emp.designationName || emp.designationId || "-")}</td>
          <td><span class="pill pill-type">${escapeHtml(emp.employeeType || "-")}</span></td>
          <td>${escapeHtml(dateText)}</td>
          <td>${salaryText}</td>
          <td>
            <div class="action-group">
              <button type="button" class="btn btn-sm btn-edit" data-action="edit" data-id="${escapeHtml(id)}">Edit</button>
              <button type="button" class="btn btn-sm btn-delete" data-action="delete" data-id="${escapeHtml(id)}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

async function loadEmployees() {
  try {
    const data = await requestApi("/api/EmployeeApp/GetEmployees");
    state.employees = Array.isArray(data) ? data : [];
    renderEmployees();
  } catch (err) {
    state.employees = [];
    renderEmployees();
    showAlert("error", `Failed to load employees: ${err.message}`);
  }
}

function bindEvents() {
  els.form.addEventListener("submit", addEmployee);
  els.btnUpdateEmployee.addEventListener("click", updateEmployee);
  els.btnResetForm.addEventListener("click", resetFormState);

  els.departmentId.addEventListener("change", (e) => {
    loadDesignations(e.target.value);
  });

  els.searchInput.addEventListener("input", renderEmployees);

  els.employeeTableBody.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === "edit") editEmployee(id);
    if (action === "delete") deleteEmployee(id);
  });
}

async function init() {
  bindEvents();
  await Promise.all([loadDepartments(), loadEmployees()]);
}

init();