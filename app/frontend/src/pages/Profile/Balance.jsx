import React, { useState, useEffect } from 'react';
import { getBalance, getBalanceHistory } from '../../service/api.js';
import { formatDate } from '../../utils/formatters.js';

const REASONS = {
    start: 'Welcome coins',
    daily: 'Daily login',
    invest: 'Paid for an expedition',
    refund: 'Returned coins',
    reward: 'Expedition reward',
    duel_stake: 'Duel stake',
    duel_refund: 'Duel refund',
    duel_win: 'Duel win',
};

function Balance() {
    const [balance, setBalance] = useState(null);
    const [history, setHistory] = useState([]);
    const [error, setError] = useState(false);

    useEffect(() => {
        Promise.all([getBalance(), getBalanceHistory()])
            .then(([balanceData, historyData]) => {
                setBalance(balanceData.balance);
                setHistory(historyData);
            })
            .catch(() => setError(true));
    }, []);

    return (
        <section className="profile-card">
            <h2 className="profile-card-title">Balance</h2>
            {error ? (
                <p className="profile-empty">Could not load your balance.</p>
            ) : (
                <>
                    <p className="balance-amount">{balance ?? '—'} coins</p>
                    <ul className="balance-history">
                        {history.map((change) => (
                            <li key={change.id} className="balance-row">
                                <div>
                                    <p className="balance-reason">{REASONS[change.reason] || change.reason}</p>
                                    <p className="balance-date">{formatDate(change.created_at)}</p>
                                </div>
                                <span className={change.amount > 0 ? 'balance-plus' : 'balance-minus'}>
                                    {change.amount > 0 ? `+${change.amount}` : change.amount}
                                </span>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </section>
    );
}

export default Balance;
