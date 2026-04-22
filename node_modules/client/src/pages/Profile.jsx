import { useState, useContext } from 'react';
import AuthContext from '../context/AuthContext';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { User, Mail, Briefcase, MapPin, Link as LinkIcon, Upload, Save, X, BookOpen, Award } from 'lucide-react';

const Profile = () => {
    const { user } = useContext(AuthContext);
    const [isEditing, setIsEditing] = useState(false);

    // Mock State - in real app, fetch from DB
    const [profile, setProfile] = useState({
        name: user?.name || '',
        email: user?.email || '',
        title: 'Software Engineer',
        location: 'San Francisco, CA',
        bio: 'Passionate developer focusing on React and Node.js ecosystems. Preparing for senior roles in tech.',
        skills: ['React', 'Node.js', 'TypeScript', 'System Design', 'AWS'],
        education: 'BS Computer Science, Tech University'
    });

    const handleSave = () => {
        // TODO: API Call to update profile
        setIsEditing(false);
    };

    return (
        <div className="h-full overflow-y-auto pr-2 custom-scrollbar">
            <div className="space-y-6 max-w-5xl mx-auto pb-8">
                {/* Header / Banner */}
                <div className="relative h-48 rounded-2xl bg-gradient-to-r from-blue-900 to-slate-900 overflow-hidden">
                    <div className="absolute inset-0 bg-primary-blue/10" />
                    <div className="absolute -bottom-10 -right-10 w-64 h-64 bg-primary-blue/20 rounded-full blur-[80px]" />
                </div>

                <div className="px-4 sm:px-8 -mt-20 relative z-10">
                    <div className="flex flex-col md:flex-row items-end md:items-center gap-6">
                        <div className="w-32 h-32 rounded-full bg-slate-800 border-4 border-slate-900 flex items-center justify-center shadow-xl">
                            <span className="text-4xl font-bold text-white mb-1">{profile.name[0]}</span>
                        </div>
                        <div className="flex-1 mb-2">
                            <h1 className="text-3xl font-bold text-white">{profile.name}</h1>
                            <p className="text-slate-400 font-medium">{profile.title}</p>
                        </div>
                        <div className="mb-4">
                            {isEditing ? (
                                <div className="flex gap-2">
                                    <Button variant="ghost" onClick={() => setIsEditing(false)}><X size={18} /> Cancel</Button>
                                    <Button variant="primary" onClick={handleSave}><Save size={18} /> Save Changes</Button>
                                </div>
                            ) : (
                                <Button variant="secondary" onClick={() => setIsEditing(true)}>Edit Profile</Button>
                            )}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
                    {/* Left Column: Personal Info */}
                    <div className="space-y-6">
                        <GlassCard className="space-y-4">
                            <h3 className="font-semibold text-white flex items-center gap-2">
                                <User size={18} className="text-primary-blue" /> About
                            </h3>
                            {isEditing ? (
                                <div className="space-y-3">
                                    <Input label="Full Name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
                                    <Input label="Current Title" value={profile.title} onChange={(e) => setProfile({ ...profile, title: e.target.value })} />
                                    <Input label="Location" value={profile.location} onChange={(e) => setProfile({ ...profile, location: e.target.value })} />
                                    <div className="flex flex-col gap-2">
                                        <label className="text-sm font-medium text-gray-300 ml-1">Bio</label>
                                        <textarea
                                            className="input-field min-h-[100px]"
                                            value={profile.bio}
                                            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4 text-sm">
                                    <p className="text-slate-300 leading-relaxed">{profile.bio}</p>
                                    <div className="space-y-2 pt-2 border-t border-white/5">
                                        <div className="flex items-center gap-3 text-slate-400">
                                            <Mail size={16} /> {profile.email}
                                        </div>
                                        <div className="flex items-center gap-3 text-slate-400">
                                            <MapPin size={16} /> {profile.location}
                                        </div>
                                        <div className="flex items-center gap-3 text-slate-400">
                                            <Briefcase size={16} /> {profile.title}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </GlassCard>

                        <GlassCard>
                            <h3 className="font-semibold text-white flex items-center gap-2 mb-4">
                                <BookOpen size={18} className="text-primary-blue" /> Education
                            </h3>
                            {isEditing ? (
                                <Input label="School & Degree" value={profile.education} onChange={(e) => setProfile({ ...profile, education: e.target.value })} />
                            ) : (
                                <p className="text-slate-300 text-sm">{profile.education}</p>
                            )}
                        </GlassCard>
                    </div>

                    {/* Right Column: Skills & Resume */}
                    <div className="lg:col-span-2 space-y-6">
                        <GlassCard>
                            <h3 className="font-semibold text-white flex items-center gap-2 mb-4">
                                <Award size={18} className="text-primary-blue" /> Skills & Expertise
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {profile.skills.map((skill, idx) => (
                                    <span key={idx} className="px-3 py-1.5 rounded-lg bg-blue-500/10 text-blue-200 border border-blue-500/20 text-sm font-medium">
                                        {skill}
                                    </span>
                                ))}
                                {isEditing && (
                                    <button className="px-3 py-1.5 rounded-lg border border-dashed border-slate-600 text-slate-400 text-sm hover:text-white hover:border-slate-400 transition-colors">
                                        + Add Skill
                                    </button>
                                )}
                            </div>
                        </GlassCard>

                        <GlassCard className="border-dashed border-2 border-slate-700/50 bg-slate-800/20">
                            <div className="flex flex-col items-center justify-center py-8 text-center">
                                <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4 text-slate-400">
                                    <Upload size={24} />
                                </div>
                                <h3 className="font-semibold text-white mb-1">Resume / CV</h3>
                                <p className="text-slate-400 text-sm mb-4">Upload your resume to get personalized questions.</p>
                                <Button variant="secondary" size="sm">Select File</Button>
                            </div>
                        </GlassCard>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profile;
