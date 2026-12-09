import React, { useState } from 'react';
import { Droplets, Plus, RefreshCw } from 'lucide-react';
import { BottleState, HydrationLog } from '../types/care';
import { BottleGraphic, WaterRing } from './WaterRing';

interface WaterViewProps {
  logs: HydrationLog[];
  bottle: BottleState;
  totalConsumedMl: number;
  dailyGoalMl: number;
  onAddWater: (amountMl: number) => void;
  onRefillBottle: () => void;
}

const PRESET_AMOUNTS = [100, 150, 200, 250, 300, 500];

export const WaterView: React.FC<WaterViewProps> = ({
  logs,
  bottle,
  totalConsumedMl,
  dailyGoalMl,
  onAddWater,
  onRefillBottle,
}) => {
  const [customMl, setCustomMl] = useState('');

  const percent = dailyGoalMl > 0 ? Math.round((totalConsumedMl / dailyGoalMl) * 100) : 0;
  const remainingMl = Math.max(0, dailyGoalMl - totalConsumedMl);

  const handleLogCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(customMl, 10);
    if (!Number.isFinite(val) || val <= 0) return;
    onAddWater(val);
    setCustomMl('');
  };

  return (
    <div className="main-content">
      {/* My Bottle Card */}
      <section className="card">
        <div className="section-header-row" style={{ alignItems: 'flex-start' }}>
          <div>
            <h2 className="card-title" style={{ marginTop: 0 }}>
              My {bottle.capacityMl.toLocaleString()} ml Bottle
            </h2>
            <p className="section-sub">Balance tracked separately from daily total</p>
          </div>
          <span className="trend-pill">
            {bottle.refillsToday} Refill{bottle.refillsToday === 1 ? '' : 's'}
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            padding: '18px 0 10px',
          }}
        >
          <div style={{ transform: 'scale(1.45)', transformOrigin: 'center', margin: '18px 0' }}>
            <BottleGraphic
              remainingMl={bottle.remainingMl}
              capacityMl={bottle.capacityMl}
            />
          </div>
        </div>

        <div
          className="stat-tile stat-tile-neutral"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 14,
          }}
        >
          <div>
            <div className="stat-tile-label">Current Bottle Remaining</div>
            <div className="stat-tile-value" style={{ fontSize: 18 }}>
              {bottle.remainingMl.toLocaleString()} ml
            </div>
          </div>
          <button
            type="button"
            className="btn-mark-pill"
            disabled={bottle.remainingMl >= bottle.capacityMl}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 14px',
              opacity: bottle.remainingMl >= bottle.capacityMl ? 0.55 : 1,
              cursor:
                bottle.remainingMl >= bottle.capacityMl
                  ? 'not-allowed'
                  : 'pointer',
            }}
            onClick={onRefillBottle}
          >
            <RefreshCw size={13} />
            {bottle.remainingMl <= 0
              ? 'Refill Bottle (Empty)'
              : bottle.remainingMl >= bottle.capacityMl
                ? 'Bottle Full'
                : 'Refill Bottle'}
          </button>
        </div>
      </section>

      {/* Daily Goal Ring & Summary Rows */}
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'center', padding: '6px 0' }}>
          <WaterRing percent={percent} />
        </div>

        <div className="water-goal-rows">
          <div className="water-goal-row">
            <span>Daily Target</span>
            <strong>{dailyGoalMl.toLocaleString()} ml</strong>
          </div>
          <div className="water-goal-row blue">
            <span>Total Consumed</span>
            <strong>{totalConsumedMl.toLocaleString()} ml</strong>
          </div>
          <div className="water-goal-row">
            <span>Remaining</span>
            <strong>{remainingMl.toLocaleString()} ml</strong>
          </div>
        </div>
      </section>

      {/* Today's Intake History */}
      <section className="card">
        <h3 className="section-title">Today&apos;s Intake History</h3>
        <div className="schedule-list">
          {logs.length === 0 ? (
            <p className="section-sub">No water logged yet today.</p>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="schedule-item">
                <div
                  className="schedule-cat-icon"
                  style={{ color: '#2584d4', background: '#e3f2fd', border: 'none' }}
                >
                  <Droplets size={16} />
                </div>
                <div className="schedule-info">
                  <div className="schedule-name">{log.amountMl} ml</div>
                  <div className="schedule-meta" style={{ marginTop: 2 }}>
                    {new Date(log.loggedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
                <span className="trend-pill">Logged</span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};

