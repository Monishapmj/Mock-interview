import { useState, useContext } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import {
    LayoutDashboard,
    Video,
    History,
    FileText,
    User,
    LogOut,
    Menu,
    X,
    ChevronRight,
    MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Button from '../components/ui/Button';

const SidebarItem = ({ icon: Icon, label, to, active, collapsed }) => (
    <Link to={to} className="block mb-1">
        <motion.div
            whileHover={{ x: 4 }}
            className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-300 ${active
                ? 'bg-neon-blue/10 text-neon-blue border border-neon-blue/20'
                : 'text-gray-400 hover:text-gray-100 hover:bg-white/5'
                }`}
        >
            <Icon size={20} className={active ? "text-neon-blue animate-pulse-slow" : ""} />
            {!collapsed && <span className="font-medium">{label}</span>}
            {!collapsed && active && (
                <motion.div layoutId="active-pill" className="ml-auto w-1.5 h-1.5 rounded-full bg-neon-blue" />
            )}
        </motion.div>
    </Link>
);

const DashboardLayout = ({ children }) => {
    const [collapsed, setCollapsed] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const { user, logout } = useContext(AuthContext);
    const location = useLocation();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const navItems = [
        { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
        { icon: Video, label: 'Start Interview', to: '/interview/new' },
        { icon: FileText, label: 'Performance Analysis', to: '/reports' },
        { icon: Menu, label: 'Skill Gap', to: '/skill-gap' },
        { icon: User, label: 'Profile', to: '/profile' },
        { icon: Menu, label: 'Settings', to: '/settings' },
    ];

    return (
        <div className="min-h-screen bg-deep-bg text-white relative font-sans">
            {/* Top Navigation Bar */}
            <header className="fixed top-0 left-0 right-0 h-16 bg-slate-900/90 backdrop-blur-md border-b border-white/5 z-50 px-4 md:px-8 flex items-center justify-between">

                {/* Logo Area */}
                <div className="flex items-center gap-3 font-bold text-xl text-white shrink-0">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-blue to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                        <MessageSquare size={20} className="text-white" />
                    </div>
                    <span className="bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 tracking-tight hidden sm:block">
                        PrepAtEase
                    </span>
                </div>

                {/* Desktop Navigation */}
                <nav className="hidden lg:flex items-center gap-1 mx-4">
                    {navItems.map((item) => (
                        <Link to={item.to} key={item.label}>
                            <div
                                className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-200 text-sm font-medium ${location.pathname === item.to
                                    ? 'bg-primary-blue/10 text-primary-blue border border-primary-blue/20'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                                    }`}
                            >
                                <item.icon size={16} className={location.pathname === item.to ? "text-primary-blue" : ""} />
                                {item.label}
                            </div>
                        </Link>
                    ))}
                </nav>

                {/* Right Side Actions */}
                <div className="flex items-center gap-4">
                    {/* Mobile Menu Toggle */}
                    <button
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        className="p-2 rounded-lg bg-white/5 text-slate-300 lg:hidden hover:bg-white/10 transition-colors"
                    >
                        {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>

                    {/* User Profile Dropdown (simplified as static for now, can be dropdown later) */}
                    <div className="hidden sm:flex items-center gap-3 pl-4 border-l border-white/10">
                        {user && (
                            <div className="flex items-center gap-3">
                                <div className="text-right hidden md:block">
                                    <p className="text-sm font-medium text-white">{user.name}</p>
                                    <p className="text-xs text-slate-500">{user.email}</p>
                                </div>
                                <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-sm font-bold ring-2 ring-white/5 text-blue-400">
                                    {user.name?.[0] || 'U'}
                                </div>
                            </div>
                        )}
                        <button
                            onClick={handleLogout}
                            className="p-2 text-slate-400 hover:text-red-400 hover:bg-white/5 rounded-lg transition-colors"
                            title="Logout"
                        >
                            <LogOut size={18} />
                        </button>
                    </div>
                </div>
            </header>

            {/* Mobile Menu Dropdown */}
            <AnimatePresence>
                {mobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="fixed top-16 left-0 right-0 bg-slate-900 border-b border-white/5 z-40 lg:hidden shadow-2xl"
                    >
                        <div className="p-4 space-y-2">
                            {navItems.map((item) => (
                                <Link
                                    to={item.to}
                                    key={item.label}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${location.pathname === item.to
                                        ? 'bg-primary-blue/10 text-primary-blue'
                                        : 'text-slate-400 hover:bg-white/5 hover:text-white'
                                        }`}
                                >
                                    <item.icon size={18} />
                                    <span className="font-medium">{item.label}</span>
                                </Link>
                            ))}
                            <div className="border-t border-white/5 pt-3 mt-3">
                                <button
                                    onClick={handleLogout}
                                    className="flex w-full items-center gap-3 p-3 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors"
                                >
                                    <LogOut size={18} />
                                    <span className="font-medium">Logout</span>
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Main Content Info */}
            <main className="pt-20 pb-4 px-4 md:px-8 min-h-screen flex flex-col">
                <div className="w-full h-[calc(100vh-6rem)] flex flex-col">
                    {children}
                </div>
            </main>
        </div>
    );
};

export default DashboardLayout;
