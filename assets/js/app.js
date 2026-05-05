/* =========================================
    1. MANIPULAÇÃO DE COOKIES (Puro JS)
    Nota: Cookies tem limite de tamanho (~4KB). 
    Para fins de estudo/requisito, serializamos os arrays.
========================================= */
function setCookie(name, value, days) {
    let expires = "";
    if (days) {
        let date = new Date();
        date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
        expires = "; expires=" + date.toUTCString();
    }
    document.cookie = name + "=" + encodeURIComponent(JSON.stringify(value)) + expires + "; path=/";
}

function getCookie(name) {
    let nameEQ = name + "=";
    let ca = document.cookie.split(';');
    for(let i = 0; i < ca.length; i++) {
        let c = ca[i];
        while (c.charAt(0) == ' ') c = c.substring(1, c.length);
        if (c.indexOf(nameEQ) == 0) {
            try {
                return JSON.parse(decodeURIComponent(c.substring(nameEQ.length, c.length)));
            } catch(e) { return null; }
        }
    }
    return null;
}

/* =========================================
    2. ESTADO GLOBAL (Carregado dos Cookies)
========================================= */
let transactions = getCookie('cumbuca_tx') || [];
let distribution = getCookie('cumbuca_dist') || { invest: 30, fixed: 50, leisure: 20 };

// Variáveis dos Gráficos
let evolutionChart, comparisonChart, distributionChart;

/* =========================================
    3. INICIALIZAÇÃO DA UI
========================================= */
document.addEventListener('DOMContentLoaded', () => {
    // Inicializa inputs de distribuição
    document.getElementById('dist-invest').value = distribution.invest;
    document.getElementById('dist-fixed').value = distribution.fixed;
    document.getElementById('dist-leisure').value = distribution.leisure;

    // Configura fonte padrão do Chart.js para estilo Apple
    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.color = "#86868b";

    updateAll();

    // Listeners
    document.getElementById('tx-form').addEventListener('submit', addTransaction);
    document.querySelectorAll('.dist-input').forEach(input => {
        input.addEventListener('input', handleDistributionChange);
    });
});

/* =========================================
    4. LÓGICA DE DADOS E EVENTOS
========================================= */
function addTransaction(e) {
    e.preventDefault();
    const descInput = document.getElementById('desc');
    const amountInput = document.getElementById('amount');
    const type = document.querySelector('input[name="type"]:checked').value;

    const desc = descInput.value.trim();
    const amount = parseFloat(amountInput.value);

    if (!desc || isNaN(amount) || amount <= 0) {
        alert('Por favor, insira uma descrição válida e um valor maior que zero.');
        return;
    }

    const tx = {
        id: Date.now(),
        desc,
        amount,
        type,
        date: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    };

    transactions.push(tx);
    setCookie('cumbuca_tx', transactions, 30);
    
    descInput.value = '';
    amountInput.value = '';
    updateAll();
}

function removeTransaction(id) {
    transactions = transactions.filter(tx => tx.id !== id);
    setCookie('cumbuca_tx', transactions, 30);
    updateAll();
}

function handleDistributionChange() {
    const inv = parseFloat(document.getElementById('dist-invest').value) || 0;
    const fix = parseFloat(document.getElementById('dist-fixed').value) || 0;
    const lei = parseFloat(document.getElementById('dist-leisure').value) || 0;
    const sum = inv + fix + lei;

    const errorDiv = document.getElementById('dist-error');

    if (sum !== 100) {
        errorDiv.textContent = `A soma deve ser 100%. (Atual: ${sum}%)`;
        errorDiv.classList.remove('d-none');
        // Não salvamos no cookie se estiver errado, mas atualizamos os cálculos parciais UI se quisermos.
        // Para proteger o gráfico, só renderizamos se fechar 100%.
    } else {
        errorDiv.classList.add('d-none');
        distribution = { invest: inv, fixed: fix, leisure: lei };
        setCookie('cumbuca_dist', distribution, 30);
        updateAll();
    }
}

function clearAllData() {
    if(confirm('Tem certeza que deseja apagar todos os dados financeiros? Isso não pode ser desfeito.')) {
        transactions = [];
        distribution = { invest: 30, fixed: 50, leisure: 20 };
        document.getElementById('dist-invest').value = 30;
        document.getElementById('dist-fixed').value = 50;
        document.getElementById('dist-leisure').value = 20;
        
        setCookie('cumbuca_tx', [], -1); // Deleta cookie
        setCookie('cumbuca_dist', [], -1); // Deleta cookie
        
        updateAll();
    }
}

/* =========================================
    5. ATUALIZAÇÃO DE INTERFACE
========================================= */
const formatCurrency = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

function updateAll() {
    const { income, expense, balance } = calculateTotals();
    
    // Atualiza textos
    updateBalanceUI(income, expense, balance);
    renderList();
    updateDistributionBreakdown(balance);
    
    // Atualiza Gráficos
    renderCharts(income, expense, balance);
}

function calculateTotals() {
    let income = 0;
    let expense = 0;
    transactions.forEach(tx => {
        if (tx.type === 'income') income += tx.amount;
        else expense += tx.amount;
    });
    return { income, expense, balance: income - expense };
}

