
// ===============================
// CONFIGURAÇÃO DA API
// ===============================
const API_URL = "http://localhost:5000/api";
let TOKEN = localStorage.getItem("token");

//================================
// LOGIN
// ===============================
function login() {
  fetch("http://localhost:5000/api/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      username: document.getElementById("login-user").value,
      password: document.getElementById("login-pass").value
    })
  })
    .then(res => {
      console.log("STATUS LOGIN:", res.status);
      return res.json();
    })
    .then(data => {
      console.log("RESPOSTA LOGIN:", data);

      if (data.access_token) {
        localStorage.setItem("token", data.access_token);
        location.reload();
      } else {
        alert("Login falhou");
      }
    })
    .catch(err => {
      console.error("ERRO LOGIN:", err);
    });
}
document.getElementById("login-form").addEventListener("submit", function (e) {
  e.preventDefault(); // impede reload da página
  login();            // chama a função de login
});




// ===============================
// DASHBOARD - RESUMO
// ===============================
function loadSummary() {
  fetch(`${API_URL}/summary`, {
    headers: {
      Authorization: `Bearer ${TOKEN}`
    }
  })
    .then(res => {
      if (res.status === 401) logout();
      return res.json();
    })
    .then(data => {
      document.getElementById("income").innerText =
        `R$ ${data.income.toLocaleString()}`;

      document.getElementById("expense").innerText =
        `R$ ${data.expense.toLocaleString()}`;

      document.getElementById("balance").innerText =
        `R$ ${data.balance.toLocaleString()}`;
    });
}


// ===============================
// DASHBOARD - GRÁFICO
// ===============================
function loadChart() {
  fetch(`${API_URL}/chart`, {
    headers: {
      Authorization: `Bearer ${TOKEN}`
    }
  })
    .then(res => res.json())
    .then(data => {
      const ctx = document.getElementById("chart");

      new Chart(ctx, {
        type: "line",
        data: {
          labels: data.labels,
          datasets: [{
            label: "Receita Mensal (R$)",
            data: data.values,
            borderWidth: 2,
            tension: 0.4
          }]
        }
      });
    });
}


// ===============================
// CRUD - LISTAR TRANSAÇÕES
// ===============================
function loadTransactions() {
  fetch(`${API_URL}/transactions`, {
    headers: {
      Authorization: `Bearer ${TOKEN}`
    }
  })
    .then(res => res.json())
    .then(data => {
      const tbody = document.querySelector("#table tbody");
      tbody.innerHTML = "";

      data.forEach(t => {
        const tr = document.createElement("tr");

        tr.innerHTML = `
          <td>${t.type}</td>
          <td>R$ ${t.amount}</td>
          <td>${t.month || "-"}</td>
          <td>
            <button onclick="deleteTransaction(${t.id})">Excluir</button>
          </td>
        `;

        tbody.appendChild(tr);
      });
    });
}
// ===============================
// CRUD - EXCLUIR TRANSAÇÃO
// ===============================

function deleteTransaction(id) {
  fetch(`${API_URL}/transactions/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${TOKEN}`
    }
  }).then(() => loadTransactions());
}

// ===============================
// LOGOUT
// ===============================
function logout() {
  localStorage.removeItem("token");
  location.reload();
}

// ===============================
// INICIALIZAÇÃO
// ===============================
if (TOKEN) {
  document.getElementById("login-box").style.display = "none";
  document.getElementById("dashboard").style.display = "block";
  loadSummary();
  loadChart();
  loadTransactions();
} else {
  document.getElementById("login-box").style.display = "flex";
  document.getElementById("dashboard").style.display = "none";
}

