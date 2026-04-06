import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';

const LandingPage = () => {
    const [scrollY, setScrollY] = useState(0);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        message: ''
    });

    useEffect(() => {
        const handleScroll = () => setScrollY(window.scrollY);
        window.addEventListener('scroll', handleScroll);

        // Smooth scrolling for anchor links
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        });

        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const handleSubmit = (e) => {
        e.preventDefault();
        alert(`Thank you for your message, ${formData.name}! We'll get back to you soon.`);
        setFormData({ name: '', email: '', message: '' });
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const quotes = [
        "Success is not final, failure is not fatal: it is the courage to continue that counts.",
        "The only way to do great work is to love what you do.",
        "Believe you can and you're halfway there.",
        "Your limitation—it's only your imagination.",
        "Great things never come from comfort zones."
    ];

    const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];

    return (
        <div className="relative bg-white">
            {/* Animated Wave Background - Fixed */}
            <div className="fixed inset-0 z-0 pointer-events-none">
                <svg
                    className="absolute bottom-0 w-full h-full"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 1440 320"
                    preserveAspectRatio="none"
                >
                    <defs>
                        <linearGradient id="wave-gradient-1" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" style={{ stopColor: '#667eea', stopOpacity: 0.1 }} />
                            <stop offset="100%" style={{ stopColor: '#764ba2', stopOpacity: 0.1 }} />
                        </linearGradient>
                        <linearGradient id="wave-gradient-2" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" style={{ stopColor: '#f093fb', stopOpacity: 0.15 }} />
                            <stop offset="100%" style={{ stopColor: '#f5576c', stopOpacity: 0.15 }} />
                        </linearGradient>
                        <linearGradient id="wave-gradient-3" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" style={{ stopColor: '#4facfe', stopOpacity: 0.2 }} />
                            <stop offset="100%" style={{ stopColor: '#00f2fe', stopOpacity: 0.2 }} />
                        </linearGradient>
                    </defs>

                    {/* Wave 1 */}
                    <path
                        fill="url(#wave-gradient-1)"
                        d="M0,160L48,176C96,192,192,224,288,213.3C384,203,480,149,576,149.3C672,149,768,203,864,213.3C960,224,1056,192,1152,165.3C1248,139,1344,117,1392,106.7L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
                        style={{
                            transform: `translateX(${scrollY * 0.1}px)`,
                            transition: 'transform 0.1s ease-out'
                        }}
                    >
                        <animate
                            attributeName="d"
                            dur="10s"
                            repeatCount="indefinite"
                            values="
                M0,160L48,176C96,192,192,224,288,213.3C384,203,480,149,576,149.3C672,149,768,203,864,213.3C960,224,1056,192,1152,165.3C1248,139,1344,117,1392,106.7L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z;
                M0,96L48,112C96,128,192,160,288,165.3C384,171,480,149,576,133.3C672,117,768,107,864,122.7C960,139,1056,181,1152,186.7C1248,192,1344,160,1392,144L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z;
                M0,160L48,176C96,192,192,224,288,213.3C384,203,480,149,576,149.3C672,149,768,203,864,213.3C960,224,1056,192,1152,165.3C1248,139,1344,117,1392,106.7L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
                        />
                    </path>

                    {/* Wave 2 */}
                    <path
                        fill="url(#wave-gradient-2)"
                        d="M0,224L48,213.3C96,203,192,181,288,181.3C384,181,480,203,576,202.7C672,203,768,181,864,154.7C960,128,1056,96,1152,101.3C1248,107,1344,149,1392,170.7L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
                        style={{
                            transform: `translateX(${-scrollY * 0.15}px)`,
                            transition: 'transform 0.1s ease-out'
                        }}
                    >
                        <animate
                            attributeName="d"
                            dur="15s"
                            repeatCount="indefinite"
                            values="
                M0,224L48,213.3C96,203,192,181,288,181.3C384,181,480,203,576,202.7C672,203,768,181,864,154.7C960,128,1056,96,1152,101.3C1248,107,1344,149,1392,170.7L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z;
                M0,192L48,197.3C96,203,192,213,288,197.3C384,181,480,139,576,128C672,117,768,139,864,165.3C960,192,1056,224,1152,213.3C1248,203,1344,149,1392,122.7L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z;
                M0,224L48,213.3C96,203,192,181,288,181.3C384,181,480,203,576,202.7C672,203,768,181,864,154.7C960,128,1056,96,1152,101.3C1248,107,1344,149,1392,170.7L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
                        />
                    </path>

                    {/* Wave 3 */}
                    <path
                        fill="url(#wave-gradient-3)"
                        d="M0,256L48,240C96,224,192,192,288,181.3C384,171,480,181,576,202.7C672,224,768,256,864,250.7C960,245,1056,203,1152,186.7C1248,171,1344,181,1392,186.7L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
                        style={{
                            transform: `translateX(${scrollY * 0.05}px)`,
                            transition: 'transform 0.1s ease-out'
                        }}
                    >
                        <animate
                            attributeName="d"
                            dur="20s"
                            repeatCount="indefinite"
                            values="
                M0,256L48,240C96,224,192,192,288,181.3C384,171,480,181,576,202.7C672,224,768,256,864,250.7C960,245,1056,203,1152,186.7C1248,171,1344,181,1392,186.7L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z;
                M0,288L48,272C96,256,192,224,288,208C384,192,480,192,576,213.3C672,235,768,277,864,277.3C960,277,1056,235,1152,208C1248,181,1344,171,1392,165.3L1440,160L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z;
                M0,256L48,240C96,224,192,192,288,181.3C384,171,480,181,576,202.7C672,224,768,256,864,250.7C960,245,1056,203,1152,186.7C1248,171,1344,181,1392,186.7L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
                        />
                    </path>
                </svg>
            </div>

            {/* Top Navigation - Sticky */}
            <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-sm shadow-sm">
                <div className="flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
                    <div className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                        AI Mock Interview
                    </div>
                    <div className="flex items-center gap-8">
                        <a
                            href="#about"
                            className="text-gray-700 hover:text-purple-600 transition-colors duration-300 font-medium"
                        >
                            About Us
                        </a>
                        <a
                            href="#contact"
                            className="text-gray-700 hover:text-purple-600 transition-colors duration-300 font-medium"
                        >
                            Contact
                        </a>
                        <Link
                            to="/login"
                            className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-full font-medium hover:shadow-lg hover:scale-105 transition-all duration-300"
                        >
                            Login
                        </Link>
                    </div>
                </div>
            </nav>

            {/* Hero Section with Quote */}
            <section className="relative z-10 flex items-center justify-center min-h-[calc(100vh-100px)]">
                <div className="text-center px-8 max-w-4xl">
                    <h1 className="text-5xl md:text-6xl font-bold text-gray-800 mb-8 leading-tight">
                        Prepare for Success
                    </h1>
                    <p className="text-xl md:text-2xl text-gray-600 italic leading-relaxed">
                        "{randomQuote}"
                    </p>
                    <div className="mt-12">
                        <Link
                            to="/login"
                            className="inline-block px-8 py-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white text-lg rounded-full font-semibold hover:shadow-2xl hover:scale-105 transition-all duration-300"
                        >
                            Get Started
                        </Link>
                    </div>
                </div>

                {/* Floating Elements */}
                <div className="absolute top-1/4 left-10 w-20 h-20 bg-purple-200 rounded-full opacity-30 animate-float"></div>
                <div className="absolute top-1/3 right-20 w-16 h-16 bg-blue-200 rounded-full opacity-30 animate-float-delayed"></div>
                <div className="absolute bottom-1/4 left-1/4 w-12 h-12 bg-pink-200 rounded-full opacity-30 animate-float"></div>
            </section>

            {/* About Us Section */}
            <section id="about" className="relative z-10 py-20 px-8 bg-gradient-to-b from-white to-purple-50">
                <div className="max-w-6xl mx-auto">
                    <h2 className="text-4xl md:text-5xl font-bold text-center text-gray-800 mb-12">
                        About Us
                    </h2>
                    <div className="grid md:grid-cols-2 gap-12 items-center">
                        <div>
                            <p className="text-lg text-gray-700 leading-relaxed mb-6">
                                Welcome to <span className="font-semibold text-purple-600">AI Mock Interview</span>, your intelligent companion in interview preparation. We leverage cutting-edge artificial intelligence to provide realistic, personalized mock interview experiences that help you ace your next job interview.
                            </p>
                            <p className="text-lg text-gray-700 leading-relaxed mb-6">
                                Our platform simulates real interview scenarios with AI-powered interviewers who ask relevant questions based on your field and experience level. You'll receive instant, detailed feedback on your responses, helping you identify strengths and areas for improvement.
                            </p>
                            <p className="text-lg text-gray-700 leading-relaxed">
                                Whether you're a fresh graduate or an experienced professional, our adaptive system tailors the interview experience to match your needs, ensuring you're fully prepared when it matters most.
                            </p>
                        </div>
                        <div className="space-y-6">
                            <div className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-300">
                                <div className="text-3xl mb-3">🎯</div>
                                <h3 className="text-xl font-semibold text-gray-800 mb-2">Realistic Simulations</h3>
                                <p className="text-gray-600">Experience interviews that feel authentic with AI-powered interviewers.</p>
                            </div>
                            <div className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-300">
                                <div className="text-3xl mb-3">📊</div>
                                <h3 className="text-xl font-semibold text-gray-800 mb-2">Detailed Analytics</h3>
                                <p className="text-gray-600">Get comprehensive feedback and performance insights after each session.</p>
                            </div>
                            <div className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-300">
                                <div className="text-3xl mb-3">🚀</div>
                                <h3 className="text-xl font-semibold text-gray-800 mb-2">Continuous Improvement</h3>
                                <p className="text-gray-600">Track your progress over time and watch your confidence grow.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Contact Section */}
            <section id="contact" className="relative z-10 py-20 px-8 bg-white">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-4xl md:text-5xl font-bold text-center text-gray-800 mb-12">
                        Get In Touch
                    </h2>
                    <div className="grid md:grid-cols-2 gap-12">
                        <div>
                            <h3 className="text-2xl font-semibold text-gray-800 mb-6">Contact Information</h3>
                            <div className="space-y-4">
                                <div className="flex items-start gap-4">
                                    <div className="text-2xl">📧</div>
                                    <div>
                                        <h4 className="font-semibold text-gray-800">Email</h4>
                                        <p className="text-gray-600">support@aimockinterview.com</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-4">
                                    <div className="text-2xl">📞</div>
                                    <div>
                                        <h4 className="font-semibold text-gray-800">Phone</h4>
                                        <p className="text-gray-600">+1 (555) 123-4567</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-4">
                                    <div className="text-2xl">📍</div>
                                    <div>
                                        <h4 className="font-semibold text-gray-800">Address</h4>
                                        <p className="text-gray-600">123 Innovation Drive<br />Tech Valley, CA 94000</p>
                                    </div>
                                </div>
                            </div>
                            <div className="mt-8">
                                <h4 className="font-semibold text-gray-800 mb-4">Follow Us</h4>
                                <div className="flex gap-4">
                                    <a href="#" className="text-3xl hover:scale-110 transition-transform duration-300">🔗</a>
                                    <a href="#" className="text-3xl hover:scale-110 transition-transform duration-300">🐦</a>
                                    <a href="#" className="text-3xl hover:scale-110 transition-transform duration-300">📘</a>
                                    <a href="#" className="text-3xl hover:scale-110 transition-transform duration-300">📸</a>
                                </div>
                            </div>
                        </div>
                        <div>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                                        Your Name
                                    </label>
                                    <input
                                        type="text"
                                        id="name"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent outline-none transition-all duration-300 text-gray-900"
                                        placeholder="John Doe"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                                        Email Address
                                    </label>
                                    <input
                                        type="email"
                                        id="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent outline-none transition-all duration-300 text-gray-900"
                                        placeholder="john@example.com"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-2">
                                        Message
                                    </label>
                                    <textarea
                                        id="message"
                                        name="message"
                                        value={formData.message}
                                        onChange={handleChange}
                                        required
                                        rows="5"
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent outline-none transition-all duration-300 resize-none text-gray-900"
                                        placeholder="How can we help you?"
                                    ></textarea>
                                </div>
                                <button
                                    type="submit"
                                    className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg font-semibold hover:shadow-lg hover:scale-105 transition-all duration-300"
                                >
                                    Send Message
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="relative z-10 bg-gray-900 text-white py-8 px-8">
                <div className="max-w-6xl mx-auto text-center">
                    <p className="text-gray-400">
                        © 2026 AI Mock Interview. All rights reserved.
                    </p>
                    <p className="text-gray-500 text-sm mt-2">
                        Empowering candidates to achieve their career goals through AI-powered interview preparation.
                    </p>
                </div>
            </footer>

            <style jsx="true">{`
        @keyframes float {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-20px);
          }
        }

        @keyframes float-delayed {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-30px);
          }
        }

        .animate-float {
          animation: float 6s ease-in-out infinite;
        }

        .animate-float-delayed {
          animation: float-delayed 8s ease-in-out infinite;
        }

        html {
          scroll-behavior: smooth;
        }
      `}</style>
        </div>
    );
};

export default LandingPage;
