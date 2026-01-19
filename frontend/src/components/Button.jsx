export const Button = ({ 
  children, 
  variant = 'primary', 
  size = 'medium',
  disabled = false,
  loading = false,
  fullWidth = false,
  onClick,
  type = 'button',
  className = '',
  ...props 
}) => {
  const baseClasses = 'font-bold cursor-pointer transition-all duration-200 ease-in-out rounded-lg border-none';

  const sizeClasses = {
    small: 'px-3 py-1.5 text-sm',
    medium: 'px-4 py-2.5 text-base',
    large: 'px-5 py-3 text-base',
  };

  const variantClasses = {
    primary: 'bg-[#14452F] text-white',
    secondary: 'bg-white text-[#14452F] border border-[#14452F]',
    danger: 'bg-[#b00020] text-white',
    ghost: 'bg-transparent text-[#14452F] border border-gray-300',
  };

  const stateClasses = (disabled || loading) ? 'opacity-60 cursor-not-allowed' : '';
  const widthClass = fullWidth ? 'w-full' : '';

  const finalClassName = `${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${stateClasses} ${widthClass} ${className}`.trim();

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={finalClassName}
      {...props}
    >
      {loading ? 'Đang xử lý...' : children}
    </button>
  );
};

export default Button;

