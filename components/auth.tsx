
import React, { useState } from 'react';
import { signInUser, signUpUser } from '../utils';

interface AuthFormProps {
  onSuccess: (user: { email: string }) => void;
  switchTo: (mode: 'signin' | 'signup' | 'forgot') => void;
}

const Input = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input
        {...props}
        className="w-full p-2 bg-slate-200 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-fuchsia-500 focus:outline-none"
    />
);

const Button = (props: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button
        {...props}
        className="w-full px-6 py-2 bg-fuchsia-600 text-white font-semibold rounded-lg hover:bg-fuchsia-700 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
    />
);

export const SignInForm: React.FC<AuthFormProps> = ({ onSuccess, switchTo }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }
    setLoading(true);
    try {
      // Mock API call
      await new Promise(res => setTimeout(res, 500));
      const user = await signInUser(email, password);
      onSuccess(user);
    } catch (err) {
      setError('Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" required />
      <Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" required />
      {error && <p className="text-red-500 text-sm">{error}</p>}
      <Button type="submit" disabled={loading}>{loading ? 'Signing In...' : 'Sign In'}</Button>
      <div className="text-sm text-center text-slate-500 dark:text-slate-400">
        <button type="button" onClick={() => switchTo('forgot')} className="hover:underline text-fuchsia-500">Forgot Password?</button>
        <span className="mx-2">|</span>
        <button type="button" onClick={() => switchTo('signup')} className="hover:underline">Don't have an account? Sign Up</button>
      </div>
    </form>
  );
};

export const SignUpForm: React.FC<AuthFormProps> = ({ onSuccess, switchTo }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }
        setLoading(true);
        try {
            await new Promise(res => setTimeout(res, 500));
            const user = await signUpUser(email, password);
            onSuccess(user);
        } catch (err) {
             setError('Could not create account. Please try again.');
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" required />
            <Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" required />
            <Input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Confirm Password" required />
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <Button type="submit" disabled={loading}>{loading ? 'Creating Account...' : 'Sign Up'}</Button>
             <div className="text-sm text-center text-slate-500 dark:text-slate-400">
                <button type="button" onClick={() => switchTo('signin')} className="hover:underline">Already have an account? Sign In</button>
            </div>
        </form>
    );
};


export const ForgotPasswordForm: React.FC<Omit<AuthFormProps, 'onSuccess'>> = ({ switchTo }) => {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        // Mock sending email
        await new Promise(res => setTimeout(res, 500));
        setLoading(false);
        setMessage(`If an account exists for ${email}, a password reset link has been sent.`);
    };
    
    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {message ? (
                <p className="text-green-600 dark:text-green-400 text-center">{message}</p>
            ) : (
                <>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Enter your email and we'll send you a link to reset your password.</p>
                    <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" required />
                    <Button type="submit" disabled={loading}>{loading ? 'Sending...' : 'Send Reset Link'}</Button>
                </>
            )}
             <div className="text-sm text-center text-slate-500 dark:text-slate-400">
                <button type="button" onClick={() => switchTo('signin')} className="hover:underline">Back to Sign In</button>
            </div>
        </form>
    );
};
