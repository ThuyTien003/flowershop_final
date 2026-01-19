import { useEffect, useMemo, useState } from 'react';
import { AuthContext } from './AuthContext';
import {
  getProfile,
  login as apiLogin,
  register as apiRegister,
  loginWithGoogle as apiLoginGoogle
} from '@/services/api';
import toast from 'react-hot-toast';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await getProfile();
        setUser(res.data);
      } catch (error) {
        console.warn('Profile load failed:', error);
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [token]);

  const login = async (email, password) => {
    const res = await apiLogin({ email, password });
    const tk = res.data.token;
    localStorage.setItem('token', tk);
    setToken(tk);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const { phone, password } = payload;

    const phoneRegex = /^0\d{9}$/;
    if (!phoneRegex.test(phone)) {
      toast.error(' Số điện thoại phải bắt đầu bằng số 0 và gồm đúng 10 chữ số.');
      throw new Error('Invalid phone number');
    }

    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-={}[\]|:;"'<>,.?/~`]).{8,}$/;
    if (!passwordRegex.test(password)) {
      toast.error('Mật khẩu phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.');
      throw new Error('Invalid password format');
    }

    const res = await apiRegister(payload);
    const tk = res.data.token;
    localStorage.setItem('token', tk);
    setToken(tk);
    setUser(res.data.user);
    toast.success(' Đăng ký thành công!');
    return res.data.user;
  };

  const loginWithGoogle = async (googleToken) => {
    const res = await apiLoginGoogle({ token: googleToken });
    const tk = res.data.token;
    localStorage.setItem('token', tk);
    setToken(tk);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({ 
      user, 
      token, 
      loading, 
      login, 
      loginWithGoogle,
      register, 
      logout 
    }),
    [user, token, loading]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

