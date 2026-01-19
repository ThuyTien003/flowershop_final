export const isValidEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
};

export const isValidPhone = (phone) => {
  const re = /^(0|\+84)[0-9]{9,10}$/;
  return re.test(String(phone).replace(/\s/g, ''));
};

export const validatePassword = (password) => {
  if (!password || password.length < 6) {
    return { isValid: false, message: 'Mật khẩu phải có ít nhất 6 ký tự' };
  }
  if (password.length > 100) {
    return { isValid: false, message: 'Mật khẩu quá dài' };
  }
  return { isValid: true, message: '' };
};

export const sanitizeInput = (str) => {
  if (!str) return '';
  return String(str).trim().replace(/[<>]/g, '');
};
