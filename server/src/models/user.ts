import { model, Schema } from 'mongoose';

interface User {
  username?: string;
  passwordHash?: string;
}

const userSchema = new Schema<User>(
  {
    username: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
      required: true
    },
    passwordHash: {
      type: String,
      select: false,
    }
  },
  { timestamps: true },
);

export const UserModel = model<User>('User', userSchema);