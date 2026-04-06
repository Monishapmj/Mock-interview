import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { Mail, Lock, User, UserPlus, ArrowRight } from 'lucide-react';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { motion } from 'framer-motion';

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { register } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        const res = await register(name, email, password);
        setIsLoading(false);
        if (res.success) {
            navigate('/dashboard');
        } else {
            setError(res.error);
        }
    };

    return (
        <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-4 relative overflow-hidden">
            {/* Subtle Professional Background Decoration */}
            <div className="absolute top-1/4 right-1/4 w-[500px] h-[500px] bg-primary-blue/5 rounded-full blur-[120px]" />
            <div className="absolute bottom-1/2 left-1/4 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[120px]" />

            <GlassCard className="w-full max-w-md z-10">
                <div className="text-center mb-10">
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="w-14 h-14 bg-primary-blue/10 rounded-xl flex items-center justify-center mx-auto mb-6 border border-primary-blue/20 text-primary-blue"
                    >
                        <UserPlus size={28} />
                    </motion.div>
                    <h2 className="text-3xl font-bold text-white tracking-tight">
                        Create Account
                    </h2>
                    <p className="text-slate-400 mt-2 text-base">Start your journey to interview success</p>
                </div>

                <form className="space-y-6" onSubmit={handleSubmit}>
                    {error && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-red-500/10 border border-red-500/20 text-red-200 p-4 rounded-lg text-sm text-center font-medium"
                        >
                            {error}
                        </motion.div>
                    )}

                    <Input
                        label="Full Name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="John Doe"
                        icon={User}
                    />

                    <Input
                        label="Email Address"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        icon={Mail}
                    />

                    <Input
                        label="Password"
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        icon={Lock}
                    />

                    <Button
                        type="submit"
                        className="w-full mt-2"
                        variant="primary"
                        isLoading={isLoading}
                    >
                        Sign Up <ArrowRight className="w-4 h-4" />
                    </Button>
                </form>

                <div className="mt-8 text-center">
                    <p className="text-sm text-slate-400">
                        Already have an account?{' '}
                        <Link to="/login" className="text-primary-blue hover:text-blue-400 font-medium transition-colors">
                            Sign In
                        </Link>
                    </p>
                </div>
            </GlassCard>
        </div>
    );
};

export default Register;
