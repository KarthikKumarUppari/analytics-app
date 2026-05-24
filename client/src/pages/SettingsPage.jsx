import { useState } from 'react'
import { User, Palette, Bell, Shield, Save, Loader2, Check } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'

export default function SettingsPage() {
  const { user, updateProfile } = useAuth()
  const { darkMode, toggleDarkMode } = useTheme()

  const [profile, setProfile] = useState({
    name: user?.name || 'Admin User',
    email: user?.email || 'admin@analytics.com',
  })
  const [notifications, setNotifications] = useState({
    emailAlerts: true,
    weeklyReport: true,
    anomalyAlerts: true,
    marketingEmails: false,
  })
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: '',
  })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      await updateProfile({ name: profile.name, email: profile.email })
    } catch (err) {
      console.error(err)
    }
    // Simulate minor network delay for feedback
    await new Promise((r) => setTimeout(r, 500))
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="animate-slideUp">
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-100">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Manage your account preferences</p>
      </div>

      {/* Profile Section */}
      <div className="glass-card p-6 animate-slideUp stagger-1">
        <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
          <User className="w-5 h-5 text-primary" />
          Profile
        </h3>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Full Name</label>
            <input
              type="text"
              value={profile.name}
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
              className="glass-input max-w-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Email Address</label>
            <input
              type="email"
              value={profile.email}
              onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
              className="glass-input max-w-md"
            />
          </div>
        </div>
      </div>

      {/* Theme Section */}
      <div className="glass-card p-6 animate-slideUp stagger-2">
        <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
          <Palette className="w-5 h-5 text-secondary" />
          Appearance
        </h3>
        <div className="flex items-center justify-between max-w-md">
          <div>
            <p className="text-sm text-slate-200 font-medium">Dark Mode</p>
            <p className="text-xs text-slate-500 mt-0.5">Use dark theme for the interface</p>
          </div>
          <button
            onClick={toggleDarkMode}
            className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${
              darkMode ? 'bg-primary' : 'bg-dark-500'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${
                darkMode ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Notifications Section */}
      <div className="glass-card p-6 animate-slideUp stagger-3">
        <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
          <Bell className="w-5 h-5 text-accent-amber" />
          Notifications
        </h3>
        <div className="space-y-4 max-w-md">
          {[
            { key: 'emailAlerts', label: 'Email Alerts', desc: 'Receive email notifications for important events' },
            { key: 'weeklyReport', label: 'Weekly Report', desc: 'Get a weekly summary of your analytics' },
            { key: 'anomalyAlerts', label: 'Anomaly Alerts', desc: 'Be notified when unusual patterns are detected' },
            { key: 'marketingEmails', label: 'Marketing Emails', desc: 'Receive product updates and tips' },
          ].map(({ key, label, desc }) => (
            <div key={key} className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-200 font-medium">{label}</p>
                <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
              </div>
              <button
                onClick={() => setNotifications((prev) => ({ ...prev, [key]: !prev[key] }))}
                className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${
                  notifications[key] ? 'bg-accent-emerald' : 'bg-dark-500'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${
                    notifications[key] ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Security Section */}
      <div className="glass-card p-6 animate-slideUp stagger-4">
        <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
          <Shield className="w-5 h-5 text-accent-rose" />
          Security
        </h3>
        <div className="space-y-4 max-w-md">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Current Password</label>
            <input
              type="password"
              value={passwords.current}
              onChange={(e) => setPasswords((p) => ({ ...p, current: e.target.value }))}
              className="glass-input"
              placeholder="••••••••"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">New Password</label>
            <input
              type="password"
              value={passwords.new}
              onChange={(e) => setPasswords((p) => ({ ...p, new: e.target.value }))}
              className="glass-input"
              placeholder="••••••••"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Confirm New Password</label>
            <input
              type="password"
              value={passwords.confirm}
              onChange={(e) => setPasswords((p) => ({ ...p, confirm: e.target.value }))}
              className="glass-input"
              placeholder="••••••••"
            />
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="animate-slideUp stagger-5">
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary flex items-center gap-2"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving…
            </>
          ) : saved ? (
            <>
              <Check className="w-4 h-4" />
              Saved!
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Changes
            </>
          )}
        </button>
      </div>
    </div>
  )
}
