import { getCookie } from './storage.js';

export let transactions = getCookie('cumbuca_tx') || [];

export let distribution = getCookie('cumbuca_dist') || {
  invest: 30,
  fixed: 50,
  leisure: 20
};