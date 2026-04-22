import { useEffect, useContext } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import AuthContext from '../context/AuthContext';

const OAuthSuccess = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { setUser } = useContext(AuthContext);

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const dataStr = params.get('data');

        if (dataStr) {
            try {
                const userData = JSON.parse(decodeURIComponent(dataStr));
                setUser(userData);
                localStorage.setItem('userInfo', JSON.stringify(userData));
                navigate('/dashboard');
            } catch (error) {
                console.error('Failed to parse OAuth data', error);
                navigate('/login');
            }
        } else {
            navigate('/login');
        }
    }, [navigate, location, setUser]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-dark-bg">
            <div className="text-white text-xl animate-pulse">
                Completing your login...
            </div>
        </div>
    );
};

export default OAuthSuccess;
