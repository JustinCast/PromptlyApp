import { useState } from 'react';
import { motion } from 'framer-motion';
import { useGame } from '@/context/GameContext';
import { useToast } from '@/components/shared/Toast';
import { clearState } from '@/lib/storage';
import { Button } from '@/components/shared/Button';
import { Modal } from '@/components/shared/Modal';
import { getRankFromXP } from '@/lib/scoring';
import frameworksData from '@/data/frameworks.json';
import type { Framework } from '@/types';

const frameworks = frameworksData as Framework[];

export function SettingsPage() {
  const { state, dispatch } = useGame();
  const { showToast } = useToast();
  const [showResetModal, setShowResetModal] = useState(false);
  const [apiKey, setApiKey] = useState(state.settings.anthropicApiKey || '');

  const rank = getRankFromXP(state.profile.totalXP);

  const handleSaveApiKey = () => {
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: { anthropicApiKey: apiKey.trim() || null },
    });
    showToast('API key saved', '✓');
  };

  const handleFrameworkChange = (id: string) => {
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: { preferredFramework: id },
    });
  };

  const handleReset = () => {
    dispatch({ type: 'RESET_PROGRESS' });
    clearState();
    setShowResetModal(false);
    showToast('Progress reset', '🗑️');
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="mx-auto max-w-xl space-y-6"
    >
      <div>
        <h1 className="font-display text-2xl font-bold">Settings</h1>
        <p className="mt-1 text-base text-text-secondary">
          Configure your Promptly Trainer experience
        </p>
      </div>

      {/* Profile Summary */}
      <div className="rounded-xl border border-border bg-bg-card p-4">
        <h2 className="mb-3 text-base font-semibold text-text-secondary">Profile</h2>
        <div className="grid grid-cols-2 gap-3 text-base">
          <div>
            <span className="text-text-muted">Rank</span>
            <div className="font-semibold">{rank.title}</div>
          </div>
          <div>
            <span className="text-text-muted">Total XP</span>
            <div className="font-mono font-semibold">{state.profile.totalXP.toLocaleString()}</div>
          </div>
          <div>
            <span className="text-text-muted">Sets Completed</span>
            <div className="font-mono font-semibold">{state.profile.totalSetsCompleted}</div>
          </div>
          <div>
            <span className="text-text-muted">Avg Score</span>
            <div className="font-mono font-semibold">
              {state.profile.averageScore > 0 ? state.profile.averageScore : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Default Framework */}
      <div className="rounded-xl border border-border bg-bg-card p-4">
        <h2 className="mb-3 text-base font-semibold text-text-secondary">Default Framework</h2>
        <div className="flex gap-2">
          {frameworks.map((f) => (
            <button
              key={f.id}
              onClick={() => handleFrameworkChange(f.id)}
              className={`rounded-xl border px-4 py-2 text-base transition-all ${
                state.settings.preferredFramework === f.id
                  ? 'border-accent bg-accent/10 text-text-primary'
                  : 'border-border bg-bg-card-alt text-text-secondary hover:border-border-hover'
              }`}
            >
              <span className="font-mono font-medium">{f.acronym}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Anthropic API Key */}
      <div className="rounded-xl border border-border bg-bg-card p-4">
        <h2 className="mb-1 text-base font-semibold text-text-secondary">
          Anthropic API Key (Optional)
        </h2>
        <p className="mb-3 text-sm text-text-muted">
          Provide your own key for AI-powered scoring fallback. Stored locally, never sent to our servers.
        </p>
        <div className="flex gap-2">
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-ant-..."
            className="flex-1 rounded-lg border border-border bg-bg-input px-3 py-2 font-mono text-base text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
          />
          <Button onClick={handleSaveApiKey} variant="secondary" size="sm">
            Save
          </Button>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="rounded-xl border border-score-red/20 bg-score-red/5 p-4">
        <h2 className="mb-1 text-base font-semibold text-score-red">Danger Zone</h2>
        <p className="mb-3 text-sm text-text-muted">
          This will permanently delete all your progress, achievements, and stats.
        </p>
        <Button variant="danger" size="sm" onClick={() => setShowResetModal(true)}>
          Reset All Progress
        </Button>
      </div>

      {/* Reset Confirmation Modal */}
      <Modal
        isOpen={showResetModal}
        onClose={() => setShowResetModal(false)}
        title="Reset Progress"
      >
        <p className="text-base text-text-secondary">
          Are you sure? This will permanently delete:
        </p>
        <ul className="mt-2 space-y-1 text-base text-text-muted">
          <li>• All XP and rank progress</li>
          <li>• Exercise history and scores</li>
          <li>• Streak data and shields</li>
          <li>• Unlocked achievements</li>
        </ul>
        <div className="mt-4 flex gap-2">
          <Button variant="danger" onClick={handleReset} fullWidth>
            Yes, Reset Everything
          </Button>
          <Button variant="secondary" onClick={() => setShowResetModal(false)} fullWidth>
            Cancel
          </Button>
        </div>
      </Modal>
    </motion.div>
  );
}
