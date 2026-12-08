export type LoginValues = {
  email: string;
  password: string;
};

export type LoginField = keyof LoginValues;
export type LoginErrors = Partial<Record<LoginField, string>>;