function updateBalanceUI(income, expense, balance) {
    const balEl = document.getElementById('current-balance');
    balEl.textContent = formatCurrency(balance);
    balEl.className = `balance-hero my-2 ${balance < 0 ? 'text-red' : (balance > 0 ? 'text-green' : 'text-dark')}`;
    
    document.getElementById('total-income').textContent = formatCurrency(income);
    document.getElementById('total-expense').textContent = formatCurrency(expense);
}

function renderList() {
    const listEl = document.getElementById('tx-list');
    listEl.innerHTML = '';

    if(transactions.length === 0) {
        listEl.innerHTML = '<p class="text-center text-secondary my-3" style="font-size: 0.9rem;">Nenhum lançamento encontrado.</p>';
        return;
    }

    // Renderiza do mais recente pro mais antigo na lista (reverse)
    [...transactions].reverse().forEach(tx => {
        const isIncome = tx.type === 'income';
        const sign = isIncome ? '+' : '-';
        const colorClass = isIncome ? 'text-green' : 'text-red';
        
        const div = document.createElement('div');
        div.className = 'transaction-item';
        div.innerHTML = `
            <div class="d-flex flex-column">
                <span class="fw-bold" style="font-size: 0.95rem;">${tx.desc}</span>
                <span class="text-secondary" style="font-size: 0.75rem;"><i class="fa-regular fa-clock me-1"></i>${tx.date}</span>
            </div>
            <div class="d-flex align-items-center gap-3">
                <span class="${colorClass}">${sign} ${formatCurrency(tx.amount)}</span>
                <button class="btn-delete" onclick="removeTransaction(${tx.id})" title="Remover">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `;
        listEl.appendChild(div);
    });
}

function updateDistributionBreakdown(balance) {
    let available = balance > 0 ? balance : 0;
    
    document.getElementById('val-invest').textContent = formatCurrency(available * (distribution.invest / 100));
    document.getElementById('val-fixed').textContent = formatCurrency(available * (distribution.fixed / 100));
    document.getElementById('val-leisure').textContent = formatCurrency(available * (distribution.leisure / 100));
}

/* =========================================
    6. GRÁFICOS (CHART.JS)
========================================= */
function renderCharts(income, expense, balance) {
    
    // --- 1. Preparar Dados: Evolução do Saldo ---
    let evoLabels = ['Início'];
    let evoData = [0];
    let runningBalance = 0;
    
    transactions.forEach((tx, i) => {
        runningBalance += tx.type === 'income' ? tx.amount : -tx.amount;
        evoLabels.push(tx.desc.substring(0, 10)); // Pega os primeiros chars
        evoData.push(runningBalance);
    });

    if(evolutionChart) evolutionChart.destroy();
    const ctxEvo = document.getElementById('evolutionChart').getContext('2d');
    evolutionChart = new Chart(ctxEvo, {
        type: 'line',
        data: {
            labels: evoLabels,
            datasets: [{
                label: 'Saldo Acumulado',
                data: evoData,
                borderColor: '#0071e3', // Apple Blue
                backgroundColor: 'rgba(0, 113, 227, 0.1)',
                borderWidth: 3,
                pointBackgroundColor: '#fff',
                pointBorderColor: '#0071e3',
                pointBorderWidth: 2,
                pointRadius: 4,
                fill: true,
                tension: 0.4 // Curva suave
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { grid: { color: 'rgba(0,0,0,0.05)' } },
                x: { grid: { display: false } }
            }
        }
    });

    // --- 2. Preparar Dados: Comparativo de Barras ---
    if(comparisonChart) comparisonChart.destroy();
    const ctxComp = document.getElementById('comparisonChart').getContext('2d');
    comparisonChart = new Chart(ctxComp, {
        type: 'bar',
        data: {
            labels: ['Ganhos', 'Despesas'],
            datasets: [{
                data: [income, expense],
                backgroundColor: ['#34c759', '#ff3b30'],
                borderRadius: 8,
                barPercentage: 0.6
            }]
        },
        options: {
            indexAxis: 'y', // Barras horizontais
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } },
                y: { grid: { display: false } }
            }
        }
    });

    // --- 3. Preparar Dados: Distribuição da Carteira ---
    let available = balance > 0 ? balance : 0;
    let distData = [
        available * (distribution.invest / 100),
        available * (distribution.fixed / 100),
        available * (distribution.leisure / 100)
    ];

    // Se o saldo for 0 ou negativo, mostra um gráfico cinza vazio representativo
    let bgColors = available > 0 
        ? ['#34c759', '#0071e3', '#ff9500'] // Verde, Azul, Laranja
        : ['#e5e5ea', '#e5e5ea', '#e5e5ea'];

    if(distributionChart) distributionChart.destroy();
    const ctxDist = document.getElementById('distributionChart').getContext('2d');
    distributionChart = new Chart(ctxDist, {
        type: 'doughnut',
        data: {
            labels: ['Investir', 'Gastos Fixos', 'Saídas/Lazer'],
            datasets: [{
                data: available > 0 ? distData : [1, 1, 1],
                backgroundColor: bgColors,
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            cutout: '70%',
            plugins: {
                legend: { position: 'bottom', labels: { usePointStyle: true, padding: 20 } },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            if(available <= 0) return ' Sem saldo positivo';
                            return ' ' + formatCurrency(context.raw);
                        }
                    }
                }
            }
        }
    });
}