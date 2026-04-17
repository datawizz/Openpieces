import * as React from 'react';

import { Input, InputProps } from '@/components/ui/input';

type SecretInputProps = Omit<InputProps, 'value' | 'onChange'> & {
  value?: string;
  onChange?: (value: string) => void;
};

const SecretInput = React.forwardRef<HTMLInputElement, SecretInputProps>(
  ({ className, value, onChange, ...restProps }, ref) => {
    const { onBlur, name, disabled, ...otherProps } = restProps;

    const handleNormalInputChange = (
      e: React.ChangeEvent<HTMLInputElement>,
    ) => {
      onChange?.(e.target.value);
    };

    return (
      <Input
        ref={ref}
        name={name}
        onBlur={onBlur}
        disabled={disabled}
        className={className}
        value={value || ''}
        onChange={handleNormalInputChange}
        type={otherProps.type}
      />
    );
  },
);

SecretInput.displayName = 'SecretInput';

export { SecretInput, type SecretInputProps };
