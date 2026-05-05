import { formatCurrency } from './utils.js';
import { transactions } from './state.js';

export function renderList(removeFn) {
  const list = document.getElementById('tx-list');
  list.innerHTML = '';

  transactions.slice().reverse().forEach(tx => {
    const el = document.createElement('div');
    el.innerHTML = `
      <div>
        <strong>${tx.desc}</strong>
        <span>${formatCurrency(tx.amount)}</span>
        <button onclick="removeTx(${tx.id})">X</button>
      </div>
    `;
    list.appendChild(el);
  });
}