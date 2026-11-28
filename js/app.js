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