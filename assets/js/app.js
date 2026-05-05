import { transactions } from './state.js';
import { setCookie } from './storage.js';
import { renderList } from './ui.js';

window.removeTx = function(id) {
  const index = transactions.findIndex(t => t.id === id);
  if (index !== -1) {
    transactions.splice(index, 1);
    setCookie('cumbuca_tx', transactions);
    init();
  }
};

function addTransaction(desc, amount, type) {
  transactions.push({
    id: Date.now(),
    desc,
    amount,
    type
  });

  setCookie('cumbuca_tx', transactions);
}

function init() {
  renderList();
}

document.addEventListener('DOMContentLoaded', init);