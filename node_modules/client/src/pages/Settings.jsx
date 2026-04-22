import { useState, useContext } from 'react';
import { motion } from 'framer-motion';
import { Bell, Shield, Key, Moon, Globe, Camera, Mic, Monitor, User, Trash2 } from 'lucide-react';
import Button from '../components/ui/Button';
import GlassCard from '../components/ui/GlassCard';
import { useTheme } from '../context/ThemeContext';
import AuthContext from '../context/AuthContext';

const SettingsSection = ({ title, icon: Icon, children }) => (
    <GlassCard className="p-0 overflow-hidden mb-6">
        <div className="p-6 border-b border-glass-border flex items-center gap-3">
            <div className="p-2 bg-subtle-bg rounded-lg text-primary-blue shadow-inner">
                <Icon size={20} />
            </div>
            <h3 className="text-lg font-semibold text-text-primary">{title}</h3>
        </div>
        <div className="p-6 space-y-6">
            {children}
        </div>
    </GlassCard>
);

const Toggle = ({ label, description, checked, onChange }) => (
    <div className="flex items-center justify-between">
        <div>
            <p className="font-medium text-text-primary">{label}</p>
            {description && <p className="text-sm text-text-secondary mt-0.5">{description}</p>}
        </div>
        <button
            onClick={() => onChange(!checked)}
            className={`w-12 h-6 rounded-full transition-colors relative ${checked ? 'bg-primary-blue' : 'bg-subtle-bg border border-glass-border'
                }`}
        >
            <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform shadow-sm ${checked ? 'left-7' : 'left-1'
                }`} />
        </button>
    </div>
);

const Settings = () => {
    const { theme, toggleTheme } = useTheme();
    const { user } = useContext(AuthContext); // Get user from context helper or hook
    const [notifications, setNotifications] = useState(user?.isEmailNotificationsEnabled ?? true);
    const [loading, setLoading] = useState(false);

    const handleNotificationChange = async (enabled) => {
        setNotifications(enabled);
        try {
            const token = localStorage.getItem('token');
            // Assuming we have an updateUser API or similar
            // If not, we should probably add one, but relying on existing authController updateProfile
            await fetch('http://localhost:5000/api/auth/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ isEmailNotificationsEnabled: enabled })
            });
        } catch (error) {
            console.error('Failed to update notifications', error);
        }
    };

    const handleDeleteAccount = async () => {
        if (window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch('http://localhost:5000/api/auth/profile', {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (response.ok) {
                    localStorage.removeItem('token');
                    window.location.href = '/login';
                } else {
                    alert('Failed to delete account');
                }
            } catch (error) {
                console.error('Error deleting account:', error);
            }
        }
    };

    // Helper to send test reminder (For verification purposes, or user triggered)
    const handleSendTestReminder = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/auth/reminder', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (res.ok) alert('Reminder sent! Check your email (or server console).');
            else alert('Failed to send reminder.');
        } catch (error) {
            console.error('Error sending reminder:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="h-full overflow-y-auto pr-2 custom-scrollbar">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-4xl mx-auto pb-10"
            >
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-text-primary mb-2">Settings</h1>
                    <p className="text-text-secondary">Manage your preferences and application controls.</p>
                </div>

                <SettingsSection title="Appearance" icon={Moon}>
                    <Toggle
                        label="Dark Mode"
                        description="Toggle between dark and light themes"
                        checked={theme === 'dark'}
                        onChange={toggleTheme}
                    />
                </SettingsSection>

                <SettingsSection title="Notifications" icon={Bell}>
                    <Toggle
                        label="Email Notifications"
                        description="Receive interview results and weekly progress summaries with motivational quotes"
                        checked={notifications}
                        onChange={handleNotificationChange}
                    />

                    {/* Optional: Test button for the reminder feature */}
                    <div className="mt-4 pt-4 border-t border-white/5">
                        <button
                            onClick={handleSendTestReminder}
                            disabled={!notifications || loading}
                            className="text-sm text-primary-blue hover:text-blue-400 disabled:opacity-50"
                        >
                            {loading ? 'Sending...' : 'Send Test Motivation Email'}
                        </button>
                    </div>
                </SettingsSection>

                {/* Privacy & Security and Device Preferences Removed as requested */}

                <SettingsSection title="Danger Zone" icon={Shield}>
                    <div className="pt-2">
                        <h4 className="text-red-500 font-medium mb-2 flex items-center gap-2">
                            <Trash2 size={16} /> Delete Account
                        </h4>
                        <p className="text-sm text-text-secondary mb-4">Once you delete your account, there is no going back. Please be certain.</p>
                        <Button variant="danger" size="sm" onClick={handleDeleteAccount}>
                            Delete Account
                        </Button>
                    </div>
                </SettingsSection>
            </motion.div>
        </div>
    );
};

export default Settings;
